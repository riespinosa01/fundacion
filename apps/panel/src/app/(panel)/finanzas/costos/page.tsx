import Link from "next/link";
import { requerirPermiso } from "@/lib/sesion";
import { costosPrevistos } from "@/lib/dominio/finanzas";
import { hoyQuito } from "@/lib/dominio/base";
import { CATEGORIA_GASTO, PRIORIDAD, RECURRENCIA, TONO_PRIORIDAD, dinero, fecha } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, CampoSelect, Tarjeta, Vacio } from "@/components/ui";
import { cerrarCostoPrevisto, crearCostoPrevisto } from "../acciones";
import { opcionesFinanzas } from "../opciones";

export const metadata = { title: "Costos previstos" };
export const dynamic = "force-dynamic";

export default async function Costos() {
  const usuario = await requerirPermiso("dinero:ver");
  const editar = usuario.permisos.has("dinero:editar");
  const [lista, opciones] = await Promise.all([costosPrevistos(usuario, { soloPendientes: true }), editar ? opcionesFinanzas() : null]);
  const mensual = lista.filter((c) => c.recurrencia === "mensual");
  const unicos = lista.filter((c) => c.recurrencia === "unica");
  const total = (xs: typeof lista) => xs.reduce((s, c) => s + c.montoCentavos, 0);

  const fila = (c: (typeof lista)[number]) => (
    <li key={c.id} className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{c.descripcion}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <Badge tono={TONO_PRIORIDAD[c.prioridad]}>{PRIORIDAD[c.prioridad]}</Badge>
            <span>{CATEGORIA_GASTO[c.categoria]}</span>
            <span>·</span>
            {c.animalId ? (
              <Link href={`/animales/${c.animalId}`} className="hover:underline">{c.animal}</Link>
            ) : (
              <span>General</span>
            )}
            {c.fecha && <span>· {c.recurrencia === "mensual" ? `desde ${fecha(c.fecha)}` : `para ${fecha(c.fecha)}`}</span>}
          </p>
        </div>
        <p className="shrink-0 text-right font-semibold tabular-nums">
          {dinero(c.montoCentavos)}
          {c.recurrencia === "mensual" && <span className="block text-xs font-normal text-muted">al mes</span>}
        </p>
      </div>
      {editar && (
        <div className="mt-2 flex gap-2">
          <Formulario accion={cerrarCostoPrevisto} boton="Cubierto" variante="secundario" className="contents">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="estado" value="cubierto" />
          </Formulario>
          <Formulario accion={cerrarCostoPrevisto} boton="Ya no hace falta" variante="fantasma" className="contents">
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="estado" value="cancelado" />
          </Formulario>
        </div>
      )}
    </li>
  );

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Lo que ya se sabe que va a costar. Los mensuales arman el costo comprometido y el punto de equilibrio; los únicos, la lista de prioridades. Al registrar el gasto, elige el costo que cubre.
      </p>

      {editar && opciones && (
        <details className="group rounded-xl border border-border bg-surface open:shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium">
            Prever un costo <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <div className="border-t border-border p-4">
            <Formulario accion={crearCostoPrevisto} boton="Agregar" className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Campo label="Descripción" name="descripcion" required placeholder="Comida húmeda por insuficiencia renal" />
              </div>
              <CampoSelect label="Cada cuánto" name="recurrencia" required opciones={Object.entries(RECURRENCIA) as [string, string][]} />
              <Campo label="Monto (USD)" name="monto" inputMode="decimal" required placeholder="35" ayuda="Por mes si es mensual; total si es una vez." />
              <CampoSelect label="Categoría" name="categoria" required opciones={opciones.categorias} />
              <CampoSelect label="Prioridad" name="prioridad" defaultValue="normal" opciones={Object.entries(PRIORIDAD) as [string, string][]} />
              <CampoSelect label="Animal" name="animalId" vacio="General de la fundación" opciones={opciones.animales} />
              <Campo label="Fecha" name="fecha" type="date" defaultValue={hoyQuito()} ayuda="Mensual: desde cuándo. Una vez: para cuándo hace falta." />
            </Formulario>
          </div>
        </details>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo={`Cada mes · ${dinero(total(mensual))}`}>
          {mensual.length === 0 ? <Vacio titulo="Sin costos mensuales" texto="Comida, arena, medicación crónica, hosting…" /> : <ul className="divide-y divide-border">{mensual.map(fila)}</ul>}
        </Tarjeta>
        <Tarjeta titulo={`Una vez · ${dinero(total(unicos))}`}>
          {unicos.length === 0 ? <Vacio titulo="Sin costos únicos pendientes" texto="Cirugías, esterilizaciones, exámenes…" /> : <ul className="divide-y divide-border">{unicos.map(fila)}</ul>}
        </Tarjeta>
      </div>
    </div>
  );
}
