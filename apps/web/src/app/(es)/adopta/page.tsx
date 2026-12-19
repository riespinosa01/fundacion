import Link from "next/link";
import { es, faqsDe } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd, migasJsonLd } from "@/lib/seo";
import { listarAnimales } from "@/lib/animales";
import { AnimalCard } from "@/components/animal-card";
import { ButtonLink, FaqSection, JsonLd, PageHeader, Section } from "@/components/ui";

const t = es.adopta;
const r = rutas.es;
const faqs = faqsDe("adopcion");

export const metadata = buildMetadata({ lang: "es", path: r.adopta, title: t.metaTitulo, description: t.metaDescripcion });
export const revalidate = 300;

export default async function Adopta({ searchParams }: { searchParams: Promise<{ especie?: string }> }) {
  const { especie } = await searchParams;
  const todos = await listarAnimales();
  const animales = especie === "perro" || especie === "gato" ? todos.filter((a) => a.especie === especie) : todos;
  const filtros = [
    { valor: undefined, label: t.filtros.todos },
    { valor: "perro", label: t.filtros.perro },
    { valor: "gato", label: t.filtros.gato },
  ];

  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Section className="!pt-0">
        <nav aria-label="Filtrar" className="mb-8 flex gap-2">
          {filtros.map((f) => (
            <Link
              key={f.label}
              href={f.valor ? `${r.adopta}?especie=${f.valor}` : r.adopta}
              aria-current={especie === f.valor ? "page" : undefined}
              className="rounded-full border border-border px-4 py-2 text-sm font-medium aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg"
            >
              {f.label}
            </Link>
          ))}
        </nav>
        {animales.length === 0 ? (
          <p className="text-muted">{t.vacio}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {animales.map((a, i) => <AnimalCard key={a.slug} animal={a} prioridad={i < 4} />)}
          </div>
        )}
      </Section>

      <Section alt labelledBy="proceso">
        <h2 id="proceso" className="text-3xl font-semibold">{t.procesoTitulo}</h2>
        <p className="mt-3 text-lg text-muted">{t.procesoBajada}</p>
        <ol className="mt-8 grid gap-6 md:grid-cols-4">
          {t.proceso.map((paso, i) => (
            <li key={paso} className="rounded-brand bg-surface p-6">
              <span className="font-display text-3xl font-semibold text-primary">{i + 1}</span>
              <p className="mt-2 text-muted">{paso}</p>
            </li>
          ))}
        </ol>
      </Section>

      <FaqSection id="faqs-adopcion" titulo={t.faqsTitulo} preguntas={faqs} />

      <Section alt labelledBy="hogar-cta">
        <div className="flex flex-col items-start gap-5 rounded-brand border border-border bg-accent-soft p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="hogar-cta" className="text-2xl font-semibold">{t.hogarCtaTitulo}</h2>
            <p className="mt-2 max-w-xl text-muted">{t.hogarCtaTexto}</p>
          </div>
          <ButtonLink href={r.hogarTemporal} variante="accent">{t.hogarCtaBoton}</ButtonLink>
        </div>
      </Section>
      <JsonLd data={[faqJsonLd(faqs), migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.nav.adopta, path: r.adopta }])]} />
    </>
  );
}
