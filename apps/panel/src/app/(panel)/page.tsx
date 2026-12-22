import Link from "next/link";
import { and, count, desc, eq, gte, inArray, isNull, lte, sql, sum } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/lib/db";
import { requerirUsuario, type UsuarioActual } from "@/lib/sesion";
import { seguimientosPorVencer } from "@/lib/adopciones";
import { ADOPCION_ABIERTA, ESTADO_ADOPCION, ESTADO_ANIMAL, TONO_ADOPCION, TIPO_EVENTO, TONO_ESTADO, dinero, fecha, fechaHora } from "@/lib/formato";
import { Badge, PageHeader, Tarjeta } from "@/components/ui";
import { EstadoRefuerzo } from "@/components/salud";
import { refuerzosPendientes } from "@/lib/dominio/salud";
import { listarGuiones } from "@/lib/dominio/contenido";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const usuario = await requerirUsuario();
  const p = usuario.permisos;
  const primerNombre = usuario.nombre.split(" ")[0];

  return (
    <>
      <PageHeader titulo={`Hola, ${primerNombre}`} descripcion="Lo que necesita atención hoy." />
      <div className="grid gap-5 lg:grid-cols-2">
        {p.has("animales:ver") && <Animales />}
        {p.has("adopciones:ver") && <Adopciones />}
        {p.has("adopciones:ver") && <Seguimientos />}
        {p.has("animales:ver") && <Traslados />}
        {p.has("animales:ver") && <Refuerzos usuario={usuario} />}
        {p.has("contenido:ver") && <Guiones usuario={usuario} />}
        {p.has("dinero:ver") && <Dinero />}
      </div>
    </>
  );
}

function Numero({ valor, texto, href }: { valor: string | number; texto: string; href?: string }) {
  const cuerpo = (
    <>
      <p className="text-2xl font-semibold tabular-nums">{valor}</p>
      <p className="text-sm text-muted">{texto}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-lg p-2 -m-2 hover:bg-surface-alt">
      {cuerpo}
    </Link>
  ) : (
    <div>{cuerpo}</div>
  );
}

async function Animales() {
  const a = schema.animales;
  const filas = await db().select({ estado: a.estado, n: count() }).from(a).where(isNull(a.archivadoAt)).groupBy(a.estado);
  const por = Object.fromEntries(filas.map((f) => [f.estado, f.n]));
  const activos = filas.filter((f) => !["adoptado", "fallecido"].includes(f.estado)).reduce((s, f) => s + f.n, 0);
  const [pedidos] = await db()
    .select({ n: count() })
    .from(schema.pedidosHogar)
    .where(eq(schema.pedidosHogar.estado, "abierto"));

  return (
    <Tarjeta titulo="Animales" acciones={<Link href="/animales" className="text-sm text-primary hover:underline">Ver todos</Link>}>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Numero valor={activos} texto="a cargo de la fundación" href="/animales" />
        <Numero valor={por.en_adopcion ?? 0} texto="en adopción" href="/animales?estado=en_adopcion" />
        <Numero valor={pedidos?.n ?? 0} texto="buscan hogar temporal" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {Object.entries(ESTADO_ANIMAL)
          .filter(([e]) => por[e])
          .map(([e, texto]) => (
            <Link key={e} href={`/animales?estado=${e}`}>
              <Badge tono={TONO_ESTADO[e]}>
                {texto}: {por[e]}
              </Badge>
            </Link>
          ))}
      </div>
    </Tarjeta>
  );
}

