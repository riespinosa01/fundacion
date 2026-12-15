import { es } from "@/content/es";
import { site, whatsappLink } from "@/content/site";
import { rutas } from "@/lib/routes";
import { buildMetadata, migasJsonLd } from "@/lib/seo";
import { JsonLd, PageHeader, Section, botonClases } from "@/components/ui";

const t = es.contacto;
const r = rutas.es;

export const metadata = buildMetadata({ lang: "es", path: r.contacto, title: t.metaTitulo, description: t.metaDescripcion });

export default function Contacto() {
  return (
    <>
      <PageHeader titulo={t.titulo} bajada={t.bajada} />
      <Section className="!pt-0">
        <a href={whatsappLink()} target="_blank" rel="noopener" className={botonClases("accent")}>{t.whatsapp}</a>
        <dl className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-sm font-semibold">{t.email}</dt>
            <dd className="mt-2 text-muted"><a href={`mailto:${site.email}`} className="hover:text-ink">{site.email}</a></dd>
          </div>
          <div>
            <dt className="text-sm font-semibold">{t.redes}</dt>
            <dd className="mt-2 space-y-1 text-muted">
              <a href={site.redes.instagram} rel="me noopener" target="_blank" className="block hover:text-ink">Instagram</a>
              <a href={site.redes.facebook} rel="me noopener" target="_blank" className="block hover:text-ink">Facebook</a>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold">{t.ubicacion}</dt>
            <dd className="mt-2 text-muted">{t.ubicacionTexto}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold">{t.horario}</dt>
            <dd className="mt-2 text-muted">{t.horarioTexto}</dd>
          </div>
        </dl>
        <aside className="mt-14 max-w-3xl rounded-brand border border-border bg-warning-soft p-6">
          <h2 className="text-xl font-semibold">{t.rescateTitulo}</h2>
          <p className="mt-2 text-muted">{t.rescateTexto}</p>
        </aside>
      </Section>
      <JsonLd data={migasJsonLd([{ nombre: es.nav.inicio, path: r.inicio }, { nombre: es.nav.contacto, path: r.contacto }])} />
    </>
  );
}
