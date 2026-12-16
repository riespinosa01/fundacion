import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Container, PageHeader, ProseBlocks } from "@/components/ui";

const t = es.legal;
export const metadata = buildMetadata({ lang: "es", path: rutas.es.privacidad, title: t.privacidadTitulo, description: t.privacidadMeta });

export default function Page() {
  return (
    <>
      <PageHeader titulo={t.privacidadTitulo} />
      <Container className="pb-16"><ProseBlocks bloques={t.privacidad} /></Container>
    </>
  );
}
