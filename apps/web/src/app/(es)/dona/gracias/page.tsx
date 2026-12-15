import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { absUrl, buildMetadata } from "@/lib/seo";
import { Gracias } from "@/components/gracias";

export const metadata = buildMetadata({ lang: "es", path: rutas.es.donaGracias, title: es.gracias.metaTitulo, description: "", noindex: true });

export default function Page() {
  return <Gracias t={es.gracias} inicio={rutas.es.inicio} compartirTexto={`Acabo de apadrinar un rescate. Súmate: ${absUrl(rutas.es.dona)}`} />;
}
