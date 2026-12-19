import { es, faqsDe } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { Formulario } from "@/components/formularios";
import { FaqSection, FormCard, FormEncabezado, FormLayout, JsonLd } from "@/components/ui";

const t = es.hogar;
const r = rutas.es;
const faqs = faqsDe("hogar");
export const metadata = buildMetadata({ lang: "es", path: r.hogarTemporal, title: t.metaTitulo, description: t.metaDescripcion });

export default function HogarTemporal() {
  return (
    <>
      <FormLayout
        encabezado={<FormEncabezado titulo={t.titulo} bajada={t.bajada} />}
        formulario={
          <FormCard id="formulario" titulo={t.formTitulo} bajada={t.formBajada}>
            <Formulario tipo="hogar_temporal" />
          </FormCard>
        }
      >
        <section aria-labelledby="que">
          <h2 id="que" className="text-2xl font-semibold">{t.queTitulo}</h2>
          <ul className="mt-5 space-y-2">
            {t.que.map((q) => (
              <li key={q} className="flex gap-3 rounded-brand-sm bg-surface p-4 text-muted">
                <span aria-hidden className="font-semibold text-accent">✓</span>
                {q}
              </li>
            ))}
          </ul>
        </section>
      </FormLayout>
      <FaqSection alt id="faqs-hogar" titulo={t.faqsTitulo} preguntas={faqs} />
      <JsonLd
        data={[
          faqJsonLd(faqs),
          migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.footer.hogarTemporal, path: r.hogarTemporal }]),
        ]}
      />
    </>
  );
}
