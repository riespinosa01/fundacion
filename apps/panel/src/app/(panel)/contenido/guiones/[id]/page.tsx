import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPermiso } from "@/lib/sesion";
import { ErrorDominio } from "@/lib/dominio/base";
import { fichaGuion } from "@/lib/dominio/contenido";
import { ESTADO_ANIMAL, ESTADO_GUION, OBJETIVO_GUION, TONO_GUION, esUuid, fecha } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, CampoTexto, Casilla, PageHeader, Tarjeta } from "@/components/ui";
import { cambiarEstadoGuion, registrarResultado, responderGuion } from "../../acciones";

export const metadata: Metadata = { title: "Guion" };
export const dynamic = "force-dynamic";

function Lista({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 [overflow-wrap:anywhere]">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

const TEXTO = "whitespace-pre-wrap [overflow-wrap:anywhere]";

export default async function FichaGuion({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await requerirPermiso("contenido:ver");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const g = await fichaGuion(usuario, id).catch((e) => {
    if (e instanceof ErrorDominio) return null;
    throw e;
  });
  if (!g) notFound();
  const editar = usuario.permisos.has("contenido:editar");
  const abierto = g.estado === "sugerido" || g.estado === "grabado";

  return (
    <>
      <PageHeader
        titulo={g.titulo}
        volver={{ href: "/contenido", texto: "Guiones" }}
        descripcion={
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tono={TONO_GUION[g.estado]}>{ESTADO_GUION[g.estado]}</Badge>
            <Badge tono="info">{OBJETIVO_GUION[g.objetivo]}</Badge>
            {g.animalId && (
              <Link href={`/animales/${g.animalId}`} className="text-primary hover:underline">
                {g.animal} ({ESTADO_ANIMAL[g.estadoAnimal ?? ""]?.toLowerCase()})
              </Link>
            )}
            <span>
              {g.autor ?? "Sin autor"} · {fecha(g.createdAt)}
            </span>
          </span>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-5">
          {g.porConfirmar.length > 0 && abierto && (
            <Tarjeta titulo="Confirmar antes de grabar" className="border-warn/40">
              <Lista items={g.porConfirmar} />
            </Tarjeta>
          )}
          <Tarjeta titulo="Para empezar (elige uno)">
            <Lista items={g.ganchos} />
          </Tarjeta>
          <Tarjeta titulo="Guion">
            <ol className="divide-y divide-border">
              {g.escenas.map((e, i) => (
                <li key={i} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-medium text-muted">
                    {e.segundos} s · {e.seVe}
                  </p>
                  {e.dice && <p className={`mt-1 text-lg leading-snug ${TEXTO}`}>{e.dice}</p>}
                  {e.enPantalla && <p className="mt-1 text-sm text-muted">En pantalla: {e.enPantalla}</p>}
                </li>
              ))}
            </ol>
          </Tarjeta>
          {g.tomas.length > 0 && (
            <Tarjeta titulo="Tomas">
              <Lista items={g.tomas} />
            </Tarjeta>
          )}
          {g.textoPublicacion && (
            <Tarjeta titulo="Texto de la publicación">
              <p className={`select-all ${TEXTO}`}>{g.textoPublicacion}</p>
            </Tarjeta>
          )}
          {g.historias.length > 0 && (
            <Tarjeta titulo="Versión para historias">
              <Lista items={g.historias} />
            </Tarjeta>
          )}
          {g.versionFinal && (
            <Tarjeta titulo="Lo que se grabó">
              <p className={TEXTO}>{g.versionFinal}</p>
            </Tarjeta>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          {(g.preguntas.length > 0 || g.respuestas || (editar && g.estado === "sugerido")) && (
            <Tarjeta titulo="Preguntas y cambios">
              {g.preguntas.length > 0 && <Lista items={g.preguntas} />}
              {g.estado === "sugerido" && editar ? (
                <div className="mt-3">
                  <Formulario accion={responderGuion} boton="Enviar al bot" limpiarAlGuardar={false}>
                    <input type="hidden" name="id" value={g.id} />
                    <CampoTexto label="Tus respuestas o cambios" name="respuestas" rows={5} required defaultValue={g.respuestas ?? ""} ayuda="Puedes dictarlo con el teclado del teléfono." />
                  </Formulario>
                </div>
              ) : (
                g.respuestas && <p className={`mt-3 text-sm ${TEXTO}`}>{g.respuestas}</p>
              )}
            </Tarjeta>
          )}

          {editar && abierto && (
            <Tarjeta titulo={g.estado === "sugerido" ? "Ya lo grabé" : "Ya lo publiqué"}>
              <Formulario key={g.estado} accion={cambiarEstadoGuion} boton={g.estado === "sugerido" ? "Marcar como grabado" : "Marcar como publicado"}>
                <input type="hidden" name="id" value={g.id} />
                <input type="hidden" name="estado" value={g.estado === "sugerido" ? "grabado" : "publicado"} />
                <CampoTexto label="Qué dijiste o cambiaste (opcional)" name="versionFinal" rows={4} defaultValue={g.versionFinal ?? ""} ayuda="Es lo que más ayuda a que el próximo suene a ti." />
                {g.estado === "grabado" && <Campo label="Enlace al video" name="enlacePublicado" type="url" placeholder="https://www.instagram.com/reel/…" />}
              </Formulario>
            </Tarjeta>
          )}

          {editar && abierto && (
            <Tarjeta titulo="No lo voy a usar">
              <Formulario accion={cambiarEstadoGuion} boton="Descartar" variante="peligro">
                <input type="hidden" name="id" value={g.id} />
                <input type="hidden" name="estado" value="descartado" />
                <CampoTexto label="Por qué" name="motivoDescarte" rows={2} required placeholder="Muy largo, no suena a mí, ya hice uno parecido…" />
              </Formulario>
            </Tarjeta>
          )}

          {g.estado === "descartado" && (
            <Tarjeta titulo="Descartado">
              <p className={`mb-3 ${TEXTO}`}>{g.motivoDescarte}</p>
              {editar && (
                <Formulario accion={cambiarEstadoGuion} boton="Recuperar" variante="secundario">
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="estado" value="sugerido" />
                </Formulario>
              )}
            </Tarjeta>
          )}

          {g.estado === "publicado" && (
            <Tarjeta titulo="Cómo le fue">
              {g.enlacePublicado && (
                <a href={g.enlacePublicado} target="_blank" rel="noreferrer" className="mb-3 block text-sm text-primary hover:underline">
                  Ver el video
                </a>
              )}
              {editar ? (
                <Formulario accion={registrarResultado} limpiarAlGuardar={false}>
                  <input type="hidden" name="id" value={g.id} />
                  <CampoTexto label="Resultados" name="resultados" rows={3} required defaultValue={g.resultados ?? ""} placeholder="12 mil vistas, 8 mensajes, 2 solicitudes…" />
                  <CampoTexto label="Qué dijiste de verdad (opcional)" name="versionFinal" rows={4} defaultValue={g.versionFinal ?? ""} />
                  <Casilla label="Funcionó: usarlo como referencia" name="guardarReferencia" ayuda="Los próximos guiones se inspirarán en este." />
                  <CampoTexto label="Por qué crees que funcionó" name="porQue" rows={2} />
                </Formulario>
              ) : (
                <p className={TEXTO}>{g.resultados ?? "Todavía sin resultados."}</p>
              )}
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
