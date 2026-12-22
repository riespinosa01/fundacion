"use server";

import { revalidatePath } from "next/cache";
import { conActor, leerForm } from "@/lib/acciones";
import type { Actor } from "@/lib/dominio/base";
import type { Resultado } from "@/lib/sesion";
import * as contenido from "@/lib/dominio/contenido";

async function correr(fn: (a: Actor) => Promise<unknown>, ok: string): Promise<Resultado> {
  const r = await conActor(fn);
  if (!r.ok) return { error: r.error };
  // Desde la raíz: también cambian el número del menú y el inicio.
  revalidatePath("/", "layout");
  return { ok };
}

export async function responderGuion(_previo: Resultado, form: FormData): Promise<Resultado> {
  return correr((a) => contenido.responderGuion(a, leerForm(form)), "Guardado. El bot lo incorporará al guion.");
}

export async function cambiarEstadoGuion(_previo: Resultado, form: FormData): Promise<Resultado> {
  return correr((a) => contenido.cambiarEstadoGuion(a, leerForm(form)), "Listo.");
}

export async function registrarResultado(_previo: Resultado, form: FormData): Promise<Resultado> {
  return correr((a) => contenido.registrarResultado(a, leerForm(form, ["guardarReferencia"])), "Guardado.");
}

export async function registrarAprendizaje(_previo: Resultado, form: FormData): Promise<Resultado> {
  return correr((a) => contenido.registrarAprendizaje(a, leerForm(form)), "Guardado. Se tendrá en cuenta en los próximos guiones.");
}

export async function archivarAprendizaje(form: FormData) {
  await correr((a) => contenido.archivarAprendizaje(a, form.get("id")), "");
}
