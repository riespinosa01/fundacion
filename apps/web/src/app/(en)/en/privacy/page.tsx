import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Container, PageHeader, ProseBlocks } from "@/components/ui";

const t = en.legal;
export const metadata = buildMetadata({ lang: "en", path: rutas.en.privacidad, title: t.privacidadTitulo, description: t.privacidadMeta });

export default function Page() {
  return (
    <>
      <PageHeader titulo={t.privacidadTitulo} />
      <Container className="pb-16"><ProseBlocks bloques={t.privacidad} /></Container>
    </>
  );
}
