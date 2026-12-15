import Link from "next/link";
import { Container } from "./ui";
import { site } from "@/content/site";

type Grupo = { titulo: string; links: { href: string; label: string; lang?: string }[] };

export function Footer({ resumen, grupos, legal }: { resumen: string; grupos: Grupo[]; legal: string }) {
  return (
    <footer className="mt-20 border-t border-border bg-surface-alt">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-xl font-semibold">{site.nombre}</p>
          <p className="mt-3 max-w-sm text-sm text-muted">{resumen}</p>
          {/* NAP: nombre, lugar y contacto idénticos en todo el sitio (SEO local). */}
          <address className="mt-4 text-sm not-italic text-muted">
            {site.ciudad}, Ecuador
            <br />
            <a href={`mailto:${site.email}`} className="hover:text-ink">{site.email}</a>
          </address>
        </div>
        {grupos.map((g) => (
          <nav key={g.titulo} aria-label={g.titulo}>
            <p className="text-sm font-semibold">{g.titulo}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} hrefLang={l.lang} className="text-muted hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="border-t border-border py-6 text-xs text-muted">{legal}</Container>
    </footer>
  );
}