async function Adopciones() {
  const s = schema.solicitudesAdopcion;
  const filas = await db()
    .select({
      id: s.id,
      estado: s.estado,
      creada: s.createdAt,
      animal: schema.animales.nombre,
      animalId: schema.animales.id,
      persona: schema.personas.nombre,
    })
    .from(s)
    .innerJoin(schema.animales, eq(s.animalId, schema.animales.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .where(inArray(s.estado, [...ADOPCION_ABIERTA]))
    .orderBy(desc(s.createdAt))
    .limit(6);

  return (
    <Tarjeta titulo="Solicitudes de adopción abiertas" acciones={<Link href="/adopciones" className="text-sm text-primary hover:underline">Ver todas</Link>}>
      {filas.length === 0 ? (
        <p className="text-sm text-muted">No hay solicitudes pendientes.</p>
      ) : (
        <ul className="divide-y divide-border">
          {filas.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <Link href={`/adopciones/${f.id}`} className="block truncate font-medium hover:underline">
                  {f.persona} → {f.animal}
                </Link>
                <p className="text-xs text-muted">{fecha(f.creada)}</p>
              </div>
              <Badge tono={TONO_ADOPCION[f.estado]}>{ESTADO_ADOPCION[f.estado]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

async function Seguimientos() {
  const lista = await seguimientosPorVencer(7);
  const hoy = Date.now();
  return (
    <Tarjeta titulo="Seguimientos de adopción">
      {lista.length === 0 ? (
        <p className="text-sm text-muted">Ningún seguimiento vence esta semana.</p>
      ) : (
        <ul className="divide-y divide-border">
          {lista.map((x) => {
            const vencido = x.proximo!.fecha.getTime() < hoy;
            return (
              <li key={x.solicitudId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <Link href={`/adopciones/${x.solicitudId}`} className="block truncate font-medium hover:underline">
                    {x.animal} con {x.persona}
                  </Link>
                  <p className="text-xs text-muted">
                    A los {x.proximo!.dia} días · {fecha(x.proximo!.fecha)}
                  </p>
                </div>
                <Badge tono={vencido ? "peligro" : "alerta"}>{vencido ? "Vencido" : "Esta semana"}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
}

async function Traslados() {
  const t = schema.traslados;
  const conductor = alias(schema.personas, "conductor");
  const filas = await db()
    .select({
      id: t.id,
      origen: t.origen,
      destino: t.destino,
      fechaHora: t.fechaHora,
      estado: t.estado,
      animal: schema.animales.nombre,
      animalId: schema.animales.id,
      conductor: conductor.nombre,
    })
    .from(t)
    .innerJoin(schema.animales, eq(t.animalId, schema.animales.id))
    .leftJoin(conductor, eq(t.conductorId, conductor.id))
    .where(
      and(
        inArray(t.estado, ["pendiente", "confirmado"]),
        gte(t.fechaHora, sql`now() - interval '1 day'`),
        lte(t.fechaHora, sql`now() + interval '7 days'`),
      ),
    )
    .orderBy(t.fechaHora)
    .limit(6);

  return (
    <Tarjeta titulo="Traslados de los próximos 7 días">
      {filas.length === 0 ? (
        <p className="text-sm text-muted">No hay traslados programados.</p>
      ) : (
        <ul className="divide-y divide-border">
          {filas.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  <Link href={`/animales/${f.animalId}`} className="hover:underline">{f.animal}</Link>: {f.origen} → {f.destino}
                </p>
                <p className="text-xs text-muted">
                  {fechaHora(f.fechaHora)} · {f.conductor ?? "sin conductor"}
                </p>
              </div>
              <Badge tono={f.estado === "confirmado" ? "exito" : "alerta"}>{f.estado === "confirmado" ? "Confirmado" : "Pendiente"}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

async function Guiones({ usuario }: { usuario: UsuarioActual }) {
  const lista = await listarGuiones(usuario, { estado: "sugerido", limite: 6 });
  return (
    <Tarjeta titulo="Guiones por grabar" acciones={<Link href="/contenido" className="text-sm text-primary hover:underline">Ver todos</Link>}>
      {lista.length === 0 ? (
        <p className="text-sm text-muted">No hay guiones por grabar.</p>
      ) : (
        <ul className="divide-y divide-border">
          {lista.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <Link href={`/contenido/guiones/${x.id}`} className="block truncate font-medium hover:underline">
                  {x.titulo}
                </Link>
                <p className="truncate text-xs text-muted">{[x.animal, x.motivo].filter(Boolean).join(" · ") || "General"}</p>
              </div>
              {x.preguntas > 0 && !x.respuestaPendiente && <Badge tono="alerta">Te pregunta algo</Badge>}
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

async function Dinero() {
  const [pendientes] = await db()
    .select({ n: count(), total: sum(schema.pagos.montoCentavos) })
    .from(schema.pagos)
    .where(eq(schema.pagos.estado, "pendiente"));
  const [reembolsos] = await db()
    .select({ n: sql<number>`count(distinct ${schema.gastos.pagadoPor})::int`, total: sum(schema.gastos.montoCentavos) })
    .from(schema.gastos)
    .where(eq(schema.gastos.estadoReembolso, "pendiente"));
  const [padrinos] = await db()
    .select({ n: count(), total: sum(schema.suscripciones.montoCentavos) })
    .from(schema.suscripciones)
    .where(eq(schema.suscripciones.estado, "activa"));

  return (
    <Tarjeta titulo="Dinero" acciones={<Link href="/finanzas" className="text-sm text-primary hover:underline">Finanzas</Link>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Numero
          valor={dinero(Number(pendientes?.total ?? 0))}
          texto={`${pendientes?.n ?? 0} donaciones por confirmar (transferencias y compromisos)`}
        />
        <Numero valor={dinero(Number(reembolsos?.total ?? 0))} texto={`por reembolsar a ${reembolsos?.n ?? 0} personas`} />
        <Numero valor={dinero(Number(padrinos?.total ?? 0))} texto={`al mes de ${padrinos?.n ?? 0} padrinazgos activos`} />
      </div>
    </Tarjeta>
  );
}

async function Refuerzos({ usuario }: { usuario: UsuarioActual }) {
  const lista = await refuerzosPendientes(usuario, { dias: 14 });
  return (
    <Tarjeta titulo="Vacunas y desparasitaciones por vencer">
      {lista.length === 0 ? (
        <p className="text-sm text-muted">Ningún refuerzo vence en los próximos 14 días.</p>
      ) : (
        <ul className="divide-y divide-border">
          {lista.slice(0, 8).map((r) => (
            <li key={`${r.animalId}-${r.tipo}-${r.producto}`} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <Link href={`/animales/${r.animalId}/medica`} className="block truncate font-medium hover:underline">
                  {r.animal}
                </Link>
                <p className="text-xs text-muted">
                  {r.producto ?? TIPO_EVENTO[r.tipo]} · {fecha(r.proximaFecha)}
                </p>
              </div>
              <EstadoRefuerzo proximaFecha={r.proximaFecha} />
            </li>
          ))}
        </ul>
      )}
      {lista.length > 8 && <p className="mt-2 text-xs text-muted">Y {lista.length - 8} más.</p>}
    </Tarjeta>
  );
}
