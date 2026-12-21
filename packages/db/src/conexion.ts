import { Pool } from "pg";

/**
 * Conexiones a Postgres para las apps.
 *
 * Se usa `pg` y no `postgres` (postgres.js): este último manda una consulta sin
 * esperar la respuesta de la anterior y envía las que llevan parámetros en dos
 * partes. Con el pooler de Supabase en modo transacción (puerto 6543), las dos
 * partes pueden caer en conexiones distintas y la consulta nunca termina: la
 * página espera hasta que Vercel la corta. `max_pipeline` no lo evita: con 1 aún
 * viajan dos y con 0 fallan las transacciones. `pg` manda una consulta a la vez
 * por conexión, y completa.
 */
export function crearPool(databaseUrl: string): Pool {
  const url = new URL(databaseUrl);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const sinSsl = url.searchParams.get("sslmode") === "disable" || (local && !url.searchParams.has("sslmode"));
  // pg interpreta sslmode=require como "verificar la CA", y la de Supabase no es
  // pública: se quita de la URL y se cifra sin verificar, como hace libpq.
  url.searchParams.delete("sslmode");

  const pool = new Pool({
    connectionString: url.toString(),
    ssl: sinSsl ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
    // Si algo no responde, error a los pocos segundos en vez de una página colgada.
    connectionTimeoutMillis: 10_000,
    query_timeout: 20_000,
  });
  // Sin este manejador, una conexión inactiva que se corta tumba el proceso.
  pool.on("error", (e) => console.error("[db] conexión inactiva cerrada:", e.message));
  return pool;
}
