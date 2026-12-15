import type { MetadataRoute } from "next";
import { sitioIndexable } from "@/content/site";
import { absUrl } from "@/lib/seo";

/**
 * Cerrado mientras SITE_INDEXABLE no sea "true" (contenido provisional).
 * Abierto: se permite explícitamente a los rastreadores de buscadores con IA (AEO),
 * porque queremos que los asistentes citen a la fundación.
 */
export default function robots(): MetadataRoute.Robots {
  if (!sitioIndexable) return { rules: [{ userAgent: "*", disallow: "/" }] };
  const privadas = ["/api/", "/dona/confirmacion", "/dona/gracias", "/en/donate/confirm", "/en/donate/thank-you"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privadas },
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"],
        allow: "/",
        disallow: privadas,
      },
    ],
    sitemap: absUrl("/sitemap.xml"),
    host: absUrl("/"),
  };
}
