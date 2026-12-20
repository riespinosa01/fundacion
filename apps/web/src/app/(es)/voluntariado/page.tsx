import { es, faqsDe } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { Formulario } from "@/components/formularios";
import { FaqSection, FormCard, FormEncabezado, FormLayout, JsonLd } from "@/components/ui";

const t = es.voluntariado;
const r = rutas.es;
const faqs = faqsDe("voluntariado");
export const metadata = buildMetadata({ lang: "es", path: r.voluntariado, title: t.metaTitulo, description: t.metaDescripcion });

export default function Voluntariado() {
  return (
    <>
      <FormLayout
        encabezado={<FormEncabezado titulo={t.titulo} bajada={t.bajada} />}
        formulario={
          <FormCard id="formulario" titulo={t.formTitulo} bajada={t.formBajada}>
            <Formulario tipo="voluntariado" />
          </FormCard>
        }
      >
        <section aria-labelledby="areas">
          <h2 id="areas" className="text-2xl font-semibold">{t.areasTitulo}</h2>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {t.areas.map((a) => (
              <div key={a.h} className="rounded-brand-sm bg-surface p-4">
                <dt className="font-semibold">{a.h}</dt>
                <dd className="mt-1 text-sm text-muted">{a.p}</dd>
              </div>
            ))}
          </dl>
        </section>
      </FormLayout>
      <FaqSection alt id="faqs-voluntariado" titulo={t.faqsTitulo} preguntas={faqs} />
      <JsonLd
        data={[
          faqJsonLd(faqs),
          migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.footer.voluntariado, path: r.voluntariado }]),
        ]}
      />
    </>
  );
}
