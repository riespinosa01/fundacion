import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne, sum } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import {
  ESPECIE,
  ESTADO_ADOPCION,
  ESTADO_ANIMAL,
  ESTADO_PAGO,
  METODO_PAGO,
  ROL_PERSONA,
  TAMANO,
  TONO_ESTADO,
  dinero,
  esUuid,
  fecha,
} from "@/lib/formato";
import { AvisoArchivado, Borrar } from "@/components/borrar";
import { Badge, BotonLink, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { borrarPersona, planBorrarPersona, restaurarPersona } from "../acciones";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function cargar(id: string) {
  if (!esUuid(id)) return null;
  const [p] = await db().select().from(schema.personas).where(eq(schema.personas.id, id));
  return p ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await cargar((await params).id);
  return { title: p?.nombre ?? "Persona" };
}

export default async function FichaPersona({ params }: Props) {
  const usuario = await requerirPermiso("personas:ver");
  const { id } = await params;
  const persona = await cargar(id);
  if (!persona) notFound();
  const permisos = usuario.permisos;
  const conContacto = permisos.has("personas:contacto");

  const [roles, hogar, animalesEnCasa, solicitudes, pagos, pendienteReembolso] = await Promise.all([
    db()
      .select({ rol: schema.personaRoles.rol, estado: schema.personaRoles.estado, desde: schema.personaRoles.desde })
      .from(schema.personaRoles)
      .where(and(eq(schema.personaRoles.personaId, id), ne(schema.personaRoles.estado, "baja"))),
    db()
      .select()
      .from(schema.hogaresTemporales)
      .where(eq(schema.hogaresTemporales.personaId, id))
      .then(([h]) => h ?? null),
    permisos.has("animales:ver")
      ? db()
          .select({ id: schema.animales.id, nombre: schema.animales.nombre, especie: schema.animales.especie, estado: schema.animales.estado })
          .from(schema.animales)
          .where(eq(schema.animales.hogarActualId, id))
      : Promise.resolve(null),
    permisos.has("adopciones:ver")
      ? db()
          .select({
            id: schema.solicitudesAdopcion.id,
            estado: schema.solicitudesAdopcion.estado,
            creada: schema.solicitudesAdopcion.createdAt,
            animalId: schema.animales.id,
            animal: schema.animales.nombre,
          })
          .from(schema.solicitudesAdopcion)
          .innerJoin(schema.animales, eq(schema.solicitudesAdopcion.animalId, schema.animales.id))
          .where(eq(schema.solicitudesAdopcion.personaId, id))
          .orderBy(desc(schema.solicitudesAdopcion.createdAt))
      : Promise.resolve(null),
    permisos.has("dinero:ver")
      ? db()
          .select({
            id: schema.pagos.id,
            monto: schema.pagos.montoCentavos,
            metodo: schema.pagos.metodo,
            estado: schema.pagos.estado,
            creado: schema.pagos.createdAt,
            recurrente: schema.pagos.esRecurrente,
          })
          .from(schema.pagos)
          .where(eq(schema.pagos.personaId, id))
          .orderBy(desc(schema.pagos.createdAt))
          .limit(10)
      : Promise.resolve(null),
    permisos.has("dinero:ver")
      ? db()
          .select({ total: sum(schema.gastos.montoCentavos) })
          .from(schema.gastos)
          .where(and(eq(schema.gastos.pagadoPor, id), eq(schema.gastos.estadoReembolso, "pendiente")))
          .then(([f]) => Number(f?.total ?? 0))
      : Promise.resolve(null),
  ]);

  const waDigitos = persona.whatsapp?.replace(/\D/g, "");

  return (
    <>
      <PageHeader
        volver={{ href: "/personas", texto: "Personas" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {persona.nombre}
            {persona.archivadoAt && <Badge tono="apagado">Archivada</Badge>}
          </span>
        }
        descripcion={[persona.tipo === "organizacion" ? "Organización" : null, persona.sector, persona.ciudad].filter(Boolean).join(" · ")}
        acciones={
          <>
            {conContacto && waDigitos && (
              <a href={`https://wa.me/${waDigitos}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-lg bg-ok px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
                Abrir WhatsApp
              </a>
            )}
            {permisos.has("personas:editar") && !persona.archivadoAt && (
              <>
                <BotonLink href={`/personas/${id}/editar`} variante="secundario">Editar</BotonLink>
                <Borrar id={id} etiqueta={`Borrar a ${persona.nombre}`} plan={planBorrarPersona} accion={borrarPersona} />
              </>
            )}
          </>
        }
      />
      {persona.archivadoAt && (
        <AvisoArchivado
          id={id}
          texto={`Archivada el ${fecha(persona.archivadoAt)}: no sale en la lista ni en los formularios. Sus registros se conservan.`}
          accion={permisos.has("personas:editar") ? restaurarPersona : undefined}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Tarjeta titulo="Roles">
            {roles.length === 0 ? (
              <p className="text-sm text-muted">Sin roles activos.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {roles.map((r) => (
                  <li key={r.rol}>
                    <Badge tono={r.estado === "en_pausa" ? "apagado" : "info"}>
                      {ROL_PERSONA[r.rol]}
                      {r.estado === "en_pausa" ? " (en pausa)" : ""}
                      {r.desde ? ` · desde ${fecha(r.desde)}` : ""}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {conContacto && (
            <Tarjeta titulo="Contacto">
              <Datos>
                <Dato etiqueta="WhatsApp">{persona.whatsapp}</Dato>
                <Dato etiqueta="Correo">{persona.email}</Dato>
                <Dato etiqueta="Cédula">{persona.cedula}</Dato>
                <Dato etiqueta="Idioma">{persona.idioma === "en" ? "Inglés" : "Español"}</Dato>
                <Dato etiqueta="Acepta WhatsApp">{persona.consentimientoWhatsapp ? "Sí" : "No"}</Dato>
                <Dato etiqueta="Acepta correos">{persona.consentimientoEmail ? "Sí" : "No"}</Dato>
              </Datos>
              {persona.consentimientoAt && (
                <p className="mt-3 text-xs text-muted">Consentimiento registrado el {fecha(persona.consentimientoAt)}.</p>
              )}
            </Tarjeta>
          )}

          {hogar && (
            <Tarjeta titulo="Perfil de hogar temporal">
              <Datos>
                <Dato etiqueta="Acepta">{hogar.aceptaEspecies.map((e) => ESPECIE[e]).join(", ")}</Dato>
                <Dato etiqueta="Tamaños">{hogar.aceptaTamanos.map((t) => TAMANO[t]).join(", ")}</Dato>
                <Dato etiqueta="Capacidad">{hogar.capacidad}</Dato>
                <Dato etiqueta="Cachorros">{hogar.aceptaCachorros ? "Sí" : "No"}</Dato>
                <Dato etiqueta="Tratamiento médico">{hogar.aceptaTratamientoMedico ? "Sí" : "No"}</Dato>
                <Dato etiqueta="Puede transportar">{hogar.puedeTransportar ? "Sí" : "No"}</Dato>
                <Dato etiqueta="Vivienda">{hogar.tipoVivienda}</Dato>
                <Dato etiqueta="Niños en casa">{hogar.tieneNinos === null ? null : hogar.tieneNinos ? "Sí" : "No"}</Dato>
              </Datos>
              {hogar.notasInternas && <p className="mt-3 whitespace-pre-line text-sm">{hogar.notasInternas}</p>}
            </Tarjeta>
          )}

          {persona.notas && (
            <Tarjeta titulo="Notas internas">
              <p className="whitespace-pre-line text-sm">{persona.notas}</p>
            </Tarjeta>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          {animalesEnCasa && animalesEnCasa.length > 0 && (
            <Tarjeta titulo="Animales en su casa">
              <ul className="divide-y divide-border">
                {animalesEnCasa.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link href={`/animales/${a.id}`} className="font-medium hover:underline">{a.nombre}</Link>
                    <Badge tono={TONO_ESTADO[a.estado]}>{ESTADO_ANIMAL[a.estado]}</Badge>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}

          {solicitudes && solicitudes.length > 0 && (
            <Tarjeta titulo="Solicitudes de adopción">
              <ul className="divide-y divide-border">
                {solicitudes.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link href={`/adopciones/${s.id}`} className="hover:underline">{s.animal}</Link>
                    <Badge tono={s.estado === "recibida" ? "alerta" : "neutro"}>{ESTADO_ADOPCION[s.estado]}</Badge>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}

          {pagos && (
            <Tarjeta titulo="Donaciones">
              {pendienteReembolso ? (
                <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
                  Le debemos {dinero(pendienteReembolso)} en gastos por reembolsar.
                </p>
              ) : null}
              {pagos.length === 0 ? (
                <p className="text-sm text-muted">Sin donaciones registradas.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {pagos.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <span>
                        <span className="font-medium tabular-nums">{dinero(p.monto)}</span>
                        <span className="text-muted"> · {METODO_PAGO[p.metodo]}{p.recurrente ? " · mensual" : ""} · {fecha(p.creado)}</span>
                      </span>
                      <Badge tono={p.estado === "aprobado" ? "exito" : p.estado === "pendiente" ? "alerta" : "apagado"}>{ESTADO_PAGO[p.estado]}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
