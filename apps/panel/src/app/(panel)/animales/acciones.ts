"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull, like, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { autorizar, type Resultado } from "@/lib/sesion";
import { EVENTOS_MANUALES, ESTADO_ANIMAL, slugificar } from "@/lib/formato";

const a = schema.animales;
const vacioANull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const opcional = z.preprocess(vacioANull, z.string().trim().nullable());
const fechaOpcional = z.preprocess(vacioANull, z.iso.date().nullable());

const DatosAnimal = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio."),
  especie: z.enum(schema.especie.enumValues),
  sexo: z.enum(schema.sexo.enumValues),
  tamano: z.preprocess(vacioANull, z.enum(schema.tamano.enumValues).nullable()),
  fechaNacimientoEstimada: fechaOpcional,
  color: opcional,
  historia: opcional,
  personalidad: opcional,
  fechaRescate: fechaOpcional,
  sectorRescate: opcional,
  microchip: opcional,
  necesidadesEspeciales: opcional,
});

function leer(form: FormData) {
  return Object.fromEntries([...form.keys()].map((k) => [k, form.get(k)]));
}

function primerError(e: z.ZodError) {
  return e.issues[0]?.message ?? "Revisa los datos.";
}

async function slugLibre(tx: DbOTx, nombre: string): Promise<string> {
  const base = slugificar(nombre) || "animal";
  const usados = new Set(
    (await tx.select({ slug: a.slug }).from(a).where(or(eq(a.slug, base), like(a.slug, `${base}-%`)))).map((f) => f.slug),
  );
  if (!usados.has(base)) return base;
  let n = 2;
  while (usados.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

export async function guardarAnimal(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const parsed = DatosAnimal.safeParse(leer(form));
  if (!parsed.success) return { error: primerError(parsed.error) };
  const datos = { ...parsed.data, esterilizado: form.get("esterilizado") === "on" };
  const id = String(form.get("id") ?? "");

  if (id) {
    await db().transaction(async (tx) => {
      const [antes] = await tx.select().from(a).where(eq(a.id, id));
      if (!antes) throw new Error("Animal no encontrado");
      const [despues] = await tx.update(a).set({ ...datos, updatedAt: new Date() }).where(eq(a.id, id)).returning();
      await auditar(tx, u.id, "update", "animales", id, antes, despues);
    });
    revalidatePath(`/animales/${id}`);
    redirect(`/animales/${id}`);
  }

  const estado = z.enum(schema.estadoAnimal.enumValues).catch("rescatado").parse(form.get("estado"));
  const nuevoId = await db().transaction(async (tx) => {
    const [fila] = await tx
      .insert(a)
      .values({ ...datos, estado, slug: await slugLibre(tx, datos.nombre) })
      .returning();
    if (datos.fechaRescate) {
      await tx.insert(schema.animalEventos).values({
        animalId: fila.id,
        tipo: "rescate",
        fecha: new Date(`${datos.fechaRescate}T12:00:00-05:00`),
        descripcion: datos.sectorRescate ? `Rescatado en ${datos.sectorRescate}` : null,
        registradoPor: u.id,
      });
    }
    await auditar(tx, u.id, "insert", "animales", fila.id, null, fila);
    return fila.id;
  });
  revalidatePath("/animales");
  redirect(`/animales/${nuevoId}`);
}

export async function cambiarEstado(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const id = String(form.get("animalId") ?? "");
  const estado = z.enum(schema.estadoAnimal.enumValues).safeParse(form.get("estado"));
  if (!estado.success) return { error: "Elige un estado." };
  const nota = String(form.get("nota") ?? "").trim() || null;

  const r = await db().transaction(async (tx) => {
    const [antes] = await tx.select({ estado: a.estado }).from(a).where(eq(a.id, id));
    if (!antes) return { error: "Animal no encontrado." };
    if (antes.estado === estado.data) return { error: "Ya está en ese estado." };
    await tx.update(a).set({ estado: estado.data, updatedAt: new Date() }).where(eq(a.id, id));
    await tx.insert(schema.animalEventos).values({
      animalId: id,
      tipo: estado.data === "fallecido" ? "fallecimiento" : estado.data === "adoptado" ? "adopcion" : "cambio_estado",
      descripcion: nota ?? `${ESTADO_ANIMAL[antes.estado]} → ${ESTADO_ANIMAL[estado.data]}`,
      datos: { estadoAnterior: antes.estado, estadoNuevo: estado.data },
      registradoPor: u.id,
    });
    await auditar(tx, u.id, "cambiar_estado", "animales", id, antes, { estado: estado.data });
    return { ok: "Estado actualizado." };
  });
  revalidatePath(`/animales/${id}`);
  return r;
}

export async function registrarEvento(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const parsed = z
    .object({
      animalId: z.uuid(),
      tipo: z.enum(EVENTOS_MANUALES),
      fecha: z.iso.date({ error: "Pon la fecha." }),
      descripcion: z.string().trim().min(1, "Describe qué pasó."),
    })
    .safeParse(leer(form));
  if (!parsed.success) return { error: primerError(parsed.error) };
  const { animalId, tipo, fecha, descripcion } = parsed.data;
  const publico = form.get("publico") === "on";

  await db().transaction(async (tx) => {
    const [ev] = await tx
      .insert(schema.animalEventos)
      .values({ animalId, tipo, fecha: new Date(`${fecha}T12:00:00-05:00`), descripcion, publico, registradoPor: u.id })
      .returning();
    if (tipo === "esterilizacion") {
      await tx.update(a).set({ esterilizado: true, updatedAt: new Date() }).where(eq(a.id, animalId));
    }
    await auditar(tx, u.id, "insert", "animal_eventos", ev.id, null, ev);
  });
  revalidatePath(`/animales/${animalId}`);
  return { ok: "Evento registrado." };
}

/** Cierra la estancia abierta y abre otra: en un hogar temporal o en otro lugar (clínica, refugio). */
export async function moverAnimal(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const parsed = z
    .object({
      animalId: z.uuid(),
      hogarId: z.preprocess(vacioANull, z.uuid().nullable()),
      lugar: opcional,
      desde: z.iso.date({ error: "Pon la fecha." }),
    })
    .safeParse(leer(form));
  if (!parsed.success) return { error: primerError(parsed.error) };
  const { animalId, hogarId, lugar, desde } = parsed.data;
  if (!hogarId && !lugar) return { error: "Elige un hogar temporal o escribe el lugar." };

  await db().transaction(async (tx) => {
    const e = schema.estancias;
    await tx
      .update(e)
      .set({ hasta: desde, motivoSalida: "Cambio de lugar", updatedAt: new Date() })
      .where(and(eq(e.animalId, animalId), isNull(e.hasta)));
    const [estancia] = await tx.insert(e).values({ animalId, hogarId, lugar: hogarId ? null : lugar, desde }).returning();
    await tx.update(a).set({ hogarActualId: hogarId, updatedAt: new Date() }).where(eq(a.id, animalId));

    let destino = lugar;
    if (hogarId) {
      const [p] = await tx.select({ nombre: schema.personas.nombre }).from(schema.personas).where(eq(schema.personas.id, hogarId));
      destino = p ? `hogar de ${p.nombre}` : "hogar temporal";
    }
    await tx.insert(schema.animalEventos).values({
      animalId,
      tipo: "cambio_hogar",
      fecha: new Date(`${desde}T12:00:00-05:00`),
      descripcion: `Pasa a ${destino}`,
      datos: { estanciaId: estancia.id, hogarId, lugar },
      publico: false,
      registradoPor: u.id,
    });
    await auditar(tx, u.id, "mover", "estancias", estancia.id, null, estancia);
  });
  revalidatePath(`/animales/${animalId}`);
  return { ok: "Ubicación actualizada." };
}

/** Mostrar u ocultar en la web. Coordinación o contenido. */
export async function cambiarPublicado(form: FormData) {
  const u = await autorizar("animales:editar");
  const u2 = "error" in u ? await autorizar("contenido:editar") : u;
  if ("error" in u2) return;
  const id = String(form.get("animalId") ?? "");
  const publicado = form.get("publicado") === "true";
  await db().transaction(async (tx) => {
    await tx.update(a).set({ publicado, updatedAt: new Date() }).where(eq(a.id, id));
    await auditar(tx, u2.id, publicado ? "publicar" : "despublicar", "animales", id, null, { publicado });
  });
  revalidatePath(`/animales/${id}`);
  revalidatePath("/animales");
}
