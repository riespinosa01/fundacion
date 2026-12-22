import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { animalIdPorSlug, upsertPersona } from "@/lib/personas";
import { payphoneActivo, site } from "@/content/site";
import { rutas } from "@/lib/routes";

export const donacionSchema = z.object({
  frecuencia: z.enum(["unica", "mensual"]),
  montoCentavos: z.number().int().min(site.montoMinimo * 100).max(1_000_000),
  metodo: z.enum(["tarjeta", "transferencia"]),
  nombre: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  whatsapp: z.string().trim().max(30).optional().or(z.literal("")),
  pais: z.string().length(2).toUpperCase(),
  idioma: z.enum(["es", "en"]),
  animalSlug: z.string().max(80).optional().or(z.literal("")),
  consentimientoEmail: z.boolean().default(false),
  aceptaTerminos: z.literal(true),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  website: z.string().max(0).optional(), // honeypot
});
export type DonacionInput = z.infer<typeof donacionSchema>;

export type ResultadoPreparar =
  | { tipo: "transferencia"; demo?: boolean }
  | { tipo: "payphone"; config: CajitaConfig };

export interface CajitaConfig {
  token: string;
  storeId: string;
  clientTransactionId: string;
  amount: number;
  amountWithTax: number;
  amountWithoutTax: number;
  tax: number;
  service: number;
  tip: number;
  currency: "USD";
  reference: string;
  lang: "es" | "en";
  responseUrl: string;
  email?: string;
}

/** Día de cobro para mensualidades: hoy, con tope en 28 para que exista todos los meses. */
function diaDeCobro(fecha = new Date()) {
  return Math.min(fecha.getDate(), 28);
}

/**
 * Registra la intención de donar.
 * - Transferencia (o Payphone apagado): persona + pago pendiente (+ suscripción pendiente si es mensual).
 * - Tarjeta con Payphone activo: lo mismo, con clientTransactionId, y devuelve la config de la Cajita.
 *   La suscripción se activa en /api/donaciones/confirmar cuando Payphone aprueba y entrega el token.
 */
export async function prepararDonacion(input: DonacionInput, origenUrl: string): Promise<ResultadoPreparar> {
  const usarPayphone = input.metodo === "tarjeta" && payphoneActivo;
  const db = getDb();
  if (!db) {
    if (usarPayphone) throw new Error("Payphone requiere base de datos");
    console.info("[donaciones] sin base de datos: donación de prueba no guardada", {
      frecuencia: input.frecuencia,
      monto: input.montoCentavos,
    });
    return { tipo: "transferencia", demo: true };
  }

  const persona = await upsertPersona({
    nombre: input.nombre,
    email: input.email,
    whatsapp: input.whatsapp || null,
    pais: input.pais,
    idioma: input.idioma,
    origen: input.utmSource ? `web:${input.utmSource}` : "web",
    consentimientoEmail: input.consentimientoEmail,
    rol: "donante",
  });
  const animalId = await animalIdPorSlug(input.animalSlug);
  const metodo = usarPayphone ? "payphone_tarjeta" : "transferencia";

  let suscripcionId: string | null = null;
  if (input.frecuencia === "mensual") {
    const [s] = await db
      .insert(schema.suscripciones)
      .values({
        personaId: persona.id,
        animalId,
        montoCentavos: input.montoCentavos,
        metodo,
        diaCobro: diaDeCobro(),
        estado: "pendiente",
      })
      .returning({ id: schema.suscripciones.id });
    suscripcionId = s.id;
  }

  const clientTransactionId = usarPayphone ? randomUUID() : null;
  await db.insert(schema.pagos).values({
    personaId: persona.id,
    animalId,
    suscripcionId,
    montoCentavos: input.montoCentavos,
    metodo,
    estado: "pendiente",
    clientTransactionId,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
  });

  if (!usarPayphone) return { tipo: "transferencia" };

  const token = process.env.PAYPHONE_API_TOKEN;
  const storeId = process.env.PAYPHONE_STORE_ID;
  if (!token || !storeId) throw new Error("Faltan credenciales de Payphone");
  const confirmPath = input.idioma === "en" ? rutas.en.donaConfirmacion : rutas.es.donaConfirmacion;
  return {
    tipo: "payphone",
    config: {
      token,
      storeId,
      clientTransactionId: clientTransactionId!,
      amount: input.montoCentavos,
      amountWithTax: 0,
      amountWithoutTax: input.montoCentavos, // las donaciones no llevan IVA
      tax: 0,
      service: 0,
      tip: 0,
      currency: "USD",
      reference: input.frecuencia === "mensual" ? "Donación mensual" : "Donación",
      lang: input.idioma,
      responseUrl: `${origenUrl}${confirmPath}`,
      email: input.email,
    },
  };
}
