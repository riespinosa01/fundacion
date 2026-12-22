"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull, like, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { autorizar, type Resultado } from "@/lib/sesion";
import { slugificar } from "@/lib/formato";
import { conActor, leerForm } from "@/lib/acciones";
import * as animales from "@/lib/dominio/animales";
import * as salud from "@/lib/dominio/salud";
import * as borrado from "@/lib/dominio/borrado";
import type { ResultadoPlan } from "@/components/borrar";
import { origenPanel } from "@/lib/origen";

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
  const datos = leerForm(form);
  const r = await conActor((actor) => animales.cambiarEstadoAnimal(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidatePath(`/animales/${datos.animalId}`);
  return { ok: r.valor };
}

export async function registrarEvento(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form, ["publico"]);
  const r = await conActor((actor) => animales.registrarEvento(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidatePath(`/animales/${datos.animalId}`);
  return { ok: "Evento registrado." };
}

export async function moverAnimal(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form);
  const r = await conActor((actor) => animales.moverAnimal(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidatePath(`/animales/${datos.animalId}`);
  return { ok: r.valor };
}

/** Mostrar u ocultar en la web. Coordinación o contenido. */
export async function cambiarPublicado(form: FormData) {
  const u = await autorizar("animales:editar");
  const u2 = "error" in u ? await autorizar("contenido:editar") : u;
  if ("error" in u2) return;
  const id = String(form.get("animalId") ?? "");
  const publicado = form.get("publicado") === "true";
  await db().transaction(async (tx) => {
    const [fila] = await tx.update(a).set({ publicado, updatedAt: new Date() }).where(and(eq(a.id, id), isNull(a.archivadoAt))).returning({ id: a.id });
    if (!fila) return;
    await auditar(tx, u2.id, publicado ? "publicar" : "despublicar", "animales", id, null, { publicado });
  });
  revalidatePath(`/animales/${id}`);
  revalidatePath("/animales");
}

// ─── Ficha médica ───

function revalidarSalud(animalId: unknown) {
  revalidatePath(`/animales/${animalId}`);
  revalidatePath(`/animales/${animalId}/medica`);
}

export async function guardarDatosClinicos(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form);
  const r = await conActor((actor) => salud.actualizarDatosClinicos(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidarSalud(datos.animalId);
  return { ok: r.valor };
}

export async function registrarTratamiento(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form);
  const r = await conActor((actor) => salud.registrarTratamiento(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidarSalud(datos.animalId);
  return { ok: "Tratamiento registrado." };
}

export async function terminarTratamiento(form: FormData) {
  const datos = leerForm(form);
  const r = await conActor((actor) => salud.terminarTratamiento(actor, datos));
  if (r.ok) revalidarSalud(r.valor.animalId);
}

export async function registrarPeso(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form);
  const r = await conActor((actor) => salud.registrarPeso(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidarSalud(datos.animalId);
  return { ok: "Peso registrado." };
}

export type ResultadoEnlace = { error?: string; url?: string; expiraAt?: string } | undefined;

export async function crearEnlaceFicha(_previo: ResultadoEnlace, form: FormData): Promise<ResultadoEnlace> {
  const datos = leerForm(form, ["incluyeContactoHogar"]);
  const origen = await origenPanel();
  const r = await conActor((actor) => salud.crearEnlaceFicha(actor, datos, origen));
  if (!r.ok) return { error: r.error };
  revalidarSalud(datos.animalId);
  return { url: r.valor.url, expiraAt: r.valor.expiraAt.toISOString() };
}

export async function revocarEnlaceFicha(form: FormData) {
  const datos = leerForm(form);
  const r = await conActor((actor) => salud.revocarEnlaceFicha(actor, datos));
  if (r.ok) revalidarSalud(r.valor.animalId);
}

// ─── Borrar y restaurar ───

export async function planBorrarAnimal(id: string): Promise<ResultadoPlan> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.planBorrarAnimal(actor, { id }));
  return r.ok ? { plan: r.valor } : { error: r.error };
}

export async function borrarAnimal(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.borrarAnimal(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/animales");
  revalidatePath("/finanzas", "layout");
  revalidatePath("/");
  redirect("/animales");
}

export async function restaurarAnimal(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.restaurarAnimal(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/animales");
  revalidatePath("/finanzas", "layout");
  revalidatePath("/");
  revalidatePath(`/animales/${form.get("id")}`);
  return { ok: "Restaurado." };
}
