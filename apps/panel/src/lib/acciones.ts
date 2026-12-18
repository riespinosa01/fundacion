import "server-only";
import { ErrorDominio, type Actor } from "./dominio/base";
import { usuarioActual } from "./sesion";

/** Convierte un FormData en objeto plano; las casillas marcadas llegan como "on". */
export function leerForm(form: FormData, booleanos: string[] = []) {
  const datos: Record<string, unknown> = {};
  for (const k of new Set(form.keys())) {
    const v = form.getAll(k);
    datos[k] = v.length > 1 ? v : v[0];
  }
  for (const b of booleanos) datos[b] = form.get(b) === "on";
  return datos;
}

/**
 * Corre una operación de dominio con el usuario de la sesión. Los ErrorDominio
 * vuelven como `{ error }` para mostrarlos en el formulario; el resto se lanza.
 */
export async function conActor<T>(fn: (actor: Actor) => Promise<T>): Promise<{ ok: true; valor: T } | { ok: false; error: string }> {
  const usuario = await usuarioActual();
  if (!usuario) return { ok: false, error: "Tu sesión terminó. Vuelve a entrar." };
  try {
    return { ok: true, valor: await fn({ ...usuario, tipo: "humano" }) };
  } catch (e) {
    if (e instanceof ErrorDominio) return { ok: false, error: e.message };
    throw e;
  }
}
