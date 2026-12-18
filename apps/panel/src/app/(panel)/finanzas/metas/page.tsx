import { requerirPermiso } from "@/lib/sesion";
import { progresoMetas } from "@/lib/dominio/finanzas";
import { hoyQuito } from "@/lib/dominio/base";
import { METRICA_META, fecha, valorMeta } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, CampoSelect, Tarjeta, Vacio } from "@/components/ui";
import { Barra } from "@/components/finanzas";
import { archivarMeta, crearMeta } from "../acciones";

export const metadata = { title: "Metas" };
export const dynamic = "force-dynamic";

function finDeAno() {
  return `${hoyQuito().slice(0, 4)}-12-31`;
}

export default async function Metas() {
  const usuario = await requerirPermiso("dinero:ver");
  const editar = usuario.permisos.has("dinero:editar");
  const metas = await progresoMetas(usuario);

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Objetivos medibles que se calculan solos con los datos del panel. La línea vertical marca cuánto del plazo ya pasó: si la barra está detrás, la meta va atrasada.
      </p>

      {editar && (
        <details className="group rounded-xl border border-border bg-surface open:shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium">
            Nueva meta <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <div className="border-t border-border p-4">
            <Formulario accion={crearMeta} boton="Crear meta" className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Campo label="Título" name="titulo" required placeholder="Cubrir el costo mensual con padrinazgos" />
              </div>
              <CampoSelect
                label="Qué se mide"
                name="metrica"
                required
                opciones={Object.entries(METRICA_META).map(([k, v]): [string, string] => [k, `${v.etiqueta} (${v.unidad})`])}
              />
              <Campo label="Objetivo" name="objetivo" inputMode="decimal" required placeholder="100" ayuda="En la unidad de lo que se mide." />
              <Campo label="Desde" name="desde" type="date" required defaultValue={hoyQuito()} />
              <Campo label="Hasta" name="hasta" type="date" required defaultValue={finDeAno()} />
            </Formulario>
          </div>
        </details>
      )}

      {metas.length === 0 ? (
        <Vacio titulo="Sin metas activas" texto="Por ejemplo: 80 % del costo mensual cubierto por padrinazgos, 3 meses de reserva, 20 adopciones este año." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {metas.map((m) => (
            <Tarjeta key={m.id} titulo={m.titulo}>
              <div className="space-y-2">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-semibold tabular-nums">{valorMeta(m.metrica, m.actual)}</span>
                  <span className="text-sm text-muted">de {valorMeta(m.metrica, m.objetivo)}</span>
                </p>
                <Barra pct={m.avancePct} marca={m.tiempoPct} tono={m.avancePct >= 100 ? "ok" : m.enCamino ? "primario" : "alerta"} etiqueta={m.titulo} />
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Badge tono={m.avancePct >= 100 ? "exito" : m.enCamino ? "info" : "alerta"}>
                    {m.avancePct >= 100 ? "Cumplida" : m.enCamino ? "En camino" : "Atrasada"}
                  </Badge>
                  {METRICA_META[m.metrica]?.etiqueta} · {fecha(m.desde)} – {fecha(m.hasta)}
                </p>
                {editar && (
                  <Formulario accion={archivarMeta} boton="Archivar" variante="fantasma" className="pt-1">
                    <input type="hidden" name="id" value={m.id} />
                  </Formulario>
                )}
              </div>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}
