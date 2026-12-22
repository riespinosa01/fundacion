import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, gte, isNull, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import {
  ESPECIE,
  ESTADO_ADOPCION,
  ESTADO_ANIMAL,
  SEXO,
  TAMANO,
  TIPO_EVENTO,
  TONO_ESTADO,
  dinero,
  edad,
  esUuid,
  fecha,
  hoyISO,
  CATEGORIA_GASTO,
  PRIORIDAD,
  RECURRENCIA,
} from "@/lib/formato";
import { BotonEnviar, Formulario } from "@/components/formulario";
import { Badge, BotonLink, Campo, CampoSelect, CampoTexto, Casilla, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { CamposEvento } from "@/components/campos-evento";
import { EstadoRefuerzo } from "@/components/salud";
import { refuerzosPendientes } from "@/lib/dominio/salud";
import { FotosAnimal } from "@/components/fotos-animal";
import { fotosAnimal } from "@/lib/dominio/fotos";
import { AvisoArchivado, Borrar } from "@/components/borrar";
import { borrarAnimal, cambiarEstado, cambiarPublicado, moverAnimal, planBorrarAnimal, registrarEvento, restaurarAnimal } from "../acciones";
import { crearCostoPrevisto } from "../../finanzas/acciones";
import { costosPrevistos, prioridadAnimales } from "@/lib/dominio/finanzas";
import { hoyQuito } from "@/lib/dominio/base";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function cargar(id: string) {
  if (!esUuid(id)) return null;
  const [animal] = await db().select().from(schema.animales).where(eq(schema.animales.id, id));
  return animal ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const animal = await cargar((await params).id);
  return { title: animal?.nombre ?? "Animal" };
}

export default async function FichaAnimal({ params }: Props) {
  const usuario = await requerirPermiso("animales:ver");
  const { id } = await params;
  const animal = await cargar(id);
  if (!animal) notFound();

  const p = usuario.permisos;
  const archivado = Boolean(animal.archivadoAt);
  const puedeEditar = p.has("animales:editar");
  const editar = puedeEditar && !archivado;
  const publicar = !archivado && (editar || p.has("contenido:editar"));

  const [fotos, eventos, estancias, hogares, solicitudes, finanzas, salud] = await Promise.all([
    fotosAnimal(usuario, id),
    db()
      .select({
        id: schema.animalEventos.id,
        tipo: schema.animalEventos.tipo,
        fecha: schema.animalEventos.fecha,
        descripcion: schema.animalEventos.descripcion,
        publico: schema.animalEventos.publico,
        quien: schema.usuarios.nombre,
      })
      .from(schema.animalEventos)
      .leftJoin(schema.usuarios, eq(schema.animalEventos.registradoPor, schema.usuarios.id))
      .where(eq(schema.animalEventos.animalId, id))
      .orderBy(desc(schema.animalEventos.fecha), desc(schema.animalEventos.createdAt)),
    db()
      .select({
        id: schema.estancias.id,
        desde: schema.estancias.desde,
        hasta: schema.estancias.hasta,
        lugar: schema.estancias.lugar,
        hogarId: schema.estancias.hogarId,
        hogar: schema.personas.nombre,
      })
      .from(schema.estancias)
      .leftJoin(schema.personas, eq(schema.estancias.hogarId, schema.personas.id))
      .where(eq(schema.estancias.animalId, id))
      .orderBy(desc(schema.estancias.desde)),
    editar
      ? db()
          .select({ id: schema.personas.id, nombre: schema.personas.nombre, sector: schema.personas.sector })
          .from(schema.personas)
          .innerJoin(schema.personaRoles, eq(schema.personaRoles.personaId, schema.personas.id))
          .where(and(eq(schema.personaRoles.rol, "hogar_temporal"), eq(schema.personaRoles.estado, "activo"), isNull(schema.personas.archivadoAt)))
          .orderBy(asc(schema.personas.nombre))
      : Promise.resolve([]),
    p.has("adopciones:ver")
      ? db()
          .select({
            id: schema.solicitudesAdopcion.id,
            estado: schema.solicitudesAdopcion.estado,
            creada: schema.solicitudesAdopcion.createdAt,
            personaId: schema.personas.id,
            persona: schema.personas.nombre,
          })
          .from(schema.solicitudesAdopcion)
          .innerJoin(schema.personas, eq(schema.solicitudesAdopcion.personaId, schema.personas.id))
          .where(eq(schema.solicitudesAdopcion.animalId, id))
          .orderBy(desc(schema.solicitudesAdopcion.createdAt))
      : Promise.resolve(null),
    p.has("dinero:ver")
      ? Promise.all([prioridadAnimales(usuario, { animalId: id }), costosPrevistos(usuario, { animalId: id })]).then(([r, c]) => ({ resumen: r[0], costos: c }))
      : Promise.resolve(null),
    Promise.all([
      db()
        .select({ advertenciasManejo: schema.fichasMedicas.advertenciasManejo, alergias: schema.fichasMedicas.alergias })
        .from(schema.fichasMedicas)
        .where(eq(schema.fichasMedicas.animalId, id)),
      db()
        .select({ medicamento: schema.tratamientos.medicamento, dosis: schema.tratamientos.dosis, frecuencia: schema.tratamientos.frecuencia })
        .from(schema.tratamientos)
        .where(
          and(
            eq(schema.tratamientos.animalId, id),
            isNull(schema.tratamientos.terminadoAt),
            or(isNull(schema.tratamientos.hasta), gte(schema.tratamientos.hasta, hoyQuito())),
          ),
        ),
      refuerzosPendientes(usuario, { dias: 14 }),
    ]).then(([[ficha], tratamientos, refuerzos]) => ({ ficha, tratamientos, refuerzos: refuerzos.filter((r) => r.animalId === id) })),
  ]);
  const preverCostos = !archivado && (p.has("dinero:editar") || p.has("animales:editar"));

  const actual = estancias.find((e) => !e.hasta);

  return (
    <>
      <PageHeader
        volver={{ href: "/animales", texto: "Animales" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {animal.nombre}
            <Badge tono={TONO_ESTADO[animal.estado]}>{ESTADO_ANIMAL[animal.estado]}</Badge>
            {archivado && <Badge tono="apagado">Archivado</Badge>}
          </span>
        }
        descripcion={`${ESPECIE[animal.especie]} · ${SEXO[animal.sexo].toLowerCase()} · ${edad(animal.fechaNacimientoEstimada)}`}
        acciones={
          <>
            <BotonLink href={`/animales/${id}/medica`} variante="secundario">Ficha médica</BotonLink>
            {editar && <BotonLink href={`/animales/${id}/editar`} variante="secundario">Editar ficha</BotonLink>}
            {editar && <Borrar id={id} etiqueta={`Borrar a ${animal.nombre}`} plan={planBorrarAnimal} accion={borrarAnimal} />}
          </>
        }
      />
      {archivado && (
        <AvisoArchivado
          id={id}
          texto={`Archivado el ${fecha(animal.archivadoAt)}: no sale en las listas ni en la web. Al restaurarlo hay que volver a publicarlo, decir dónde está y prever sus costos.`}
          accion={puedeEditar ? restaurarAnimal : undefined}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Tarjeta titulo="Fotos">
            <FotosAnimal animalId={id} nombre={animal.nombre} fotos={fotos} editar={publicar} />
          </Tarjeta>

          <Tarjeta titulo="Datos">
            <Datos>
              <Dato etiqueta="Tamaño">{animal.tamano ? TAMANO[animal.tamano] : "Sin dato"}</Dato>
              <Dato etiqueta="Color">{animal.color}</Dato>
              <Dato etiqueta="Esterilizado">{animal.esterilizado ? "Sí" : "No"}</Dato>
              <Dato etiqueta="Microchip">{animal.microchip}</Dato>
              <Dato etiqueta="Rescate">
                {animal.fechaRescate ? `${fecha(animal.fechaRescate)}${animal.sectorRescate ? `, ${animal.sectorRescate}` : ""}` : null}
              </Dato>
              {animal.necesidadesEspeciales && (
                <div className="sm:col-span-2">
                  <Dato etiqueta="Necesidades especiales">{animal.necesidadesEspeciales}</Dato>
                </div>
              )}
            </Datos>
          </Tarjeta>

          <Tarjeta titulo="Salud" acciones={<Link href={`/animales/${id}/medica`} className="text-sm text-primary hover:underline">Ficha médica</Link>}>
            {salud.ficha?.advertenciasManejo && (
              <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm">
                <span className="font-semibold text-warn">Cuidado al manipularlo: </span>
                {salud.ficha.advertenciasManejo}
              </p>
            )}
            <Datos>
              <Dato etiqueta="Tratamientos activos">
                {salud.tratamientos.length
                  ? salud.tratamientos.map((t) => [t.medicamento, t.dosis, t.frecuencia].filter(Boolean).join(" · ")).join("; ")
                  : "Ninguno"}
              </Dato>
              <Dato etiqueta="Alergias">{salud.ficha?.alergias}</Dato>
            </Datos>
            {salud.refuerzos.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
                {salud.refuerzos.map((r) => (
                  <li key={`${r.tipo}-${r.producto}`} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate">Refuerzo: {r.producto ?? TIPO_EVENTO[r.tipo]}</span>
                    <EstadoRefuerzo proximaFecha={r.proximaFecha} />
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {(animal.historia || animal.personalidad) && (
            <Tarjeta titulo="Historia y personalidad">
              <div className="space-y-3 whitespace-pre-line text-[15px] leading-relaxed">
                {animal.historia && <p>{animal.historia}</p>}
                {animal.personalidad && <p className="text-muted">{animal.personalidad}</p>}
              </div>
            </Tarjeta>
          )}

          <Tarjeta titulo="Historial">
            {eventos.length === 0 ? (
              <p className="text-sm text-muted">Sin eventos todavía.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-border pl-5">
                {eventos.map((e) => (
                  <li key={e.id}>
                    <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-primary" aria-hidden />
                    <p className="text-sm">
                      <span className="font-semibold">{TIPO_EVENTO[e.tipo]}</span>
                      <span className="text-muted"> · {fecha(e.fecha)}</span>
                      {!e.publico && <span className="ml-2"><Badge tono="apagado">Interno</Badge></span>}
                    </p>
                    {e.descripcion && <p className="mt-0.5 whitespace-pre-line text-sm">{e.descripcion}</p>}
                    {e.quien && <p className="mt-0.5 text-xs text-muted">Registró: {e.quien}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Tarjeta>
        </div>

        <div className="min-w-0 space-y-5">
          {finanzas?.resumen && (
            <Tarjeta titulo="Costos y fondos" acciones={<Link href="/finanzas" className="text-sm text-primary hover:underline">Finanzas</Link>}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-muted">Costo mensual previsto</dt><dd className="font-semibold tabular-nums">{dinero(finanzas.resumen.costoMensualPrevisto)}</dd></div>
                <div>
                  <dt className="text-xs text-muted">Padrinos al mes</dt>
                  <dd className="font-semibold tabular-nums">
                    {dinero(finanzas.resumen.padrinazgoMensual)}
                    {finanzas.resumen.coberturaMensualPct !== null && <span className="font-normal text-muted"> ({finanzas.resumen.coberturaMensualPct} %)</span>}
                  </dd>
                </div>
                <div><dt className="text-xs text-muted">Gastado en total</dt><dd className="font-semibold tabular-nums">{dinero(finanzas.resumen.gastado)}</dd></div>
                <div><dt className="text-xs text-muted">Donado para él</dt><dd className="font-semibold tabular-nums">{dinero(finanzas.resumen.recibidoDirigido)}</dd></div>
              </dl>
              {finanzas.resumen.necesita > 0 && (
                <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">Falta cubrir {dinero(finanzas.resumen.necesita)} (déficit del mes + costos únicos pendientes).</p>
              )}
              {finanzas.costos.length > 0 && (
                <ul className="mt-3 divide-y divide-border border-t border-border text-sm">
                  {finanzas.costos.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                      <span className="min-w-0">
                        <span className="block truncate">{c.descripcion}</span>
                        <span className="text-xs text-muted">{PRIORIDAD[c.prioridad]} · {RECURRENCIA[c.recurrencia].toLowerCase()}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">{dinero(c.montoCentavos)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {preverCostos && (
                <details className="mt-3 border-t border-border pt-3">
                  <summary className="cursor-pointer text-sm font-medium text-primary">Prever un costo</summary>
                  <Formulario accion={crearCostoPrevisto} boton="Agregar" className="mt-3 space-y-3">
                    <input type="hidden" name="animalId" value={id} />
                    <Campo label="Descripción" name="descripcion" required placeholder="Alimento renal" />
                    <div className="grid grid-cols-2 gap-3">
                      <CampoSelect label="Cada cuánto" name="recurrencia" opciones={Object.entries(RECURRENCIA) as [string, string][]} />
                      <Campo label="Monto (USD)" name="monto" inputMode="decimal" required placeholder="30" />
                      <CampoSelect label="Categoría" name="categoria" opciones={Object.entries(CATEGORIA_GASTO) as [string, string][]} />
                      <CampoSelect label="Prioridad" name="prioridad" defaultValue="normal" opciones={Object.entries(PRIORIDAD) as [string, string][]} />
                    </div>
                    <Campo label="Fecha" name="fecha" type="date" defaultValue={hoyQuito()} ayuda="Mensual: desde cuándo. Una vez: para cuándo." />
                  </Formulario>
                </details>
              )}
            </Tarjeta>
          )}

          <Tarjeta titulo="Dónde está">
            {actual ? (
              <p>
                {actual.hogarId ? (
                  <>
                    Hogar temporal de{" "}
                    {p.has("personas:ver") ? (
                      <Link href={`/personas/${actual.hogarId}`} className="font-medium text-primary hover:underline">{actual.hogar}</Link>
                    ) : (
                      <span className="font-medium">{actual.hogar}</span>
                    )}
                  </>
                ) : (
                  <span className="font-medium">{actual.lugar}</span>
                )}
                <span className="block text-sm text-muted">desde el {fecha(actual.desde)}</span>
              </p>
            ) : (
              <p className="text-sm text-muted">Sin ubicación registrada.</p>
            )}
            {editar && (
              <details className="mt-4 group">
                <summary className="cursor-pointer text-sm font-medium text-primary">Cambiar de lugar</summary>
                <Formulario accion={moverAnimal} boton="Mover" className="mt-3 space-y-3">
                  <input type="hidden" name="animalId" value={id} />
                  <CampoSelect
                    label="Hogar temporal"
                    name="hogarId"
                    vacio="Otro lugar (escríbelo abajo)"
                    opciones={hogares.map((h): [string, string] => [h.id, h.sector ? `${h.nombre} (${h.sector})` : h.nombre])}
                  />
                  <Campo label="Otro lugar" name="lugar" placeholder="Clínica, refugio…" />
                  <Campo label="Desde" name="desde" type="date" defaultValue={hoyISO()} max={hoyISO()} required />
                </Formulario>
              </details>
            )}
            {estancias.length > 1 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-muted">Lugares anteriores ({estancias.length - 1})</summary>
                <ul className="mt-2 space-y-1 text-sm">
                  {estancias.filter((e) => e.hasta).map((e) => (
                    <li key={e.id}>
                      {e.hogar ?? e.lugar} <span className="text-muted">· {fecha(e.desde)} – {fecha(e.hasta)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Tarjeta>

          {editar && (
            <Tarjeta titulo="Cambiar estado">
              {/* key: al cambiar el estado, el formulario se regenera con el nuevo valor por defecto. */}
              <Formulario key={animal.estado} accion={cambiarEstado} boton="Cambiar estado" className="space-y-3">
                <input type="hidden" name="animalId" value={id} />
                <CampoSelect label="Nuevo estado" name="estado" opciones={ESTADO_ANIMAL} defaultValue={animal.estado} />
                <CampoTexto label="Nota (opcional)" name="nota" rows={2} />
              </Formulario>
            </Tarjeta>
          )}

          {editar && (
            <Tarjeta titulo="Registrar evento">
              <Formulario accion={registrarEvento} boton="Registrar" className="space-y-3">
                <input type="hidden" name="animalId" value={id} />
                <CamposEvento hoy={hoyISO()} />
                <Campo label="Fecha" name="fecha" type="date" defaultValue={hoyISO()} max={hoyISO()} required />
                <CampoTexto label="Qué pasó" name="descripcion" rows={3} required />
                <Casilla label="Mostrar en la web" name="publico" ayuda="Márcala solo si debe aparecer en la historia pública del animal." />
              </Formulario>
            </Tarjeta>
          )}

          <Tarjeta titulo="Web pública">
            <p className="text-sm">
              {!animal.publicado || animal.estado === "fallecido"
                ? "No se muestra en la web."
                : animal.estado === "adoptado"
                  ? "Ya no sale en la lista de adopción; su página sigue abierta."
                  : "Se muestra en la web (los cambios tardan unos 5 minutos)."}
              <span className="block text-xs text-muted">Dirección: /adopta/{animal.slug}</span>
            </p>
            {publicar && (
              <form action={cambiarPublicado} className="mt-3">
                <input type="hidden" name="animalId" value={id} />
                <input type="hidden" name="publicado" value={animal.publicado ? "false" : "true"} />
                <BotonEnviar variante={animal.publicado ? "secundario" : "primario"}>
                  {animal.publicado ? "Ocultar de la web" : "Publicar en la web"}
                </BotonEnviar>
              </form>
            )}
          </Tarjeta>

          {solicitudes && (
            <Tarjeta
              titulo="Solicitudes de adopción"
              acciones={
                p.has("adopciones:editar") &&
                !archivado &&
                !["adoptado", "fallecido"].includes(animal.estado) && (
                  <Link href={`/adopciones/nueva?animal=${id}`} className="text-sm text-primary hover:underline">Registrar</Link>
                )
              }
            >
              {solicitudes.length === 0 ? (
                <p className="text-sm text-muted">Ninguna.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {solicitudes.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <Link href={`/adopciones/${s.id}`} className="truncate hover:underline">{s.persona}</Link>
                      <Badge tono={s.estado === "recibida" ? "alerta" : "neutro"}>{ESTADO_ADOPCION[s.estado]}</Badge>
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
