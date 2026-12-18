"use server";

import { revalidatePath } from "next/cache";
import { conActor, leerForm } from "@/lib/acciones";
import type { Resultado } from "@/lib/sesion";
import * as finanzas from "@/lib/dominio/finanzas";

function revalidar(animalId?: string | null) {
  revalidatePath("/finanzas", "layout");
  revalidatePath("/");
  if (animalId) revalidatePath(`/animales/${animalId}`);
}

export async function registrarGasto(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.registrarGasto(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.animalId);
  return { ok: "Gasto registrado." };
}

export async function registrarIngreso(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.registrarIngreso(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.animalId);
  return { ok: "Ingreso registrado." };
}

export async function crearCostoPrevisto(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.crearCostoPrevisto(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.animalId);
  return { ok: "Costo previsto agregado." };
}

export async function cerrarCostoPrevisto(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.cerrarCostoPrevisto(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar(r.valor.animalId);
  return { ok: r.valor.estado === "cubierto" ? "Marcado como cubierto." : "Cancelado." };
}

export async function crearMeta(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.crearMeta(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Meta creada." };
}

export async function archivarMeta(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => finanzas.archivarMeta(a, String(form.get("id") ?? "")));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Meta archivada." };
}
