import Link from "next/link";
import { Container, ButtonLink } from "./ui";
import { site } from "@/content/site";

type Item = { href: string; label: string };

export function Header({
  items,
  cta,
  menu,
  saltar,
  extra,
  inicio,
}: {
  items: Item[];
  cta: Item;
  menu: string;
  saltar: string;
  extra?: Item & { lang: string };
  inicio: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {saltar}
      </a>
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href={inicio} className="font-display text-xl font-semibold" aria-label={site.nombre}>
          {/* TODO-DISEÑO: reemplazar por el logo (public/logo.svg) */}
          {site.nombreCorto}
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-6 md:flex">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="text-sm font-medium text-ink/80 hover:text-ink">
              {i.label}
            </Link>
          ))}
          {extra && (
            <Link href={extra.href} hrefLang={extra.lang} lang={extra.lang} className="text-sm font-medium text-muted hover:text-ink">
              {extra.label}
            </Link>
          )}
          <ButtonLink href={cta.href} className="!px-5 !py-2 text-sm">
            {cta.label}
          </ButtonLink>
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-full border border-border px-4 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            {menu}
          </summary>
          <nav aria-label="Principal" className="absolute right-0 mt-2 flex w-56 flex-col gap-1 rounded-brand border border-border bg-surface p-3 shadow-lg">
            {items.map((i) => (
              <Link key={i.href} href={i.href} className="rounded px-3 py-2 hover:bg-surface-alt">
                {i.label}
              </Link>
            ))}
            {extra && (
              <Link href={extra.href} hrefLang={extra.lang} lang={extra.lang} className="rounded px-3 py-2 text-muted hover:bg-surface-alt">
                {extra.label}
              </Link>
            )}
            <ButtonLink href={cta.href} className="mt-2 text-sm">
              {cta.label}
            </ButtonLink>
          </nav>
        </details>
      </Container>
    </header>
  );
}
