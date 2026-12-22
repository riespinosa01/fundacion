"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { autorizar, type Resultado } from "@/lib/sesion";
import { conActor, leerForm } from "@/lib/acciones";
import * as borrado from "@/lib/dominio/borrado";
import * as personas from "@/lib/dominio/personas";
import type { ResultadoPlan } from "@/components/borrar";

export async function guardarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const datos = { ...leerForm(form, ["consentimientoWhatsapp", "consentimientoEmail"]), roles: form.getAll("roles") };
  const r = await conActor((actor) => personas.guardarPersona(actor, datos));
  if (!r.ok) return { error: r.error };
  revalidatePath("/personas");
  revalidatePath(`/personas/${r.valor}`);
  redirect(`/personas/${r.valor}`);
}

// ─── Borrar y restaurar ───

export async function planBorrarPersona(id: string): Promise<ResultadoPlan> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.planBorrarPersona(actor, { id }));
  return r.ok ? { plan: r.valor } : { error: r.error };
}

export async function borrarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.borrarPersona(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/personas");
  redirect("/personas");
}

export async function restaurarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.restaurarPersona(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/personas");
  revalidatePath(`/personas/${form.get("id")}`);
  return { ok: "Restaurado." };
}
