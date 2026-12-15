import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Formulario } from "@/components/formularios";
import { Container, PageHeader } from "@/components/ui";

const t = es.hogar;
export const metadata = buildMetadata({ lang: "es", path: rutas.es.hogarTemporal, title: t.metaTitulo, description: t.metaDescripcion });

export default function HogarTemporal() {
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Container className="grid gap-12 pb-16 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="text-2xl font-semibold">{t.queTitulo}</h2>
          <ul className="mt-5 space-y-3">
            {t.que.map((q) => <li key={q} className="rounded-brand-sm bg-surface p-4 text-muted">{q}</li>)}
          </ul>
        </div>
        <div className="rounded-brand border border-border bg-surface p-6 sm:p-8">
          <h2 className="mb-6 text-2xl font-semibold">{t.formTitulo}</h2>
          <Formulario tipo="hogar_temporal" />
        </div>
      </Container>
    </>
  );
}
