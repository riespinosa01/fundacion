import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNull, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { auditar } from "../auditoria";
import { ESTADO_ANIMAL, EVENTOS_CON_REFUERZO, EVENTOS_MANUALES } from "../formato";
import { type Actor, ErrorDominio, exigir, fecha, mediodia, textoOpcional, validar, vacioANull } from "./base";
import { animalVigente, personaVigente } from "./borrado";
import { costosPrevistos, prioridadAnimales } from "./finanzas";

const a = schema.animales;

export const FiltroAnimales = z.object({
  q: z.string().trim().optional().describe("Busca en nombre, color y sector de rescate."),
  estados: z.array(z.enum(schema.estadoAnimal.enumValues)).optional(),
  especie: z.enum(schema.especie.enumValues).optional(),
  publicado: z.boolean().optional(),
  limite: z.number().int().min(1).max(300).default(100),
});

export async function buscarAnimales(actor: Actor, filtros: unknown = {}) {
  exigir(actor, "animales:ver");
  const f = validar(FiltroAnimales, filtros);
  const c: SQL[] = [isNull(a.archivadoAt)];
  if (f.q) c.push(or(ilike(a.nombre, `%${f.q}%`), ilike(a.color, `%${f.q}%`), ilike(a.sectorRescate, `%${f.q}%`))!);
  if (f.estados?.length) c.push(inArray(a.estado, f.estados));
  if (f.especie) c.push(eq(a.especie, f.especie));
  if (f.publicado !== undefined) c.push(eq(a.publicado, f.publicado));
  return db()
    .select({
      id: a.id,
      slug: a.slug,
      nombre: a.nombre,
      especie: a.especie,
      sexo: a.sexo,
      tamano: a.tamano,
      estado: a.estado,
      esterilizado: a.esterilizado,
      publicado: a.publicado,
      fechaRescate: a.fechaRescate,
      hogarActual: { id: schema.personas.id, nombre: schema.personas.nombre },
    })
    .from(a)
    .leftJoin(schema.personas, eq(a.hogarActualId, schema.personas.id))
    .where(and(...c))
    .orderBy(asc(a.nombre))
    .limit(f.limite);
}

/** Todo lo de un animal en una sola llamada: datos, historial, dónde está, solicitudes y, con permiso, su dinero. */
export async function fichaAnimal(actor: Actor, id: string) {
  exigir(actor, "animales:ver");
  const [animal] = await db().select().from(a).where(eq(a.id, id));
  if (!animal) throw new ErrorDominio("Animal no encontrado.");
  const [eventos, estancia, solicitudes] = await Promise.all([
    db()
      .select({ tipo: schema.animalEventos.tipo, fecha: schema.animalEventos.fecha, descripcion: schema.animalEventos.descripcion, publico: schema.animalEventos.publico })
      .from(schema.animalEventos)
      .where(eq(schema.animalEventos.animalId, id))
      .orderBy(desc(schema.animalEventos.fecha))
      .limit(50),
    db()
      .select({ desde: schema.estancias.desde, lugar: schema.estancias.lugar, hogar: { id: schema.personas.id, nombre: schema.personas.nombre } })
      .from(schema.estancias)
      .leftJoin(schema.personas, eq(schema.estancias.hogarId, schema.personas.id))
      .where(and(eq(schema.estancias.animalId, id), isNull(schema.estancias.hasta))),
    actor.permisos.has("adopciones:ver")
      ? db()
          .select({ id: schema.solicitudesAdopcion.id, estado: schema.solicitudesAdopcion.estado, persona: schema.personas.nombre })
          .from(schema.solicitudesAdopcion)
          .innerJoin(schema.personas, eq(schema.solicitudesAdopcion.personaId, schema.personas.id))
          .where(eq(schema.solicitudesAdopcion.animalId, id))
      : Promise.resolve(undefined),
  ]);
  const dinero = actor.permisos.has("dinero:ver")
    ? { resumen: (await prioridadAnimales(actor, { animalId: id }))[0], costosPrevistos: await costosPrevistos(actor, { animalId: id }) }
    : undefined;
  return { ...animal, ubicacion: estancia[0] ?? null, eventos, solicitudes, dinero };
}

export const CambioEstadoAnimal = z.object({
  animalId: z.uuid(),
  estado: z.enum(schema.estadoAnimal.enumValues).describe("Para adoptado conviene concretar la solicitud de adopción: así se cierran estancia y seguimientos."),
  nota: textoOpcional,
});

