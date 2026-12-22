import "server-only";
import { and, count, desc, eq, inArray, isNotNull, isNull, ne, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "../db";
import { auditar } from "../auditoria";
import { ADOPCION_ABIERTA, ADOPCION_CERRADA, ESTADO_ADOPCION, ESTADO_ANIMAL, SIGUIENTES_ADOPCION, normalizarWhatsapp } from "../formato";
import { animalVigente, personaVigente } from "./borrado";
import { type Actor, ErrorDominio, exigir, fecha, hoyQuito, mediodia, textoOpcional, validar, vacioANull } from "./base";

const s = schema.solicitudesAdopcion;
const an = schema.animales;
type EstadoAnimal = (typeof an.estado.enumValues)[number];
type TipoEvento = (typeof schema.tipoEventoAnimal.enumValues)[number];

/** Cambia el estado del animal (si cambia) y deja el evento en su historial. */
async function estadoAnimal(
  tx: DbOTx,
  actor: Actor,
  animalId: string,
  nuevo: EstadoAnimal,
  evento: { tipo: TipoEvento; descripcion: string; publico?: boolean; fecha?: Date },
) {
  const [antes] = await tx.select({ estado: an.estado }).from(an).where(eq(an.id, animalId));
  if (!antes) return;
  if (antes.estado !== nuevo) {
    await tx.update(an).set({ estado: nuevo, updatedAt: new Date() }).where(eq(an.id, animalId));
    await auditar(tx, actor.id, "cambiar_estado", "animales", animalId, antes, { estado: nuevo });
  }
  await tx.insert(schema.animalEventos).values({
    animalId,
    tipo: evento.tipo,
    fecha: evento.fecha ?? new Date(),
    descripcion: evento.descripcion,
    datos: { estadoAnterior: antes.estado, estadoNuevo: nuevo },
    publico: evento.publico ?? false,
    registradoPor: actor.id,
  });
}

// ─── Lectura ────────────────────────────────────────────────────────────────

export const FiltroSolicitudes = z.object({
  vista: z.enum(["abiertas", "cerradas", "todas"]).default("abiertas"),
  estado: z.enum(schema.estadoAdopcion.enumValues).optional(),
  animalId: z.uuid().optional(),
  personaId: z.uuid().optional(),
  asignadaA: z.uuid().optional(),
  limite: z.number().int().min(1).max(300).default(100),
});

export async function listarSolicitudes(actor: Actor, filtros: unknown = {}) {
  exigir(actor, "adopciones:ver");
  const f = validar(FiltroSolicitudes, filtros);
  const c: SQL[] = [];
  if (f.estado) c.push(eq(s.estado, f.estado));
  else if (f.vista !== "todas") c.push(inArray(s.estado, [...(f.vista === "abiertas" ? ADOPCION_ABIERTA : ADOPCION_CERRADA)]));
  if (f.animalId) c.push(eq(s.animalId, f.animalId));
  if (f.personaId) c.push(eq(s.personaId, f.personaId));
  if (f.asignadaA) c.push(eq(s.asignadaA, f.asignadaA));
  return db()
    .select({
      id: s.id,
      estado: s.estado,
      creadaAt: s.createdAt,
      actualizadaAt: s.updatedAt,
      concretadaAt: s.concretadaAt,
      asignadaA: s.asignadaA,
      animal: { id: an.id, nombre: an.nombre, estado: an.estado },
      persona: { id: schema.personas.id, nombre: schema.personas.nombre },
    })
    .from(s)
    .innerJoin(an, eq(s.animalId, an.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .where(c.length ? and(...c) : undefined)
    .orderBy(desc(s.updatedAt))
    .limit(f.limite);
}

export async function fichaSolicitud(actor: Actor, id: string) {
  exigir(actor, "adopciones:ver");
  const [fila] = await db()
    .select({ s, animal: an, persona: schema.personas })
    .from(s)
    .innerJoin(an, eq(s.animalId, an.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .where(eq(s.id, id));
  if (!fila) throw new ErrorDominio("Solicitud no encontrada.");
  const contacto = actor.permisos.has("personas:contacto");
  return {
    ...fila.s,
    siguientesEstados: SIGUIENTES_ADOPCION[fila.s.estado] ?? [],
    animal: { id: fila.animal.id, nombre: fila.animal.nombre, estado: fila.animal.estado, especie: fila.animal.especie },
    persona: {
      id: fila.persona.id,
      nombre: fila.persona.nombre,
      sector: fila.persona.sector,
      ...(contacto ? { whatsapp: fila.persona.whatsapp, email: fila.persona.email } : {}),
    },
  };
}

// ─── Escritura ──────────────────────────────────────────────────────────────

export const NuevaSolicitud = z
  .object({
    animalId: z.uuid({ error: "Elige el animal." }),
    personaId: z.preprocess(vacioANull, z.uuid().nullable().optional()).describe("Persona existente. Si no, nombre (y whatsapp) de alguien nuevo."),
    nombre: textoOpcional,
    whatsapp: textoOpcional,
    notasInternas: textoOpcional,
    origen: z.string().trim().max(40).default("panel").describe("De dónde llegó: panel, whatsapp, instagram, agente…"),
  })
  .refine((d) => d.personaId || d.nombre, { message: "Elige a la persona o escribe el nombre de alguien nuevo.", path: ["personaId"] });

export async function crearSolicitud(actor: Actor, datos: unknown) {
  exigir(actor, "adopciones:editar");
  const d = validar(NuevaSolicitud, datos);

  let whatsapp: string | null = null;
  if (!d.personaId && d.whatsapp) {
    exigir(actor, "personas:contacto");
    whatsapp = normalizarWhatsapp(d.whatsapp);
    if (!whatsapp) throw new ErrorDominio("El WhatsApp no parece válido. Usa 09… o el número con código de país (+…).");
    const [otra] = await db()
      .select({ id: schema.personas.id, nombre: schema.personas.nombre, archivadoAt: schema.personas.archivadoAt })
      .from(schema.personas)
      .where(eq(schema.personas.whatsapp, whatsapp));
    if (otra?.archivadoAt) throw new ErrorDominio(`Ese WhatsApp ya es de ${otra.nombre}, que está en Personas → Archivadas. Restaura su ficha y elígela.`);
    if (otra) throw new ErrorDominio(`Ese WhatsApp ya es de ${otra.nombre} (personaId ${otra.id}): elígela.`);
  }

  return db().transaction(async (tx) => {
    let personaId = d.personaId;
    await animalVigente(tx, d.animalId);
    if (personaId) await personaVigente(tx, personaId);
    if (!personaId) {
      const [p] = await tx.insert(schema.personas).values({ nombre: d.nombre!, whatsapp, origen: d.origen }).returning();
      personaId = p.id;
      await auditar(tx, actor.id, "insert", "personas", p.id, null, p);
    }
    await tx
      .insert(schema.personaRoles)
      .values({ personaId, rol: "adoptante" })
      .onConflictDoUpdate({ target: [schema.personaRoles.personaId, schema.personaRoles.rol], set: { estado: "activo", updatedAt: new Date() } });
    const [fila] = await tx
      .insert(s)
      .values({ animalId: d.animalId, personaId, notasInternas: d.notasInternas ?? null, asignadaA: actor.tipo === "agente" ? null : actor.id, respuestas: { origen: d.origen } })
      .returning();
    await auditar(tx, actor.id, "insert", "solicitudes_adopcion", fila.id, null, fila);
    return fila;
  });
}

export const CambioEstadoSolicitud = z.object({
  id: z.uuid(),
  estado: z.enum(schema.estadoAdopcion.enumValues),
  motivo: textoOpcional.describe("Obligatorio para rechazada y devuelta."),
  fechaEntrega: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Solo al concretar; por defecto hoy."),
});

/**
 * Avanza la solicitud. Efectos sobre el animal:
 * - aprobada → reservado;
 * - concretada → adoptado, cierra su estancia y la persona queda como adoptante;
 * - rechazada desde aprobada → vuelve a en adopción si no hay otra aprobada;
 * - devuelta → rescatado (a cargo de la fundación otra vez).
 * Devuelve un mensaje con lo que pasó y lo que falta hacer.
 */
export async function cambiarEstadoSolicitud(actor: Actor, datos: unknown): Promise<string> {
  exigir(actor, "adopciones:editar");
  const d = validar(CambioEstadoSolicitud, datos);
  const [sol] = await db()
    .select({ s, persona: schema.personas.nombre, animal: an.nombre })
    .from(s)
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .innerJoin(an, eq(s.animalId, an.id))
    .where(eq(s.id, d.id));
  if (!sol) throw new ErrorDominio("Solicitud no encontrada.");
  const actual = sol.s;
  if (!SIGUIENTES_ADOPCION[actual.estado]?.includes(d.estado)) {
    throw new ErrorDominio(
      `Una solicitud ${ESTADO_ADOPCION[actual.estado].toLowerCase()} no puede pasar a ${ESTADO_ADOPCION[d.estado].toLowerCase()}. Puede pasar a: ${(SIGUIENTES_ADOPCION[actual.estado] ?? []).join(", ") || "ninguno"}.`,
    );
  }
  const motivo = d.motivo ?? null;
  if ((d.estado === "rechazada" || d.estado === "devuelta") && !motivo) {
    throw new ErrorDominio("Escribe el motivo: queda en la ficha para la próxima vez.");
  }
  const fechaEntrega = d.fechaEntrega ?? hoyQuito();

  return db().transaction(async (tx) => {
    // Reabrir o avanzar una solicitud pide fichas vigentes; cerrarla o devolver al animal, no.
    if ((ADOPCION_ABIERTA as readonly string[]).includes(d.estado)) {
      await animalVigente(tx, actual.animalId);
      await personaVigente(tx, actual.personaId);
    }
    const cambios: Partial<typeof s.$inferInsert> = { estado: d.estado, updatedAt: new Date() };
    if (motivo) cambios.motivoCierre = motivo;
    if (d.estado === "en_revision") cambios.motivoCierre = null;
    if (d.estado === "concretada") cambios.concretadaAt = mediodia(fechaEntrega);

    const [despues] = await tx.update(s).set(cambios).where(eq(s.id, d.id)).returning();
    await auditar(tx, actor.id, "cambiar_estado", "solicitudes_adopcion", d.id, { estado: actual.estado }, { estado: d.estado, motivo });

    if (d.estado === "aprobada") {
      await estadoAnimal(tx, actor, actual.animalId, "reservado", { tipo: "cambio_estado", descripcion: `Reservado para ${sol.persona}` });
      return `Solicitud aprobada. ${sol.animal} queda reservado.`;
    }

    if (d.estado === "concretada") {
      await estadoAnimal(tx, actor, actual.animalId, "adoptado", { tipo: "adopcion", descripcion: "¡Encontró familia!", publico: true, fecha: despues.concretadaAt! });
      await tx
        .update(schema.estancias)
        .set({ hasta: fechaEntrega, motivoSalida: "Adopción", updatedAt: new Date() })
        .where(and(eq(schema.estancias.animalId, actual.animalId), isNull(schema.estancias.hasta)));
      await tx.update(an).set({ hogarActualId: null }).where(eq(an.id, actual.animalId));
      await tx
        .insert(schema.personaRoles)
        .values({ personaId: actual.personaId, rol: "adoptante" })
        .onConflictDoUpdate({ target: [schema.personaRoles.personaId, schema.personaRoles.rol], set: { estado: "activo", updatedAt: new Date() } });
      // Los costos mensuales del animal dejan de correr.
      await tx
        .update(schema.costosPrevistos)
        .set({ estado: "cancelado", hasta: fechaEntrega, updatedAt: new Date() })
        .where(
          and(
            eq(schema.costosPrevistos.animalId, actual.animalId),
            eq(schema.costosPrevistos.recurrencia, "mensual"),
            eq(schema.costosPrevistos.estado, "pendiente"),
          ),
        );
      const [otras] = await tx
        .select({ n: count() })
        .from(s)
        .where(and(eq(s.animalId, actual.animalId), ne(s.id, d.id), inArray(s.estado, [...ADOPCION_ABIERTA])));
      if (otras && otras.n > 0) {
        return `Adopción registrada. Hay ${otras.n} ${otras.n === 1 ? "solicitud abierta" : "solicitudes abiertas"} más para ${sol.animal}: avísales y ciérralas.`;
      }
      return "Adopción registrada. Los seguimientos empiezan a contar desde la entrega.";
    }

    if (d.estado === "rechazada" && actual.estado === "aprobada") {
      const [otraAprobada] = await tx
        .select({ n: count() })
        .from(s)
        .where(and(eq(s.animalId, actual.animalId), ne(s.id, d.id), eq(s.estado, "aprobada")));
      const [animal] = await tx.select({ estado: an.estado }).from(an).where(eq(an.id, actual.animalId));
      if (!otraAprobada?.n && animal?.estado === "reservado") {
        await estadoAnimal(tx, actor, actual.animalId, "en_adopcion", { tipo: "cambio_estado", descripcion: "La reserva se canceló" });
        return `Solicitud rechazada. ${sol.animal} vuelve a ${ESTADO_ANIMAL.en_adopcion.toLowerCase()}.`;
      }
    }

    if (d.estado === "devuelta") {
      // Vuelve a estar a cargo de la fundación: si su ficha estaba archivada, reaparece.
      const [restaurado] = await tx.update(an).set({ archivadoAt: null }).where(and(eq(an.id, actual.animalId), isNotNull(an.archivadoAt))).returning({ id: an.id });
      if (restaurado) await auditar(tx, actor.id, "restaurar", "animales", restaurado.id, null, { archivadoAt: null });
      await estadoAnimal(tx, actor, actual.animalId, "rescatado", { tipo: "devolucion", descripcion: motivo! });
      return `Devolución registrada. Actualiza dónde está ${sol.animal} ahora y sus costos previstos.`;
    }
    return `Estado actualizado a ${ESTADO_ADOPCION[d.estado].toLowerCase()}.`;
  });
}

export const ActualizarSolicitud = z.object({
  id: z.uuid(),
  asignadaA: z.preprocess(vacioANull, z.uuid().nullable().optional()).describe("Usuario del equipo que la lleva; vacío = sin asignar."),
  notasInternas: textoOpcional,
});

export async function actualizarSolicitud(actor: Actor, datos: unknown) {
  exigir(actor, "adopciones:editar");
  const d = validar(ActualizarSolicitud, datos);
  return db().transaction(async (tx) => {
    const [antes] = await tx.select().from(s).where(eq(s.id, d.id));
    if (!antes) throw new ErrorDominio("Solicitud no encontrada.");
    const [despues] = await tx
      .update(s)
      .set({ asignadaA: d.asignadaA ?? null, notasInternas: d.notasInternas ?? null, updatedAt: new Date() })
      .where(eq(s.id, d.id))
      .returning();
    await auditar(tx, actor.id, "update", "solicitudes_adopcion", d.id, antes, despues);
    return despues;
  });
}

export const NuevoSeguimiento = z.object({
  id: z.uuid().describe("Id de la solicitud concretada."),
  fecha: fecha,
  descripcion: z.string().trim().min(1, "Cuenta cómo está."),
  publico: z.boolean().default(false).describe("true = se muestra en la ficha pública de la web."),
});

/** Un seguimiento después de la entrega: queda como evento del animal. */
export async function registrarSeguimiento(actor: Actor, datos: unknown) {
  exigir(actor, "adopciones:editar");
  const d = validar(NuevoSeguimiento, datos);
  const [sol] = await db().select().from(s).where(eq(s.id, d.id));
  if (!sol || sol.estado !== "concretada") throw new ErrorDominio("Solo se registran seguimientos de adopciones concretadas.");
  if (sol.concretadaAt && mediodia(d.fecha) < sol.concretadaAt) throw new ErrorDominio("La fecha es anterior a la entrega.");
  return db().transaction(async (tx) => {
    const [ev] = await tx
      .insert(schema.animalEventos)
      .values({
        animalId: sol.animalId,
        tipo: "seguimiento_adopcion",
        fecha: mediodia(d.fecha),
        descripcion: d.descripcion,
        publico: d.publico,
        datos: { solicitudId: d.id },
        registradoPor: actor.id,
      })
      .returning();
    await auditar(tx, actor.id, "insert", "animal_eventos", ev.id, null, ev);
    return { solicitud: sol, evento: ev };
  });
}
