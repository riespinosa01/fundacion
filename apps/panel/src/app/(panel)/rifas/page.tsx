import type { Metadata } from "next";
import Link from "next/link";
import { requerirPermiso } from "@/lib/sesion";
import { listarRifas } from "@/lib/dominio/rifas";
import { dinero, fecha } from "@/lib/formato";
import { ESTADO_RIFA, TONO_RIFA, resumenPremios } from "@/lib/rifas";
import { Badge, BotonLink, PageHeader, Vacio } from "@/components/ui";

export const metadata: Metadata = { title: "Rifas" };
export const dynamic = "force-dynamic";

export default async function Rifas() {
  const usuario = await requerirPermiso("rifas:ver");
  const rifas = await listarRifas(usuario);
  const editar = usuario.permisos.has("rifas:editar");
  return (
    <>
      <PageHeader
        titulo="Rifas"
        descripcion="Números vendidos, pagos por confirmar y sorteos."
        acciones={editar && <BotonLink href="/rifas/nueva">Nueva rifa</BotonLink>}
      />
      {rifas.length === 0 ? (
        <Vacio titulo="Todavía no hay rifas" texto="Crea una con sus premios, el precio y cuántos números tiene." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {rifas.map((x) => (
            <li key={x.id}>
              <Link href={`/rifas/${x.id}`} className="block h-full rounded-xl border border-border bg-surface p-4 hover:border-primary/40 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold">{x.titulo}</h2>
                    <p className="text-sm text-muted">{resumenPremios(x.premios)}</p>
                  </div>
                  <Badge tono={TONO_RIFA[x.estado]}>{ESTADO_RIFA[x.estado]}</Badge>
                </div>
                <p className="mt-4 text-2xl font-semibold tabular-nums">{dinero(x.recaudadoCentavos)}</p>
                <p className="text-sm text-muted">
                  {x.vendidos} de {x.total} números vendidos{x.apartados > 0 && ` · ${x.apartados} sin pagar`}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
                  <div className="h-full bg-primary" style={{ width: `${(x.vendidos / x.total) * 100}%` }} />
                </div>
                {x.fechaSorteo && <p className="mt-3 text-xs text-muted">Sorteo: {fecha(x.fechaSorteo)}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
