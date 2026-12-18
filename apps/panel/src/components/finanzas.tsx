import type { ReactNode } from "react";

/** Una cifra clave con su explicación corta. */
export function Cifra({
  etiqueta,
  valor,
  detalle,
  tono = "neutro",
}: {
  etiqueta: string;
  valor: ReactNode;
  detalle?: ReactNode;
  tono?: "neutro" | "bien" | "mal";
}) {
  const color = tono === "bien" ? "text-ok" : tono === "mal" ? "text-danger" : "text-ink";
  return (
    <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
      <p className="text-xs font-medium text-muted sm:text-sm">{etiqueta}</p>
      <p className={`mt-1 font-display text-xl font-semibold tabular-nums sm:text-2xl ${color}`}>{valor}</p>
      {detalle && <p className="mt-1 text-xs leading-snug text-muted">{detalle}</p>}
    </div>
  );
}

/** Barra de avance. `marca` dibuja una línea (p. ej. el tiempo transcurrido). */
export function Barra({ pct, marca, tono = "primario", etiqueta }: { pct: number; marca?: number; tono?: "primario" | "ok" | "alerta" | "peligro"; etiqueta: string }) {
  const color = { primario: "bg-primary", ok: "bg-ok", alerta: "bg-warn", peligro: "bg-danger" }[tono];
  const ancho = Math.max(0, Math.min(100, pct));
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative h-2.5 w-full overflow-hidden rounded-full bg-surface-alt"
    >
      <div className={`h-full rounded-full ${color}`} style={{ width: `${ancho}%` }} />
      {marca !== undefined && (
        <div className="absolute inset-y-0 w-0.5 bg-ink/60" style={{ left: `${Math.max(0, Math.min(100, marca))}%` }} title="Tiempo transcurrido" />
      )}
    </div>
  );
}
