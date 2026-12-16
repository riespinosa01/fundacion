"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemNav = { href: string; texto: string };

function activo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Nav({ items, movil = false }: { items: ItemNav[]; movil?: boolean }) {
  const pathname = usePathname();
  if (movil) {
    return (
      <nav aria-label="Secciones" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={activo(pathname, i.href) ? "page" : undefined}
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-muted aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
          >
            {i.texto}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Secciones" className="space-y-0.5">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={activo(pathname, i.href) ? "page" : undefined}
          className="block rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-alt hover:text-ink aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
        >
          {i.texto}
        </Link>
      ))}
    </nav>
  );
}
