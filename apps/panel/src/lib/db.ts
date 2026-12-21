import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@fundacion/db";
import { crearPool } from "@fundacion/db/src/conexion";

export type Db = ReturnType<typeof drizzle<typeof schema>>;
/** Transacción o conexión: lo que reciben las funciones que escriben. */
export type DbOTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

let cached: Db | undefined;

/** El panel no funciona sin base: a diferencia de la web, no hay datos de ejemplo. */
export function db(): Db {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL: el panel necesita la base de datos (ver docs/intranet.md).");
  cached = drizzle(crearPool(url), { schema });
  return cached;
}

export { schema };
