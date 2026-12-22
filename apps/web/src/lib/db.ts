import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@fundacion/db";
import { crearPool } from "@fundacion/db/src/conexion";

type Db = ReturnType<typeof drizzle<typeof schema>>;
let cached: Db | null | undefined;

/**
 * Conexión a Postgres (Supabase), la misma base que el panel. Usa DATABASE_URL o,
 * si no está, POSTGRES_URL (la que crea la integración de Supabase en Vercel).
 * Sin ninguna de las dos devuelve null y el sitio usa datos de ejemplo.
 */
export function getDb(): Db | null {
  if (cached !== undefined) return cached;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    cached = null;
    return null;
  }
  cached = drizzle(crearPool(url), { schema });
  return cached;
}

export { schema };
