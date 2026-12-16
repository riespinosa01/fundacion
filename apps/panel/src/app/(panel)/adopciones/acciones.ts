"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, isNull, ne, count } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { autorizar, type Resultado } from "@/lib/sesion";
import { ADOPCION_ABIERTA, ESTADO_ADOPCION, ESTADO_ANIMAL, SIGUIENTES_ADOPCION, normalizarWhatsapp } from "@/lib/formato";

const s = schema.solicitudesAdopcion;
const an = schema.animales;
type EstadoAnimal = (typeof an.estado.enumValues)[number];

const vacioANull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const mediodia = (fecha: string) => new Date(`${fecha}T12:00:00-05:00`);

function revalidar(solicitudId: string, animalId: string, personaId: string) {
  revalidatePath("/adopciones");
  revalidatePath(`/adopciones/${solicitudId}`);
  revalidatePath(`/animales/${animalId}`);
  revalidatePath(`/personas/${personaId}`);
  revalidatePath("/");
}

/** Cambia el estado del animal y deja el evento, solo si de verdad cambia. */
async function estadoAnimal(
  tx: DbOTx,
  usuarioId: string,
  animalId: string,
  nuevo: EstadoAnimal,
  evento: { tipo: (typeof schema.tipoEventoAnimal.enumValues)[number]; descripcion: string; publico?: boolean; fecha?: Date },
) {
  const [antes] = await tx.select({ estado: an.estado }).from(an).where(eq(an.id, animalId));
  if (!antes) return;
  if (antes.estado !== nuevo) {
    await tx.update(an).set({ estado: nuevo, updatedAt: new Date() }).where(eq(an.id, animalId));
    await auditar(tx, usuarioId, "cambiar_estado", "animales", animalId, antes, { estado: nuevo });
  }
  await tx.insert(schema.animalEventos).values({
    animalId,
    tipo: evento.tipo,
    fecha: evento.fecha ?? new Date(),
    descripcion: evento.descripcion,
    datos: { estadoAnterior: antes.estado, estadoNuevo: nuevo },
    publico: evento.publico ?? false,
    registradoPor: usuarioId,
  });
}

