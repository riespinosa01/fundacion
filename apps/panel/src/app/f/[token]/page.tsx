import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { fichaCompartida } from "@/lib/dominio/salud";
import { ESPECIE, SEXO, TAMANO, TIPO_EVENTO, edad, fecha, fechaHora } from "@/lib/formato";
import { EstadoRefuerzo } from "@/components/salud";
import { Dato, Datos, Tarjeta } from "@/components/ui";

/**
 * Ficha médica compartida: la ve un veterinario o un hogar sin cuenta. El
 * token de la URL es la autorización; vence o se revoca desde el panel.
 */
export const metadata: Metadata = { title: "Ficha médica", referrer: "no-referrer" };

type Props = { params: Promise<{ token: string }> };

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="max-w-sm text-center">
        <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
        <p className="mt-2 text-muted">{texto}</p>
      </div>
    </main>
  );
}

export default async function FichaCompartida({ params }: Props) {
  await connection();
  const { token } = await params;
  const datos = await fichaCompartida(token);
  if (!datos) notFound();
  if (datos.vencido) {
    return <Aviso titulo="Este enlace ya no está activo" texto="Venció o fue revocado. Pide uno nuevo a la fundación." />;
  }

  const { animal, ficha, tratamientosActivos, tratamientosAnteriores, pesos, preventivos, consultas, hogar, fundacion } = datos;
  const peso = pesos[0];
  const vistos = new Set<string>();
  const ultimos = preventivos.filter((p) => {
    const clave = `${p.tipo}|${(p.producto ?? "").trim().toLowerCase()}`;
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6">
        <p className="text-sm text-muted">Ficha médica{fundacion ? ` · ${fundacion.nombre}` : ""}</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{animal.nombre}</h1>
        <p className="mt-1 text-muted">
          {ESPECIE[animal.especie]} · {SEXO[animal.sexo].toLowerCase()} · {edad(animal.fechaNacimientoEstimada)}
          {peso && ` · ${peso.kg.toLocaleString("es-EC")} kg (${fecha(peso.fecha)})`}
        </p>
      </header>

      {ficha?.advertenciasManejo && (
        <div role="note" className="mb-5 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-warn">Cuidado al manipularlo</p>
          <p className="mt-1 whitespace-pre-line text-[15px]">{ficha.advertenciasManejo}</p>
        </div>
      )}

      <div className="space-y-5">
        <Tarjeta titulo="Datos clínicos">
          <Datos>
            <Dato etiqueta="Alergias">{ficha?.alergias ?? "Ninguna registrada"}</Dato>
            <Dato etiqueta="Condiciones crónicas">{ficha?.condicionesCronicas ?? "Ninguna registrada"}</Dato>
            <Dato etiqueta="Esterilizado">{animal.esterilizado ? "Sí" : "No"}</Dato>
            <Dato etiqueta="Tamaño y color">{[animal.tamano ? TAMANO[animal.tamano] : null, animal.color].filter(Boolean).join(", ") || null}</Dato>
            {ficha?.alimentacion && <Dato etiqueta="Alimentación">{ficha.alimentacion}</Dato>}
            {animal.microchip && <Dato etiqueta="Microchip">{animal.microchip}</Dato>}
            {ficha?.veterinario && <Dato etiqueta="Veterinario de referencia">{ficha.veterinario}</Dato>}
            {ficha?.notas && (
              <div className="sm:col-span-2">
                <Dato etiqueta="Notas">
                  <span className="whitespace-pre-line">{ficha.notas}</span>
                </Dato>
              </div>
            )}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Tratamientos activos">
          {tratamientosActivos.length === 0 ? (
            <p className="text-sm text-muted">Ninguno.</p>
          ) : (
            <ul className="divide-y divide-border">
              {tratamientosActivos.map((t) => (
                <li key={t.id} className="py-2.5 text-sm first:pt-0">
                  <p className="font-semibold">{t.medicamento}</p>
                  <p>{[t.dosis, t.frecuencia, t.via].filter(Boolean).join(" · ")}</p>
                  <p className="text-xs text-muted">
                    Desde {fecha(t.desde)} {t.hasta ? `hasta ${fecha(t.hasta)}` : "· hasta nuevo aviso"}
                    {t.indicadoPor && ` · indicó ${t.indicadoPor}`}
                  </p>
                  {t.notas && <p className="mt-0.5 whitespace-pre-line text-xs">{t.notas}</p>}
                </li>
              ))}
            </ul>
          )}
          {tratamientosAnteriores.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-muted">Tratamientos anteriores ({tratamientosAnteriores.length})</summary>
              <ul className="mt-2 space-y-1 text-sm">
                {tratamientosAnteriores.map((t) => (
                  <li key={t.id}>
                    {t.medicamento}
                    {t.dosis && ` (${t.dosis})`} <span className="text-muted">· {fecha(t.desde)} – {fecha(t.hasta)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Tarjeta>

        <Tarjeta titulo="Vacunas y desparasitaciones">
          {ultimos.length === 0 ? (
            <p className="text-sm text-muted">Sin registros.</p>
          ) : (
            <ul className="divide-y divide-border">
              {ultimos.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 py-2.5 text-sm first:pt-0">
                  <span className="min-w-0">
                    <span className="font-semibold">{p.producto ?? TIPO_EVENTO[p.tipo]}</span>
                    <span className="text-muted"> · {TIPO_EVENTO[p.tipo].toLowerCase()} · {fecha(p.fecha)}</span>
                  </span>
                  {p.proximaFecha && (
                    <span className="shrink-0 text-right text-xs">
                      <span className="mb-0.5 block text-muted">Refuerzo</span>
                      <EstadoRefuerzo proximaFecha={p.proximaFecha} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Consultas y cirugías">
          {consultas.length === 0 ? (
            <p className="text-sm text-muted">Sin registros.</p>
          ) : (
            <ol className="space-y-3">
              {consultas.map((c) => (
                <li key={c.id} className="text-sm">
                  <p>
                    <span className="font-semibold">{TIPO_EVENTO[c.tipo]}</span>
                    <span className="text-muted"> · {fecha(c.fecha)}</span>
                  </p>
                  {c.descripcion && <p className="whitespace-pre-line">{c.descripcion}</p>}
                </li>
              ))}
            </ol>
          )}
        </Tarjeta>

        {pesos.length > 1 && (
          <Tarjeta titulo="Peso">
            <ul className="space-y-1 text-sm tabular-nums">
              {pesos.map((p) => (
                <li key={p.id}>
                  {fecha(p.fecha)}: {p.kg.toLocaleString("es-EC")} kg
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}

        {(hogar || fundacion?.whatsapp) && (
          <Tarjeta titulo="Contacto">
            <Datos>
              {hogar && (
                <Dato etiqueta="Hogar donde está">
                  {hogar.nombre}
                  {hogar.sector && <span className="text-muted"> · {hogar.sector}</span>}
                  {hogar.whatsapp && (
                    <a href={`https://wa.me/${hogar.whatsapp.replace(/\D/g, "")}`} className="block text-primary hover:underline">
                      {hogar.whatsapp}
                    </a>
                  )}
                </Dato>
              )}
              {fundacion?.whatsapp && (
                <Dato etiqueta="Fundación">
                  <a href={`https://wa.me/${fundacion.whatsapp.replace(/\D/g, "")}`} className="text-primary hover:underline">
                    {fundacion.whatsapp}
                  </a>
                </Dato>
              )}
            </Datos>
          </Tarjeta>
        )}
      </div>

      <p className="mt-8 text-center text-xs text-muted">Enlace de solo lectura. Vence el {fechaHora(datos.expiraAt)}.</p>
    </main>
  );
}
