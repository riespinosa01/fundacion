import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Formulario } from "@/components/formularios";
import { Container, PageHeader } from "@/components/ui";

const t = es.voluntariado;
export const metadata = buildMetadata({ lang: "es", path: rutas.es.voluntariado, title: t.metaTitulo, description: t.metaDescripcion });

export default function Voluntariado() {
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Container className="max-w-2xl pb-16">
        <div className="rounded-brand border border-border bg-surface p-6 sm:p-8">
          <h2 className="mb-6 text-2xl font-semibold">{t.formTitulo}</h2>
          <Formulario tipo="voluntariado" />
        </div>
      </Container>
    </>
  );
}