/** Registrar a mano una solicitud que llegó por WhatsApp, en persona o por redes. */
export async function crearSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("adopciones:editar");
  if ("error" in u) return u;
  const parsed = z
    .object({
      animalId: z.uuid({ error: "Elige el animal." }),
      personaId: z.preprocess(vacioANull, z.uuid().nullable()),
      nombre: z.preprocess(vacioANull, z.string().trim().nullable()),
      whatsapp: z.preprocess(vacioANull, z.string().trim().nullable()),
      notasInternas: z.preprocess(vacioANull, z.string().trim().nullable()),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const d = parsed.data;
  if (!d.personaId && !d.nombre) return { error: "Elige a la persona o escribe el nombre de alguien nuevo." };

  let whatsapp: string | null = null;
  if (!d.personaId && d.whatsapp) {
    if (!u.permisos.has("personas:contacto")) return { error: "No tienes permiso para registrar datos de contacto." };
    whatsapp = normalizarWhatsapp(d.whatsapp);
    if (!whatsapp) return { error: "El WhatsApp no parece válido. Usa 09… o el número con código de país (+…)." };
    const [otra] = await db().select({ nombre: schema.personas.nombre }).from(schema.personas).where(eq(schema.personas.whatsapp, whatsapp));
    if (otra) return { error: `Ese WhatsApp ya es de ${otra.nombre}: elígela en la lista.` };
  }

  const id = await db().transaction(async (tx) => {
    let personaId = d.personaId;
    if (!personaId) {
      const [p] = await tx.insert(schema.personas).values({ nombre: d.nombre!, whatsapp, origen: "panel" }).returning();
      personaId = p.id;
      await auditar(tx, u.id, "insert", "personas", p.id, null, p);
    }
    await tx
      .insert(schema.personaRoles)
      .values({ personaId, rol: "adoptante" })
      .onConflictDoUpdate({ target: [schema.personaRoles.personaId, schema.personaRoles.rol], set: { estado: "activo", updatedAt: new Date() } });
    const [fila] = await tx
      .insert(s)
      .values({ animalId: d.animalId, personaId, notasInternas: d.notasInternas, asignadaA: u.id, respuestas: { origen: "panel" } })
      .returning();
    await auditar(tx, u.id, "insert", "solicitudes_adopcion", fila.id, null, fila);
    return fila.id;
  });
  revalidatePath("/adopciones");
  redirect(`/adopciones/${id}`);
}

/**
 * Avanza la solicitud. Efectos sobre el animal:
 * - aprobada → reservado;
 * - concretada → adoptado, cierra su estancia y la persona queda como adoptante;
 * - rechazada desde aprobada → vuelve a en adopción si no hay otra aprobada;
 * - devuelta → rescatado (a cargo de la fundación otra vez).
 */
export async function cambiarEstadoSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("adopciones:editar");
  if ("error" in u) return u;
  const id = String(form.get("id") ?? "");
  const nuevo = z.enum(schema.estadoAdopcion.enumValues).safeParse(form.get("estado"));
  if (!nuevo.success) return { error: "Elige el nuevo estado." };
  const motivo = String(form.get("motivo") ?? "").trim() || null;
  const fechaEntrega = z.iso.date().catch(new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" })).parse(form.get("fecha"));

  const [sol] = await db()
    .select({ s, persona: schema.personas.nombre, animal: an.nombre })
    .from(s)
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .innerJoin(an, eq(s.animalId, an.id))
    .where(eq(s.id, id));
  if (!sol) return { error: "Solicitud no encontrada." };
  const actual = sol.s;
  if (!SIGUIENTES_ADOPCION[actual.estado]?.includes(nuevo.data)) {
    return { error: `Una solicitud ${ESTADO_ADOPCION[actual.estado].toLowerCase()} no puede pasar a ${ESTADO_ADOPCION[nuevo.data].toLowerCase()}.` };
  }
  if ((nuevo.data === "rechazada" || nuevo.data === "devuelta") && !motivo) {
    return { error: "Escribe el motivo: queda en la ficha para la próxima vez." };
  }

  const aviso = await db().transaction(async (tx) => {
    const cambios: Partial<typeof s.$inferInsert> = { estado: nuevo.data, updatedAt: new Date() };
    if (motivo) cambios.motivoCierre = motivo;
    if (nuevo.data === "en_revision") cambios.motivoCierre = null; // reabierta
    if (nuevo.data === "concretada") cambios.concretadaAt = mediodia(fechaEntrega);

    const [despues] = await tx.update(s).set(cambios).where(eq(s.id, id)).returning();
    await auditar(tx, u.id, "cambiar_estado", "solicitudes_adopcion", id, { estado: actual.estado }, { estado: nuevo.data, motivo });

    if (nuevo.data === "aprobada") {
      await estadoAnimal(tx, u.id, actual.animalId, "reservado", { tipo: "cambio_estado", descripcion: `Reservado para ${sol.persona}` });
    }

    if (nuevo.data === "concretada") {
      const fecha = despues.concretadaAt!;
      await estadoAnimal(tx, u.id, actual.animalId, "adoptado", {
        tipo: "adopcion",
        descripcion: "¡Encontró familia!",
        publico: true,
        fecha,
      });
      await tx
        .update(schema.estancias)
        .set({ hasta: fechaEntrega, motivoSalida: "Adopción", updatedAt: new Date() })
        .where(and(eq(schema.estancias.animalId, actual.animalId), isNull(schema.estancias.hasta)));
      await tx.update(an).set({ hogarActualId: null }).where(eq(an.id, actual.animalId));
      await tx
        .insert(schema.personaRoles)
        .values({ personaId: actual.personaId, rol: "adoptante" })
        .onConflictDoUpdate({ target: [schema.personaRoles.personaId, schema.personaRoles.rol], set: { estado: "activo", updatedAt: new Date() } });

      const [otras] = await tx
        .select({ n: count() })
        .from(s)
        .where(and(eq(s.animalId, actual.animalId), ne(s.id, id), inArray(s.estado, [...ADOPCION_ABIERTA])));
      if (otras && otras.n > 0) {
        return `Adopción registrada. Hay ${otras.n} ${otras.n === 1 ? "solicitud abierta" : "solicitudes abiertas"} más para ${sol.animal}: avísales y ciérralas.`;
      }
      return "Adopción registrada. Los seguimientos empiezan a contar desde hoy.";
    }

    if (nuevo.data === "rechazada" && actual.estado === "aprobada") {
      const [otraAprobada] = await tx
        .select({ n: count() })
        .from(s)
        .where(and(eq(s.animalId, actual.animalId), ne(s.id, id), eq(s.estado, "aprobada")));
      const [animal] = await tx.select({ estado: an.estado }).from(an).where(eq(an.id, actual.animalId));
      if (!otraAprobada?.n && animal?.estado === "reservado") {
        await estadoAnimal(tx, u.id, actual.animalId, "en_adopcion", { tipo: "cambio_estado", descripcion: "La reserva se canceló" });
        return `Solicitud rechazada. ${sol.animal} vuelve a ${ESTADO_ANIMAL.en_adopcion.toLowerCase()}.`;
      }
    }

    if (nuevo.data === "devuelta") {
      await estadoAnimal(tx, u.id, actual.animalId, "rescatado", { tipo: "devolucion", descripcion: motivo! });
      return `Devolución registrada. Actualiza en la ficha de ${sol.animal} dónde está ahora.`;
    }
    return "Estado actualizado.";
  });

  revalidar(id, actual.animalId, actual.personaId);
  return { ok: aviso };
}

export async function guardarSeguimientoSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("adopciones:editar");
  if ("error" in u) return u;
  const id = String(form.get("id") ?? "");
  const asignadaA = String(form.get("asignadaA") ?? "") || null;
  const notasInternas = String(form.get("notasInternas") ?? "").trim() || null;

  const r = await db().transaction(async (tx) => {
    const [antes] = await tx.select().from(s).where(eq(s.id, id));
    if (!antes) return null;
    const [despues] = await tx.update(s).set({ asignadaA, notasInternas, updatedAt: new Date() }).where(eq(s.id, id)).returning();
    await auditar(tx, u.id, "update", "solicitudes_adopcion", id, antes, despues);
    return antes;
  });
  if (!r) return { error: "Solicitud no encontrada." };
  revalidar(id, r.animalId, r.personaId);
  return { ok: "Guardado." };
}

