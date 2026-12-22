import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { rifaPublica } from "@/lib/dominio/rifas";
import { dinero, fecha } from "@/lib/formato";
import { listaNumeros, numeroRifa, resumenPremios } from "@/lib/rifas";
import { TableroRifa } from "@/components/tablero-rifa";

/** Tablero público de una rifa: se comparte por WhatsApp o Instagram, sin cuenta. */
type Props = { params: Promise<{ slug: string }> };
const cargar = cache(rifaPublica);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const rifa = await cargar((await params).slug);
  return rifa ? { title: { absolute: rifa.titulo }, description: `${resumenPremios(rifa.premios)}. ${dinero(rifa.precioCentavos)} cada número.` } : {};
}

export default async function TableroPublico({ params }: Props) {
  await connection();
  const rifa = await cargar((await params).slug);
  if (!rifa) notFound();
  const sorteada = rifa.premios.some((x) => x.numero);
  const libres = rifa.total - rifa.tomados.length;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6">
        {rifa.fundacion && <p className="text-sm text-muted">{rifa.fundacion}</p>}
        <h1 className="font-display text-3xl font-semibold tracking-tight">{rifa.titulo}</h1>
        {rifa.descripcion && <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{rifa.descripcion}</p>}
        <p className="mt-3 text-sm text-muted">
          {dinero(rifa.precioCentavos)} cada número
          {rifa.fechaSorteo && ` · Sorteo: ${fecha(rifa.fechaSorteo)}`}
          {rifa.metodoSorteo && ` · ${rifa.metodoSorteo}`}
        </p>
      </header>
      {rifa.premios.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">{sorteada ? "Ganadores" : rifa.premios.length === 1 ? "Premio" : "Premios"}</h2>
          <ol className="divide-y divide-border rounded-xl border border-border bg-surface px-4">
            {rifa.premios.map((x, i) => (
              <li key={i} className="flex items-start justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="font-medium">{rifa.premios.length > 1 && `${i + 1}. `}{x.nombre}</span>
                  {x.donante && <span className="block text-sm text-muted">Donado por {x.donante}</span>}
                </span>
                {x.numero && (
                  <span className="shrink-0 text-right">
                    <strong className="rounded-md bg-ok px-2 py-0.5 tabular-nums text-on-primary">{numeroRifa(x.numero, rifa.total)}</strong>
                    {x.ganador && <span className="mt-1 block text-sm text-muted">{x.ganador}</span>}
                  </span>
                )}
              </li>
            ))}
          </ol>
          {rifa.evidenciaUrl && <p className="mt-2 text-sm"><a href={rifa.evidenciaUrl} className="text-primary underline" rel="noreferrer">Ver el sorteo</a></p>}
        </section>
      )}
      {!sorteada && (
        <p className="mb-6 rounded-xl bg-primary-soft px-4 py-3 text-primary">
          <strong>{libres === 1 ? "Queda 1 número libre." : `Quedan ${libres.toLocaleString("es-EC")} números libres.`}</strong> Los tachados ya están tomados.
        </p>
      )}
      <TableroRifa total={rifa.total} tomados={rifa.tomados} premios={rifa.premios} />
      {rifa.compradores.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Quiénes ya participan</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface px-4">
            {rifa.compradores.map((x) => (
              <li key={x.numeros[0]} className="py-2.5">
                <span className="font-medium">{x.nombre}</span>
                <span className="block text-sm tabular-nums text-muted">{listaNumeros(x.numeros, rifa.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
