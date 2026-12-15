import { NextResponse } from "next/server";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { and, eq, isNotNull, lte } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { aprobada, cobrarConToken, consultarVenta, PayphoneHttpError, sinToken } from "@/lib/payphone/client";
import { cifrarTitularParaPayphone, descifrarDeBoveda } from "@/lib/payphone/vault";
import { site } from "@/content/site";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Reintentos tras un rechazo: día +3 y día +5; al tercer rechazo la suscripción queda "fallida". */
const DIAS_REINTENTO = [3, 2];
const MAX_INTENTOS = 3;

function autorizado(req: Request) {
  const secreto = process.env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  if (!secreto) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secreto}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

const hoy = () => new Date().toISOString().slice(0, 10);
function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
function siguienteMes(fecha: string, dia: number) {
  const d = new Date(`${fecha}T12:00:00Z`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, dia)).toISOString().slice(0, 10);
}

/**
 * Cron diario (Vercel Cron, 08:00 Ecuador): cobra las donaciones mensuales con tarjeta guardada
 * cuyo próximo cobro ya venció. Apagado salvo RECURRING_BILLING_ENABLED="true".
 * Las mensualidades por transferencia no se cobran aquí (recordatorio por WhatsApp, fase 3).
 */
export async function GET(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ error: "no_autorizado" }, { status: 401 });
  if (process.env.RECURRING_BILLING_ENABLED !== "true") {
    return NextResponse.json({ omitido: "RECURRING_BILLING_ENABLED no está en true" });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: "sin_base" }, { status: 503 });

  const pendientes = await db
    .select({ s: schema.suscripciones, t: schema.tarjetas, p: schema.personas })
    .from(schema.suscripciones)
    .innerJoin(schema.tarjetas, eq(schema.suscripciones.tarjetaId, schema.tarjetas.id))
    .innerJoin(schema.personas, eq(schema.suscripciones.personaId, schema.personas.id))
    .where(
      and(
        eq(schema.suscripciones.estado, "activa"),
        eq(schema.suscripciones.metodo, "payphone_tarjeta"),
        eq(schema.tarjetas.activa, true),
        isNotNull(schema.suscripciones.proximoCobro),
        lte(schema.suscripciones.proximoCobro, hoy()),
      ),
    );

  const resumen = { procesadas: 0, aprobadas: 0, rechazadas: 0, errores: 0 };

  for (const { s, t, p } of pendientes) {
    resumen.procesadas++;

    // Un cobro anterior sin respuesta clara: preguntar a Payphone antes de cobrar otra vez.
    const colgados = await db.query.pagos.findMany({
      where: and(
        eq(schema.pagos.suscripcionId, s.id),
        eq(schema.pagos.esRecurrente, true),
        eq(schema.pagos.estado, "pendiente"),
      ),
    });
    let yaCobrado = false;
    let sinAclarar = false;
    for (const c of colgados) {
      try {
        const estado = c.clientTransactionId ? await consultarVenta(c.clientTransactionId) : "no_existe";
        if (estado === "aprobada") {
          yaCobrado = true;
          await db.update(schema.pagos).set({ estado: "aprobado", aprobadoAt: new Date(), updatedAt: new Date() }).where(eq(schema.pagos.id, c.id));
        } else if (estado === "en_curso") {
          sinAclarar = true;
        } else {
          await db.update(schema.pagos).set({ estado: "anulado", updatedAt: new Date() }).where(eq(schema.pagos.id, c.id));
        }
      } catch {
        sinAclarar = true;
      }
    }
    if (yaCobrado) {
      resumen.aprobadas++;
      await db
        .update(schema.suscripciones)
        .set({ intentosFallidos: 0, proximoCobro: siguienteMes(s.proximoCobro ?? hoy(), s.diaCobro), updatedAt: new Date() })
        .where(eq(schema.suscripciones.id, s.id));
      continue;
    }
    if (sinAclarar) {
      resumen.errores++;
      continue;
    }

    const intento = s.intentosFallidos + 1;
    const clientTransactionId = randomUUID();
    const [pago] = await db
      .insert(schema.pagos)
      .values({
        personaId: p.id,
        animalId: s.animalId,
        campanaId: s.campanaId,
        suscripcionId: s.id,
        montoCentavos: s.montoCentavos,
        metodo: "payphone_tarjeta",
        estado: "pendiente",
        clientTransactionId,
        esRecurrente: true,
        intento,
      })
      .returning({ id: schema.pagos.id });

    try {
      if (!p.email || !p.whatsapp || !p.cedula) throw new Error("faltan email, teléfono o documento del donante");
      const titular = t.titularCifrado ? descifrarDeBoveda(t.titularCifrado) : p.nombre;
      const [nombre, ...resto] = titular.split(" ");
      const r = await cobrarConToken({
        cardHolderCifrado: cifrarTitularParaPayphone(titular),
        cardToken: descifrarDeBoveda(t.tokenCifrado),
        email: p.email,
        telefono: p.whatsapp.replace(/\D/g, ""),
        documento: p.cedula,
        clientTransactionId,
        montoCentavos: s.montoCentavos,
        referencia: `Donación mensual ${site.nombreCorto}`,
        billTo: {
          nombre,
          apellido: resto.join(" ") || nombre,
          pais: p.pais,
          ciudad: p.ciudad ?? site.ciudad,
          direccion: p.sector ?? p.ciudad ?? site.ciudad,
        },
      });

      if (aprobada(r)) {
        resumen.aprobadas++;
        await db
          .update(schema.pagos)
          .set({ estado: "aprobado", aprobadoAt: new Date(), payphoneTransactionId: String(r.transactionId ?? ""), respuestaPasarela: sinToken(r), updatedAt: new Date() })
          .where(eq(schema.pagos.id, pago.id));
        await db
          .update(schema.suscripciones)
          .set({ intentosFallidos: 0, proximoCobro: siguienteMes(s.proximoCobro ?? hoy(), s.diaCobro), updatedAt: new Date() })
          .where(eq(schema.suscripciones.id, s.id));
      } else {
        resumen.rechazadas++;
        await db
          .update(schema.pagos)
          .set({ estado: "rechazado", respuestaPasarela: sinToken(r), updatedAt: new Date() })
          .where(eq(schema.pagos.id, pago.id));
        await registrarRechazo(s.id, intento);
      }
    } catch (err) {
      // Un 4xx de Payphone es un rechazo. Sin respuesta clara, el pago queda pendiente
      // para conciliar con consultarVenta() y se vuelve a intentar mañana.
      console.error(`[cron cobros] suscripción ${s.id}`, err);
      if (err instanceof PayphoneHttpError && err.status < 500) {
        resumen.rechazadas++;
        await db.update(schema.pagos).set({ estado: "rechazado", updatedAt: new Date() }).where(eq(schema.pagos.id, pago.id));
        await registrarRechazo(s.id, intento);
      } else {
        resumen.errores++;
      }
    }
  }

  async function registrarRechazo(id: string, intento: number) {
    const fallida = intento >= MAX_INTENTOS;
    await db!
      .update(schema.suscripciones)
      .set({
        intentosFallidos: intento,
        estado: fallida ? "fallida" : "activa",
        proximoCobro: fallida ? null : sumarDias(hoy(), DIAS_REINTENTO[intento - 1] ?? 2),
        updatedAt: new Date(),
      })
      .where(eq(schema.suscripciones.id, id));
  }

  console.info("[cron cobros]", resumen);
  return NextResponse.json(resumen);
}
