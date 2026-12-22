"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type ItemNav = { href: string; texto: string };

function activo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Escritorio: lista vertical en la barra lateral. */
export function Nav({ items }: { items: ItemNav[] }) {
  const pathname = usePathname();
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

const ICONO: Record<string, string> = {
  "/": "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  "/animales": "M7 9.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Zm10 0a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM4 13.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Zm16 0a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM12 12c-2.8 0-5 3.2-5 5.3 0 1.6 1.3 2.2 2.6 2.2.9 0 1.6-.4 2.4-.4s1.5.4 2.4.4c1.3 0 2.6-.6 2.6-2.2C17 15.2 14.8 12 12 12Z",
  "/adopciones": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  "/personas": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6m1-9a3 3 0 1 0 0-6m2 15c0-2.6-1.4-4.8-3.5-5.6",
  "/guiones": "M4 7.5h11v9H4zM15 11l5-3v8l-5-3",
  "/finanzas": "M4 19.5h16M6.5 16V11m5 5V7m5 9v-6",
};

function Icono({ href }: { href: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONO[href] ?? "M5 7h14M5 12h14M5 17h14"} />
    </svg>
  );
}

/**
 * Móvil: barra inferior al alcance del pulgar con las secciones principales;
 * el resto, la cuenta y Salir van en "Más".
 */
export function NavMovil({ items, cuenta }: { items: ItemNav[]; cuenta: React.ReactNode }) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const principales = items.filter((i) => i.href in ICONO).slice(0, 4);
  const resto = items.filter((i) => !principales.includes(i));
  const enResto = resto.some((i) => activo(pathname, i.href));

  useEffect(() => setAbierto(false), [pathname]);

  return (
    <>
      {abierto && (
        <div className="fixed inset-0 z-30 lg:hidden" role="dialog" aria-modal="true" aria-label="Más secciones">
          <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-ink/30" onClick={() => setAbierto(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-surface px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 shadow-lg">
            {resto.length > 0 && (
              <nav aria-label="Más secciones" className="mb-4 grid gap-1">
                {resto.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    aria-current={activo(pathname, i.href) ? "page" : undefined}
                    className="rounded-lg px-3 py-3 font-medium hover:bg-surface-alt aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
                  >
                    {i.texto}
                  </Link>
                ))}
              </nav>
            )}
            <div className="border-t border-border pt-4">{cuenta}</div>
          </div>
        </div>
      )}
      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {principales.map((i) => (
            <li key={i.href} className="flex-1">
              <Link
                href={i.href}
                aria-current={activo(pathname, i.href) ? "page" : undefined}
                className="flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium text-muted aria-[current=page]:text-primary"
              >
                <Icono href={i.href} />
                {i.texto}
              </Link>
            </li>
          ))}
          <li className="flex-1">
            <button
              type="button"
              aria-expanded={abierto}
              onClick={() => setAbierto((v) => !v)}
              className={`flex w-full flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium ${abierto || enResto ? "text-primary" : "text-muted"}`}
            >
              <Icono href="mas" />
              Más
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