export async function cambiarEstadoAnimal(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(CambioEstadoAnimal, datos);
  await db().transaction(async (tx) => {
    await animalVigente(tx, d.animalId);
    const [antes] = await tx.select({ estado: a.estado }).from(a).where(eq(a.id, d.animalId));
    if (!antes) throw new ErrorDominio("Animal no encontrado.");
    if (antes.estado === d.estado) throw new ErrorDominio("Ya está en ese estado.");
    await tx.update(a).set({ estado: d.estado, updatedAt: new Date() }).where(eq(a.id, d.animalId));
    await tx.insert(schema.animalEventos).values({
      animalId: d.animalId,
      tipo: d.estado === "fallecido" ? "fallecimiento" : d.estado === "adoptado" ? "adopcion" : "cambio_estado",
      descripcion: d.nota ?? `${ESTADO_ANIMAL[antes.estado]} → ${ESTADO_ANIMAL[d.estado]}`,
      datos: { estadoAnterior: antes.estado, estadoNuevo: d.estado },
      registradoPor: actor.id,
    });
    if (d.estado === "fallecido" || d.estado === "adoptado") {
      await tx
        .update(schema.costosPrevistos)
        .set({ estado: "cancelado", updatedAt: new Date() })
        .where(and(eq(schema.costosPrevistos.animalId, d.animalId), eq(schema.costosPrevistos.recurrencia, "mensual"), eq(schema.costosPrevistos.estado, "pendiente")));
    }
    await auditar(tx, actor.id, "cambiar_estado", "animales", d.animalId, antes, { estado: d.estado });
  });
  return "Estado actualizado.";
}

export const NuevoEvento = z
  .object({
    animalId: z.uuid(),
    tipo: z.enum(EVENTOS_MANUALES),
    fecha: fecha,
    descripcion: z.string().trim().min(1, "Describe qué pasó."),
    publico: z.boolean().default(false).describe("Los eventos médicos suelen ser internos."),
    producto: textoOpcional.describe("Vacunas y desparasitaciones: qué se aplicó (\"Triple felina\", \"Rabia\", \"Bravecto\")."),
    proximaFecha: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Vacunas y desparasitaciones: cuándo toca el refuerzo."),
  })
  .refine((d) => !d.proximaFecha || (EVENTOS_CON_REFUERZO as readonly string[]).includes(d.tipo), {
    message: "Solo las vacunas y desparasitaciones llevan fecha de refuerzo.",
    path: ["proximaFecha"],
  })
  .refine((d) => !d.proximaFecha || d.proximaFecha > d.fecha, { message: "El refuerzo debe ser después de la aplicación.", path: ["proximaFecha"] });

export async function registrarEvento(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(NuevoEvento, datos);
  return db().transaction(async (tx) => {
    await animalVigente(tx, d.animalId);
    const [ev] = await tx
      .insert(schema.animalEventos)
      .values({
        animalId: d.animalId,
        tipo: d.tipo,
        fecha: mediodia(d.fecha),
        descripcion: d.descripcion,
        publico: d.publico,
        producto: d.producto ?? null,
        proximaFecha: d.proximaFecha ?? null,
        registradoPor: actor.id,
      })
      .returning();
    if (d.tipo === "esterilizacion") {
      await tx.update(a).set({ esterilizado: true, updatedAt: new Date() }).where(eq(a.id, d.animalId));
    }
    await auditar(tx, actor.id, "insert", "animal_eventos", ev.id, null, ev);
    return ev;
  });
}

export const Mover = z
  .object({
    animalId: z.uuid(),
    hogarId: z.preprocess(vacioANull, z.uuid().nullable().optional()).describe("Persona con rol hogar_temporal."),
    lugar: textoOpcional.describe("Si no es un hogar: clínica, refugio…"),
    desde: fecha,
  })
  .refine((d) => d.hogarId || d.lugar, { message: "Elige un hogar temporal o escribe el lugar.", path: ["hogarId"] });

/** Cierra la estancia abierta y abre otra. */
export async function moverAnimal(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(Mover, datos);
  const hogarId = d.hogarId ?? null;
  const lugar = hogarId ? null : (d.lugar ?? null);
  await db().transaction(async (tx) => {
    await animalVigente(tx, d.animalId);
    if (hogarId) await personaVigente(tx, hogarId);
    const e = schema.estancias;
    await tx.update(e).set({ hasta: d.desde, motivoSalida: "Cambio de lugar", updatedAt: new Date() }).where(and(eq(e.animalId, d.animalId), isNull(e.hasta)));
    const [estancia] = await tx.insert(e).values({ animalId: d.animalId, hogarId, lugar, desde: d.desde }).returning();
    await tx.update(a).set({ hogarActualId: hogarId, updatedAt: new Date() }).where(eq(a.id, d.animalId));
    let destino = lugar;
    if (hogarId) {
      const [p] = await tx.select({ nombre: schema.personas.nombre }).from(schema.personas).where(eq(schema.personas.id, hogarId));
      destino = p ? `hogar de ${p.nombre}` : "hogar temporal";
    }
    await tx.insert(schema.animalEventos).values({
      animalId: d.animalId,
      tipo: "cambio_hogar",
      fecha: mediodia(d.desde),
      descripcion: `Pasa a ${destino}`,
      datos: { estanciaId: estancia.id, hogarId, lugar },
      registradoPor: actor.id,
    });
    await auditar(tx, actor.id, "mover", "estancias", estancia.id, null, estancia);
  });
  return "Ubicación actualizada.";
}
