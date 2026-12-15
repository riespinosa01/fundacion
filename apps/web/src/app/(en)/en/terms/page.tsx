import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Container, PageHeader, ProseBlocks } from "@/components/ui";

const t = en.legal;
export const metadata = buildMetadata({ lang: "en", path: rutas.en.terminos, title: t.terminosTitulo, description: t.terminosMeta });

export default function Page() {
  return (
    <>
      <PageHeader titulo={t.terminosTitulo} />
      <Container className="pb-16"><ProseBlocks bloques={t.terminos} /></Container>
    </>
  );
}
