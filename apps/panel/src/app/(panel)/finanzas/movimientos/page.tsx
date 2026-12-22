import Link from "next/link";
import { requerirPermiso } from "@/lib/sesion";
import { costosPrevistos, movimientos } from "@/lib/dominio/finanzas";
import { hoyQuito } from "@/lib/dominio/base";
import { CATEGORIA_GASTO, METODO_PAGO, dinero, fecha } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, CampoSelect, Tarjeta, Vacio } from "@/components/ui";
import { Borrar } from "@/components/borrar";
import { borrarGasto, planBorrarGasto, registrarGasto, registrarIngreso } from "../acciones";
import { opcionesFinanzas } from "../opciones";

export const metadata = { title: "Movimientos" };
export const dynamic = "force-dynamic";

const TIPOS = { ingreso: "Ingresos", gasto: "Gastos", reembolso: "Reembolsos" } as const;

function rangoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const fin = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { desde: `${mes}-01`, hasta: `${mes}-${String(fin).padStart(2, "0")}` };
}

export default async function Movimientos({ searchParams }: { searchParams: Promise<{ mes?: string; tipo?: string }> }) {
  const usuario = await requerirPermiso("dinero:ver");
  const sp = await searchParams;
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? "") ? sp.mes! : hoyQuito().slice(0, 7);
  const tipo = sp.tipo && sp.tipo in TIPOS ? (sp.tipo as keyof typeof TIPOS) : undefined;
  const editar = usuario.permisos.has("dinero:editar");

  const [lista, opciones, pendientes] = await Promise.all([
    movimientos(usuario, { ...rangoMes(mes), tipo, limite: 500 }),
    editar ? opcionesFinanzas() : null,
    editar ? costosPrevistos(usuario, { soloPendientes: true }) : [],
  ]);
  const entra = lista.filter((m) => m.montoCentavos > 0).reduce((s, m) => s + m.montoCentavos, 0);
  const sale = lista.filter((m) => m.montoCentavos < 0).reduce((s, m) => s - m.montoCentavos, 0);
  const enlace = (t?: string) => `/finanzas/movimientos?mes=${mes}${t ? `&tipo=${t}` : ""}`;

  return (
    <div className="space-y-5">
      {editar && opciones && (
        <div className="grid gap-3 lg:grid-cols-2">
          <details className="group rounded-xl border border-border bg-surface open:shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium">
              Registrar gasto <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <div className="border-t border-border p-4">
              <Formulario accion={registrarGasto} boton="Registrar gasto" className="grid gap-3 sm:grid-cols-2">
                <CampoSelect label="Categoría" name="categoria" required opciones={opciones.categorias} />
                <Campo label="Monto (USD)" name="monto" inputMode="decimal" required placeholder="12.50" />
                <Campo label="Fecha" name="fecha" type="date" required defaultValue={hoyQuito()} max={hoyQuito()} />
                <CampoSelect label="Animal" name="animalId" vacio="General (sin animal)" opciones={opciones.animales} />
                <div className="sm:col-span-2">
                  <Campo label="Descripción" name="descripcion" required placeholder="Consulta y vacuna triple" />
                </div>
                <CampoSelect
                  label="Lo pagó"
                  name="pagadoPorId"
                  vacio="La fundación"
                  opciones={opciones.personas}
                  ayuda="Si fue alguien de su bolsillo, queda pendiente de reembolso."
                />
                <CampoSelect label="Medio" name="metodo" vacio="—" opciones={[["transferencia", "Transferencia"], ["efectivo", "Efectivo"], ["otro", "Otro"]]} />
                {pendientes.length > 0 && (
                  <div className="sm:col-span-2">
                    <CampoSelect
                      label="Cubre un costo previsto"
                      name="costoPrevistoId"
                      vacio="No"
                      opciones={pendientes.map((c): [string, string] => [c.id, `${c.descripcion}${c.animal ? ` · ${c.animal}` : ""} · ${dinero(c.montoCentavos)}`])}
                    />
                  </div>
                )}
              </Formulario>
            </div>
          </details>
          <details className="group rounded-xl border border-border bg-surface open:shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium">
              Registrar ingreso <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <div className="border-t border-border p-4">
              <p className="mb-3 text-sm text-muted">Transferencias y efectivo. Los pagos de la web llegan solos.</p>
              <Formulario accion={registrarIngreso} boton="Registrar ingreso" className="grid gap-3 sm:grid-cols-2">
                <Campo label="Monto (USD)" name="monto" inputMode="decimal" required placeholder="25" />
                <Campo label="Fecha" name="fecha" type="date" required defaultValue={hoyQuito()} max={hoyQuito()} />
                <CampoSelect label="Medio" name="metodo" required opciones={[["transferencia", "Transferencia"], ["efectivo", "Efectivo"], ["otro", "Otro"]]} />
                <CampoSelect label="Quién donó" name="personaId" vacio="Anónimo / no se sabe" opciones={opciones.personas} />
                <CampoSelect label="Para un animal" name="animalId" vacio="Fondo general" opciones={opciones.animales} ayuda="Queda como donación dirigida." />
                <Campo label="Nota" name="nota" placeholder="Rifa de diciembre, evento…" />
              </Formulario>
            </div>
          </details>
        </div>
      )}

      <form className="flex flex-wrap items-end gap-3" action="/finanzas/movimientos">
        <label className="text-sm">
          <span className="mb-1 block font-medium">Mes</span>
          <input type="month" name="mes" defaultValue={mes} className="rounded-lg border border-border bg-surface px-3 py-2" />
        </label>
        {tipo && <input type="hidden" name="tipo" value={tipo} />}
        <button className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-alt">Ver</button>
        <div className="flex flex-wrap gap-1 text-sm">
          <Link href={enlace()} className={`rounded-full px-3 py-1.5 ${!tipo ? "bg-primary text-on-primary" : "text-muted hover:bg-surface-alt"}`}>Todo</Link>
          {Object.entries(TIPOS).map(([k, v]) => (
            <Link key={k} href={enlace(k)} className={`rounded-full px-3 py-1.5 ${tipo === k ? "bg-primary text-on-primary" : "text-muted hover:bg-surface-alt"}`}>
              {v}
            </Link>
          ))}
        </div>
      </form>

      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-ok-soft p-2"><p className="text-xs text-muted">Entró</p><p className="font-semibold tabular-nums text-ok">{dinero(entra)}</p></div>
        <div className="rounded-lg bg-danger-soft p-2"><p className="text-xs text-muted">Salió</p><p className="font-semibold tabular-nums text-danger">{dinero(sale)}</p></div>
        <div className="rounded-lg bg-surface-alt p-2"><p className="text-xs text-muted">Neto</p><p className="font-semibold tabular-nums">{dinero(entra - sale)}</p></div>
      </div>

      <Tarjeta titulo={`Movimientos (${lista.length})`}>
        {lista.length === 0 ? (
          <Vacio titulo="Sin movimientos en este mes" />
        ) : (
          <ul className="-mx-1 divide-y divide-border">
            {lista.map((m) => (
              <li key={`${m.tipo}-${m.id}`} className="flex items-start justify-between gap-3 px-1 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.concepto}</p>
                  <p className="text-xs text-muted">
                    {fecha(m.fecha)}
                    {m.categoria && ` · ${CATEGORIA_GASTO[m.categoria] ?? (m.categoria === "padrinazgo" ? "Padrinazgo" : "Donación")}`}
                    {m.metodo && ` · ${METODO_PAGO[m.metodo] ?? m.metodo}`}
                    {m.animal && (
                      <>
                        {" · "}
                        <Link href={`/animales/${m.animal.id}`} className="hover:underline">{m.animal.nombre}</Link>
                      </>
                    )}
                    {m.persona && ` · ${m.tipo === "gasto" ? "pagó " : ""}${m.persona.nombre}`}
                  </p>
                  <p className="text-xs text-muted/80">
                    {m.registradoPor ? `Registró ${m.registradoPor}` : "Registro automático"}
                    {m.estado?.startsWith("reembolso_") && (
                      <span className="ml-2">
                        <Badge tono={m.estado === "reembolso_reembolsado" ? "exito" : "alerta"}>
                          {m.estado === "reembolso_reembolsado" ? "Reembolsado" : "Por reembolsar"}
                        </Badge>
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <p className={`font-semibold tabular-nums ${m.montoCentavos > 0 ? "text-ok" : "text-ink"}`}>
                    {m.montoCentavos > 0 ? "+" : "−"}
                    {dinero(Math.abs(m.montoCentavos))}
                  </p>
                  {editar && m.tipo === "gasto" && (
                    <div className="-mr-3">
                      <Borrar compacto id={m.id} etiqueta={`Borrar el gasto ${m.concepto}`} plan={planBorrarGasto} accion={borrarGasto} />
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
