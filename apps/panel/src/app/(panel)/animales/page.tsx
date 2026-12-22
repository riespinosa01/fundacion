import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, isNotNull, isNull, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { ESPECIE, ESTADO_ANIMAL, SEXO, TONO_ESTADO, edad, fecha } from "@/lib/formato";
import { Badge, BotonLink, PageHeader, Vacio, botonClases } from "@/components/ui";

export const metadata: Metadata = { title: "Animales" };
export const dynamic = "force-dynamic";

type Filtros = { estado?: string; especie?: string; q?: string };

export default async function Animales({ searchParams }: { searchParams: Promise<Filtros> }) {
  const usuario = await requerirPermiso("animales:ver");
  const f = await searchParams;
  const a = schema.animales;

  const condiciones: SQL[] = [f.estado === "archivados" ? isNotNull(a.archivadoAt) : isNull(a.archivadoAt)];
  if (f.estado && f.estado in ESTADO_ANIMAL) condiciones.push(eq(a.estado, f.estado as (typeof a.estado.enumValues)[number]));
  if (f.especie && f.especie in ESPECIE) condiciones.push(eq(a.especie, f.especie as (typeof a.especie.enumValues)[number]));
  if (f.q?.trim()) condiciones.push(ilike(a.nombre, `%${f.q.trim()}%`));

  const filas = await db()
    .select({
      id: a.id,
      nombre: a.nombre,
      especie: a.especie,
      sexo: a.sexo,
      nacimiento: a.fechaNacimientoEstimada,
      estado: a.estado,
      publicado: a.publicado,
      actualizado: a.updatedAt,
      hogar: schema.personas.nombre,
    })
    .from(a)
    .leftJoin(schema.personas, eq(a.hogarActualId, schema.personas.id))
    .where(and(...condiciones))
    .orderBy(desc(a.updatedAt))
    .limit(200);

  const hayFiltros = Boolean(f.estado || f.especie || f.q);

  return (
    <>
      <PageHeader
        titulo="Animales"
        descripcion={`${filas.length} ${filas.length === 1 ? "ficha" : "fichas"}${hayFiltros ? " con estos filtros" : ""}`}
        acciones={usuario.permisos.has("animales:editar") && <BotonLink href="/animales/nuevo">Nuevo animal</BotonLink>}
      />

      <form className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <input
          name="q"
          defaultValue={f.q}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <select name="estado" defaultValue={f.estado ?? ""} aria-label="Estado" className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Todos los estados</option>
          {Object.entries(ESTADO_ANIMAL).map(([v, t]) => (
            <option key={v} value={v}>{t}</option>
          ))}
          <option value="archivados">Archivados</option>
        </select>
        <select name="especie" defaultValue={f.especie ?? ""} aria-label="Especie" className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Todas las especies</option>
          {Object.entries(ESPECIE).map(([v, t]) => (
            <option key={v} value={v}>{t}</option>
          ))}
        </select>
        <button className={botonClases("secundario")}>Filtrar</button>
      </form>

      {filas.length === 0 ? (
        <Vacio
          titulo={hayFiltros ? "Ningún animal con estos filtros" : "Todavía no hay animales"}
          texto={hayFiltros ? undefined : "Crea la primera ficha: queda el historial desde el rescate."}
          accion={hayFiltros && <Link href="/animales" className="text-sm text-primary hover:underline">Quitar filtros</Link>}
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {filas.map((x) => (
            <li key={x.id}>
              <Link href={`/animales/${x.id}`} className="grid gap-1 px-4 py-3 hover:bg-surface-alt sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{x.nombre}</p>
                  <p className="text-xs text-muted">
                    {ESPECIE[x.especie]} · {SEXO[x.sexo].toLowerCase()} · {edad(x.nacimiento)}
                  </p>
                </div>
                <div>
                  <Badge tono={TONO_ESTADO[x.estado]}>{ESTADO_ANIMAL[x.estado]}</Badge>
                </div>
                <p className="truncate text-sm text-muted">{x.hogar ? `Hogar: ${x.hogar}` : ""}</p>
                <div className="flex items-center gap-2 text-xs text-muted sm:justify-end">
                  {x.publicado && <Badge tono="info">En la web</Badge>}
                  <span>{fecha(x.actualizado)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