/** Un seguimiento después de la entrega: queda como evento del animal. */
export async function registrarSeguimiento(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("adopciones:editar");
  if ("error" in u) return u;
  const parsed = z
    .object({
      id: z.uuid(),
      fecha: z.iso.date({ error: "Pon la fecha." }),
      descripcion: z.string().trim().min(1, "Cuenta cómo está."),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  const { id, fecha, descripcion } = parsed.data;
  const publico = form.get("publico") === "on";

  const [sol] = await db().select().from(s).where(eq(s.id, id));
  if (!sol || sol.estado !== "concretada") return { error: "Solo se registran seguimientos de adopciones concretadas." };
  if (sol.concretadaAt && mediodia(fecha) < sol.concretadaAt) return { error: "La fecha es anterior a la entrega." };

  await db().transaction(async (tx) => {
    const [ev] = await tx
      .insert(schema.animalEventos)
      .values({
        animalId: sol.animalId,
        tipo: "seguimiento_adopcion",
        fecha: mediodia(fecha),
        descripcion,
        publico,
        datos: { solicitudId: id },
        registradoPor: u.id,
      })
      .returning();
    await auditar(tx, u.id, "insert", "animal_eventos", ev.id, null, ev);
  });
  revalidar(id, sol.animalId, sol.personaId);
  return { ok: "Seguimiento registrado." };
}
