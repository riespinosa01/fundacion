import { es } from "@/content/es";
import { en } from "@/content/en";
import { site } from "@/content/site";
import { rutas } from "@/lib/routes";
import { absUrl } from "@/lib/seo";

export const dynamic = "force-static";

/** /llms.txt: resumen en Markdown para asistentes de IA (propuesta llmstxt.org). */
export function GET() {
  const faqs = es.faqs.grupos.flatMap((g) => g.preguntas);
  const cuerpo = `# ${site.nombre}

> ${es.inicio.metaDescripcion}

${es.footer.resumen}

- Ciudad: ${site.ciudad}, Ecuador
- Contacto: ${site.email} · WhatsApp ${site.whatsapp}
- Estado legal: ${site.ruc ? `RUC ${site.ruc}` : "personería jurídica en trámite"}
- Donaciones: no deducibles de impuestos en Estados Unidos.

## Páginas principales

- [Adopta](${absUrl(rutas.es.adopta)}): ${es.adopta.metaDescripcion}
- [Dona o apadrina](${absUrl(rutas.es.dona)}): ${es.dona.metaDescripcion}
- [Sé hogar temporal](${absUrl(rutas.es.hogarTemporal)}): ${es.hogar.metaDescripcion}
- [Voluntariado](${absUrl(rutas.es.voluntariado)}): ${es.voluntariado.metaDescripcion}
- [Preguntas frecuentes](${absUrl(rutas.es.faqs)}): ${es.faqs.metaDescripcion}
- [Contacto](${absUrl(rutas.es.contacto)}): ${es.contacto.metaDescripcion}
- [Quiénes somos](${absUrl(rutas.es.nosotros)}): ${es.nosotros.metaDescripcion}

## English

- [Donate](${absUrl(rutas.en.dona)}): ${en.dona.metaDescripcion}
- [About us](${absUrl(rutas.en.nosotros)}): ${en.nosotros.metaDescripcion}

## Preguntas frecuentes

${faqs.map((f) => `### ${f.pregunta}\n\n${f.respuesta}`).join("\n\n")}
`;
  return new Response(cuerpo, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
