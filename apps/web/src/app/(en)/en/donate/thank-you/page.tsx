import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { absUrl, buildMetadata } from "@/lib/seo";
import { Gracias } from "@/components/gracias";

export const metadata = buildMetadata({ lang: "en", path: rutas.en.donaGracias, title: en.gracias.metaTitulo, description: "", noindex: true });

export default function Page() {
  return <Gracias t={en.gracias} inicio={rutas.en.inicio} compartirTexto={`I just sponsored a rescue in Ecuador. Join me: ${absUrl(rutas.en.dona)}`} />;
}
