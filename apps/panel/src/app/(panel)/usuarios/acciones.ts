"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, arrayContains, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { esRol, type Rol } from "@/lib/permisos";
import { generarClave } from "@/lib/agentes";
import { slugificar } from "@/lib/formato";
import { conActor, leerForm } from "@/lib/acciones";
import * as borrado from "@/lib/dominio/borrado";
import type { ResultadoPlan } from "@/components/borrar";
import { autorizar, normalizarEmail, type Resultado } from "@/lib/sesion";

const us = schema.usuarios;

function rolesDe(form: FormData): Rol[] {
  return form.getAll("roles").map(String).filter(esRol);
}

export async function crearUsuario(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const parsed = z
    .object({
      email: z.email("Revisa el correo."),
      nombre: z.string().trim().min(1, "Pon el nombre."),
    })
    .safeParse({ email: normalizarEmail(String(form.get("email") ?? "")), nombre: form.get("nombre") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const roles = rolesDe(form);
  if (roles.length === 0) return { error: "Elige al menos un rol." };

  const creado = await db().transaction(async (tx) => {
    const [fila] = await tx.insert(us).values({ ...parsed.data, roles }).onConflictDoNothing().returning();
    if (fila) await auditar(tx, u.id, "insert", "usuarios", fila.id, null, fila);
    return fila;
  });
  if (!creado) return { error: "Ese correo ya tiene acceso." };
  revalidatePath("/usuarios");
  redirect("/usuarios");
}

export async function editarUsuario(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const id = String(form.get("id") ?? "");
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!nombre) return { error: "Pon el nombre." };
  const roles = rolesDe(form);
  const activo = form.get("activo") === "on";

  const [objetivo] = await db().select({ tipo: us.tipo, archivadoAt: us.archivadoAt }).from(us).where(eq(us.id, id));
  if (objetivo?.archivadoAt) return { error: "Este agente está archivado. Restáuralo antes de editarlo." };
  if (objetivo?.tipo === "agente" && roles.includes("admin")) {
    return { error: "Un agente de IA no puede tener el rol de administración." };
  }
  if (id === u.id && (!roles.includes("admin") || !activo)) {
    return { error: "No puedes quitarte el rol de administración ni desactivarte. Pídeselo a otra persona admin." };
  }

  const r = await db().transaction(async (tx) => {
    const [antes] = await tx.select().from(us).where(eq(us.id, id));
    if (!antes) return { error: "Usuario no encontrado." };
    const [despues] = await tx.update(us).set({ nombre, roles, activo, updatedAt: new Date() }).where(eq(us.id, id)).returning();

    // Siempre debe quedar al menos un admin activo.
    const [admins] = await tx
      .select({ n: count() })
      .from(us)
      .where(and(eq(us.activo, true), arrayContains(us.roles, ["admin"])));
    if (!admins || admins.n === 0) throw new SinAdmins();

    await auditar(tx, u.id, "update", "usuarios", id, antes, despues);
    return { ok: "Cambios guardados." };
  }).catch((e) => {
    if (e instanceof SinAdmins) return { error: "Tiene que quedar al menos una persona con administración." };
    throw e;
  });
  revalidatePath("/usuarios");
  return r;
}

class SinAdmins extends Error {}

/** Si alguien cambió de correo en Supabase Auth, se suelta la cuenta para que el próximo ingreso la vuelva a ligar. */
export async function desvincularCuenta(form: FormData) {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return;
  const id = String(form.get("id") ?? "");
  await db().transaction(async (tx) => {
    await tx.update(us).set({ authUserId: null, updatedAt: new Date() }).where(and(eq(us.id, id), ne(us.id, u.id)));
    await auditar(tx, u.id, "desvincular", "usuarios", id);
  });
  revalidatePath(`/usuarios/${id}`);
}

// ─── Agentes de IA ──────────────────────────────────────────────────────────

/** Crea la clave, guarda solo su hash y devuelve el texto para mostrar una vez. */
async function emitirClave(usuarioId: string, creadaPor: string, nombre: string) {
  const { clave, prefijo, hash } = generarClave();
  await db().transaction(async (tx) => {
    const [fila] = await tx.insert(schema.clavesApi).values({ usuarioId, nombre, prefijo, hashSha256: hash, creadaPor }).returning();
    await auditar(tx, creadaPor, "emitir_clave", "usuarios", usuarioId, null, { claveId: fila.id, nombre, prefijo });
  });
  return clave;
}

/** Un agente es un usuario de tipo "agente": entra solo por MCP, con sus roles. Nunca admin. */
export async function crearAgente(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!nombre) return { error: "Ponle un nombre (p. ej. Agente de seguimientos)." };
  const roles = rolesDe(form).filter((r) => r !== "admin");
  if (roles.length === 0) return { error: "Elige al menos un rol (no puede ser administración)." };
  const email = `agente-${slugificar(nombre) || "ia"}-${crypto.randomUUID().slice(0, 8)}@agentes.invalid`;
  const agente = await db().transaction(async (tx) => {
    const [fila] = await tx.insert(us).values({ email, nombre, roles, tipo: "agente" }).returning();
    await auditar(tx, u.id, "insert", "usuarios", fila.id, null, fila);
    return fila;
  });
  const clave = await emitirClave(agente.id, u.id, "Clave inicial");
  revalidatePath("/usuarios");
  return { ok: `Agente creado. Copia su clave ahora, no se vuelve a mostrar: ${clave}` };
}

export async function nuevaClave(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const id = String(form.get("id") ?? "");
  const nombre = String(form.get("nombre") ?? "").trim() || "Clave";
  const [agente] = await db().select().from(us).where(eq(us.id, id));
  if (!agente || agente.tipo !== "agente") return { error: "Solo los agentes usan claves." };
  if (agente.archivadoAt) return { error: "Este agente está archivado. Restáuralo antes de darle una clave." };
  const clave = await emitirClave(id, u.id, nombre);
  revalidatePath(`/usuarios/${id}`);
  return { ok: `Copia la clave ahora, no se vuelve a mostrar: ${clave}` };
}

export async function revocarClave(form: FormData) {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return;
  const claveId = String(form.get("claveId") ?? "");
  await db().transaction(async (tx) => {
    const [c] = await tx
      .update(schema.clavesApi)
      .set({ revocadaAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.clavesApi.id, claveId))
      .returning();
    if (c) {
      await auditar(tx, u.id, "revocar_clave", "usuarios", c.usuarioId, null, { claveId, prefijo: c.prefijo });
      revalidatePath(`/usuarios/${c.usuarioId}`);
    }
  });
}

// ─── Borrar y restaurar ───

export async function planBorrarAgente(id: string): Promise<ResultadoPlan> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.planBorrarAgente(actor, { id }));
  return r.ok ? { plan: r.valor } : { error: r.error };
}

export async function borrarAgente(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.borrarAgente(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/usuarios");
  redirect("/usuarios");
}

export async function restaurarAgente(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("usuarios:administrar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.restaurarAgente(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/usuarios");
  revalidatePath(`/usuarios/${form.get("id")}`);
  return { ok: "Restaurado." };
}
