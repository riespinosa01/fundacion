"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conActor, leerForm } from "@/lib/acciones";
import type { Resultado } from "@/lib/sesion";
import * as adopciones from "@/lib/dominio/adopciones";

function revalidar(solicitudId?: string, animalId?: string, personaId?: string) {
  revalidatePath("/adopciones");
  if (solicitudId) revalidatePath(`/adopciones/${solicitudId}`);
  if (animalId) revalidatePath(`/animales/${animalId}`);
  if (personaId) revalidatePath(`/personas/${personaId}`);
  revalidatePath("/");
}

export async function crearSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => adopciones.crearSolicitud(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  redirect(`/adopciones/${r.valor.id}`);
}

export async function cambiarEstadoSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const datos = leerForm(form);
  const r = await conActor((a) => adopciones.cambiarEstadoSolicitud(a, { ...datos, fechaEntrega: datos.fecha }));
  if (!r.ok) return { error: r.error };
  const id = String(datos.id);
  revalidatePath("/adopciones", "layout");
  revalidatePath("/animales", "layout");
  revalidatePath("/finanzas");
  revalidar(id);
  return { ok: r.valor };
}

export async function guardarSeguimientoSolicitud(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => adopciones.actualizarSolicitud(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.id, r.valor.animalId, r.valor.personaId);
  return { ok: "Guardado." };
}

export async function registrarSeguimiento(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => adopciones.registrarSeguimiento(a, leerForm(form, ["publico"])));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.solicitud.id, r.valor.solicitud.animalId, r.valor.solicitud.personaId);
  return { ok: "Seguimiento registrado." };
}
