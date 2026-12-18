import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { seguimientos } from "@/lib/adopciones";
import { requerirPermiso } from "@/lib/sesion";
import {
  ESPECIE,
  ESTADO_ADOPCION,
  ESTADO_ANIMAL,
  PREGUNTA_ADOPCION,
  SEGUIMIENTOS_DIAS,
  SIGUIENTES_ADOPCION,
  TONO_ADOPCION,
  TONO_ESTADO,
  edad,
  esUuid,
  fecha,
  fechaHora,
  hoyISO,
} from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, CampoSelect, CampoTexto, Casilla, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { cambiarEstadoSolicitud, guardarSeguimientoSolicitud, registrarSeguimiento } from "../acciones";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function cargar(id: string) {
  if (!esUuid(id)) return null;
  const s = schema.solicitudesAdopcion;
  const [fila] = await db()
    .select({ s, animal: schema.animales, persona: schema.personas })
    .from(s)
    .innerJoin(schema.animales, eq(s.animalId, schema.animales.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .where(eq(s.id, id));
  return fila ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await cargar((await params).id);
  return { title: f ? `${f.persona.nombre} → ${f.animal.nombre}` : "Solicitud" };
}

export default async function FichaSolicitud({ params }: Props) {
  const usuario = await requerirPermiso("adopciones:ver");
  const { id } = await params;
  const fila = await cargar(id);
  if (!fila) notFound();
  const { s: sol, animal, persona } = fila;
  const p = usuario.permisos;
  const editar = p.has("adopciones:editar");
  const conContacto = p.has("personas:contacto");

  const [equipo, historial, otras, seg, eventosSeg] = await Promise.all([
    db()
      .select({ id: schema.usuarios.id, nombre: schema.usuarios.nombre })
      .from(schema.usuarios)
      .where(eq(schema.usuarios.activo, true))
      .orderBy(asc(schema.usuarios.nombre)),
    db()
      .select({ fecha: schema.auditoria.createdAt, accion: schema.auditoria.accion, despues: schema.auditoria.despues, quien: schema.usuarios.nombre })
      .from(schema.auditoria)
      .leftJoin(schema.usuarios, eq(schema.auditoria.usuarioId, schema.usuarios.id))
      .where(and(eq(schema.auditoria.tabla, "solicitudes_adopcion"), eq(schema.auditoria.filaId, id)))
      .orderBy(desc(schema.auditoria.createdAt)),
    db()
      .select({ id: schema.solicitudesAdopcion.id, estado: schema.solicitudesAdopcion.estado, persona: schema.personas.nombre })
      .from(schema.solicitudesAdopcion)
      .innerJoin(schema.personas, eq(schema.solicitudesAdopcion.personaId, schema.personas.id))
      .where(and(eq(schema.solicitudesAdopcion.animalId, animal.id), ne(schema.solicitudesAdopcion.id, id)))
      .orderBy(desc(schema.solicitudesAdopcion.createdAt)),
    sol.estado === "concretada" ? seguimientos(eq(schema.solicitudesAdopcion.id, id)).then((r) => r[0] ?? null) : Promise.resolve(null),
    sol.estado === "concretada" && sol.concretadaAt
      ? db()
          .select({ fecha: schema.animalEventos.fecha, descripcion: schema.animalEventos.descripcion, quien: schema.usuarios.nombre })
          .from(schema.animalEventos)
          .leftJoin(schema.usuarios, eq(schema.animalEventos.registradoPor, schema.usuarios.id))
          .where(and(eq(schema.animalEventos.animalId, animal.id), eq(schema.animalEventos.tipo, "seguimiento_adopcion")))
          .orderBy(asc(schema.animalEventos.fecha))
          .then((evs) => evs.filter((e) => e.fecha >= sol.concretadaAt!))
      : Promise.resolve([]),
  ]);

  const respuestas = Object.entries((sol.respuestas as Record<string, unknown> | null) ?? {}).filter(
    ([k, v]) => k !== "origen" && typeof v === "string" && v.trim(),
  ) as [string, string][];
  // La web siempre guarda respuestas sin `origen`; el panel guarda { origen: "panel" }.
  const desdeWeb = sol.respuestas !== null && !(sol.respuestas as { origen?: string }).origen;
  const siguientes = SIGUIENTES_ADOPCION[sol.estado] ?? [];
  const waDigitos = persona.whatsapp?.replace(/\D/g, "");

  return (
    <>
      <PageHeader
        volver={{ href: "/adopciones", texto: "Adopciones" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {persona.nombre} → {animal.nombre}
            <Badge tono={TONO_ADOPCION[sol.estado]}>{ESTADO_ADOPCION[sol.estado]}</Badge>
          </span>
        }
        descripcion={`Llegó el ${fecha(sol.createdAt)} ${desdeWeb ? "por el formulario de la web" : "registrada en el panel"}`}
        acciones={
          conContacto &&
          waDigitos && (
            <a href={`https://wa.me/${waDigitos}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-lg bg-ok px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
              Escribir por WhatsApp
            </a>
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-5">
          {sol.estado === "concretada" && seg && (
            <Tarjeta titulo="Seguimientos después de la entrega">
              <p className="mb-3 text-sm text-muted">Entregado el {fecha(sol.concretadaAt)}.</p>
              <ol className="mb-4 space-y-2">
                {SEGUIMIENTOS_DIAS.map((dia, i) => {
                  const hecho = eventosSeg[i];
                  const vence = new Date(sol.concretadaAt!.getTime() + dia * 86400000);
                  const vencido = !hecho && vence.getTime() < Date.now();
                  return (
                    <li key={dia} className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
                      <span>
                        <span className="font-medium">A los {dia} días</span>
                        <span className="text-muted"> · {fecha(vence)}</span>
                        {hecho?.descripcion && <span className="mt-0.5 block whitespace-pre-line">{hecho.descripcion}</span>}
                        {hecho && <span className="block text-xs text-muted">{fecha(hecho.fecha)}{hecho.quien ? ` · ${hecho.quien}` : ""}</span>}
                      </span>
                      <Badge tono={hecho ? "exito" : vencido ? "peligro" : "apagado"}>{hecho ? "Hecho" : vencido ? "Vencido" : "Pendiente"}</Badge>
                    </li>
                  );
                })}
              </ol>
              {editar && seg.proximo && (
                <Formulario accion={registrarSeguimiento} boton="Registrar seguimiento" className="space-y-3 border-t border-border pt-4">
                  <input type="hidden" name="id" value={id} />
                  <Campo label="Fecha" name="fecha" type="date" defaultValue={hoyISO()} max={hoyISO()} required />
                  <CampoTexto label="Cómo está" name="descripcion" rows={3} required placeholder="Se adaptó bien, come normal, duerme dentro…" />
                  <Casilla label="Mostrar en la web" name="publico" ayuda="Una buena noticia para la ficha pública." />
                </Formulario>
              )}
            </Tarjeta>
          )}

          <Tarjeta titulo="Lo que contó">
            {respuestas.length === 0 ? (
              <p className="text-sm text-muted">Sin respuestas de formulario.</p>
            ) : (
              <dl className="space-y-3">
                {respuestas.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">{PREGUNTA_ADOPCION[k] ?? k}</dt>
                    <dd className="mt-0.5 whitespace-pre-line">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sol.motivoCierre && (
              <p className="mt-4 rounded-lg bg-surface-alt px-3 py-2 text-sm">
                <span className="font-medium">Motivo de cierre:</span> {sol.motivoCierre}
              </p>
            )}
          </Tarjeta>

          <Tarjeta titulo="Responsable y notas">
            {editar ? (
              <Formulario accion={guardarSeguimientoSolicitud} limpiarAlGuardar={false} className="space-y-3">
                <input type="hidden" name="id" value={id} />
                <CampoSelect
                  label="Quién la lleva"
                  name="asignadaA"
                  vacio="Sin asignar"
                  defaultValue={sol.asignadaA ?? ""}
                  opciones={equipo.map((u): [string, string] => [u.id, u.nombre])}
                />
                <CampoTexto label="Notas internas" name="notasInternas" rows={5} defaultValue={sol.notasInternas ?? ""} />
              </Formulario>
            ) : (
              <Datos>
                <Dato etiqueta="Quién la lleva">{equipo.find((u) => u.id === sol.asignadaA)?.nombre ?? "Sin asignar"}</Dato>
                <Dato etiqueta="Notas">{sol.notasInternas}</Dato>
              </Datos>
            )}
          </Tarjeta>

          <Tarjeta titulo="Historial">
            <ol className="space-y-2 text-sm">
              {historial.map((h, i) => {
                const d = h.despues as { estado?: string; motivo?: string } | null;
                const texto =
                  h.accion === "insert" ? "Registró la solicitud" : h.accion === "cambiar_estado" && d?.estado ? `Pasó a ${ESTADO_ADOPCION[d.estado]?.toLowerCase()}` : "Editó responsable o notas";
                return (
                  <li key={i}>
                    <span className="text-muted">{fechaHora(h.fecha)}</span> · {h.quien ?? "Sistema"}: {texto}
                    {d?.motivo && <span className="text-muted"> ({d.motivo})</span>}
                  </li>
                );
              })}
              <li>
                <span className="text-muted">{fechaHora(sol.createdAt)}</span> · Llegó la solicitud
              </li>
            </ol>
          </Tarjeta>
        </div>

        <div className="min-w-0 space-y-5">
          {editar && siguientes.length > 0 && (
            <Tarjeta titulo="Siguiente paso">
              <Formulario accion={cambiarEstadoSolicitud} boton="Actualizar" className="space-y-3">
                <input type="hidden" name="id" value={id} />
                <CampoSelect
                  label="Pasa a"
                  name="estado"
                  opciones={siguientes.map((e): [string, string] => [e, ESTADO_ADOPCION[e]])}
                />
                {siguientes.includes("concretada") && (
                  <Campo label="Fecha de entrega (si se concreta)" name="fecha" type="date" defaultValue={hoyISO()} max={hoyISO()} />
                )}
                <CampoTexto
                  label="Motivo o nota"
                  name="motivo"
                  rows={2}
                  ayuda={
                    siguientes.includes("rechazada") || siguientes.includes("devuelta")
                      ? "Obligatorio si se rechaza o se devuelve."
                      : undefined
                  }
                />
                <p className="text-xs text-muted">
                  Aprobar reserva al animal; concretar lo marca adoptado y cierra su estancia; devolver lo deja otra vez a cargo de la
                  fundación.
                </p>
              </Formulario>
            </Tarjeta>
          )}

          <Tarjeta titulo="Animal">
            <p>
              <Link href={`/animales/${animal.id}`} className="font-medium text-primary hover:underline">{animal.nombre}</Link>{" "}
              <Badge tono={TONO_ESTADO[animal.estado]}>{ESTADO_ANIMAL[animal.estado]}</Badge>
            </p>
            <p className="mt-1 text-sm text-muted">
              {ESPECIE[animal.especie]} · {edad(animal.fechaNacimientoEstimada)}
              {animal.esterilizado ? " · esterilizado" : " · sin esterilizar"}
            </p>
            {sol.estado === "devuelta" && animal.estado === "rescatado" && (
              <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-sm">
                Volvió a la fundación.{" "}
                <Link href={`/animales/${animal.id}`} className="font-medium underline">Actualiza dónde está y su estado</Link>.
              </p>
            )}
          </Tarjeta>

          <Tarjeta titulo="Persona">
            <p>
              {p.has("personas:ver") ? (
                <Link href={`/personas/${persona.id}`} className="font-medium text-primary hover:underline">{persona.nombre}</Link>
              ) : (
                <span className="font-medium">{persona.nombre}</span>
              )}
            </p>
            {persona.sector && <p className="text-sm text-muted">{persona.sector}</p>}
            {conContacto && (
              <p className="mt-2 text-sm">
                {persona.whatsapp ?? "Sin WhatsApp"}
                {persona.email && <span className="block">{persona.email}</span>}
              </p>
            )}
          </Tarjeta>

          {otras.length > 0 && (
            <Tarjeta titulo={`Otras solicitudes para ${animal.nombre}`}>
              <ul className="divide-y divide-border">
                {otras.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link href={`/adopciones/${o.id}`} className="truncate hover:underline">{o.persona}</Link>
                    <Badge tono={TONO_ADOPCION[o.estado]}>{ESTADO_ADOPCION[o.estado]}</Badge>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
