import { numeroRifa } from "@/lib/rifas";

/** Todos los números. Los tomados van tachados: se distinguen sin depender del color. */
export function TableroRifa({ total, tomados, premios }: { total: number; tomados: number[]; premios: { numero: number | null }[] }) {
  const ocupados = new Set(tomados);
  const ganadores = new Set(premios.map((x) => x.numero));
  return (
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1 text-center text-sm tabular-nums">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const tomado = ocupados.has(n);
        const clase =
          ganadores.has(n) ? "bg-ok font-semibold text-on-primary"
          : tomado ? "bg-surface-alt text-muted line-through"
          : "border border-border bg-surface font-medium text-ink";
        return (
          <li key={n} className={`rounded-md py-1.5 ${clase}`}>
            {numeroRifa(n, total)}
            {ganadores.has(n) ? <span className="sr-only"> ganador</span> : tomado && <span className="sr-only"> tomado</span>}
          </li>
        );
      })}
    </ol>
  );
}
