import "server-only";
import { headers } from "next/headers";

/** URL base del panel para enlaces que salen de él: PANEL_URL o, si falta, el host de la petición. */
export async function origenPanel(): Promise<string> {
  if (process.env.PANEL_URL) return process.env.PANEL_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3001";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host);
  const proto = h.get("x-forwarded-proto") ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}
