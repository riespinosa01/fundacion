import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { es } from "@/content/es";
import { site, whatsappLink } from "@/content/site";
import { rutas } from "@/lib/routes";
import { absUrl, buildMetadata, migasJsonLd } from "@/lib/seo";
import { edadTexto, listarAnimales, obtenerAnimal } from "@/lib/animales";
import { Formulario } from "@/components/formularios";
import { ButtonLink, Container, JsonLd } from "@/components/ui";

const t = es.animal;
const r = rutas.es;
export const revalidate = 300;

export async function generateStaticParams() {
  return (await listarAnimales()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await obtenerAnimal(slug);
  if (!a) return {};
  const especie = t.especies[a.especie].toLowerCase();
  return buildMetadata({
    lang: "es",
    path: `${r.adopta}/${a.slug}`,
    title: `Adopta a ${a.nombre}, ${especie} en ${site.ciudad} | ${site.nombre}`,
    description: `${a.nombre} es un ${especie} rescatado que busca familia en ${site.ciudad}. ${a.personalidad ?? ""}`.slice(0, 158),
    image: a.fotos[0]?.url.startsWith("http") ? a.fotos[0].url : undefined,
  });
}

export default async function Animal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await obtenerAnimal(slug);
  if (!a) notFound();
  const adoptable = a.estado === "en_adopcion" || a.estado === "en_hogar_temporal";
  const url = absUrl(`${r.adopta}/${a.slug}`);

  const datos = [
    { k: t.edad, v: edadTexto(a.fechaNacimientoEstimada) },
    { k: t.sexo, v: t.sexos[a.sexo] },
    { k: t.tamano, v: a.tamano ? t.tamanos[a.tamano] : "—" },
    { k: t.esterilizado, v: a.esterilizado ? t.si : t.no },
  ];

  return (
    <article>
      <Container className="py-8">
        <nav aria-label="Migas" className="text-sm text-muted">
          <Link href={r.adopta} className="hover:text-ink">← {t.volver}</Link>
        </nav>
      </Container>
      <Container className="grid gap-10 pb-16 lg:grid-cols-2">
        <div className="space-y-3">
          {a.fotos.map((f, i) => (
            <div key={f.url + i} className="relative aspect-square overflow-hidden rounded-brand bg-surface-alt">
              <Image src={f.url} alt={f.alt} fill sizes="(min-width:1024px) 50vw, 100vw" priority={i === 0} unoptimized={f.url.endsWith(".svg")} className="object-cover" />
            </div>
          ))}
        </div>
        <div>
          {t.estados[a.estado] && (
            <p className="mb-3 inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">{t.estados[a.estado]}</p>
          )}
          <h1 className="text-4xl font-semibold sm:text-5xl">{a.nombre}</h1>
          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-brand border border-border bg-surface p-5 sm:grid-cols-4">
            {datos.map((d) => (
              <div key={d.k}>
                <dt className="text-xs uppercase tracking-wider text-muted">{d.k}</dt>
                <dd className="mt-1 font-semibold">{d.v}</dd>
              </div>
            ))}
          </dl>

          {a.historia && (<><h2 className="mt-8 text-2xl font-semibold">{t.historia}</h2><p className="mt-3 text-muted leading-relaxed">{a.historia}</p></>)}
          {a.personalidad && (<><h2 className="mt-8 text-2xl font-semibold">{t.personalidad}</h2><p className="mt-3 text-muted leading-relaxed">{a.personalidad}</p></>)}
          {a.necesidadesEspeciales && (<><h2 className="mt-8 text-2xl font-semibold">{t.necesidades}</h2><p className="mt-3 text-muted leading-relaxed">{a.necesidadesEspeciales}</p></>)}

          <div className="mt-8 flex flex-wrap gap-3">
            {adoptable && <ButtonLink href="#solicitud">{t.solicitar}</ButtonLink>}
            <a href={whatsappLink(`${a.nombre}: ${url}`)} target="_blank" rel="noopener" className="inline-flex items-center rounded-full border border-ink/20 px-6 py-3 font-semibold hover:border-ink/50">
              {t.compartir}
            </a>
          </div>

          <aside className="mt-10 rounded-brand bg-accent-soft p-6">
            <h2 className="text-xl font-semibold">{t.apadrinar(a.nombre)}</h2>
            <p className="mt-2 text-muted">{t.apadrinarTexto(a.nombre)}</p>
            <ButtonLink href={`${r.dona}?frecuencia=mensual&animal=${a.slug}`} variante="accent" className="mt-4">
              {t.apadrinar(a.nombre)}
            </ButtonLink>
          </aside>
        </div>
      </Container>

      {adoptable && (
        <section id="solicitud" className="bg-surface-alt py-16">
          <Container className="max-w-2xl">
            <h2 className="text-3xl font-semibold">{es.formularios.solicitudTitulo(a.nombre)}</h2>
            <div className="mt-8"><Formulario tipo="adopcion" animalSlug={a.slug} /></div>
          </Container>
        </section>
      )}
      <JsonLd
        data={migasJsonLd([
          { nombre: es.nav.inicio, path: r.inicio },
          { nombre: es.nav.adopta, path: r.adopta },
          { nombre: a.nombre, path: `${r.adopta}/${a.slug}` },
        ])}
      />
    </article>
  );
}
