/**
 * Datos de la fundación usados en todo el sitio (encabezado, pie, JSON-LD, llms.txt).
 * TODO-CONTENIDO: todo lo que está entre corchetes es provisional hasta tener personería.
 * Cuando exista la base, estos valores pueden venir de la tabla `fundacion`.
 */
export const site = {
  nombre: "[Nombre de la fundación]",
  nombreCorto: "[Nombre]",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://ejemplo.org").replace(/\/$/, ""),
  ciudad: "Quito",
  region: "Pichincha",
  pais: "EC",
  email: "hola@ejemplo.org",
  whatsapp: "+593900000000", // E.164
  ruc: null as string | null, // pendiente
  fundadaEn: "2026",
  redes: {
    instagram: "https://instagram.com/ejemplo",
    facebook: "https://facebook.com/ejemplo",
  },
  /** Cuentas para transferencias. Se muestran al elegir "transferencia". */
  cuentasBancarias: [
    {
      banco: "[Banco]",
      tipo: "[Ahorros]",
      numero: "[0000000000]",
      titular: "[Titular de la cuenta]",
      identificacion: "[RUC o cédula]",
    },
  ],
  /** Montos sugeridos en USD. */
  montosMensuales: [5, 10, 25, 50],
  montosUnicos: [10, 25, 50, 100],
  montoMinimo: 1,
} as const;

export const contenidoProvisional = process.env.NEXT_PUBLIC_CONTENIDO_PROVISIONAL !== "false";
export const sitioIndexable = process.env.SITE_INDEXABLE === "true";
export const payphoneActivo = process.env.NEXT_PUBLIC_PAYPHONE_ENABLED === "true";

export function whatsappLink(texto?: string) {
  const numero = site.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}
