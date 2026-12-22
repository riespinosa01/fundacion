import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { ErrorDominio, hoyQuito } from "@/lib/dominio/base";
import { fichaMedica, veterinarios } from "@/lib/dominio/salud";
import { ESTADO_ANIMAL, TIPO_EVENTO, TONO_ESTADO, esUuid, fecha, fechaHora } from "@/lib/formato";
import { BotonEnviar, Formulario } from "@/components/formulario";
import { CrearEnlaceFicha } from "@/components/enlace-ficha";
import { EstadoRefuerzo } from "@/components/salud";
import { Badge, Campo, CampoSelect, CampoTexto, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { crearEnlaceFicha, guardarDatosClinicos, registrarPeso, registrarTratamiento, revocarEnlaceFicha, terminarTratamiento } from "../../acciones";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!esUuid(id)) return { title: "Ficha médica" };
  const [a] = await db().select({ nombre: schema.animales.nombre }).from(schema.animales).where(eq(schema.animales.id, id));
  return { title: a ? `Ficha médica de ${a.nombre}` : "Ficha médica" };
}

export default async function FichaMedica({ params }: Props) {
  const usuario = await requerirPermiso("animales:ver");
  const { id } = await params;
  if (!esUuid(id)) notFound();

  let datos;
  try {
    datos = await fichaMedica({ ...usuario, tipo: "humano" }, id);
  } catch (e) {
    if (e instanceof ErrorDominio) notFound();
    throw e;
  }
  const { animal, ficha, tratamientosActivos, tratamientosAnteriores, pesos, preventivos, consultas, enlacesVigentes } = datos;
  const editar = usuario.permisos.has("animales:editar") && !animal.archivadoAt;
  const vets = editar ? await veterinarios(ficha?.veterinarioId) : [];
  const [hogar] = await db().select({ hogarActualId: schema.animales.hogarActualId }).from(schema.animales).where(eq(schema.animales.id, id));
  const hoy = hoyQuito();

  // Para los preventivos, la última aplicación de cada producto es la que cuenta.
  const vistos = new Set<string>();
  const vigentes = new Set(
    preventivos
      .filter((p) => {
        const clave = `${p.tipo}|${(p.producto ?? "").trim().toLowerCase()}`;
        if (vistos.has(clave)) return false;
        vistos.add(clave);
        return true;
      })
      .map((p) => p.id),
  );

  const peso = pesos[0];
  const anterior = pesos[1];

  return (
    <>
      <PageHeader
        volver={{ href: `/animales/${id}`, texto: animal.nombre }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            Ficha médica
            <Badge tono={TONO_ESTADO[animal.estado]}>{ESTADO_ANIMAL[animal.estado]}</Badge>
          </span>
        }
        descripcion={`${animal.nombre} · solo para el equipo y para quien reciba un enlace. No se muestra en la web.`}
      />

      {ficha?.advertenciasManejo && (
        <div role="note" className="mb-5 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-warn">
          <p className="text-xs font-semibold uppercase tracking-wide">Cuidado al manipularlo</p>
          <p className="mt-1 whitespace-pre-line text-[15px] text-ink">{ficha.advertenciasManejo}</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Tarjeta titulo="Datos clínicos" acciones={ficha && <span className="text-xs text-muted">Actualizado {fecha(ficha.actualizada)}</span>}>
            <Datos>
              <Dato etiqueta="Alergias">{ficha?.alergias}</Dato>
              <Dato etiqueta="Condiciones crónicas">{ficha?.condicionesCronicas}</Dato>
              <Dato etiqueta="Alimentación">{ficha?.alimentacion}</Dato>
              <Dato etiqueta="Veterinario de referencia">{ficha?.veterinario}</Dato>
              {ficha?.notas && (
                <div className="sm:col-span-2">
                  <Dato etiqueta="Notas">
                    <span className="whitespace-pre-line">{ficha.notas}</span>
                  </Dato>
                </div>
              )}
            </Datos>
            {editar && (
              <details className="mt-4 border-t border-border pt-3">
                <summary className="cursor-pointer text-sm font-medium text-primary">Editar datos clínicos</summary>
                <Formulario accion={guardarDatosClinicos} limpiarAlGuardar={false} className="mt-3 space-y-3">
                  <input type="hidden" name="animalId" value={id} />
                  <CampoTexto
                    label="Cuidado al manipularlo"
                    name="advertenciasManejo"
                    rows={2}
                    defaultValue={ficha?.advertenciasManejo ?? ""}
                    placeholder="Muerde si lo cargan, usar toalla. Se esconde debajo de la cama."
                    ayuda="Se muestra arriba de todo, también en el enlace para el veterinario."
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CampoTexto label="Alergias" name="alergias" rows={2} defaultValue={ficha?.alergias ?? ""} />
                    <CampoTexto label="Condiciones crónicas" name="condicionesCronicas" rows={2} defaultValue={ficha?.condicionesCronicas ?? ""} placeholder="Renal, FIV, epilepsia…" />
                    <CampoTexto label="Alimentación" name="alimentacion" rows={2} defaultValue={ficha?.alimentacion ?? ""} placeholder="Alimento renal, sin pollo…" />
                    <CampoSelect
                      label="Veterinario de referencia"
                      name="veterinarioId"
                      vacio="Sin asignar"
                      opciones={vets.map((v): [string, string] => [v.id, v.nombre])}
                      defaultValue={ficha?.veterinarioId ?? ""}
                      ayuda={vets.length ? undefined : "Agrega personas con el rol Veterinaria para elegirlas aquí."}
                    />
                  </div>
                  <CampoTexto label="Notas" name="notas" rows={2} defaultValue={ficha?.notas ?? ""} />
                </Formulario>
              </details>
            )}
          </Tarjeta>

          <Tarjeta titulo="Tratamientos">
            {tratamientosActivos.length === 0 ? (
              <p className="text-sm text-muted">Sin tratamientos activos.</p>
            ) : (
              <ul className="divide-y divide-border">
                {tratamientosActivos.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">{t.medicamento}</p>
                      <p>{[t.dosis, t.frecuencia, t.via].filter(Boolean).join(" · ") || "Sin dosis registrada"}</p>
                      <p className="text-xs text-muted">
                        Desde {fecha(t.desde)} {t.hasta ? `hasta ${fecha(t.hasta)}` : "· hasta nuevo aviso"}
                        {t.indicadoPor && ` · indicó ${t.indicadoPor}`}
                      </p>
                      {t.notas && <p className="mt-0.5 whitespace-pre-line text-xs">{t.notas}</p>}
                    </div>
                    {editar && (
                      <form action={terminarTratamiento} className="shrink-0">
                        <input type="hidden" name="id" value={t.id} />
                        <BotonEnviar variante="secundario" className="px-3 py-1 text-xs">Terminar</BotonEnviar>
                      </form>
                    )}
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
            {editar && (
              <details className="mt-4 border-t border-border pt-3">
                <summary className="cursor-pointer text-sm font-medium text-primary">Agregar tratamiento</summary>
                <Formulario accion={registrarTratamiento} boton="Agregar" className="mt-3 space-y-3">
                  <input type="hidden" name="animalId" value={id} />
                  <Campo label="Medicamento" name="medicamento" required placeholder="Meloxicam" />
                  <div className="grid grid-cols-2 gap-3">
                    <Campo label="Dosis" name="dosis" placeholder="0,5 ml" />
                    <Campo label="Frecuencia" name="frecuencia" placeholder="Cada 24 horas" />
                    <Campo label="Vía" name="via" placeholder="Oral" />
                    <Campo label="Indicado por" name="indicadoPor" placeholder="Dra. Pérez" />
                    <Campo label="Desde" name="desde" type="date" defaultValue={hoy} required />
                    <Campo label="Hasta" name="hasta" type="date" ayuda="Vacío = hasta nuevo aviso." />
                  </div>
                  <CampoTexto label="Notas" name="notas" rows={2} placeholder="Dar con comida." />
                </Formulario>
              </details>
            )}
          </Tarjeta>

          <Tarjeta titulo="Vacunas y desparasitaciones">
            {preventivos.length === 0 ? (
              <p className="text-sm text-muted">
                Sin registros. Se agregan desde &ldquo;Registrar evento&rdquo; en la ficha del animal, con el producto y la fecha del próximo refuerzo.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {preventivos.map((p) => (
                  <li key={p.id} className={`flex items-start justify-between gap-3 py-2.5 first:pt-0 ${vigentes.has(p.id) ? "" : "opacity-60"}`}>
                    <div className="min-w-0 text-sm">
                      <p>
                        <span className="font-semibold">{p.producto ?? TIPO_EVENTO[p.tipo]}</span>
                        <span className="text-muted"> · {TIPO_EVENTO[p.tipo].toLowerCase()} · {fecha(p.fecha)}</span>
                      </p>
                      {p.descripcion && <p className="text-xs text-muted">{p.descripcion}</p>}
                    </div>
                    {p.proximaFecha && vigentes.has(p.id) && (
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
              <p className="text-sm text-muted">Sin atenciones veterinarias registradas.</p>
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
        </div>

        <div className="min-w-0 space-y-5">
          <Tarjeta titulo="Peso">
            {peso ? (
              <p>
                <span className="text-2xl font-semibold tabular-nums">{peso.kg.toLocaleString("es-EC")} kg</span>
                <span className="block text-sm text-muted">
                  {fecha(peso.fecha)}
                  {anterior && ` · ${peso.kg >= anterior.kg ? "+" : "−"}${Math.abs(peso.kg - anterior.kg).toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg desde el ${fecha(anterior.fecha)}`}
                </span>
              </p>
            ) : (
              <p className="text-sm text-muted">Sin pesos registrados.</p>
            )}
            {pesos.length > 1 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-muted">Historial ({pesos.length})</summary>
                <ul className="mt-2 space-y-1 text-sm tabular-nums">
                  {pesos.map((p) => (
                    <li key={p.id}>
                      {fecha(p.fecha)}: {p.kg.toLocaleString("es-EC")} kg{p.nota && <span className="text-muted"> · {p.nota}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {editar && (
              <details className="mt-4 border-t border-border pt-3">
                <summary className="cursor-pointer text-sm font-medium text-primary">Registrar peso</summary>
                <Formulario accion={registrarPeso} boton="Registrar" className="mt-3 space-y-3">
                  <input type="hidden" name="animalId" value={id} />
                  <div className="grid grid-cols-2 gap-3">
                    <Campo label="Kilos" name="kg" inputMode="decimal" required placeholder="4,2" />
                    <Campo label="Fecha" name="fecha" type="date" defaultValue={hoy} max={hoy} required />
                  </div>
                  <Campo label="Nota" name="nota" placeholder="En la clínica" />
                </Formulario>
              </details>
            )}
          </Tarjeta>

          {enlacesVigentes && (
            <Tarjeta titulo="Compartir con un veterinario">
              <p className="mb-4 text-sm text-muted">
                Un enlace de solo lectura, sin cuenta, que vence solo. Muestra datos clínicos, tratamientos, peso, vacunas y consultas. No muestra
                historia, dinero ni datos de personas, salvo el contacto del hogar si lo marcas.
              </p>
              <CrearEnlaceFicha
                accion={crearEnlaceFicha}
                animalId={id}
                animal={animal.nombre}
                puedeContacto={usuario.permisos.has("personas:contacto")}
                tieneHogar={Boolean(hogar?.hogarActualId)}
              />
              {enlacesVigentes.length > 0 && (
                <div className="mt-5 border-t border-border pt-4">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Enlaces vigentes</p>
                  <ul className="divide-y divide-border">
                    {enlacesVigentes.map((e) => (
                      <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{e.destinatario ?? "Sin destinatario"}</p>
                          <p className="text-xs text-muted">
                            Vence {fechaHora(e.expiraAt)} · {e.accesos === 0 ? "sin abrir" : `abierto ${e.accesos} ${e.accesos === 1 ? "vez" : "veces"}`}
                            {e.incluyeContactoHogar && " · con contacto del hogar"}
                          </p>
                        </div>
                        <form action={revocarEnlaceFicha} className="shrink-0">
                          <input type="hidden" name="id" value={e.id} />
                          <BotonEnviar variante="peligro" className="px-3 py-1 text-xs">Revocar</BotonEnviar>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
