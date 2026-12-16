import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { DonaPage } from "@/components/dona-page";
import { JsonLd } from "@/components/ui";

const t = es.dona;
const r = rutas.es;
const faqs = es.faqs.grupos.find((g) => g.titulo === "Donaciones")!.preguntas;

export const metadata = buildMetadata({ lang: "es", path: r.dona, title: t.metaTitulo, description: t.metaDescripcion });

export default function Dona({ searchParams }: { searchParams: Promise<{ frecuencia?: string; animal?: string }> }) {
  return (
    <>
      <DonaPage
        lang="es"
        searchParams={searchParams}
        textos={t}
       
        faqs={faqs}
        terminosHref={r.terminos}
        otrasTitulo={t.otrasTitulo}
        otras={[
          { ...t.otras[0], href: r.hogarTemporal },
          { ...t.otras[1], href: r.voluntariado },
        ]}
      />
      <JsonLd data={[faqJsonLd(faqs), migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.nav.dona, path: r.dona }])]} />
    </>
  );
}
