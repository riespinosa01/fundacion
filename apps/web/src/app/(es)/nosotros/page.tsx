import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, migasJsonLd } from "@/lib/seo";
import { Container, JsonLd, PageHeader, ProseBlocks } from "@/components/ui";

const t = es.nosotros;
export const metadata = buildMetadata({ lang: "es", path: rutas.es.nosotros, title: t.metaTitulo, description: t.metaDescripcion });

export default function Nosotros() {
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Container className="pb-16"><ProseBlocks bloques={t.cuerpo} /></Container>
      <JsonLd data={migasJsonLd([{ nombre: es.nav.inicio, path: rutas.es.inicio }, { nombre: es.footer.nosotros, path: rutas.es.nosotros }])} />
    </>
  );
}
