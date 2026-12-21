import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@fundacion/db";

export type Db = ReturnType<typeof drizzle<typeof schema>>;
/** Transacción o conexión: lo que reciben las funciones que escriben. */
export type DbOTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

let cached: Db | undefined;

/** El panel no funciona sin base: a diferencia de la web, no hay datos de ejemplo. */
export function db(): Db {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL: el panel necesita la base de datos (ver docs/intranet.md).");
  // prepare:false para el pooler de Supabase (modo transacción).
  // max_pipeline:1 es obligatorio con ese pooler: con el valor por defecto (100),
  // varias consultas en paralelo sobre una misma conexión se quedan colgadas sin
  // responder (la página de inicio hace ~15 y llegaba al límite de 300 s de Vercel).
  const client = postgres(url, { prepare: false, max: 5, max_pipeline: 1 } as postgres.Options<{}>); // max_pipeline existe pero no está en los tipos
  cached = drizzle(client, { schema });
  return cached;
}

export { schema };
