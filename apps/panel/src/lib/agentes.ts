import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "./db";
import { permisosDe } from "./permisos";
import type { Actor } from "./dominio/base";

const PREFIJO = "fnd_";
const UNA_HORA = 3600_000;

export const hashClave = (clave: string) => createHash("sha256").update(clave).digest("hex");

/** Clave nueva: se muestra una sola vez; en la base queda solo el hash. */
export function generarClave() {
  const clave = `${PREFIJO}${randomBytes(32).toString("base64url")}`;
  return { clave, prefijo: clave.slice(0, PREFIJO.length + 6), hash: hashClave(clave) };
}

/** De `Authorization: Bearer fnd_…` al actor. null si la clave no sirve. */
export async function actorDesdeClave(cabecera: string | null): Promise<Actor | null> {
  const clave = cabecera?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!clave?.startsWith(PREFIJO)) return null;
  const [fila] = await db()
    .select({ clave: schema.clavesApi, usuario: schema.usuarios })
    .from(schema.clavesApi)
    .innerJoin(schema.usuarios, eq(schema.clavesApi.usuarioId, schema.usuarios.id))
    .where(and(eq(schema.clavesApi.hashSha256, hashClave(clave)), isNull(schema.clavesApi.revocadaAt)));
  if (!fila || !fila.usuario.activo) return null;
  if (!fila.clave.ultimoUsoAt || Date.now() - fila.clave.ultimoUsoAt.getTime() > UNA_HORA) {
    await db().update(schema.clavesApi).set({ ultimoUsoAt: new Date() }).where(eq(schema.clavesApi.id, fila.clave.id));
  }
  return { id: fila.usuario.id, nombre: fila.usuario.nombre, tipo: fila.usuario.tipo, permisos: permisosDe(fila.usuario.roles) };
}
