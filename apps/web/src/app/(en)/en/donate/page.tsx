import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { DonaPage } from "@/components/dona-page";
import { JsonLd } from "@/components/ui";

const t = en.dona;
const r = rutas.en;

export const metadata = buildMetadata({ lang: "en", path: r.dona, title: t.metaTitulo, description: t.metaDescripcion });

export default function Donate({ searchParams }: { searchParams: Promise<{ frecuencia?: string; animal?: string }> }) {
  return (
    <>
      <DonaPage lang="en" searchParams={searchParams} textos={t} faqs={t.faqs} terminosHref={r.terminos} />
      <JsonLd data={[faqJsonLd(t.faqs), migasJsonLd([{ nombre: en.nav.inicio, path: r.inicio }, { nombre: en.nav.dona, path: r.dona }])]} />
    </>
  );
}
