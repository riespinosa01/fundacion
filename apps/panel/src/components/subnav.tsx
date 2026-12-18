"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Pestañas de una sección. En móvil se desplazan a lo ancho sin cortar la página. */
export function Subnav({ items, etiqueta }: { items: { href: string; texto: string }[]; etiqueta: string }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  // La pestaña activa siempre a la vista, aunque esté al final en una pantalla angosta.
  useEffect(() => {
    ref.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);
  return (
    <nav ref={ref} aria-label={etiqueta} className="sin-barra -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-1 rounded-full bg-surface-alt p-1">
        {items.map((i) => {
          const activo = pathname === i.href;
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={activo ? "page" : undefined}
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-sm"
            >
              {i.texto}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
