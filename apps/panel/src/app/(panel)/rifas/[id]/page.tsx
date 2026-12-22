import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPermiso } from "@/lib/sesion";
import { fichaRifa, listarRifas } from "@/lib/dominio/rifas";
import { origenPanel } from "@/lib/origen";
import { dinero, fecha, fechaHora } from "@/lib/formato";
import { CANAL_VENTA, ESTADO_RIFA, ESTADO_VENTA, TONO_RIFA, TONO_VENTA, listaNumeros, mensajeVenta, numeroRifa } from "@/lib/rifas";
import { Formulario } from "@/components/formulario";
import { TableroRifa } from "@/components/tablero-rifa";
import { Badge, BotonLink, Campo, CampoSelect, CampoTexto, Casilla, PageHeader, Tarjeta, botonClases } from "@/components/ui";
import { abrirVenta, anularVenta, confirmarPago, importarVentas, registrarSorteo, registrarVenta } from "../acciones";

export const metadata: Metadata = { title: "Rifa" };
export const dynamic = "force-dynamic";

const METODOS = { transferencia: "Transferencia", efectivo: "Efectivo", otro: "Otro" };

export default async function FichaRifa({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await requerirPermiso("rifas:ver");
  const { id } = await params;
  if (!(await listarRifas(usuario)).some((x) => x.id === id)) notFound();
  const { rifa, ventas, tomados } = await fichaRifa(usuario, id);
  const url = `${await origenPanel()}/r/${rifa.slug}`;
  const editar = usuario.permisos.has("rifas:editar") && rifa.estado !== "cerrada";
  const contacto = usuario.permisos.has("personas:contacto");
  const vender = editar && rifa.estado === "activa";
  const libres = rifa.total - tomados.length;
  const ganadora = rifa.numeroGanador ? ventas.find((x) => x.estado === "pagada" && x.numeros.includes(rifa.numeroGanador!)) : undefined;
  const orden = { apartada: 0, pagada: 1, anulada: 2 };
  const lista = [...ventas].sort((a, b) => orden[a.estado] - orden[b.estado]);

  const cifras = [
    [dinero(rifa.recaudadoCentavos), "recaudado"],
    [dinero(rifa.porCobrarCentavos), "por cobrar"],
    [rifa.vendidos.toLocaleString("es-EC"), `vendidos de ${rifa.total.toLocaleString("es-EC")}`],
    [libres.toLocaleString("es-EC"), "libres"],
  ];

  return (
    <>
      <PageHeader
        titulo={rifa.titulo}
        descripcion={<><Badge tono={TONO_RIFA[rifa.estado]}>{ESTADO_RIFA[rifa.estado]}</Badge> <span className="ml-1">{rifa.premio} · {dinero(rifa.precioCentavos)} cada número</span></>}
        volver={{ href: "/rifas", texto: "Rifas" }}
        acciones={
          <>
            {rifa.estado !== "borrador" && <a href={url} target="_blank" rel="noreferrer" className={botonClases("secundario")}>Ver tablero público</a>}
            {editar && <BotonLink href={`/rifas/${id}/editar`} variante="secundario">Editar</BotonLink>}
          </>
        }
      />

      {rifa.numeroGanador && (
        <p className="mb-5 rounded-xl bg-ok-soft px-4 py-3 text-ok">
          <strong>Ganó el {numeroRifa(rifa.numeroGanador, rifa.total)}</strong>
          {ganadora && `, de ${ganadora.nombre}`}. {rifa.metodoSorteo}
          {rifa.evidenciaUrl && <> · <a href={rifa.evidenciaUrl} target="_blank" rel="noreferrer" className="underline">Evidencia</a></>}
        </p>
      )}

      <dl className="mb-5 grid grid-cols-2 gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-4 sm:p-5">
        {cifras.map(([valor, texto]) => (
          <div key={texto} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{texto}</dt>
            <dd className="text-xl font-semibold tabular-nums sm:text-2xl">{valor}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          <Tarjeta titulo={`Ventas (${ventas.filter((x) => x.estado !== "anulada").length})`}>
            {lista.length === 0 ? (
              <p className="text-sm text-muted">Todavía no hay ventas.</p>
            ) : (
              <ul className="divide-y divide-border">
                {lista.map((x) => {
                  const mensaje = mensajeVenta(x, { titulo: rifa.titulo, total: rifa.total, montoTexto: dinero(x.montoCentavos), url });
                  return (
                    <li key={x.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">{x.nombre}{x.instagram && <span className="font-normal text-muted"> @{x.instagram}</span>}</p>
                          <p className="text-sm tabular-nums [overflow-wrap:anywhere]">{listaNumeros(x.numeros, rifa.total)}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {fechaHora(x.vendidaAt)} · {CANAL_VENTA[x.canal]}{x.whatsapp && ` · ${x.whatsapp}`}{x.registro && ` · registró ${x.registro}`}
                          </p>
                          {x.nota && <p className="mt-0.5 text-xs text-muted">{x.nota}</p>}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-medium tabular-nums">{dinero(x.montoCentavos)}</p>
                          <Badge tono={TONO_VENTA[x.estado]}>{ESTADO_VENTA[x.estado]}</Badge>
                        </div>
                      </div>
                      {editar && x.estado !== "anulada" && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-sm font-medium text-primary">{x.estado === "apartada" ? "Confirmar pago, avisar o anular" : "Avisar o anular"}</summary>
                          <div className="mt-3 space-y-4 rounded-lg bg-surface-alt p-3">
                            {x.estado === "apartada" && (
                              <Formulario accion={confirmarPago} boton="El pago llegó" className="space-y-3">
                                <input type="hidden" name="id" value={x.id} />
                                <CampoSelect label="Cómo pagó" name="metodo" opciones={METODOS} />
                              </Formulario>
                            )}
                            {contacto && (
                              <div>
                                <CampoTexto label="Mensaje" rows={4} readOnly defaultValue={mensaje} />
                                {x.whatsapp ? (
                                  <a href={`https://wa.me/${x.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer" className={botonClases("secundario", "mt-2")}>Abrir en WhatsApp</a>
                                ) : (
                                  <p className="mt-1 text-xs text-muted">Sin WhatsApp: copia el mensaje.</p>
                                )}
                              </div>
                            )}
                            <Formulario accion={anularVenta} boton="Anular venta" variante="peligro" className="space-y-3">
                              <input type="hidden" name="id" value={x.id} />
                              <Campo label="Motivo para anular" name="motivo" required ayuda={x.estado === "pagada" ? "Libera los números y anula el ingreso. El dinero se devuelve aparte." : "Libera los números."} />
                            </Formulario>
                          </div>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Tarjeta>
          <Tarjeta titulo="Números">
            <p className="mb-3 text-sm text-muted">Los tachados ya están tomados.</p>
            <TableroRifa total={rifa.total} tomados={tomados.map((x) => x.numero)} ganador={rifa.numeroGanador} />
          </Tarjeta>
        </div>

        <aside className="order-1 min-w-0 space-y-5 lg:order-2">
          {editar && rifa.estado === "borrador" && (
            <Tarjeta titulo="Abrir la venta">
              <p className="mb-3 text-sm">Desde ese momento se pueden vender números y el tablero público funciona.</p>
              <Formulario accion={abrirVenta} boton="Abrir venta"><input type="hidden" name="id" value={id} /></Formulario>
            </Tarjeta>
          )}
          {vender && (
            <Tarjeta titulo="Vender números">
              <Formulario accion={registrarVenta} boton="Registrar">
                <input type="hidden" name="rifaId" value={id} />
                <CampoSelect label="Por dónde escribió" name="canal" opciones={CANAL_VENTA} />
                <Campo label="Nombre" name="nombre" required autoComplete="off" />
                <Campo label="WhatsApp" name="whatsapp" inputMode="tel" placeholder="0991234567" autoComplete="off" />
                <Campo label="Instagram" name="instagram" placeholder="@usuario" autoComplete="off" />
                <Campo label="Números que pidió" name="numeros" placeholder="7, 23, 100-104" autoComplete="off" ayuda="Si no eligió, déjalo vacío y pon cuántos." />
                <div className="grid grid-cols-2 gap-3">
                  <Campo label="O cuántos" name="cantidad" type="number" min={1} max={500} />
                  <CampoSelect label="Asignar" name="asignar" opciones={{ azar: "Al azar", siguientes: "Los siguientes" }} />
                </div>
                <Campo label="Monto ($)" name="monto" inputMode="decimal" ayuda={`Vacío = números × ${dinero(rifa.precioCentavos)}. Llénalo si donó de más.`} />
                <Casilla label="Ya pagó" name="pagada" ayuda="Márcala solo si viste llegar el dinero. Si no, los números quedan apartados." />
                <CampoSelect label="Cómo pagó" name="metodo" opciones={METODOS} />
                <Campo label="Nota (opcional)" name="nota" />
              </Formulario>
            </Tarjeta>
          )}
          {rifa.estado !== "borrador" && (
            <Tarjeta titulo="Tablero público">
              <p className="text-sm">Compártelo para que elijan entre los libres. No muestra teléfonos, y los nombres salen abreviados.</p>
              <p className="mt-2 text-sm [overflow-wrap:anywhere]"><Link href={`/r/${rifa.slug}`} className="text-primary underline">{url}</Link></p>
            </Tarjeta>
          )}
          {vender && (
            <Tarjeta titulo="Sorteo">
              {rifa.fechaSorteo && <p className="mb-3 text-sm">Previsto para el {fecha(rifa.fechaSorteo)}.</p>}
              <details>
                <summary className="cursor-pointer text-sm font-medium text-primary">Registrar el resultado</summary>
                <Formulario accion={registrarSorteo} boton="Registrar y cerrar la rifa" className="mt-3 space-y-3">
                  <input type="hidden" name="id" value={id} />
                  <Campo label="Número ganador" name="numero" type="number" min={1} max={rifa.total} required />
                  <Campo label="Cómo se eligió" name="metodoSorteo" required defaultValue={rifa.metodoSorteo ?? ""} />
                  <Campo label="Enlace al video (opcional)" name="evidenciaUrl" type="url" ayuda="Después no se puede vender ni cambiar nada." />
                </Formulario>
              </details>
            </Tarjeta>
          )}
          {vender && contacto && (
            <Tarjeta titulo="Traer ventas de la hoja">
              <details>
                <summary className="cursor-pointer text-sm font-medium text-primary">Pegar desde Google Sheets</summary>
                <Formulario accion={importarVentas} boton="Importar" className="mt-3 space-y-3">
                  <input type="hidden" name="rifaId" value={id} />
                  <CampoTexto label="Filas de la pestaña Ventas" name="texto" rows={6} required ayuda="Copia de la columna ID a Estado y pega. Se guardan como pagadas y suman en Finanzas. Las ya importadas se saltan." />
                </Formulario>
              </details>
            </Tarjeta>
          )}
        </aside>
      </div>
    </>
  );
}
