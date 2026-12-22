"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type ItemNav = {
  href: string;
  texto: string;
  /** Orden en la barra del teléfono; sin él, va en "Más". */
  movil?: number;
  /** Cuántas cosas esperan que alguien actúe. 0 no se muestra. */
  pendientes?: number;
};
export type GrupoNav = { titulo?: string; alPie?: boolean; items: ItemNav[] };

/** Con pocas opciones los títulos de grupo estorban más de lo que ayudan. */
const MIN_PARA_TITULOS = 6;

function activo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Contador({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-on-primary ${className}`}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> {n === 1 ? "pendiente" : "pendientes"}</span>
    </span>
  );
}

/** Escritorio: áreas agrupadas en la barra lateral; administración, al pie. */
export function Nav({ grupos }: { grupos: GrupoNav[] }) {
  const pathname = usePathname();
  const conTitulos = grupos.reduce((n, g) => n + g.items.length, 0) >= MIN_PARA_TITULOS;
  return (
    <nav aria-label="Secciones" className={`flex flex-1 flex-col ${conTitulos ? "gap-5" : "gap-0.5"}`}>
      {grupos.map((g, i) => (
        <div key={g.titulo ?? i} role="group" aria-label={g.titulo} className={g.alPie ? "mt-auto" : undefined}>
          {conTitulos && g.titulo && (
            <p aria-hidden className="mb-1 px-3 text-xs font-medium text-muted">
              {g.titulo}
            </p>
          )}
          <div className="space-y-0.5">
            {g.items.map((x) => (
              <Link
                key={x.href}
                href={x.href}
                aria-current={activo(pathname, x.href) ? "page" : undefined}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink/80 hover:bg-surface-alt hover:text-ink aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
              >
                <Icono href={x.href} />
                {x.texto}
                <Contador n={x.pendientes} className="ml-auto" />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

const ICONO: Record<string, string> = {
  "/": "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  "/animales": "M7 9.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Zm10 0a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM4 13.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Zm16 0a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM12 12c-2.8 0-5 3.2-5 5.3 0 1.6 1.3 2.2 2.6 2.2.9 0 1.6-.4 2.4-.4s1.5.4 2.4.4c1.3 0 2.6-.6 2.6-2.2C17 15.2 14.8 12 12 12Z",
  "/adopciones": "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  "/personas": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6m1-9a3 3 0 1 0 0-6m2 15c0-2.6-1.4-4.8-3.5-5.6",
  "/contenido": "M4 7.5h11v9H4zM15 11l5-3v8l-5-3",
  "/finanzas": "M4 19.5h16M6.5 16V11m5 5V7m5 9v-6",
  "/rifas": "M4 7.5h16v3a1.75 1.75 0 0 0 0 3.5v3H4v-3a1.75 1.75 0 0 0 0-3.5v-3ZM14 8v1.5m0 2v1.5m0 2v1.5",
  "/usuarios": "M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 20c0-3.6 3.1-6 7-6s7 2.4 7 6",
  "/auditoria": "M12 7.5V12l3 2M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z",
};

function Icono({ href }: { href: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONO[href] ?? "M5 7h14M5 12h14M5 17h14"} />
    </svg>
  );
}

/**
 * Móvil: barra inferior al alcance del pulgar con hasta cuatro secciones según
 * el rol; el resto, la cuenta y Salir van en "Más", con los mismos grupos.
 */
export function NavMovil({ grupos, cuenta }: { grupos: GrupoNav[]; cuenta: React.ReactNode }) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const principales = grupos
    .flatMap((g) => g.items)
    .filter((i) => i.movil !== undefined)
    .sort((a, b) => a.movil! - b.movil!)
    .slice(0, 4);
  const resto = grupos.map((g) => ({ ...g, items: g.items.filter((i) => !principales.includes(i)) })).filter((g) => g.items.length > 0);
  const enResto = resto.flatMap((g) => g.items);
  const activoEnResto = enResto.some((i) => activo(pathname, i.href));
  const pendientesEnResto = enResto.reduce((n, i) => n + (i.pendientes ?? 0), 0);

  useEffect(() => setAbierto(false), [pathname]);

  return (
    <>
      {abierto && (
        <div className="fixed inset-0 z-30 lg:hidden" role="dialog" aria-modal="true" aria-label="Más secciones">
          <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-ink/30" onClick={() => setAbierto(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-dvh overflow-y-auto rounded-t-2xl bg-surface px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 shadow-lg">
            {resto.length > 0 && (
              <nav aria-label="Más secciones" className="mb-4 space-y-4">
                {resto.map((g, i) => (
                  <div key={g.titulo ?? i} role="group" aria-label={g.titulo}>
                    {resto.length > 1 && g.titulo && (
                      <p aria-hidden className="px-3 pb-1 text-xs font-medium text-muted">
                        {g.titulo}
                      </p>
                    )}
                    {g.items.map((x) => (
                      <Link
                        key={x.href}
                        href={x.href}
                        aria-current={activo(pathname, x.href) ? "page" : undefined}
                        className="flex items-center gap-3 rounded-lg px-3 py-3 font-medium hover:bg-surface-alt aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
                      >
                        <Icono href={x.href} />
                        {x.texto}
                        <Contador n={x.pendientes} className="ml-auto" />
                      </Link>
                    ))}
                  </div>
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
                className="relative flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium text-muted aria-[current=page]:text-primary"
              >
                <Icono href={i.href} />
                {i.texto}
                <Contador n={i.pendientes} className="absolute left-1/2 top-0.5 ml-1.5" />
              </Link>
            </li>
          ))}
          <li className="flex-1">
            <button
              type="button"
              aria-expanded={abierto}
              onClick={() => setAbierto((v) => !v)}
              className={`relative flex w-full flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium ${abierto || activoEnResto ? "text-primary" : "text-muted"}`}
            >
              <Icono href="mas" />
              Más
              <Contador n={pendientesEnResto} className="absolute left-1/2 top-0.5 ml-1.5" />
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
