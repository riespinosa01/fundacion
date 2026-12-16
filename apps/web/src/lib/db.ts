import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@fundacion/db";

type Db = ReturnType<typeof drizzle<typeof schema>>;
let cached: Db | null | undefined;

/**
 * Conexión a Postgres (Supabase). Devuelve null si DATABASE_URL no está definida:
 * el sitio funciona con datos de ejemplo hasta que exista la base.
 */
export function getDb(): Db | null {
  if (cached !== undefined) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) {
    cached = null;
    return null;
  }
  // prepare:false para el pooler de Supabase (modo transacción).
  const client = postgres(url, { prepare: false, max: 5 });
  cached = drizzle(client, { schema });
  return cached;
}

export { schema };
