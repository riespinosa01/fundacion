import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { ADOPCION_ABIERTA, ADOPCION_CERRADA, ESTADO_ADOPCION, TONO_ADOPCION, fecha } from "@/lib/formato";
import { Badge, BotonLink, PageHeader, Vacio } from "@/components/ui";

export const metadata: Metadata = { title: "Adopciones" };
export const dynamic = "force-dynamic";

type Filtros = { vista?: string; mias?: string };

export default async function Adopciones({ searchParams }: { searchParams: Promise<Filtros> }) {
  const usuario = await requerirPermiso("adopciones:ver");
  const f = await searchParams;
  const cerradas = f.vista === "cerradas";
  const mias = f.mias === "1";
  const s = schema.solicitudesAdopcion;
  const responsable = alias(schema.usuarios, "responsable");

  const condiciones: SQL[] = [inArray(s.estado, cerradas ? [...ADOPCION_CERRADA] : [...ADOPCION_ABIERTA])];
  if (mias) condiciones.push(eq(s.asignadaA, usuario.id));

  const filas = await db()
    .select({
      id: s.id,
      estado: s.estado,
      creada: s.createdAt,
      actualizada: s.updatedAt,
      concretada: s.concretadaAt,
      animal: schema.animales.nombre,
      especie: schema.animales.especie,
      persona: schema.personas.nombre,
      responsable: responsable.nombre,
    })
    .from(s)
    .innerJoin(schema.animales, eq(s.animalId, schema.animales.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .leftJoin(responsable, eq(s.asignadaA, responsable.id))
    .where(and(...condiciones))
    .orderBy(desc(s.updatedAt))
    .limit(300);

  const enlace = (vista: string, conMias: boolean) => `/adopciones?vista=${vista}${conMias ? "&mias=1" : ""}`;
  const pestana = "rounded-full px-3 py-1.5 text-sm font-medium";
  const activa = "bg-primary text-on-primary";
  const inactiva = "text-muted hover:bg-surface-alt";

  const tarjeta = (x: (typeof filas)[number]) => (
    <Link key={x.id} href={`/adopciones/${x.id}`} className="block rounded-lg border border-border bg-surface p-3 hover:border-primary/40">
      <p className="font-medium">{x.persona}</p>
      <p className="text-sm text-muted">quiere adoptar a {x.animal}</p>
      <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
        <span>{cerradas && x.concretada ? `Entregado ${fecha(x.concretada)}` : `Desde ${fecha(x.creada)}`}</span>
        <span className="truncate">{x.responsable?.split(" ")[0] ?? "Sin asignar"}</span>
      </p>
    </Link>
  );

  return (
    <>
      <PageHeader
        titulo="Adopciones"
        descripcion="Cada solicitud, desde que llega hasta los seguimientos después de la entrega."
        acciones={usuario.permisos.has("adopciones:editar") && <BotonLink href="/adopciones/nueva">Registrar solicitud</BotonLink>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href={enlace("abiertas", mias)} className={`${pestana} ${!cerradas ? activa : inactiva}`}>Abiertas</Link>
        <Link href={enlace("cerradas", mias)} className={`${pestana} ${cerradas ? activa : inactiva}`}>Cerradas</Link>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <Link href={enlace(cerradas ? "cerradas" : "abiertas", !mias)} className={`${pestana} ${mias ? activa : inactiva}`}>
          Solo las mías
        </Link>
      </div>

      {filas.length === 0 ? (
        <Vacio
          titulo={cerradas ? "No hay solicitudes cerradas" : "No hay solicitudes abiertas"}
          texto={cerradas ? undefined : "Las que llegan por el formulario de la web aparecen aquí solas; las de WhatsApp se registran a mano."}
        />
      ) : cerradas ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filas.map((x) => (
            <div key={x.id} className="relative">
              {tarjeta(x)}
              <span className="absolute right-3 top-3">
                <Badge tono={TONO_ADOPCION[x.estado]}>{ESTADO_ADOPCION[x.estado]}</Badge>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 pb-2 md:auto-cols-[15rem] md:grid-flow-col md:overflow-x-auto">
          {ADOPCION_ABIERTA.map((estado) => {
            const columna = filas.filter((x) => x.estado === estado);
            return (
              <section key={estado} aria-labelledby={`col-${estado}`} className="rounded-xl bg-surface-alt p-2">
                <h2 id={`col-${estado}`} className="mb-2 flex items-center justify-between px-1 text-sm font-semibold">
                  {ESTADO_ADOPCION[estado]}
                  <Badge tono={TONO_ADOPCION[estado]}>{columna.length}</Badge>
                </h2>
                <div className="space-y-2">
                  {columna.length === 0 ? <p className="px-1 pb-2 text-xs text-muted">—</p> : columna.map(tarjeta)}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
