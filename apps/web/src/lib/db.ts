import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@fundacion/db";
import { crearPool } from "@fundacion/db/src/conexion";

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
  cached = drizzle(crearPool(url), { schema });
  return cached;
}

export { schema };
