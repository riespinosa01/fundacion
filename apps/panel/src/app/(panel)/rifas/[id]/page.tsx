import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPermiso } from "@/lib/sesion";
import { fichaRifa, listarRifas } from "@/lib/dominio/rifas";
import { origenPanel } from "@/lib/origen";
import { dinero, fecha, fechaHora } from "@/lib/formato";
import { MAX_PREMIOS, CANAL_VENTA, ESTADO_RIFA, ESTADO_VENTA, TONO_RIFA, TONO_VENTA, listaNumeros, mensajeGanador, mensajeVenta, numeroRifa, resumenPremios } from "@/lib/rifas";
import { Formulario } from "@/components/formulario";
import { TableroRifa } from "@/components/tablero-rifa";
import { Badge, BotonLink, Campo, CampoSelect, CampoTexto, Casilla, PageHeader, Tarjeta, botonClases } from "@/components/ui";
import { abrirVenta, anularVenta, confirmarPago, guardarEvidencia, importarVentas, marcarAvisado, registrarVenta, sortear } from "../acciones";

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
  const gestiona = usuario.permisos.has("rifas:editar");
  const ganadores = rifa.premios.flatMap((x) => (x.numero ? [{ ...x, numero: x.numero, venta: ventas.find((y) => y.id === x.ventaId) }] : []));
  const porAvisar = ganadores.filter((x) => !x.avisadoAt).length;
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
        descripcion={<><Badge tono={TONO_RIFA[rifa.estado]}>{ESTADO_RIFA[rifa.estado]}</Badge> <span className="ml-1">{resumenPremios(rifa.premios)} · {dinero(rifa.precioCentavos)} cada número</span></>}
        volver={{ href: "/rifas", texto: "Rifas" }}
        acciones={
          <>
            {rifa.estado !== "borrador" && <a href={url} target="_blank" rel="noreferrer" className={botonClases("secundario")}>Ver tablero público</a>}
            {editar && <BotonLink href={`/rifas/${id}/editar`} variante="secundario">Editar</BotonLink>}
          </>
        }
      />

      {ganadores.length > 0 && (
        <Tarjeta titulo={`Ganadores (${ganadores.length})`} acciones={<Badge tono={porAvisar ? "alerta" : "exito"}>{porAvisar ? `Por avisar: ${porAvisar}` : "Todos avisados"}</Badge>} className="mb-5">
          <ol className="divide-y divide-border">
            {ganadores.map((x) => {
              const mensaje = x.venta && mensajeGanador({ nombre: x.venta.nombre, numero: x.numero, premio: x.nombre }, { titulo: rifa.titulo, total: rifa.total, url });
              return (
                <li key={x.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium"><span className="mr-2 rounded-md bg-ok px-2 py-0.5 tabular-nums text-on-primary">{numeroRifa(x.numero, rifa.total)}</span>{x.venta?.nombre ?? "Sin nombre"}</p>
                    <p className="mt-1 text-sm">{x.nombre}{x.donante && <span className="text-muted"> · lo dona {x.donante}</span>}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {[x.venta?.whatsapp, x.venta?.instagram && `@${x.venta.instagram}`, x.avisadoAt && `Avisado el ${fechaHora(new Date(x.avisadoAt))}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {gestiona && contacto && x.venta && mensaje && (
                    <div className="flex flex-wrap items-start gap-2">
                      {x.venta.whatsapp && (
                        <a href={`https://wa.me/${x.venta.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer" className={botonClases(x.avisadoAt ? "secundario" : "primario")}>Avisar por WhatsApp</a>
                      )}
                      {!x.avisadoAt && (
                        <Formulario accion={marcarAvisado} boton="Ya le avisé" variante="secundario" className="space-y-2">
                          <input type="hidden" name="id" value={x.id} />
                        </Formulario>
                      )}
                    </div>
                  )}
                  {gestiona && contacto && mensaje && !x.venta?.whatsapp && (
                    <div className="w-full"><CampoTexto label="Sin WhatsApp: copia el mensaje" rows={4} readOnly defaultValue={mensaje} /></div>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted">
            {rifa.metodoSorteo}
            {rifa.evidenciaUrl && <> · <a href={rifa.evidenciaUrl} target="_blank" rel="noreferrer" className="text-primary underline">Video del sorteo</a></>}
          </p>
          {gestiona && !rifa.evidenciaUrl && (
            <details className="mt-2">
              <summary className="cursor-pointer text-sm font-medium text-primary">Agregar el video del sorteo</summary>
              <Formulario accion={guardarEvidencia} className="mt-3 max-w-md space-y-3">
                <input type="hidden" name="id" value={id} />
                <Campo label="Enlace al video" name="evidenciaUrl" type="url" required ayuda="Sale en el tablero público." />
              </Formulario>
            </details>
          )}
        </Tarjeta>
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
          {ganadores.length === 0 && (
            <Tarjeta titulo={`Premios (${rifa.premios.length})`}>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {rifa.premios.map((x) => <li key={x.id}>{x.nombre}{x.donante && <span className="text-muted"> · lo dona {x.donante}</span>}</li>)}
              </ol>
            </Tarjeta>
          )}
          <Tarjeta titulo="Números">
            <p className="mb-3 text-sm text-muted">Los tachados ya están tomados.</p>
            <TableroRifa total={rifa.total} tomados={tomados.map((x) => x.numero)} premios={rifa.premios} />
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
              <Formulario
                accion={sortear}
                boton="Generar ganadores"
                className="space-y-3"
                confirmar="Se van a elegir los números ganadores y la rifa se cierra. No se puede repetir ni deshacer. ¿Sortear ahora?"
              >
                <input type="hidden" name="id" value={id} />
                <Campo
                  key={rifa.premios.length}
                  label="Cuántos números ganan"
                  name="cantidad"
                  type="number"
                  min={Math.max(1, rifa.premios.length)}
                  max={MAX_PREMIOS}
                  required
                  defaultValue={Math.max(1, rifa.premios.length)}
                  ayuda={`Uno por premio, en orden. Se eligen al azar entre los ${rifa.vendidos.toLocaleString("es-EC")} números pagados.`}
                />
              </Formulario>
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-primary">Ya sorteamos de otra forma</summary>
                <Formulario accion={sortear} boton="Registrar y cerrar la rifa" className="mt-3 space-y-3" confirmar="La rifa se cierra con esos ganadores y no se puede deshacer. ¿Registrar?">
                  <input type="hidden" name="id" value={id} />
                  <Campo label="Números ganadores" name="numeros" required placeholder="104, 7, 23" autoComplete="off" ayuda="En el orden de los premios: el primero gana el premio 1." />
                  <Campo label="Cómo se eligieron" name="metodoSorteo" required defaultValue={rifa.metodoSorteo ?? ""} />
                  <Campo label="Enlace al video (opcional)" name="evidenciaUrl" type="url" />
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
