import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Container, PageHeader, ProseBlocks } from "@/components/ui";

const t = es.nosotros;
export const metadata = buildMetadata({ lang: "es", path: rutas.es.nosotros, title: t.metaTitulo, description: t.metaDescripcion });

export default function Nosotros() {
  return (
    <>
      <PageHeader titulo={t.titulo} />
      <Container className="pb-16"><ProseBlocks bloques={t.cuerpo} /></Container>
    </>
  );
}
