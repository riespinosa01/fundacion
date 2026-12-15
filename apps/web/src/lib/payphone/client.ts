import "server-only";
/**
 * Cliente REST de Payphone. Adaptado de deley (src/lib/billing/payphone-client.ts),
 * que lo tiene en producción con tokenización. Leer su BILLING.md §9 y §15 antes de tocar esto.
 *
 * - Confirm: POST /api/button/V2/Confirm. Hay que llamarlo en los primeros 5 minutos o
 *   Payphone reversa el pago. El body usa `clientTxId` (no `clientTransactionId`).
 * - Cobro con token: POST /api/transaction/web. Exige billTo.ipAddress.
 * - Consulta: GET /api/Sale/client/{clientTransactionId}.
 * - Las donaciones no llevan IVA: todo va en amountWithoutTax.
 */

const API_BASE = "https://pay.payphonetodoesposible.com";
const UA = "Fundacion/1.0";

export interface ConfirmResponse {
  statusCode: number; // 3 = aprobada, 2 = cancelada
  transactionStatus: string;
  transactionId?: number;
  clientTransactionId?: string;
  amount?: number;
  email?: string;
  phoneNumber?: string;
  document?: string;
  cardBrand?: string;
  lastDigits?: string;
  message?: string;
  cardToken?: string;
  ctoken?: string;
  [k: string]: unknown;
}

export interface ChargeResponse {
  statusCode: number;
  status: string;
  transactionId?: number;
  message?: string;
  [k: string]: unknown;
}

export class PayphoneHttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "PayphoneHttpError";
  }
}

function token() {
  const t = process.env.PAYPHONE_API_TOKEN;
  if (!t) throw new Error("PAYPHONE_API_TOKEN no configurado");
  return t;
}

/** Proxy opcional (deley usa un Cloudflare Worker porque Payphone bloqueaba IPs de nube). */
function destino(path: string) {
  const proxy = process.env.PAYPHONE_PROXY_URL;
  const secreto = process.env.PAYPHONE_PROXY_SECRET;
  if (proxy && secreto) return { url: `${proxy}/proxy${path}`, extra: { "X-Proxy-Secret": secreto } };
  return { url: `${API_BASE}${path}`, extra: {} as Record<string, string> };
}

async function post<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
  const { url, extra } = destino(path);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": UA,
      ...extra,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new PayphoneHttpError(res.status, `Payphone ${path}: HTTP ${res.status} ${text.replace(/<[^>]+>/g, " ").slice(0, 500)}`);
  }
  return (await res.json()) as T;
}

export async function confirmarTransaccion(id: number, clientTransactionId: string): Promise<ConfirmResponse> {
  try {
    return await post<ConfirmResponse>("/api/button/V2/Confirm", { id, clientTxId: clientTransactionId }, 20_000);
  } catch (err) {
    // Un reintento si no hubo respuesta clara (red, timeout o 5xx). Un 4xx es definitivo.
    if (err instanceof PayphoneHttpError && err.status < 500 && err.status !== 429) throw err;
    await new Promise((r) => setTimeout(r, 1500));
    return post<ConfirmResponse>("/api/button/V2/Confirm", { id, clientTxId: clientTransactionId }, 20_000);
  }
}

export function aprobada(r: { statusCode: number; transactionStatus?: string; status?: string }) {
  return r.statusCode === 3 && (r.transactionStatus ?? r.status) === "Approved";
}

export function extraerToken(r: ConfirmResponse, ctokenDeUrl?: string | null): string | null {
  // En deley el ctoken llega en la URL de retorno, no en el body (BILLING.md §15, gotcha 1).
  return ctokenDeUrl || r.cardToken || r.ctoken || null;
}

/** Marcas que Payphone permite tokenizar. */
export function marcaTokenizable(marca?: string) {
  return !!marca && /visa|master/i.test(marca);
}

export async function cobrarConToken(input: {
  cardHolderCifrado: string;
  cardToken: string;
  email: string;
  telefono: string; // 593999999999, sin "+"
  documento: string;
  clientTransactionId: string;
  montoCentavos: number;
  referencia: string;
  billTo: { nombre: string; apellido: string; pais: string; ciudad: string; direccion: string };
}): Promise<ChargeResponse> {
  const storeId = process.env.PAYPHONE_STORE_ID;
  if (!storeId) throw new Error("PAYPHONE_STORE_ID no configurado");
  return post<ChargeResponse>(
    "/api/transaction/web",
    {
      cardHolder: input.cardHolderCifrado,
      cardToken: input.cardToken,
      documentId: input.documento,
      phoneNumber: input.telefono,
      email: input.email,
      amount: input.montoCentavos,
      amountWithTax: 0,
      amountWithoutTax: input.montoCentavos,
      tax: 0,
      service: 0,
      tip: 0,
      clientTransactionId: input.clientTransactionId,
      currency: "USD",
      storeId,
      optionalParameter: input.referencia,
      order: {
        billTo: {
          address1: input.billTo.direccion,
          country: input.billTo.pais,
          state: input.billTo.ciudad,
          locality: input.billTo.ciudad,
          firstName: input.billTo.nombre,
          lastName: input.billTo.apellido,
          phoneNumber: `+${input.telefono}`,
          email: input.email,
          postalCode: "",
          ipAddress: "127.0.0.1", // obligatorio; el cron no tiene IP del donante
        },
        lineItems: [
          {
            productName: "Donación mensual",
            unitPrice: input.montoCentavos,
            quantity: 1,
            totalAmount: input.montoCentavos,
            taxAmount: 0,
            productSKU: "DONACION-MENSUAL",
            productDescription: input.referencia,
          },
        ],
      },
    },
    30_000,
  );
}

/** Estado de una venta por nuestro clientTransactionId (para aclarar cobros sin respuesta). */
export async function consultarVenta(clientTransactionId: string): Promise<"aprobada" | "anulada" | "no_existe" | "en_curso"> {
  const { url, extra } = destino(`/api/Sale/client/${encodeURIComponent(clientTransactionId)}`);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token()}`, Accept: "application/json", "User-Agent": UA, ...extra },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (res.status === 404) return "no_existe";
  if (!res.ok) throw new PayphoneHttpError(res.status, `Payphone Sale/client: HTTP ${res.status}`);
  const data = (await res.json()) as { statusCode?: number }[] | { statusCode?: number };
  const venta = Array.isArray(data) ? data[0] : data;
  if (!venta) return "no_existe";
  if (venta.statusCode === 3) return "aprobada";
  if (venta.statusCode === 2) return "anulada";
  return "en_curso";
}

/** Copia de la respuesta sin el token de la tarjeta, para guardar en `respuesta_pasarela`. */
export function sinToken<T extends object>(r: T): Record<string, unknown> {
  const copia = { ...(r as Record<string, unknown>) };
  delete copia.cardToken;
  delete copia.ctoken;
  return copia;
}
