/**
 * Rutas del sitio y sus equivalentes por idioma (para hreflang y el selector de idioma).
 * El español vive en la raíz; el inglés bajo /en, solo en las páginas de donación.
 */
export type Lang = "es" | "en";

export const rutas = {
  es: {
    inicio: "/",
    adopta: "/adopta",
    dona: "/dona",
    donaGracias: "/dona/gracias",
    donaConfirmacion: "/dona/confirmacion",
    faqs: "/preguntas-frecuentes",
    contacto: "/contacto",
    hogarTemporal: "/hogar-temporal",
    voluntariado: "/voluntariado",
    nosotros: "/nosotros",
    privacidad: "/privacidad",
    terminos: "/terminos",
  },
  en: {
    inicio: "/en",
    nosotros: "/en/about",
    dona: "/en/donate",
    donaGracias: "/en/donate/thank-you",
    donaConfirmacion: "/en/donate/confirm",
    privacidad: "/en/privacy",
    terminos: "/en/terms",
  },
} as const;

/** Pares ES ↔ EN. Las páginas fuera de esta lista solo existen en español. */
const pares: [string, string][] = [
  [rutas.es.inicio, rutas.en.inicio],
  [rutas.es.nosotros, rutas.en.nosotros],
  [rutas.es.dona, rutas.en.dona],
  [rutas.es.privacidad, rutas.en.privacidad],
  [rutas.es.terminos, rutas.en.terminos],
];

export function alternativa(path: string, destino: Lang): string | null {
  for (const [es, en] of pares) {
    if (path === es) return destino === "en" ? en : es;
    if (path === en) return destino === "es" ? es : en;
  }
  return null;
}
