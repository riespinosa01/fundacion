import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { Faqs, JsonLd, PageHeader, Section } from "@/components/ui";

const t = es.faqs;
const r = rutas.es;
// TODO-CONTENIDO: actualizar esta fecha cada vez que cambien las respuestas (señal de frescura para AEO).
const ACTUALIZADO = "2026-12-15";

export const metadata = buildMetadata({ lang: "es", path: r.faqs, title: t.metaTitulo, description: t.metaDescripcion });

export default function Faq() {
  const todas = t.grupos.flatMap((g) => g.preguntas);
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Section className="!pt-0">
        <p className="mb-8 text-sm text-muted">
          {t.actualizado}: <time dateTime={ACTUALIZADO}>{new Date(ACTUALIZADO).toLocaleDateString("es-EC", { dateStyle: "long", timeZone: "UTC" })}</time>
        </p>
        <div className="max-w-3xl space-y-12">
          {t.grupos.map((g) => (
            <section key={g.titulo} aria-labelledby={`g-${g.titulo}`}>
              <h2 id={`g-${g.titulo}`} className="mb-5 text-2xl font-semibold">{g.titulo}</h2>
              <Faqs preguntas={g.preguntas} />
            </section>
          ))}
        </div>
      </Section>
      <JsonLd data={[faqJsonLd(todas), migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.nav.faqs, path: r.faqs }])]} />
    </>
  );
}
