import "server-only";
import { and, eq, gte, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "../db";
import { auditar } from "../auditoria";
import { borrarArchivos } from "../storage";
import { ADOPCION_ABIERTA, CATEGORIA_GASTO, dinero, fecha as fechaTexto } from "../formato";
import { type Actor, ErrorDominio, exigir, hoyQuito, validar } from "./base";

/**
 * Borrar animales, personas, agentes y gastos. Hay un solo botón "Borrar"; qué
 * pasa lo decide el plan, que se muestra antes de confirmar:
 * - `borrar`: nadie más depende de la fila; se elimina con lo suyo.
 * - `archivar`: hay dinero, adopciones o autoría que conservar; sale de listas,
 *   formularios y la web, y se puede restaurar.
 * - `bloqueado`: hay algo sin resolver (un reembolso, una adopción en curso…).
 *
 * El plan se vuelve a calcular dentro de la transacción, con la fila bloqueada:
 * si cambió desde que se mostró, no se hace nada y se pide confirmar de nuevo.
 * Los agentes de IA no tienen herramientas para borrar.
 */

const an = schema.animales;
const per = schema.personas;
const us = schema.usuarios;
const g = schema.gastos;
const cp = schema.costosPrevistos;
const es = schema.estancias;
const tl = schema.traslados;
const ph = schema.pedidosHogar;
const su = schema.suscripciones;
const so = schema.solicitudesAdopcion;
const en = schema.enlacesFichaMedica;
const gu = schema.guiones;

const PADRINAZGO_VIGENTE = ["pendiente", "activa", "en_pausa"] as const;
const TRASLADO_PENDIENTE = ["pendiente", "confirmado"] as const;
const REEMBOLSO_PENDIENTE = ["pendiente", "aprobado"] as const;

export type Plan =
  | { modo: "borrar"; nombre: string; pierde: string[]; cambia: string[] }
  | { modo: "archivar"; nombre: string; conserva: string[]; cambia: string[] }
  | { modo: "bloqueado"; nombre: string; motivos: { que: string; hacer: string }[] };

export const Confirmacion = z.object({ id: z.uuid(), modo: z.enum(["borrar", "archivar"]) });
const PorId = z.object({ id: z.uuid() });

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
/** Solo las líneas con algo que contar. */
const lineas = (...xs: [number, string, string][]) => xs.filter(([n]) => n > 0).map(([n, uno, varios]) => cuantos(n, uno, varios));

/** Varios conteos en una sola consulta: { clave: `tabla where …` } → { clave: n }. */
async function contar<K extends string>(tx: DbOTx, consultas: Record<K, SQL>): Promise<Record<K, number>> {
  const columnas = (Object.entries(consultas) as [K, SQL][]).map(([k, q]) => sql`(select count(*)::int from ${q}) as ${sql.identifier(k)}`);
  const r = await tx.execute(sql`select ${sql.join(columnas, sql`, `)}`);
  return r.rows[0] as Record<K, number>;
}

function comprobarPlan(plan: Plan, modo: "borrar" | "archivar") {
  if (plan.modo === "bloqueado") throw new ErrorDominio(plan.motivos.map((m) => `${m.que} ${m.hacer}`).join(" "));
  if (plan.modo !== modo) throw new ErrorDominio("Algo cambió mientras decidías. Cierra esta ventana y toca Borrar otra vez para ver qué va a pasar.");
}

/** Si aparece una dependencia que el plan no conoce, que nunca se vea el error de la base. */
async function sinErrorTecnico<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const codigo = (e as { code?: string; cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code;
    if (codigo === "23503") {
      console.error("[borrado] dependencia sin contemplar", e);
      throw new ErrorDominio("No se puede borrar porque hay otros registros que lo usan. No se cambió nada; avisa a quien mantiene el sistema.");
    }
    throw e;
  }
}

/** Para las escrituras de otros módulos: el animal existe y no está archivado. */
export async function animalVigente(tx: DbOTx, id: string) {
  const [a] = await tx.select({ id: an.id, nombre: an.nombre, archivadoAt: an.archivadoAt }).from(an).where(eq(an.id, id));
  if (!a) throw new ErrorDominio("Animal no encontrado.");
  if (a.archivadoAt) throw new ErrorDominio(`${a.nombre} está archivado. Restaura su ficha para registrar algo nuevo.`);
  return a;
}

export async function personaVigente(tx: DbOTx, id: string) {
  const [p] = await tx.select({ id: per.id, nombre: per.nombre, archivadoAt: per.archivadoAt }).from(per).where(eq(per.id, id));
  if (!p) throw new ErrorDominio("Persona no encontrada.");
  if (p.archivadoAt) throw new ErrorDominio(`${p.nombre} está archivada. Restaura su ficha para usarla.`);
  return p;
}

// ─── Animales ───────────────────────────────────────────────────────────────

async function planAnimal(tx: DbOTx, a: typeof an.$inferSelect): Promise<Plan> {
  const id = a.id;
  const deAnimal = (t: SQL, col: SQL) => sql`${t} where ${col} = ${id}`;
  const n = await contar(tx, {
    padrinazgosVigentes: sql`${su} where ${and(eq(su.animalId, id), inArray(su.estado, [...PADRINAZGO_VIGENTE]))}`,
    adopcionesAbiertas: sql`${so} where ${and(eq(so.animalId, id), inArray(so.estado, [...ADOPCION_ABIERTA]))}`,
    adopciones: sql`${so} where ${eq(so.animalId, id)}`,
    padrinazgos: sql`${su} where ${eq(su.animalId, id)}`,
    pagos: sql`${schema.pagos} where ${eq(schema.pagos.animalId, id)}`,
    // Un gasto puede apuntar al animal o a algo suyo.
    gastos: sql`${g} where ${g.animalId} = ${id}
      or ${g.estanciaId} in (select e.id from ${es} e where e.animal_id = ${id})
      or ${g.trasladoId} in (select t.id from ${tl} t where t.animal_id = ${id})
      or ${g.costoPrevistoId} in (select c.id from ${cp} c where c.animal_id = ${id})`,
    campanas: sql`${schema.campanas} where ${eq(schema.campanas.animalId, id)}`,
    publicaciones: sql`${schema.publicaciones} where ${eq(schema.publicaciones.animalId, id)}`,
    guiones: sql`${gu} where ${eq(gu.animalId, id)}`,
    guionesPorGrabar: sql`${gu} where ${and(eq(gu.animalId, id), eq(gu.estado, "sugerido"))}`,
    apoyos: sql`${schema.solicitudesApoyo} where ${eq(schema.solicitudesApoyo.animalId, id)}`,
    mensajes: sql`${schema.mensajes} m join ${ph} p on p.id = m.pedido_hogar_id where p.animal_id = ${id}`,
    fotosEnUso: sql`${schema.medios} m where m.animal_id = ${id} and (
      exists (select 1 from ${schema.publicacionMedios} x where x.medio_id = m.id)
      or exists (select 1 from ${schema.pagos} x where x.comprobante_medio_id = m.id)
      or exists (select 1 from ${g} x where x.comprobante_medio_id = m.id)
      or exists (select 1 from ${schema.reembolsos} x where x.comprobante_medio_id = m.id))`,
    // Lo que es solo suyo
    eventos: deAnimal(sql`${schema.animalEventos}`, sql`animal_id`),
    fichas: deAnimal(sql`${schema.fichasMedicas}`, sql`animal_id`),
    tratamientos: deAnimal(sql`${schema.tratamientos}`, sql`animal_id`),
    pesos: deAnimal(sql`${schema.pesos}`, sql`animal_id`),
    estancias: deAnimal(sql`${es}`, sql`animal_id`),
    fotos: deAnimal(sql`${schema.medios}`, sql`animal_id`),
    enlaces: sql`${en} where ${and(eq(en.animalId, id), isNull(en.revocadoAt), gte(en.expiraAt, sql`now()`))}`,
    costos: deAnimal(sql`${cp}`, sql`animal_id`),
    costosPendientes: sql`${cp} where ${and(eq(cp.animalId, id), eq(cp.estado, "pendiente"))}`,
    pedidos: deAnimal(sql`${ph}`, sql`animal_id`),
    pedidosAbiertos: sql`${ph} where ${and(eq(ph.animalId, id), eq(ph.estado, "abierto"))}`,
    traslados: deAnimal(sql`${tl}`, sql`animal_id`),
    trasladosPendientes: sql`${tl} where ${and(eq(tl.animalId, id), inArray(tl.estado, [...TRASLADO_PENDIENTE]))}`,
  });

  const motivos: { que: string; hacer: string }[] = [];
  if (n.adopcionesAbiertas) {
    motivos.push({
      que: `Tiene ${cuantos(n.adopcionesAbiertas, "solicitud de adopción en curso", "solicitudes de adopción en curso")}.`,
      hacer: "Ciérralas primero en Adopciones, para que nadie se quede esperando respuesta.",
    });
  }
  if (n.padrinazgosVigentes) {
    motivos.push({
      que: `Tiene ${cuantos(n.padrinazgosVigentes, "padrinazgo vigente", "padrinazgos vigentes")}.`,
      hacer: "Antes hay que hablar con quien lo apadrina y cancelarlo o pasarlo a otro animal. El panel todavía no permite ese cambio: pídelo a quien mantiene el sistema.",
    });
  }
  if (motivos.length) return { modo: "bloqueado", nombre: a.nombre, motivos };

  const conserva = lineas(
    [n.pagos, "donación para este animal", "donaciones para este animal"],
    [n.gastos, "gasto", "gastos"],
    [n.padrinazgos, "padrinazgo terminado", "padrinazgos terminados"],
    [n.adopciones, "solicitud de adopción", "solicitudes de adopción"],
    [n.campanas, "campaña", "campañas"],
    [n.publicaciones, "publicación", "publicaciones"],
    [n.guiones, "guion de video", "guiones de video"],
    [n.apoyos, "pedido de apoyo", "pedidos de apoyo"],
    [n.mensajes, "mensaje de WhatsApp", "mensajes de WhatsApp"],
    [n.fotosEnUso, "foto usada en otro registro", "fotos usadas en otros registros"],
  );
  if (conserva.length) {
    return {
      modo: "archivar",
      nombre: a.nombre,
      conserva: [...conserva, "Su historial y su ficha médica"],
      cambia: [
        "Sale de las listas, los formularios y los totales de animales a cargo",
        ...(a.publicado ? ["Deja de verse en la web"] : []),
        ...(a.hogarActualId ? ["Ya no figura en su hogar temporal"] : []),
        ...lineas(
          [n.enlaces, "enlace a su ficha médica deja de funcionar", "enlaces a su ficha médica dejan de funcionar"],
          [n.costosPendientes, "costo previsto pendiente se cancela", "costos previstos pendientes se cancelan"],
          [n.pedidosAbiertos, "pedido de hogar abierto se cancela", "pedidos de hogar abiertos se cancelan"],
          [n.trasladosPendientes, "traslado pendiente se cancela", "traslados pendientes se cancelan"],
          [n.guionesPorGrabar, "guion por grabar se descarta", "guiones por grabar se descartan"],
        ),
      ],
    };
  }
  return {
    modo: "borrar",
    nombre: a.nombre,
    pierde: [
      "Su ficha con todos sus datos",
      ...lineas(
        [n.eventos, "evento de su historial", "eventos de su historial"],
        [n.fichas, "ficha médica", "fichas médicas"],
        [n.tratamientos, "tratamiento", "tratamientos"],
        [n.pesos, "registro de peso", "registros de peso"],
        [n.estancias, "registro de dónde estuvo", "registros de dónde estuvo"],
        [n.fotos, "foto o video", "fotos o videos"],
        [n.costos, "costo previsto", "costos previstos"],
        [n.pedidos, "pedido de hogar temporal", "pedidos de hogar temporal"],
        [n.traslados, "traslado", "traslados"],
      ),
    ],
    cambia: [
      ...(a.publicado ? ["Deja de verse en la web"] : []),
      ...lineas([n.enlaces, "enlace a su ficha médica deja de funcionar", "enlaces a su ficha médica dejan de funcionar"]),
    ],
  };
}

export async function planBorrarAnimal(actor: Actor, datos: unknown): Promise<Plan> {
  exigir(actor, "animales:editar");
  const { id } = validar(PorId, datos);
  const [a] = await db().select().from(an).where(eq(an.id, id));
  if (!a) throw new ErrorDominio("Ese animal ya no existe: puede que alguien lo haya borrado.");
  if (a.archivadoAt) throw new ErrorDominio("Este animal ya está archivado.");
  return planAnimal(db(), a);
}

export async function borrarAnimal(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(Confirmacion, datos);
  await sinErrorTecnico(() =>
    db().transaction(async (tx) => {
      const [a] = await tx.select().from(an).where(eq(an.id, d.id)).for("update");
      if (!a) throw new ErrorDominio("Ese animal ya no existe: puede que alguien lo haya borrado.");
      if (a.archivadoAt) throw new ErrorDominio("Este animal ya está archivado.");
      comprobarPlan(await planAnimal(tx, a), d.modo);
      const ahora = new Date();

      if (d.modo === "archivar") {
        const hoy = hoyQuito();
        await tx.update(es).set({ hasta: sql`greatest(${es.desde}, ${hoy}::date)`, motivoSalida: "Ficha archivada", updatedAt: ahora }).where(and(eq(es.animalId, d.id), isNull(es.hasta)));
        const enlaces = await tx.update(en).set({ revocadoAt: ahora, updatedAt: ahora }).where(and(eq(en.animalId, d.id), isNull(en.revocadoAt))).returning({ id: en.id });
        const costos = await tx.update(cp).set({ estado: "cancelado", updatedAt: ahora }).where(and(eq(cp.animalId, d.id), eq(cp.estado, "pendiente"))).returning({ id: cp.id });
        const pedidos = await tx.update(ph).set({ estado: "cancelado", updatedAt: ahora }).where(and(eq(ph.animalId, d.id), eq(ph.estado, "abierto"))).returning({ id: ph.id });
        const traslados = await tx.update(tl).set({ estado: "cancelado", updatedAt: ahora }).where(and(eq(tl.animalId, d.id), inArray(tl.estado, [...TRASLADO_PENDIENTE]))).returning({ id: tl.id });
        const guiones = await tx.update(gu).set({ estado: "descartado", motivoDescarte: "Se archivó la ficha del animal.", updatedAt: ahora }).where(and(eq(gu.animalId, d.id), eq(gu.estado, "sugerido"))).returning({ id: gu.id });
        const [despues] = await tx.update(an).set({ archivadoAt: ahora, publicado: false, hogarActualId: null, updatedAt: ahora }).where(eq(an.id, d.id)).returning();
        const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
        await auditar(tx, actor.id, "archivar", "animales", d.id, a, {
          ...despues,
          tambien: { enlacesRevocados: ids(enlaces), costosCancelados: ids(costos), pedidosCancelados: ids(pedidos), trasladosCancelados: ids(traslados), guionesDescartados: ids(guiones) },
        });
        return;
      }

      // Copia de lo que se pierde, para la auditoría. Los enlaces van sin su hash.
      const [eventos, estancias, fichaMedica, tratamientos, pesos, medios, costosPrevistos, pedidosHogar, traslados] = [
        await tx.select().from(schema.animalEventos).where(eq(schema.animalEventos.animalId, d.id)),
        await tx.select().from(es).where(eq(es.animalId, d.id)),
        await tx.select().from(schema.fichasMedicas).where(eq(schema.fichasMedicas.animalId, d.id)),
        await tx.select().from(schema.tratamientos).where(eq(schema.tratamientos.animalId, d.id)),
        await tx.select().from(schema.pesos).where(eq(schema.pesos.animalId, d.id)),
        await tx.select().from(schema.medios).where(eq(schema.medios.animalId, d.id)),
        await tx.delete(cp).where(eq(cp.animalId, d.id)).returning(),
        await tx.delete(ph).where(eq(ph.animalId, d.id)).returning(),
        await tx.delete(tl).where(eq(tl.animalId, d.id)).returning(),
      ];
      await tx.delete(an).where(eq(an.id, d.id));
      await auditar(tx, actor.id, "delete", "animales", d.id, { ...a, eventos, estancias, fichaMedica, tratamientos, pesos, medios, costosPrevistos, pedidosHogar, traslados });
      // Al final: si Storage falla, la base se deshace y se puede reintentar.
      await borrarArchivos(medios.map((x) => x.rutaStorage)).catch((e) => {
        console.error("[borrado] fotos", e);
        throw new ErrorDominio("No se pudieron borrar sus fotos. No se cambió nada; inténtalo otra vez.");
      });
    }),
  );
}

export async function restaurarAnimal(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const { id } = validar(PorId, datos);
  await db().transaction(async (tx) => {
    const [antes] = await tx.select({ archivadoAt: an.archivadoAt }).from(an).where(eq(an.id, id)).for("update");
    if (!antes?.archivadoAt) throw new ErrorDominio("Este animal no está archivado.");
    await tx.update(an).set({ archivadoAt: null, updatedAt: new Date() }).where(eq(an.id, id));
    await auditar(tx, actor.id, "restaurar", "animales", id, antes, { archivadoAt: null });
  });
}

// ─── Personas ───────────────────────────────────────────────────────────────

async function planPersona(tx: DbOTx, p: typeof per.$inferSelect): Promise<Plan> {
  const id = p.id;
  const enCasa = await tx.select({ nombre: an.nombre }).from(an).where(and(eq(an.hogarActualId, id), isNull(an.archivadoAt))).orderBy(an.nombre);
  const n = await contar(tx, {
    adopcionesAbiertas: sql`${so} where ${and(eq(so.personaId, id), inArray(so.estado, [...ADOPCION_ABIERTA]))}`,
    padrinazgosVigentes: sql`${su} where ${and(eq(su.personaId, id), inArray(su.estado, [...PADRINAZGO_VIGENTE]))}`,
    porReembolsar: sql`${g} where ${and(eq(g.pagadoPor, id), inArray(g.estadoReembolso, [...REEMBOLSO_PENDIENTE]))}`,
    pagos: sql`${schema.pagos} where ${or(eq(schema.pagos.personaId, id), eq(schema.pagos.referidoPor, id))}`,
    gastos: sql`${g} where ${or(eq(g.pagadoPor, id), eq(g.proveedorId, id))}`,
    reembolsos: sql`${schema.reembolsos} where ${eq(schema.reembolsos.personaId, id)}`,
    padrinazgos: sql`${su} where ${eq(su.personaId, id)}`,
    tarjetas: sql`${schema.tarjetas} where ${eq(schema.tarjetas.personaId, id)}`,
    boletos: sql`${schema.boletos} where ${eq(schema.boletos.personaId, id)}`,
    comprasRifa: sql`${schema.ventasRifa} where ${eq(schema.ventasRifa.personaId, id)}`,
    adopciones: sql`${so} where ${eq(so.personaId, id)}`,
    animales: sql`${an} where ${or(eq(an.rescatadoPor, id), eq(an.hogarActualId, id))} or ${an.id} in (select e.animal_id from ${es} e where e.hogar_id = ${id})`,
    pacientes: sql`${schema.fichasMedicas} where ${eq(schema.fichasMedicas.veterinarioId, id)}`,
    traslados: sql`${tl} where ${eq(tl.conductorId, id)}`,
    trasladosPendientes: sql`${tl} where ${and(eq(tl.conductorId, id), inArray(tl.estado, [...TRASLADO_PENDIENTE]))}`,
    pedidos: sql`${ph} where ${eq(ph.asignadoA, id)} or ${ph.id} in (select r.pedido_id from ${schema.respuestasPedido} r where r.persona_id = ${id})`,
    conversaciones: sql`${schema.conversaciones} where ${eq(schema.conversaciones.personaId, id)}`,
    enlaces: sql`${schema.enlaces} where ${eq(schema.enlaces.aliadoId, id)}`,
    apoyos: sql`${schema.solicitudesApoyo} where ${eq(schema.solicitudesApoyo.aliadoId, id)}`,
    usuarios: sql`${us} where ${eq(us.personaId, id)}`,
    roles: sql`${schema.personaRoles} where ${and(eq(schema.personaRoles.personaId, id), ne(schema.personaRoles.estado, "baja"))}`,
    hogar: sql`${schema.hogaresTemporales} where ${eq(schema.hogaresTemporales.personaId, id)}`,
    disponibilidades: sql`${schema.disponibilidades} where ${eq(schema.disponibilidades.personaId, id)}`,
    redes: sql`${schema.redesPersona} where ${eq(schema.redesPersona.personaId, id)}`,
    aliado: sql`${schema.aliados} where ${eq(schema.aliados.personaId, id)}`,
  });

  const motivos: { que: string; hacer: string }[] = [];
  if (enCasa.length) {
    const nombres = new Intl.ListFormat("es", { type: "conjunction" }).format(enCasa.map((x) => x.nombre));
    motivos.push({
      que: `Tiene a ${nombres} en su casa.`,
      hacer: `Primero registra a dónde ${enCasa.length === 1 ? "va" : "van"}, en la ficha de ${enCasa.length === 1 ? "ese animal" : "cada animal"} (Cambiar de lugar).`,
    });
  }
  if (n.adopcionesAbiertas) {
    motivos.push({
      que: `Tiene ${cuantos(n.adopcionesAbiertas, "solicitud de adopción en curso", "solicitudes de adopción en curso")}.`,
      hacer: "Ciérralas primero en Adopciones.",
    });
  }
  if (n.porReembolsar) {
    motivos.push({
      que: `La fundación le debe el reembolso de ${cuantos(n.porReembolsar, "gasto", "gastos")}.`,
      hacer: "Si el gasto se registró por error, bórralo en Finanzas → Movimientos. Si es correcto, hay que registrar el reembolso; el panel todavía no lo permite: pídelo a quien mantiene el sistema.",
    });
  }
  if (n.padrinazgosVigentes) {
    motivos.push({
      que: `Tiene ${cuantos(n.padrinazgosVigentes, "padrinazgo vigente", "padrinazgos vigentes")}.`,
      hacer: "Primero hay que cancelarlo. El panel todavía no lo permite: pídelo a quien mantiene el sistema.",
    });
  }
  if (motivos.length) return { modo: "bloqueado", nombre: p.nombre, motivos };

  const conserva = lineas(
    [n.pagos, "donación", "donaciones"],
    [n.gastos, "gasto", "gastos"],
    [n.reembolsos, "reembolso", "reembolsos"],
    [n.padrinazgos, "padrinazgo terminado", "padrinazgos terminados"],
    [n.tarjetas, "tarjeta guardada", "tarjetas guardadas"],
    [n.boletos, "boleto de rifa", "boletos de rifa"],
    [n.comprasRifa, "compra en rifas", "compras en rifas"],
    [n.adopciones, "solicitud de adopción", "solicitudes de adopción"],
    [n.animales, "animal que rescató o tuvo en casa", "animales que rescató o tuvo en casa"],
    [n.pacientes, "ficha médica donde es veterinario de referencia", "fichas médicas donde es veterinario de referencia"],
    [n.traslados, "traslado", "traslados"],
    [n.pedidos, "pedido de hogar", "pedidos de hogar"],
    [n.conversaciones, "conversación de WhatsApp", "conversaciones de WhatsApp"],
    [n.enlaces, "enlace de difusión", "enlaces de difusión"],
    [n.apoyos, "pedido de apoyo", "pedidos de apoyo"],
    [n.usuarios, "usuario del panel ligado", "usuarios del panel ligados"],
  );
  if (conserva.length) {
    return {
      modo: "archivar",
      nombre: p.nombre,
      conserva: [...conserva, "Sus datos y su nombre en esos registros"],
      cambia: [
        "Sale de la lista de personas y de los formularios",
        ...lineas([n.trasladosPendientes, "traslado pendiente se queda sin conductor", "traslados pendientes se quedan sin conductor"]),
      ],
    };
  }
  return {
    modo: "borrar",
    nombre: p.nombre,
    pierde: [
      "Su ficha: contacto, consentimientos y notas",
      ...lineas(
        [n.roles, "rol", "roles"],
        [n.hogar, "perfil de hogar temporal", "perfiles de hogar temporal"],
        [n.disponibilidades, "fecha de disponibilidad", "fechas de disponibilidad"],
        [n.redes, "cuenta en redes", "cuentas en redes"],
        [n.aliado, "perfil de aliado", "perfiles de aliado"],
      ),
    ],
    cambia: [],
  };
}

export async function planBorrarPersona(actor: Actor, datos: unknown): Promise<Plan> {
  exigir(actor, "personas:editar");
  const { id } = validar(PorId, datos);
  const [p] = await db().select().from(per).where(eq(per.id, id));
  if (!p) throw new ErrorDominio("Esa persona ya no existe: puede que alguien la haya borrado.");
  if (p.archivadoAt) throw new ErrorDominio("Esta persona ya está archivada.");
  return planPersona(db(), p);
}

export async function borrarPersona(actor: Actor, datos: unknown) {
  exigir(actor, "personas:editar");
  const d = validar(Confirmacion, datos);
  await sinErrorTecnico(() =>
    db().transaction(async (tx) => {
      const [p] = await tx.select().from(per).where(eq(per.id, d.id)).for("update");
      if (!p) throw new ErrorDominio("Esa persona ya no existe: puede que alguien la haya borrado.");
      if (p.archivadoAt) throw new ErrorDominio("Esta persona ya está archivada.");
      comprobarPlan(await planPersona(tx, p), d.modo);
      const ahora = new Date();

      if (d.modo === "archivar") {
        const traslados = await tx
          .update(tl)
          .set({ conductorId: null, updatedAt: ahora })
          .where(and(eq(tl.conductorId, d.id), inArray(tl.estado, [...TRASLADO_PENDIENTE])))
          .returning({ id: tl.id });
        const [despues] = await tx.update(per).set({ archivadoAt: ahora, updatedAt: ahora }).where(eq(per.id, d.id)).returning();
        await auditar(tx, actor.id, "archivar", "personas", d.id, p, { ...despues, tambien: { trasladosSinConductor: traslados.map((t) => t.id) } });
        return;
      }

      const roles = await tx.select().from(schema.personaRoles).where(eq(schema.personaRoles.personaId, d.id));
      const hogar = await tx.select().from(schema.hogaresTemporales).where(eq(schema.hogaresTemporales.personaId, d.id));
      const disponibilidades = await tx.select().from(schema.disponibilidades).where(eq(schema.disponibilidades.personaId, d.id));
      const redes = await tx.select().from(schema.redesPersona).where(eq(schema.redesPersona.personaId, d.id));
      const aliado = await tx.select().from(schema.aliados).where(eq(schema.aliados.personaId, d.id));
      await tx.delete(per).where(eq(per.id, d.id));
      await auditar(tx, actor.id, "delete", "personas", d.id, { ...p, roles, hogar, disponibilidades, redes, aliado });
    }),
  );
}

export async function restaurarPersona(actor: Actor, datos: unknown) {
  exigir(actor, "personas:editar");
  const { id } = validar(PorId, datos);
  await db().transaction(async (tx) => {
    const [antes] = await tx.select({ archivadoAt: per.archivadoAt }).from(per).where(eq(per.id, id)).for("update");
    if (!antes?.archivadoAt) throw new ErrorDominio("Esta persona no está archivada.");
    await tx.update(per).set({ archivadoAt: null, updatedAt: new Date() }).where(eq(per.id, id));
    await auditar(tx, actor.id, "restaurar", "personas", id, antes, { archivadoAt: null });
  });
}

// ─── Agentes de IA ──────────────────────────────────────────────────────────

const NO_ES_AGENTE = "Solo se borran agentes de IA. Para quitarle el acceso a una persona, desmarca «Acceso activo».";

async function planAgente(tx: DbOTx, u: typeof us.$inferSelect): Promise<Plan> {
  const id = u.id;
  const ck = schema.clavesApi;
  const por = (t: SQL, col: string) => sql`${t} where ${sql.identifier(col)} = ${id}`;
  const { clavesActivas, auditoria, ...registros } = await contar(tx, {
    clavesActivas: sql`${ck} where ${and(eq(ck.usuarioId, id), isNull(ck.revocadaAt))}`,
    auditoria: por(sql`${schema.auditoria}`, "usuario_id"),
    eventos: por(sql`${schema.animalEventos}`, "registrado_por"),
    tratamientos: por(sql`${schema.tratamientos}`, "registrado_por"),
    pesos: por(sql`${schema.pesos}`, "registrado_por"),
    enlaces: por(sql`${en}`, "creado_por"),
    solicitudes: por(sql`${so}`, "asignada_a"),
    pagos: por(sql`${schema.pagos}`, "registrado_por"),
    reembolsos: por(sql`${schema.reembolsos}`, "registrado_por"),
    gastos: por(sql`${g}`, "registrado_por"),
    costos: por(sql`${cp}`, "registrado_por"),
    metas: por(sql`${schema.metas}`, "registrado_por"),
    ventasRifa: por(sql`${schema.ventasRifa}`, "registrada_por"),
    guiones: por(sql`${gu}`, "creado_por"),
    aprendizajes: por(sql`${schema.aprendizajesContenido}`, "registrado_por"),
    publicaciones: por(sql`${schema.publicaciones}`, "aprobada_por"),
    conversaciones: por(sql`${schema.conversaciones}`, "asignada_a"),
    mensajes: por(sql`${schema.mensajes}`, "aprobado_por"),
    claves: sql`${ck} where ${and(eq(ck.creadaPor, id), ne(ck.usuarioId, id))}`,
  });
  const hechos = Object.values(registros).reduce((s, x) => s + x, 0);
  const claves = lineas([clavesActivas, "clave deja de funcionar en el acto", "claves dejan de funcionar en el acto"]);
  const conserva = lineas(
    [auditoria, "cambio suyo en la auditoría", "cambios suyos en la auditoría"],
    [hechos, "registro hecho o asignado a su nombre", "registros hechos o asignados a su nombre"],
  );
  if (conserva.length) {
    return { modo: "archivar", nombre: u.nombre, conserva, cambia: ["Sale de la lista de agentes y ya no puede conectarse", ...claves] };
  }
  return { modo: "borrar", nombre: u.nombre, pierde: ["El agente, sus roles y sus claves"], cambia: ["Ya no puede conectarse", ...claves] };
}

export async function planBorrarAgente(actor: Actor, datos: unknown): Promise<Plan> {
  exigir(actor, "usuarios:administrar");
  const { id } = validar(PorId, datos);
  const [u] = await db().select().from(us).where(eq(us.id, id));
  if (!u) throw new ErrorDominio("Ese agente ya no existe: puede que alguien lo haya borrado.");
  if (u.tipo !== "agente") throw new ErrorDominio(NO_ES_AGENTE);
  if (u.archivadoAt) throw new ErrorDominio("Este agente ya está archivado.");
  return planAgente(db(), u);
}

export async function borrarAgente(actor: Actor, datos: unknown) {
  exigir(actor, "usuarios:administrar");
  const d = validar(Confirmacion, datos);
  const ck = schema.clavesApi;
  await sinErrorTecnico(() =>
    db().transaction(async (tx) => {
      const [u] = await tx.select().from(us).where(eq(us.id, d.id)).for("update");
      if (!u) throw new ErrorDominio("Ese agente ya no existe: puede que alguien lo haya borrado.");
      if (u.tipo !== "agente") throw new ErrorDominio(NO_ES_AGENTE);
      if (u.archivadoAt) throw new ErrorDominio("Este agente ya está archivado.");
      comprobarPlan(await planAgente(tx, u), d.modo);
      const ahora = new Date();
      // Nunca el hash de la clave en la auditoría.
      const resumenClave = { id: ck.id, nombre: ck.nombre, prefijo: ck.prefijo };

      if (d.modo === "archivar") {
        const claves = await tx.update(ck).set({ revocadaAt: ahora, updatedAt: ahora }).where(and(eq(ck.usuarioId, d.id), isNull(ck.revocadaAt))).returning(resumenClave);
        const [despues] = await tx.update(us).set({ archivadoAt: ahora, activo: false, updatedAt: ahora }).where(eq(us.id, d.id)).returning();
        await auditar(tx, actor.id, "archivar", "usuarios", d.id, u, { ...despues, tambien: { clavesRevocadas: claves } });
        return;
      }
      const claves = await tx.delete(ck).where(eq(ck.usuarioId, d.id)).returning(resumenClave);
      await tx.delete(us).where(eq(us.id, d.id));
      await auditar(tx, actor.id, "delete", "usuarios", d.id, { ...u, claves });
    }),
  );
}

/** Vuelve desactivado y sin claves: hay que activarlo y generarle una nueva. */
export async function restaurarAgente(actor: Actor, datos: unknown) {
  exigir(actor, "usuarios:administrar");
  const { id } = validar(PorId, datos);
  await db().transaction(async (tx) => {
    const [antes] = await tx.select({ archivadoAt: us.archivadoAt }).from(us).where(eq(us.id, id)).for("update");
    if (!antes?.archivadoAt) throw new ErrorDominio("Este agente no está archivado.");
    await tx.update(us).set({ archivadoAt: null, updatedAt: new Date() }).where(eq(us.id, id));
    await auditar(tx, actor.id, "restaurar", "usuarios", id, antes, { archivadoAt: null });
  });
}

// ─── Gastos ─────────────────────────────────────────────────────────────────

/** El costo previsto único que este gasto dejó cubierto y que, sin él, vuelve a estar pendiente. */
async function costoQueReabre(tx: DbOTx, gasto: typeof g.$inferSelect) {
  if (!gasto.costoPrevistoId) return null;
  const [c] = await tx
    .select({ id: cp.id, descripcion: cp.descripcion, recurrencia: cp.recurrencia, estado: cp.estado, animalArchivado: an.archivadoAt, estadoAnimal: an.estado })
    .from(cp)
    .leftJoin(an, eq(cp.animalId, an.id))
    .where(eq(cp.id, gasto.costoPrevistoId));
  if (!c || c.recurrencia !== "unica" || c.estado !== "cubierto" || c.animalArchivado || c.estadoAnimal === "fallecido") return null;
  const { otros } = await contar(tx, { otros: sql`${g} where ${and(eq(g.costoPrevistoId, c.id), ne(g.id, gasto.id))}` });
  return otros ? null : c;
}

async function planGasto(tx: DbOTx, gasto: typeof g.$inferSelect): Promise<Plan> {
  const nombre = gasto.descripcion ?? CATEGORIA_GASTO[gasto.categoria];
  if (gasto.reembolsoId || gasto.estadoReembolso === "reembolsado") {
    return {
      modo: "bloqueado",
      nombre,
      motivos: [
        {
          que: "Este gasto ya se le reembolsó a quien lo pagó.",
          hacer: "Borrarlo descuadraría ese reembolso, así que se queda como está. Si el monto está mal, registra la diferencia aparte con una nota.",
        },
      ],
    };
  }
  const [quien] = gasto.pagadoPor ? await tx.select({ nombre: per.nombre }).from(per).where(eq(per.id, gasto.pagadoPor)) : [];
  const costo = await costoQueReabre(tx, gasto);
  const monto = dinero(gasto.montoCentavos);
  return {
    modo: "borrar",
    nombre,
    pierde: [`El gasto de ${monto} del ${fechaTexto(gasto.fecha)} (${CATEGORIA_GASTO[gasto.categoria].toLowerCase()})`],
    cambia: [
      ...(!gasto.pagadoPor ? [`El dinero en caja sube ${monto}`] : []),
      ...(gasto.pagadoPor && gasto.estadoReembolso !== "rechazado" ? [`La fundación ya no le debe ${monto} a ${quien?.nombre ?? "quien lo pagó"}`] : []),
      ...(costo ? [`El costo previsto «${costo.descripcion}» vuelve a estar pendiente`] : []),
    ],
  };
}

export async function planBorrarGasto(actor: Actor, datos: unknown): Promise<Plan> {
  exigir(actor, "dinero:editar");
  const { id } = validar(PorId, datos);
  const [gasto] = await db().select().from(g).where(eq(g.id, id));
  if (!gasto) throw new ErrorDominio("Ese gasto ya no existe: puede que alguien lo haya borrado.");
  return planGasto(db(), gasto);
}

/** Se borra de verdad; la copia completa queda en auditoría. */
export async function borrarGasto(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar");
  const d = validar(Confirmacion, datos);
  return sinErrorTecnico(() =>
    db().transaction(async (tx) => {
      const [gasto] = await tx.select().from(g).where(eq(g.id, d.id)).for("update");
      if (!gasto) throw new ErrorDominio("Ese gasto ya no existe: puede que alguien lo haya borrado.");
      comprobarPlan(await planGasto(tx, gasto), d.modo);
      const costo = await costoQueReabre(tx, gasto);
      await tx.delete(g).where(eq(g.id, d.id));
      await auditar(tx, actor.id, "delete", "gastos", d.id, gasto);
      if (costo) {
        await tx.update(cp).set({ estado: "pendiente", updatedAt: new Date() }).where(eq(cp.id, costo.id));
        await auditar(tx, actor.id, "reabrir", "costos_previstos", costo.id, { estado: "cubierto" }, { estado: "pendiente" });
      }
      return gasto;
    }),
  );
}
