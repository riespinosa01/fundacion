import type { Metadata } from "next";
import Link from "next/link";
import { requerirPermiso } from "@/lib/sesion";
import { listarGuiones } from "@/lib/dominio/contenido";
import { ESTADO_GUION, OBJETIVO_GUION, fecha } from "@/lib/formato";
import { Badge, BotonLink, PageHeader, Vacio } from "@/components/ui";

export const metadata: Metadata = { title: "Guiones" };
export const dynamic = "force-dynamic";

const PESTANAS = { sugerido: "Por grabar", grabado: "Grabados", publicado: "Publicados", descartado: "Descartados" } as const;

export default async function Guiones({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const usuario = await requerirPermiso("contenido:ver");
  const pedido = (await searchParams).estado ?? "";
  const estado = pedido in PESTANAS ? (pedido as keyof typeof PESTANAS) : "sugerido";
  const filas = await listarGuiones(usuario, { estado, limite: 200 });

  return (
    <>
      <PageHeader
        titulo="Guiones"
        descripcion="Ideas de video listas para grabar. Las sugiere el bot de contenido; tú decides cuáles usar."
        acciones={<BotonLink href="/guiones/aprendizajes" variante="secundario">Lo que funciona</BotonLink>}
      />
      <nav aria-label="Estado" className="mb-5 flex flex-wrap gap-2">
        {Object.entries(PESTANAS).map(([e, texto]) => (
          <Link
            key={e}
            href={`/guiones?estado=${e}`}
            aria-current={e === estado ? "page" : undefined}
            className="rounded-full px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-alt aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
          >
            {texto}
          </Link>
        ))}
      </nav>
      {filas.length === 0 ? (
        <Vacio
          titulo={estado === "sugerido" ? "No hay guiones por grabar" : `Nada en ${ESTADO_GUION[estado].toLowerCase()}`}
          texto={estado === "sugerido" ? "Cuando llegue un animal nuevo, el bot dejará aquí un guion." : undefined}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filas.map((x) => (
            <Link key={x.id} href={`/guiones/${x.id}`} className="block rounded-xl border border-border bg-surface p-4 hover:border-primary/40">
              <div className="mb-2 flex flex-wrap gap-2">
                <Badge tono="info">{OBJETIVO_GUION[x.objetivo]}</Badge>
                {x.estado === "sugerido" && x.respuestaPendiente && <Badge tono="apagado">Respuestas enviadas</Badge>}
                {x.estado === "sugerido" && !x.respuestaPendiente && x.preguntas > 0 && <Badge tono="alerta">Te pregunta algo</Badge>}
                {x.estado === "publicado" && !x.resultados && <Badge tono="alerta">Falta cómo le fue</Badge>}
              </div>
              <p className="font-medium [overflow-wrap:anywhere]">{x.titulo}</p>
              <p className="mt-1 text-sm text-muted">{[x.animal, x.motivo].filter(Boolean).join(" · ") || "General"}</p>
              <p className="mt-2 text-xs text-muted">{fecha(x.publicadoAt ?? x.creado)}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
