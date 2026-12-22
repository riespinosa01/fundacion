import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Bucket público con las fotos de los animales. Cómo crearlo: docs/intranet.md. */
export const BUCKET_FOTOS = "animales";

/**
 * Supabase Storage con la clave de servicio: solo en el servidor. El bucket no
 * tiene políticas de escritura, así que nadie sube ni borra sin pasar por aquí.
 */
function storage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY: el panel las necesita para las fotos (ver docs/intranet.md).");
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
}

export function storageConfigurado(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** `ruta` incluye el bucket, como en `medios.ruta_storage`: "animales/<id>/<archivo>.jpg". */
function partir(ruta: string) {
  const corte = ruta.indexOf("/");
  return { bucket: ruta.slice(0, corte), archivo: ruta.slice(corte + 1) };
}

export async function subirArchivo(ruta: string, contenido: Buffer, tipo: string) {
  const { bucket, archivo } = partir(ruta);
  // El nombre es único y el archivo nunca cambia: se puede guardar en caché un año.
  const { error } = await storage().from(bucket).upload(archivo, contenido, { contentType: tipo, cacheControl: "31536000" });
  if (error) throw new Error(`Storage no aceptó ${ruta}: ${error.message}`);
}

/** Todos del mismo bucket. Los que ya no existan no dan error. */
export async function borrarArchivos(rutas: string[]) {
  if (!rutas.length) return;
  const { bucket } = partir(rutas[0]);
  const { error } = await storage().from(bucket).remove(rutas.map((r) => partir(r).archivo));
  if (error) throw new Error(`Storage no borró ${rutas.join(", ")}: ${error.message}`);
}

/** Misma regla que `urlStorage` en apps/web/src/lib/animales.ts. */
export function urlPublica(ruta: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/${ruta}`;
}
