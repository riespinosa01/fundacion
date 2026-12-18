import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const variantes = {
  primario: "bg-primary text-on-primary hover:bg-primary-hover",
  secundario: "border border-border bg-surface text-ink hover:border-ink/40",
  peligro: "border border-danger/30 bg-surface text-danger hover:bg-danger-soft",
  fantasma: "text-primary hover:bg-primary-soft",
} as const;
export type Variante = keyof typeof variantes;

export function botonClases(variante: Variante = "primario", extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variantes[variante]} ${extra}`;
}

export function BotonLink({ variante = "primario", className = "", ...props }: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link {...props} className={botonClases(variante, className)} />;
}

export function PageHeader({
  titulo,
  descripcion,
  acciones,
  volver,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  volver?: { href: string; texto: string };
}) {
  return (
    <header className="mb-6">
      {volver && (
        <Link href={volver.href} className="mb-2 inline-block text-sm text-muted hover:text-ink">
          ← {volver.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{titulo}</h1>
          {descripcion && <p className="mt-1 text-muted">{descripcion}</p>}
        </div>
        {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
      </div>
    </header>
  );
}

export function Tarjeta({
  titulo,
  acciones,
  children,
  className = "",
}: {
  titulo?: ReactNode;
  acciones?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-border bg-surface ${className}`}>
      {(titulo || acciones) && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          {titulo && <h2 className="min-w-0 text-base font-semibold">{titulo}</h2>}
          {acciones}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

const tonos = {
  neutro: "bg-surface-alt text-ink",
  info: "bg-primary-soft text-primary",
  alerta: "bg-warn-soft text-warn",
  exito: "bg-ok-soft text-ok",
  peligro: "bg-danger-soft text-danger",
  apagado: "bg-surface-alt text-muted",
} as const;
export type Tono = keyof typeof tonos;

export function Badge({ tono = "neutro", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tonos[tono]}`}>
      {children}
    </span>
  );
}

const claseInput =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-[15px] text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

function Etiqueta({ label, ayuda, children }: { label: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-muted">{ayuda}</span>}
    </label>
  );
}

export function Campo({ label, ayuda, ...props }: ComponentProps<"input"> & { label: string; ayuda?: string }) {
  return (
    <Etiqueta label={label} ayuda={ayuda}>
      <input {...props} className={claseInput} />
    </Etiqueta>
  );
}

export function CampoTexto({ label, ayuda, ...props }: ComponentProps<"textarea"> & { label: string; ayuda?: string }) {
  return (
    <Etiqueta label={label} ayuda={ayuda}>
      <textarea rows={3} {...props} className={claseInput} />
    </Etiqueta>
  );
}

export function CampoSelect({
  label,
  ayuda,
  opciones,
  vacio,
  ...props
}: ComponentProps<"select"> & {
  label: string;
  ayuda?: string;
  opciones: Record<string, string> | [string, string][];
  /** Texto de la opción vacía; sin él no hay opción vacía. */
  vacio?: string;
}) {
  const lista = Array.isArray(opciones) ? opciones : Object.entries(opciones);
  return (
    <Etiqueta label={label} ayuda={ayuda}>
      <select {...props} className={claseInput}>
        {vacio !== undefined && <option value="">{vacio}</option>}
        {lista.map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
    </Etiqueta>
  );
}

export function Casilla({ label, ayuda, ...props }: ComponentProps<"input"> & { label: ReactNode; ayuda?: string }) {
  return (
    <label className="flex items-start gap-2.5">
      <input type="checkbox" {...props} className="mt-0.5 size-4 accent-[var(--primary)]" />
      <span>
        <span className="text-sm font-medium">{label}</span>
        {ayuda && <span className="block text-xs text-muted">{ayuda}</span>}
      </span>
    </label>
  );
}

export function Vacio({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center">
      <p className="font-semibold">{titulo}</p>
      {texto && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{texto}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

export function Datos({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">{children}</dl>;
}

export function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{etiqueta}</dt>
      <dd className="mt-0.5">{children ?? "—"}</dd>
    </div>
  );
}
