import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "./db";
import { permisosDe, type Permiso, type Rol } from "./permisos";
import { modoDev, supabaseConfigurado, supabaseServidor } from "./supabase";

/** Cookie del modo desarrollo (id del usuario). Solo se lee si modoDev(). */
export const COOKIE_DEV = "panel_dev_usuario";

export type UsuarioActual = {
  id: string;
  email: string;
  nombre: string;
  roles: Rol[];
  permisos: Set<Permiso>;
};

type Estado = { estado: "sin_sesion" } | { estado: "sin_acceso"; email: string } | { estado: "ok"; usuario: UsuarioActual };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UNA_HORA = 60 * 60 * 1000;

export const normalizarEmail = (email: string) => email.trim().toLowerCase();

/** Correos que entran como admin la primera vez aunque no estén en `usuarios` (arranque). */
export function emailsAdminInicial(): string[] {
  return (process.env.PANEL_ADMIN_EMAILS ?? "").split(",").map(normalizarEmail).filter(Boolean);
}

type FilaUsuario = typeof schema.usuarios.$inferSelect;

function armar(fila: FilaUsuario): UsuarioActual {
  return {
    id: fila.id,
    email: fila.email,
    nombre: fila.nombre,
    roles: fila.roles as Rol[],
    permisos: permisosDe(fila.roles),
  };
}

async function marcarAcceso(fila: FilaUsuario) {
  if (fila.ultimoAccesoAt && Date.now() - fila.ultimoAccesoAt.getTime() < UNA_HORA) return;
  await db().update(schema.usuarios).set({ ultimoAccesoAt: new Date() }).where(eq(schema.usuarios.id, fila.id));
}

/**
 * De una cuenta de Supabase Auth al usuario del panel:
 * 1. ya ligado por auth_user_id;
 * 2. dado de alta por correo y aún sin ligar → se liga ahora;
 * 3. correo en PANEL_ADMIN_EMAILS sin fila → se crea como admin.
 */
async function resolverUsuario(authUserId: string, emailAuth: string): Promise<FilaUsuario | null> {
  const email = normalizarEmail(emailAuth);
  const u = schema.usuarios;

  const [ligado] = await db().select().from(u).where(eq(u.authUserId, authUserId)).limit(1);
  if (ligado) return ligado;

  const [porLigar] = await db()
    .update(u)
    .set({ authUserId, ultimoAccesoAt: new Date(), updatedAt: new Date() })
    .where(and(eq(u.email, email), isNull(u.authUserId)))
    .returning();
  if (porLigar) return porLigar;

  if (emailsAdminInicial().includes(email)) {
    const [creado] = await db()
      .insert(u)
      .values({ email, nombre: email.split("@")[0], roles: ["admin"], authUserId, ultimoAccesoAt: new Date() })
      .onConflictDoNothing()
      .returning();
    if (creado) return creado;
  }
  return null;
}

const estadoSesion = cache(async (): Promise<Estado> => {
  // Siempre por petición: ninguna página protegida se puede prerenderizar.
  await connection();
  if (modoDev()) {
    const id = (await cookies()).get(COOKIE_DEV)?.value;
    if (!id || !UUID.test(id)) return { estado: "sin_sesion" };
    const [fila] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id)).limit(1);
    if (!fila?.activo || fila.tipo !== "humano") return { estado: "sin_sesion" };
    await marcarAcceso(fila);
    return { estado: "ok", usuario: armar(fila) };
  }
  if (!supabaseConfigurado()) return { estado: "sin_sesion" };

  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getUser();
  const auth = data.user;
  if (!auth?.email) return { estado: "sin_sesion" };

  const fila = await resolverUsuario(auth.id, auth.email);
  // Los agentes entran solo por MCP con su clave, nunca por el login.
  if (!fila || !fila.activo || fila.tipo !== "humano") return { estado: "sin_acceso", email: auth.email };
  await marcarAcceso(fila);
  return { estado: "ok", usuario: armar(fila) };
});

/** El usuario de esta petición, o null. */
export async function usuarioActual(): Promise<UsuarioActual | null> {
  const s = await estadoSesion();
  return s.estado === "ok" ? s.usuario : null;
}

/** Para páginas: redirige al login o a "sin acceso". */
export async function requerirUsuario(): Promise<UsuarioActual> {
  const s = await estadoSesion();
  if (s.estado === "sin_sesion") redirect("/login");
  if (s.estado === "sin_acceso") redirect("/sin-acceso");
  return s.usuario;
}

/** Para páginas: además del usuario, exige un permiso. */
export async function requerirPermiso(permiso: Permiso): Promise<UsuarioActual> {
  const usuario = await requerirUsuario();
  if (!usuario.permisos.has(permiso)) redirect("/sin-permiso");
  return usuario;
}

export type Resultado = { error?: string; ok?: string } | undefined;

/**
 * Para acciones del servidor (cada una es un endpoint público: el menú y la
 * página no las protegen). Devuelve el usuario o un resultado de error.
 */
export async function autorizar(permiso: Permiso): Promise<UsuarioActual | { error: string }> {
  const usuario = await usuarioActual();
  if (!usuario) return { error: "Tu sesión terminó. Vuelve a entrar." };
  if (!usuario.permisos.has(permiso)) return { error: "No tienes permiso para esto." };
  return usuario;
}
