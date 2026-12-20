import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Container, PageHeader, ProseBlocks } from "@/components/ui";

const t = en.nosotros;
export const metadata = buildMetadata({ lang: "en", path: rutas.en.nosotros, title: t.metaTitulo, description: t.metaDescripcion });

export default function About() {
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Container className="pb-16"><ProseBlocks bloques={t.cuerpo} /></Container>
    </>
  );
}
