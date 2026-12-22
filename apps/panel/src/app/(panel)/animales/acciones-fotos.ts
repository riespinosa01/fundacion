"use server";

import { revalidatePath } from "next/cache";
import { autorizar, type Resultado } from "@/lib/sesion";
import { conActor, leerForm } from "@/lib/acciones";
import type { Actor } from "@/lib/dominio/base";
import * as fotos from "@/lib/dominio/fotos";

/** Coordinación o Contenido, igual que publicar en la web. */
async function conFotos(operacion: (actor: Actor) => Promise<void>, ok: string): Promise<Resultado> {
  const u = await autorizar("animales:editar");
  const u2 = "error" in u ? await autorizar("contenido:editar") : u;
  if ("error" in u2) return u2;
  try {
    const r = await conActor(operacion);
    if (!r.ok) return { error: r.error };
  } catch (e) {
    console.error("[fotos]", e);
    return { error: "No se pudo guardar el cambio. Inténtalo otra vez." };
  }
  revalidatePath("/animales/[id]", "page");
  return { ok };
}

/** Una foto por llamada, para no pasar el límite de tamaño de petición de Vercel. */
export async function subirFoto(form: FormData): Promise<Resultado> {
  return conFotos((actor) => fotos.subirFoto(actor, leerForm(form)), "Foto subida.");
}

export async function moverFoto(id: string, a: "portada" | "antes" | "despues"): Promise<Resultado> {
  return conFotos((actor) => fotos.moverFoto(actor, { id, a }), "Orden guardado.");
}

export async function describirFoto(_previo: Resultado, form: FormData): Promise<Resultado> {
  return conFotos((actor) => fotos.describirFoto(actor, leerForm(form)), "Descripción guardada.");
}

export async function borrarFoto(id: string): Promise<Resultado> {
  return conFotos((actor) => fotos.borrarFoto(actor, { id }), "Foto borrada.");
}
