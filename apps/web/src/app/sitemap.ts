import type { MetadataRoute } from "next";
import { listarAnimales } from "@/lib/animales";
import { alternativa, rutas } from "@/lib/routes";
import { absUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ahora = new Date();
  const es = [rutas.es.inicio, rutas.es.adopta, rutas.es.dona, rutas.es.faqs, rutas.es.contacto, rutas.es.hogarTemporal, rutas.es.voluntariado, rutas.es.nosotros, rutas.es.privacidad, rutas.es.terminos];
  const en = [rutas.en.inicio, rutas.en.dona, rutas.en.nosotros, rutas.en.privacidad, rutas.en.terminos];

  const entrada = (path: string, lang: "es" | "en", prioridad: number) => {
    const otra = alternativa(path, lang === "es" ? "en" : "es");
    const languages: Record<string, string> = { [lang === "es" ? "es-EC" : "en-US"]: absUrl(path) };
    if (otra) languages[lang === "es" ? "en-US" : "es-EC"] = absUrl(otra);
    return { url: absUrl(path), lastModified: ahora, priority: prioridad, alternates: { languages } };
  };

  const animales = (await listarAnimales()).map((a) => ({
    url: absUrl(`${rutas.es.adopta}/${a.slug}`),
    lastModified: ahora,
    priority: 0.7,
  }));

  return [
    ...es.map((p) => entrada(p, "es", p === "/" || p === rutas.es.dona ? 1 : 0.8)),
    ...en.map((p) => entrada(p, "en", p === rutas.en.dona ? 0.9 : 0.6)),
    ...animales,
  ];
}
