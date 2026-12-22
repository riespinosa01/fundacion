"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conActor, leerForm } from "@/lib/acciones";
import type { Resultado } from "@/lib/sesion";
import * as rifas from "@/lib/dominio/rifas";
import { listaNumeros } from "@/lib/rifas";

function revalidar() {
  revalidatePath("/rifas", "layout");
  revalidatePath("/r/[slug]", "page");
  revalidatePath("/finanzas", "layout");
}

export async function guardarRifa(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.guardarRifa(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  redirect(`/rifas/${r.valor}`);
}

export async function abrirVenta(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.abrirVenta(a, String(form.get("id"))));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Venta abierta." };
}

export async function registrarVenta(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.registrarVenta(a, leerForm(form, ["pagada"])));
  if (!r.ok) return { error: r.error };
  revalidar();

  return { ok: `${r.valor.estado === "pagada" ? "Venta registrada" : "Números apartados"} para ${r.valor.nombre}: ${listaNumeros(r.valor.numeros, r.valor.total)}.` };
}

export async function confirmarPago(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.confirmarPago(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Pago confirmado." };
}

export async function anularVenta(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.anularVenta(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Venta anulada. Los números quedaron libres." };
}

export async function importarVentas(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.importarVentas(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: r.valor };
}

export async function sortear(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.sortear(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: r.valor };
}

export async function guardarEvidencia(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.guardarEvidencia(a, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Enlace guardado." };
}

export async function marcarAvisado(_previo: Resultado, form: FormData): Promise<Resultado> {
  const r = await conActor((a) => rifas.marcarAvisado(a, String(form.get("id"))));
  if (!r.ok) return { error: r.error };
  revalidar();
  return { ok: "Marcado." };
}
