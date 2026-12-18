"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { COOKIE_DEV, emailsAdminInicial, normalizarEmail, type Resultado } from "@/lib/sesion";
import { modoDev, supabaseConfigurado, supabaseServidor } from "@/lib/supabase";

const Email = z.email();

async function origen(): Promise<string> {
  if (process.env.PANEL_URL) return process.env.PANEL_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

async function tieneAcceso(email: string): Promise<boolean> {
  if (emailsAdminInicial().includes(email)) return true;
  const [fila] = await db()
    .select({ id: schema.usuarios.id })
    .from(schema.usuarios)
    .where(and(eq(schema.usuarios.email, email), eq(schema.usuarios.activo, true), eq(schema.usuarios.tipo, "humano")))
    .limit(1);
  return Boolean(fila);
}

/**
 * Paso 1: manda el correo con enlace y código. Solo a correos dados de alta,
 * pero la respuesta es la misma para todos (no revela quién tiene acceso).
 */
export async function enviarCodigo(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!supabaseConfigurado()) return { error: "El inicio de sesión no está configurado." };
  const parsed = Email.safeParse(normalizarEmail(String(form.get("email") ?? "")));
  if (!parsed.success) return { error: "Revisa el correo." };
  const email = parsed.data;

  if (await tieneAcceso(email)) {
    const supabase = await supabaseServidor();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${await origen()}/auth/confirmar`, shouldCreateUser: true },
    });
    if (error) {
      console.error("[login] signInWithOtp", error.message);
      if (error.status === 429) return { error: "Pediste muchos códigos seguidos. Espera un minuto." };
      return { error: "No pudimos enviar el correo. Intenta de nuevo en un momento." };
    }
  }
  return { ok: "Si tu correo tiene acceso al panel, te llegó un enlace y un código de 6 dígitos." };
}

/** Paso 2 (alternativa al enlace): el código del correo, útil si el correo se abre en otro dispositivo. */
export async function verificarCodigo(_previo: Resultado, form: FormData): Promise<Resultado> {
  if (!supabaseConfigurado()) return { error: "El inicio de sesión no está configurado." };
  const email = normalizarEmail(String(form.get("email") ?? ""));
  const token = String(form.get("codigo") ?? "").replace(/\D/g, "");
  if (!Email.safeParse(email).success || token.length < 6) return { error: "Escribe el código completo." };

  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { error: "El código no es válido o ya venció. Pide otro." };
  redirect("/");
}

/** Solo en desarrollo sin Supabase: entrar como un usuario de la base local. */
export async function entrarDev(form: FormData) {
  if (!modoDev()) return;
  const id = String(form.get("usuarioId") ?? "");
  (await cookies()).set(COOKIE_DEV, id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/");
}

export async function salir() {
  if (supabaseConfigurado()) {
    const supabase = await supabaseServidor();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(COOKIE_DEV);
  redirect("/login");
}
