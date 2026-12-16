/** Etiquetas y formatos para mostrar datos. Sin dependencias de servidor. */

export const ESTADO_ANIMAL: Record<string, string> = {
  rescatado: "Rescatado",
  en_tratamiento: "En tratamiento",
  en_hogar_temporal: "En hogar temporal",
  en_adopcion: "En adopción",
  reservado: "Reservado",
  adoptado: "Adoptado",
  fallecido: "Fallecido",
};

/** Tono del distintivo de cada estado. */
export const TONO_ESTADO: Record<string, "neutro" | "info" | "alerta" | "exito" | "apagado"> = {
  rescatado: "alerta",
  en_tratamiento: "alerta",
  en_hogar_temporal: "info",
  en_adopcion: "exito",
  reservado: "info",
  adoptado: "neutro",
  fallecido: "apagado",
};

export const TIPO_EVENTO: Record<string, string> = {
  rescate: "Rescate",
  atencion_veterinaria: "Atención veterinaria",
  vacuna: "Vacuna",
  desparasitacion: "Desparasitación",
  esterilizacion: "Esterilización",
  cambio_estado: "Cambio de estado",
  cambio_hogar: "Cambio de hogar",
  actualizacion: "Actualización",
  adopcion: "Adopción",
  seguimiento_adopcion: "Seguimiento de adopción",
  devolucion: "Devolución",
  fallecimiento: "Fallecimiento",
};

/** Eventos que se registran a mano (los demás los crea el panel al cambiar estado u hogar). */
export const EVENTOS_MANUALES = [
  "atencion_veterinaria",
  "vacuna",
  "desparasitacion",
  "esterilizacion",
  "actualizacion",
  "seguimiento_adopcion",
] as const;

export const ESPECIE: Record<string, string> = { perro: "Perro", gato: "Gato", otro: "Otro" };
export const SEXO: Record<string, string> = { macho: "Macho", hembra: "Hembra", desconocido: "Sin dato" };
export const TAMANO: Record<string, string> = { pequeno: "Pequeño", mediano: "Mediano", grande: "Grande" };

export const ROL_PERSONA: Record<string, string> = {
  donante: "Donante",
  hogar_temporal: "Hogar temporal",
  voluntaria: "Voluntariado",
  adoptante: "Adoptante",
  transportista: "Transporte",
  veterinario: "Veterinaria",
  proveedor: "Proveedor",
  aliado_difusion: "Aliado de difusión",
};

export const TIPO_PERSONA: Record<string, string> = { persona: "Persona", organizacion: "Organización" };

export const ESTADO_ADOPCION: Record<string, string> = {
  recibida: "Recibida",
  en_revision: "En revisión",
  entrevista: "Entrevista",
  visita: "Visita",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
  concretada: "Concretada",
  devuelta: "Devuelta",
};

export const ADOPCION_ABIERTA = ["recibida", "en_revision", "entrevista", "visita", "aprobada"] as const;
export const ADOPCION_CERRADA = ["concretada", "rechazada", "devuelta"] as const;

export const TONO_ADOPCION: Record<string, "neutro" | "info" | "alerta" | "exito" | "apagado" | "peligro"> = {
  recibida: "alerta",
  en_revision: "info",
  entrevista: "info",
  visita: "info",
  aprobada: "exito",
  concretada: "neutro",
  rechazada: "apagado",
  devuelta: "peligro",
};

/** A qué estados puede pasar una solicitud desde cada uno. */
export const SIGUIENTES_ADOPCION: Record<string, readonly string[]> = {
  recibida: ["en_revision", "entrevista", "visita", "aprobada", "rechazada"],
  en_revision: ["entrevista", "visita", "aprobada", "rechazada"],
  entrevista: ["en_revision", "visita", "aprobada", "rechazada"],
  visita: ["entrevista", "aprobada", "rechazada"],
  aprobada: ["concretada", "rechazada"],
  concretada: ["devuelta"],
  rechazada: ["en_revision"],
  devuelta: [],
};

/** Días después de la entrega en que toca un seguimiento. */
export const SEGUIMIENTOS_DIAS = [3, 15, 30, 90] as const;

/** Preguntas del formulario de adopción de la web (`respuestas`). */
export const PREGUNTA_ADOPCION: Record<string, string> = {
  vivienda: "Vivienda",
  porQue: "Por qué quiere adoptar",
  otrosEnCasa: "Quién más vive en la casa",
  mensaje: "Mensaje",
};

export const ESTADO_PAGO: Record<string, string> = {
  pendiente: "Pendiente",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
  reembolsado: "Reembolsado",
  anulado: "Anulado",
};

export const METODO_PAGO: Record<string, string> = {
  payphone_tarjeta: "Tarjeta (Payphone)",
  payphone_saldo: "Saldo Payphone",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  intermediario_eeuu: "Intermediario EE. UU.",
  otro: "Otro",
};

const TZ = "America/Guayaquil";

export function fecha(valor: Date | string | null | undefined): string {
  if (!valor) return "—";
  const d = typeof valor === "string" ? new Date(valor.length === 10 ? `${valor}T12:00:00` : valor) : valor;
  return d.toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

export function fechaHora(valor: Date | string | null | undefined): string {
  if (!valor) return "—";
  const d = typeof valor === "string" ? new Date(valor) : valor;
  return d.toLocaleString("es-EC", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

/** Fecha de hoy en Quito, AAAA-MM-DD (para inputs type=date). */
export function hoyISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ });
}

export function dinero(centavos: number | null | undefined): string {
  return ((centavos ?? 0) / 100).toLocaleString("es-EC", { style: "currency", currency: "USD" });
}

/** Edad aproximada a partir de la fecha de nacimiento estimada. */
export function edad(nacimiento: string | null): string {
  if (!nacimiento) return "Edad sin dato";
  const meses = Math.max(
    0,
    Math.floor((Date.now() - new Date(`${nacimiento}T12:00:00`).getTime()) / (30.44 * 24 * 3600 * 1000)),
  );
  if (meses < 12) return `${meses} ${meses === 1 ? "mes" : "meses"}`;
  const anios = Math.floor(meses / 12);
  return `${anios} ${anios === 1 ? "año" : "años"}`;
}

/** WhatsApp en E.164. Acepta formatos locales de Ecuador (09…, 9…) o con +. */
export function normalizarWhatsapp(valor: string): string | null {
  const limpio = valor.replace(/[^\d+]/g, "");
  if (!limpio) return null;
  if (limpio.startsWith("+")) return /^\+\d{8,15}$/.test(limpio) ? limpio : null;
  const digitos = limpio.replace(/\D/g, "");
  if (/^09\d{8}$/.test(digitos)) return `+593${digitos.slice(1)}`;
  if (/^9\d{8}$/.test(digitos)) return `+593${digitos}`;
  if (/^593\d{9}$/.test(digitos)) return `+${digitos}`;
  return null;
}

/** Para rutas /x/[id]: un id que no es UUID es un 404, no un error de la base. */
export function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);
}

/** slug-de-texto sin tildes. */
export function slugificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
