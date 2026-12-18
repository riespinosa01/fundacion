import Link from "next/link";
import { requerirPermiso } from "@/lib/sesion";
import { prioridadAnimales, progresoMetas, resumenFinanciero } from "@/lib/dominio/finanzas";
import { ESTADO_ANIMAL, METRICA_META, PRIORIDAD, TONO_PRIORIDAD, dinero, dineroCorto, valorMeta } from "@/lib/formato";
import { Badge, Tarjeta, Vacio } from "@/components/ui";
import { Barra, Cifra } from "@/components/finanzas";

export const metadata = { title: "Finanzas" };
export const dynamic = "force-dynamic";

export default async function ResumenFinanzas() {
  const usuario = await requerirPermiso("dinero:ver");
  const r = await resumenFinanciero(usuario);
  const [metas, prioridad] = await Promise.all([progresoMetas(usuario, r), prioridadAnimales(usuario)]);
  const ingresoMensual = r.ingresoRecurrente + r.ingresoPuntualMensual;
  const escala = Math.max(ingresoMensual, r.costoMensual, 1);
  const sinDatos = r.costoMensual === 0 && ingresoMensual === 0;

  return (
    <div className="space-y-6">
      <section aria-label="Cifras clave" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra
          etiqueta="Disponible"
          valor={dineroCorto(r.disponible)}
          tono={r.disponible < 0 ? "mal" : "neutro"}
          detalle={`Caja ${dineroCorto(r.caja)} − por reembolsar ${dineroCorto(r.porReembolsar)}`}
        />
        <Cifra
          etiqueta="Costo mensual"
          valor={dineroCorto(r.costoMensual)}
          detalle={`Real ${dineroCorto(r.gastoRealMensual)} · previsto ${dineroCorto(r.costoComprometidoMensual)}`}
        />
        <Cifra
          etiqueta="Ingreso recurrente"
          valor={dineroCorto(r.ingresoRecurrente)}
          tono={r.equilibrioEstructural >= 0 && r.costoMensual > 0 ? "bien" : "neutro"}
          detalle={`${r.padrinazgosActivos} ${r.padrinazgosActivos === 1 ? "padrinazgo" : "padrinazgos"} · cubre ${r.coberturaRecurrentePct ?? 0} % del costo`}
        />
        <Cifra
          etiqueta="Resultado del mes (esperado)"
          valor={`${r.resultadoMensual > 0 ? "+" : ""}${dineroCorto(r.resultadoMensual)}`}
          tono={r.resultadoMensual >= 0 ? "bien" : "mal"}
          detalle="Recurrente + donaciones promedio − costo mensual"
        />
        <Cifra
          etiqueta="Reserva"
          valor={r.reservaMeses === null ? "—" : r.reservaMeses <= 0 ? "Sin reserva" : `${r.reservaMeses.toLocaleString("es-EC")} meses`}
          tono={r.reservaMeses !== null && r.reservaMeses < 1 ? "mal" : "neutro"}
          detalle={r.reservaMeses !== null && r.reservaMeses <= 0 ? "Se debe más de lo que hay en caja" : "Cuánto duraría lo disponible sin ingresos"}
        />
        <Cifra etiqueta="Animales a cargo" valor={r.animalesACargo} detalle={r.costoPorAnimalMes ? `${dinero(r.costoPorAnimalMes)} por animal al mes` : "Falta registrar gastos por animal"} />
        <Cifra
          etiqueta="Capacidad"
          valor={r.capacidadAnimalesAdicionales === null ? "—" : `+${r.capacidadAnimalesAdicionales}`}
          tono={r.capacidadAnimalesAdicionales ? "bien" : "neutro"}
          detalle="Animales más que se pueden sostener con el resultado esperado"
        />
        <Cifra
          etiqueta="Este mes"
          valor={`${dineroCorto(r.mes.ingresos)} / ${dineroCorto(r.mes.gastos)}`}
          detalle="Ingresos / gastos desde el día 1"
        />
      </section>

      <Tarjeta titulo="Punto de equilibrio">
        {sinDatos ? (
          <p className="text-sm text-muted">Registra gastos o costos previstos para calcularlo.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="flex justify-between text-sm">
                <span>Ingreso mensual esperado</span>
                <span className="font-medium tabular-nums">{dinero(ingresoMensual)}</span>
              </p>
              <div className="flex h-3 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
                <div className="bg-ok" style={{ width: `${(r.ingresoRecurrente / escala) * 100}%` }} />
                <div className="bg-ok/40" style={{ width: `${(r.ingresoPuntualMensual / escala) * 100}%` }} />
              </div>
              <p className="flex flex-wrap gap-x-4 text-xs text-muted">
                <span><span className="mr-1 inline-block size-2 rounded-full bg-ok" />Recurrente {dinero(r.ingresoRecurrente)}</span>
                <span><span className="mr-1 inline-block size-2 rounded-full bg-ok/40" />Donaciones promedio {dinero(r.ingresoPuntualMensual)}</span>
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="flex justify-between text-sm">
                <span>Costo mensual</span>
                <span className="font-medium tabular-nums">{dinero(r.costoMensual)}</span>
              </p>
              <div className="h-3 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
                <div className="h-full bg-danger/70" style={{ width: `${(r.costoMensual / escala) * 100}%` }} />
              </div>
            </div>
            <p className="rounded-lg bg-surface-alt px-3 py-2 text-sm">
              {r.equilibrioEstructural >= 0
                ? "Los padrinazgos ya cubren el costo mensual: lo que entre por donaciones puntuales permite crecer."
                : `Faltan ${dinero(-r.equilibrioEstructural)} al mes en padrinazgos para que el costo no dependa de donaciones puntuales.`}
            </p>
          </div>
        )}
      </Tarjeta>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Metas" acciones={<Link href="/finanzas/metas" className="text-sm text-primary hover:underline">Ver todas</Link>}>
          {metas.length === 0 ? (
            <p className="text-sm text-muted">Sin metas activas. Fíjalas en Metas para medir el avance.</p>
          ) : (
            <ul className="space-y-4">
              {metas.slice(0, 4).map((m) => (
                <li key={m.id} className="space-y-1.5">
                  <p className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{m.titulo}</span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {valorMeta(m.metrica, m.actual)} / {valorMeta(m.metrica, m.objetivo)}
                    </span>
                  </p>
                  <Barra pct={m.avancePct} marca={m.tiempoPct} tono={m.avancePct >= 100 ? "ok" : m.enCamino ? "primario" : "alerta"} etiqueta={m.titulo} />
                  <p className="text-xs text-muted">
                    {METRICA_META[m.metrica]?.etiqueta} · {m.avancePct} % hecho, {m.tiempoPct} % del tiempo · {m.enCamino ? "en camino" : "atrasada"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Costos únicos pendientes" acciones={<Link href="/finanzas/costos" className="text-sm text-primary hover:underline">Ver costos</Link>}>
          {r.costosUnicosPendientes.length === 0 ? (
            <p className="text-sm text-muted">Nada pendiente. Agrega cirugías, esterilizaciones u otros gastos que ya se sabe que vienen.</p>
          ) : (
            <ul className="divide-y divide-border">
              {r.costosUnicosPendientes.map((c) => (
                <li key={c.prioridad} className="flex items-center justify-between py-2 text-sm">
                  <span className="flex items-center gap-2">
                    <Badge tono={TONO_PRIORIDAD[c.prioridad]}>{PRIORIDAD[c.prioridad]}</Badge>
                    {c.cantidad} {c.cantidad === 1 ? "costo" : "costos"}
                  </span>
                  <span className="font-medium tabular-nums">{dinero(c.montoCentavos)}</span>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>

      <Tarjeta titulo="Prioridad de financiamiento por animal">
        <p className="mb-3 text-sm text-muted">Primero lo urgente sin cubrir; luego lo que más falta. Úsalo para elegir a quién buscarle padrino o armar una campaña.</p>
        {prioridad.length === 0 ? (
          <Vacio titulo="No hay animales a cargo" />
        ) : (
          <ol className="space-y-2">
            {prioridad.map((x, i) => (
              <li key={x.id} className="rounded-lg border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
                      <Link href={`/animales/${x.id}`} className="hover:underline">{x.nombre}</Link>
                      {x.prioridadMaxima && (
                        <span className="ml-2 align-middle">
                          <Badge tono={TONO_PRIORIDAD[x.prioridadMaxima]}>{PRIORIDAD[x.prioridadMaxima]}</Badge>
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted">{ESTADO_ANIMAL[x.estado]}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {x.necesita > 0 ? (
                      <>
                        <p className="font-semibold tabular-nums text-danger">{dinero(x.necesita)}</p>
                        <p className="text-xs text-muted">falta</p>
                      </>
                    ) : x.costoMensualPrevisto + x.pendienteUnico > 0 ? (
                      <p className="font-semibold text-ok">Cubierto</p>
                    ) : (
                      <p className="max-w-[7rem] text-xs text-muted">Sin costos previstos</p>
                    )}
                  </div>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-4">
                  <div><dt className="text-muted">Costo mensual</dt><dd className="tabular-nums">{dinero(x.costoMensualPrevisto)}</dd></div>
                  <div><dt className="text-muted">Padrinos</dt><dd className="tabular-nums">{dinero(x.padrinazgoMensual)}{x.coberturaMensualPct !== null && ` (${x.coberturaMensualPct} %)`}</dd></div>
                  <div><dt className="text-muted">Únicos pendientes</dt><dd className="tabular-nums">{dinero(x.pendienteUnico)}</dd></div>
                  <div><dt className="text-muted">Gastado / recibido</dt><dd className="tabular-nums">{dinero(x.gastado)} / {dinero(x.recibidoDirigido)}</dd></div>
                </dl>
              </li>
            ))}
          </ol>
        )}
      </Tarjeta>
    </div>
  );
}
