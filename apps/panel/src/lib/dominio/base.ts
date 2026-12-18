import "server-only";
import { z } from "zod";
import type { Permiso } from "../permisos";

/**
 * Capa de dominio: las reglas del negocio, una sola vez. La usan las acciones
 * del panel (personas) y las herramientas MCP (agentes de IA). Cada función:
 * - recibe un `Actor` y valida su permiso;
 * - recibe datos tipados (esquemas zod exportados, que también son el
 *   `inputSchema` de las herramientas MCP);
 * - deja auditoría con el actor;
 * - lanza `ErrorDominio` con un mensaje legible si algo no se puede.
 */
export type Actor = {
  id: string;
  nombre: string;
  tipo?: "humano" | "agente";
  permisos: Set<Permiso>;
};

export class ErrorDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorDominio";
  }
}

export function exigir(actor: Actor, ...permisos: Permiso[]) {
  if (!permisos.some((p) => actor.permisos.has(p))) {
    throw new ErrorDominio(`No tienes permiso para esto (hace falta ${permisos.join(" o ")}).`);
  }
}

/** Valida con zod y convierte el primer error en ErrorDominio. */
export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.infer<T> {
  const r = esquema.safeParse(datos);
  if (!r.success) {
    const i = r.error.issues[0];
    const campo = i?.path.length ? `${i.path.join(".")}: ` : "";
    throw new ErrorDominio(`${campo}${i?.message ?? "Revisa los datos."}`);
  }
  return r.data;
}

/** Fecha "YYYY-MM-DD" a las 12:00 de Quito, para eventos con día pero sin hora. */
export const mediodia = (fecha: string) => new Date(`${fecha}T12:00:00-05:00`);
export const hoyQuito = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

/** "" → null, para formularios. */
export const vacioANull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
export const textoOpcional = z.preprocess(vacioANull, z.string().trim().nullable().optional());
export const fecha = z.iso.date({ error: "Fecha en formato AAAA-MM-DD." });

/**
 * Dinero: se recibe en dólares (número o texto "12,50" / "12.50"). En JSON
 * Schema se ve como `number`. Se guarda en centavos con `aCentavos`.
 */
export const dolares = z
  .preprocess((v) => {
    if (typeof v === "string" && v.trim()) {
      const n = Number(v.trim().replace(/\$/g, "").replace(",", "."));
      return Number.isFinite(n) ? n : v;
    }
    return v;
  }, z.number({ error: "Escribe el monto en dólares, p. ej. 12.50." }).positive("El monto debe ser mayor que cero."));

/** Dólares validados → centavos para la base. (No va dentro del esquema: validar dos veces no debe cambiar el valor.) */
export const aCentavos = (dolares: number) => Math.round(dolares * 100);
