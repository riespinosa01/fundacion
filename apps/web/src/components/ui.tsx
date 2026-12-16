import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[var(--brand-max-width)] px-5 sm:px-8 ${className}`}>{children}</div>;
}

const variantes = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  accent: "bg-accent text-on-accent hover:opacity-90",
  outline: "border border-ink/20 text-ink hover:border-ink/50 bg-surface",
  ghost: "text-primary hover:underline",
} as const;

export function botonClases(variante: keyof typeof variantes = "primary", extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold transition-colors disabled:opacity-60 ${variantes[variante]} ${extra}`;
}

export function ButtonLink({
  variante = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variante?: keyof typeof variantes }) {
  return <Link {...props} className={botonClases(variante, className)} />;
}

export function Section({
  children,
  className = "",
  alt = false,
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  alt?: boolean;
  id?: string;
  labelledBy?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${alt ? "bg-surface-alt" : ""} py-16 sm:py-20 ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}

export function PageHeader({ eyebrow, titulo, bajada }: { eyebrow?: string; titulo: string; bajada?: string }) {
  return (
    <header className="pt-12 pb-8 sm:pt-16">
      <Container>
        {eyebrow && <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>}
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">{titulo}</h1>
        {bajada && <p className="mt-5 max-w-2xl text-lg text-muted">{bajada}</p>}
      </Container>
    </header>
  );
}

export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function Faqs({ preguntas }: { preguntas: { pregunta: string; respuesta: string }[] }) {
  return (
    <div className="divide-y divide-border rounded-brand border border-border bg-surface">
      {preguntas.map((p) => (
        <details key={p.pregunta} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-lg font-semibold">
            <h3 className="font-sans text-lg font-semibold">{p.pregunta}</h3>
            <span aria-hidden className="mt-1 text-primary transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-muted leading-relaxed">{p.respuesta}</p>
        </details>
      ))}
    </div>
  );
}

export function ProseBlocks({ bloques }: { bloques: readonly { h: string; p: string }[] }) {
  return (
    <div className="prose-brand max-w-3xl">
      {bloques.map((b) => (
        <section key={b.h}>
          <h2>{b.h}</h2>
          <p>{b.p}</p>
        </section>
      ))}
    </div>
  );
}
