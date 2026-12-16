import Link from "next/link";
import { payphoneActivo, site, whatsappLink } from "@/content/site";
import { obtenerAnimal } from "@/lib/animales";
import { DonationForm } from "./donation-form";
import { Container, Faqs, PageHeader, Section } from "./ui";

/** Página de donación compartida por /dona y /en/donate. */
export async function DonaPage(props: {
  lang: "es" | "en";
  searchParams: Promise<{ frecuencia?: string; animal?: string }>;
  textos: {
    titulo: string;
    bajada: string;
    impactoTitulo: string;
    impacto: readonly { monto: string; texto: string }[];
    faqsTitulo: string;
    aviso?: string;
  };
  faqs: { pregunta: string; respuesta: string }[];
  terminosHref: string;
  otras?: { titulo: string; texto: string; cta: string; href: string }[];
  otrasTitulo?: string;
}) {
  const { frecuencia, animal: slug } = await props.searchParams;
  const animal = slug ? await obtenerAnimal(slug) : null;
  const t = props.textos;

  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Container className="grid gap-12 pb-16 lg:grid-cols-[1.1fr_1fr]">
        <div className="order-2 lg:order-1">
          <h2 className="text-2xl font-semibold">{t.impactoTitulo}</h2>
          <ul className="mt-6 space-y-4">
            {t.impacto.map((i) => (
              <li key={i.monto} className="flex gap-5 rounded-brand border border-border bg-surface p-5">
                <span className="font-display text-3xl font-semibold text-primary">{i.monto}</span>
                <span className="text-muted">{i.texto}</span>
              </li>
            ))}
          </ul>
          {t.aviso && <p className="mt-6 rounded-brand-sm bg-surface-alt p-4 text-sm text-muted">{t.aviso}</p>}
        </div>
        <div className="order-1 lg:order-2">
          <div id="formulario" className="rounded-brand border border-border bg-surface p-6 shadow-sm sm:p-8 lg:sticky lg:top-24">
            <DonationForm
              lang={props.lang}
              terminosHref={props.terminosHref}
              payphoneActivo={payphoneActivo}
              montosMensuales={site.montosMensuales}
              montosUnicos={site.montosUnicos}
              montoMinimo={site.montoMinimo}
              frecuenciaInicial={frecuencia === "unica" ? "unica" : "mensual"}
              animal={animal ? { slug: animal.slug, nombre: animal.nombre } : null}
              cuentas={site.cuentasBancarias}
              whatsappComprobante={whatsappLink(props.lang === "es" ? "Hola, envío el comprobante de mi donación." : "Hi, here is my donation receipt.")}
              emailContacto={site.email}
            />
          </div>
        </div>
      </Container>

      {props.otras && (
        <Section alt labelledBy="otras">
          <h2 id="otras" className="text-3xl font-semibold">{props.otrasTitulo}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {props.otras.map((o) => (
              <article key={o.titulo} className="rounded-brand bg-surface p-7">
                <h3 className="text-2xl font-semibold">{o.titulo}</h3>
                <p className="mt-2 text-muted">{o.texto}</p>
                <Link href={o.href} className="mt-4 inline-block font-semibold text-primary hover:underline">{o.cta} →</Link>
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section labelledBy="faqs-dona">
        <h2 id="faqs-dona" className="mb-8 text-3xl font-semibold">{t.faqsTitulo}</h2>
        <div className="max-w-3xl"><Faqs preguntas={props.faqs} /></div>
      </Section>
    </>
  );
}
