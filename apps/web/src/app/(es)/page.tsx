import Image from "next/image";
import Link from "next/link";
import { es, faqsDe } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata, faqJsonLd } from "@/lib/seo";
import { listarAnimales } from "@/lib/animales";
import { AnimalCard } from "@/components/animal-card";
import { ButtonLink, Container, Faqs, JsonLd, Section } from "@/components/ui";

const t = es.inicio;
const r = rutas.es;
const faqs = faqsDe("fundacion");

export const metadata = buildMetadata({ lang: "es", path: r.inicio, title: t.metaTitulo, description: t.metaDescripcion });
export const revalidate = 300;

export default async function Inicio() {
  const animales = (await listarAnimales()).slice(0, 4);
  const destinos = [r.adopta, `${r.dona}?frecuencia=mensual`, r.hogarTemporal];

  return (
    <>
      <section className="overflow-hidden">
        <Container className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">{t.eyebrow}</p>
            <h1 className="text-4xl font-semibold leading-[1.1] sm:text-6xl">{t.titulo}</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">{t.bajada}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={`${r.dona}?frecuencia=mensual`}>{t.ctaDona}</ButtonLink>
              <ButtonLink href={r.adopta} variante="outline">{t.ctaAdopta}</ButtonLink>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--brand-radius)*2)] bg-surface-alt">
            {/* TODO-CONTENIDO: foto principal real (perro o gato rescatado mirando a cámara). */}
            <Image src="/placeholders/hero.svg" alt="[Foto principal: rescate de la fundación]" fill priority unoptimized className="object-cover" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="cifras" className="border-y border-border bg-surface">
        <Container className="py-10">
          <h2 id="cifras" className="sr-only">{t.cifrasTitulo}</h2>
          <dl className="grid gap-8 text-center sm:grid-cols-3">
            {t.cifras.map((c) => (
              <div key={c.etiqueta} className="flex flex-col-reverse gap-1">
                <dt className="text-sm text-muted">{c.etiqueta}</dt>
                <dd className="font-display text-4xl font-semibold text-primary">{c.valor}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <Section labelledBy="como">
        <h2 id="como" className="text-3xl font-semibold sm:text-4xl">{t.comoTitulo}</h2>
        <p className="mt-3 max-w-2xl text-lg text-muted">{t.comoBajada}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.formas.map((f, i) => (
            <article key={f.titulo} className="flex flex-col rounded-brand border border-border bg-surface p-7">
              <h3 className="text-2xl font-semibold">{f.titulo}</h3>
              <p className="mt-3 flex-1 text-muted">{f.texto}</p>
              <Link href={destinos[i]} className="mt-6 font-semibold text-primary hover:underline">{f.cta} →</Link>
            </article>
          ))}
        </div>
      </Section>

      {animales.length > 0 && (
        <Section alt labelledBy="destacados">
          <div className="flex items-end justify-between gap-4">
            <h2 id="destacados" className="text-3xl font-semibold sm:text-4xl">{t.destacadosTitulo}</h2>
            <Link href={r.adopta} className="font-semibold text-primary hover:underline">{t.destacadosCta} →</Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {animales.map((a) => <AnimalCard key={a.slug} animal={a} />)}
          </div>
        </Section>
      )}

      <Section labelledBy="transparencia">
        <div className="max-w-3xl">
          <h2 id="transparencia" className="text-3xl font-semibold sm:text-4xl">{t.transparenciaTitulo}</h2>
          <p className="mt-4 text-lg text-muted">{t.transparenciaTexto}</p>
        </div>
      </Section>

      <Section alt labelledBy="faqs-inicio">
        <div className="flex items-end justify-between gap-4">
          <h2 id="faqs-inicio" className="text-3xl font-semibold sm:text-4xl">{t.faqsTitulo}</h2>
          <Link href={r.faqs} className="hidden font-semibold text-primary hover:underline sm:inline">{t.faqsCta} →</Link>
        </div>
        <div className="mt-8 max-w-3xl"><Faqs preguntas={faqs} /></div>
        <Link href={r.faqs} className="mt-6 inline-block font-semibold text-primary hover:underline sm:hidden">{t.faqsCta} →</Link>
      </Section>

      <section className="bg-primary text-on-primary">
        <Container className="flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold sm:text-4xl">{t.ctaFinalTitulo}</h2>
            <p className="mt-3 text-lg opacity-90">{t.ctaFinalTexto}</p>
          </div>
          <Link href={`${r.dona}?frecuencia=mensual`} className="rounded-full bg-surface px-7 py-3.5 font-semibold text-primary hover:opacity-90">
            {t.ctaFinalBoton}
          </Link>
        </Container>
      </section>
      <JsonLd data={faqJsonLd(faqs)} />
    </>
  );
}
