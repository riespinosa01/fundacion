import Image from "next/image";
import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { ButtonLink, Container, Section } from "@/components/ui";

const t = en.inicio;
const r = rutas.en;

export const metadata = buildMetadata({ lang: "en", path: r.inicio, title: t.metaTitulo, description: t.metaDescripcion });

export default function Home() {
  return (
    <>
      <section>
        <Container className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">{t.eyebrow}</p>
            <h1 className="text-4xl font-semibold leading-[1.1] sm:text-6xl">{t.titulo}</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">{t.bajada}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={`${r.dona}?frecuencia=mensual`}>{t.cta}</ButtonLink>
              <ButtonLink href={r.nosotros} variante="outline">{t.ctaSecundario}</ButtonLink>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--brand-radius)*2)] bg-surface-alt">
            <Image src="/placeholders/hero.svg" alt="[Main photo: a rescued dog]" fill priority unoptimized className="object-cover" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="numbers" className="border-y border-border bg-surface">
        <Container className="py-10">
          <h2 id="numbers" className="sr-only">{t.cifrasTitulo}</h2>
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

      <Section labelledBy="why">
        <h2 id="why" className="text-3xl font-semibold sm:text-4xl">{t.porQueTitulo}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.porQue.map((p) => (
            <article key={p.titulo} className="rounded-brand border border-border bg-surface p-7">
              <h3 className="text-2xl font-semibold">{p.titulo}</h3>
              <p className="mt-3 text-muted">{p.texto}</p>
            </article>
          ))}
        </div>
      </Section>

      <section className="bg-primary text-on-primary">
        <Container className="flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-2xl text-3xl font-semibold sm:text-4xl">{t.ctaFinalTitulo}</h2>
          <a href={`${r.dona}?frecuencia=mensual`} className="rounded-full bg-surface px-7 py-3.5 font-semibold text-primary hover:opacity-90">
            {t.ctaFinalBoton}
          </a>
        </Container>
      </section>
    </>
  );
}
