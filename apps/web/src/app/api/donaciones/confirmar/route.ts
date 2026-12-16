import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import {
  aprobada,
  confirmarTransaccion,
  extraerToken,
  marcaTokenizable,
  sinToken,
} from "@/lib/payphone/client";
import { cifrarParaBoveda } from "@/lib/payphone/vault";
import { normalizarWhatsapp } from "@/lib/personas";

const entrada = z.object({
  id: z.coerce.number().int().positive(),
  clientTransactionId: z.uuid(),
  ctoken: z.string().max(4000).optional().nullable(),
});

type Respuesta = { estado: "aprobado" | "rechazado"; mensual: boolean; tarjetaGuardada?: boolean };

function sumarMes(d: Date, dia: number) {
  const r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, dia));
  return r.toISOString().slice(0, 10);
}

/**
 * Retorno de la Cajita: confirma con Payphone (antes de 5 minutos), marca el pago y,
 * si es mensual y Payphone entregó token, guarda la tarjeta cifrada y activa la suscripción.
 * Idempotente: un pago que ya no está pendiente responde lo que quedó guardado.
 */
export async function POST(req: Request) {
  const parsed = entrada.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "datos_invalidos" }, { status: 400 });
  const { id, clientTransactionId, ctoken } = parsed.data;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "no_disponible" }, { status: 503 });

  const pago = await db.query.pagos.findFirst({ where: eq(schema.pagos.clientTransactionId, clientTransactionId) });
  if (!pago) return NextResponse.json({ error: "no_encontrado" }, { status: 404 });
  const mensual = !!pago.suscripcionId;

  if (pago.estado !== "pendiente") {
    const r: Respuesta = { estado: pago.estado === "aprobado" ? "aprobado" : "rechazado", mensual };
    return NextResponse.json(r);
  }

  let respuesta;
  try {
    respuesta = await confirmarTransaccion(id, clientTransactionId);
  } catch (err) {
    console.error("[donaciones/confirmar] Payphone", err);
    return NextResponse.json({ error: "payphone" }, { status: 502 });
  }

  if (!aprobada(respuesta)) {
    await db
      .update(schema.pagos)
      .set({ estado: "rechazado", respuestaPasarela: sinToken(respuesta), payphoneTransactionId: String(id), updatedAt: new Date() })
      .where(and(eq(schema.pagos.id, pago.id), eq(schema.pagos.estado, "pendiente")));
    if (pago.suscripcionId) {
      await db
        .update(schema.suscripciones)
        .set({ estado: "cancelada", canceladaAt: new Date(), updatedAt: new Date() })
        .where(and(eq(schema.suscripciones.id, pago.suscripcionId), eq(schema.suscripciones.estado, "pendiente")));
    }
    return NextResponse.json({ estado: "rechazado", mensual } satisfies Respuesta);
  }

  const ahora = new Date();
  const [marcado] = await db
    .update(schema.pagos)
    .set({
      estado: "aprobado",
      aprobadoAt: ahora,
      payphoneTransactionId: String(respuesta.transactionId ?? id),
      respuestaPasarela: sinToken(respuesta),
      updatedAt: ahora,
    })
    .where(and(eq(schema.pagos.id, pago.id), eq(schema.pagos.estado, "pendiente")))
    .returning({ id: schema.pagos.id });
  if (!marcado) return NextResponse.json({ estado: "aprobado", mensual } satisfies Respuesta); // otra llamada ganó

  // Completa datos que Payphone pide para los cobros con token.
  if (pago.personaId) {
    const persona = await db.query.personas.findFirst({ where: eq(schema.personas.id, pago.personaId) });
    if (persona) {
      await db
        .update(schema.personas)
        .set({
          cedula: persona.cedula ?? (respuesta.document || null),
          whatsapp: persona.whatsapp ?? normalizarWhatsapp(respuesta.phoneNumber),
          updatedAt: ahora,
        })
        .where(eq(schema.personas.id, persona.id));
    }
  }

  if (!pago.suscripcionId || !pago.personaId) {
    return NextResponse.json({ estado: "aprobado", mensual: false } satisfies Respuesta);
  }

  const suscripcion = await db.query.suscripciones.findFirst({ where: eq(schema.suscripciones.id, pago.suscripcionId) });
  const token = extraerToken(respuesta, ctoken);
  let tarjetaId: string | null = null;
  if (token && marcaTokenizable(respuesta.cardBrand)) {
    try {
      const persona = await db.query.personas.findFirst({ where: eq(schema.personas.id, pago.personaId) });
      const [t] = await db
        .insert(schema.tarjetas)
        .values({
          personaId: pago.personaId,
          tokenCifrado: cifrarParaBoveda(token),
          titularCifrado: persona ? cifrarParaBoveda(persona.nombre) : null,
          marca: respuesta.cardBrand ?? null,
          ultimos4: respuesta.lastDigits ?? null,
        })
        .returning({ id: schema.tarjetas.id });
      tarjetaId = t.id;
    } catch (err) {
      console.error("[donaciones/confirmar] no se pudo guardar la tarjeta", err);
    }
  }

  await db
    .update(schema.suscripciones)
    .set({
      estado: "activa",
      tarjetaId,
      // Sin tarjeta: queda activa con recordatorio mensual por transferencia.
      metodo: tarjetaId ? "payphone_tarjeta" : "transferencia",
      proximoCobro: sumarMes(ahora, suscripcion?.diaCobro ?? Math.min(ahora.getDate(), 28)),
      updatedAt: ahora,
    })
    .where(eq(schema.suscripciones.id, pago.suscripcionId));

  return NextResponse.json({ estado: "aprobado", mensual: true, tarjetaGuardada: !!tarjetaId } satisfies Respuesta);
}
