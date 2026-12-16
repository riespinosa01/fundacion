"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, arrayContains, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { esRol, type Rol } from "@/lib/permisos";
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
