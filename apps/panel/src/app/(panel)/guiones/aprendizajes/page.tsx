import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { listarAprendizajes } from "@/lib/dominio/contenido";
import { OBJETIVO_GUION } from "@/lib/formato";
import { BotonEnviar, Formulario } from "@/components/formulario";
import { Badge, Campo, CampoSelect, CampoTexto, PageHeader, Tarjeta } from "@/components/ui";
import { archivarAprendizaje, registrarAprendizaje } from "../acciones";

export const metadata: Metadata = { title: "Lo que funciona" };
export const dynamic = "force-dynamic";

type Aprendizaje = Awaited<ReturnType<typeof listarAprendizajes>>[number];

function Fila({ x, editar }: { x: Aprendizaje; editar: boolean }) {
  return (
    <li className="space-y-1 py-3 first:pt-0 last:pb-0 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{x.titulo}</p>
        {x.objetivo && <Badge tono="info">{OBJETIVO_GUION[x.objetivo]}</Badge>}
      </div>
      <p className="line-clamp-6 whitespace-pre-wrap text-sm">{x.contenido}</p>
      {x.porQue && <p className="text-sm text-muted">Por qué: {x.porQue}</p>}
      {x.resultados && <p className="text-sm text-muted">Resultados: {x.resultados}</p>}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <span>Anotó {x.autor ?? "alguien"}</span>
        {x.enlace && (
          <a href={x.enlace} target="_blank" rel="noreferrer" className="text-primary hover:underline">
            Ver el video
          </a>
        )}
        {editar && (
          <form action={archivarAprendizaje}>
            <input type="hidden" name="id" value={x.id} />
            <BotonEnviar variante="fantasma" className="px-2 py-1 text-xs">
              Ya no aplica
            </BotonEnviar>
          </form>
        )}
      </div>
    </li>
  );
}

export default async function Aprendizajes() {
  const usuario = await requerirPermiso("contenido:ver");
  const editar = usuario.permisos.has("contenido:editar");
  const todos = await listarAprendizajes(usuario);
  const videos = todos.filter((x) => x.tipo === "referencia");
  const reglas = todos.filter((x) => x.tipo === "preferencia");

  return (
    <>
      <PageHeader
        titulo="Lo que funciona"
        descripcion="Los videos que te han servido y cómo te gusta contarlos. El bot lo lee antes de escribir cada guion."
        volver={{ href: "/guiones", texto: "Guiones" }}
      />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Tarjeta titulo="Videos que funcionaron">
            {videos.length === 0 ? (
              <p className="text-sm text-muted">Agrega entre 3 y 5 para empezar.</p>
            ) : (
              <ul className="divide-y divide-border">{videos.map((x) => <Fila key={x.id} x={x} editar={editar} />)}</ul>
            )}
          </Tarjeta>
          <Tarjeta titulo="Mi estilo">
            {reglas.length === 0 ? (
              <p className="text-sm text-muted">Por ejemplo: “nunca digo ‘amiguitos’” o “empiezo siempre con el animal en cámara”.</p>
            ) : (
              <ul className="divide-y divide-border">{reglas.map((x) => <Fila key={x.id} x={x} editar={editar} />)}</ul>
            )}
          </Tarjeta>
        </div>
        {editar && (
          <div className="min-w-0 space-y-5">
            <Tarjeta titulo="Agregar un video">
              <Formulario accion={registrarAprendizaje}>
                <input type="hidden" name="tipo" value="referencia" />
                <Campo label="De qué era" name="titulo" required maxLength={120} placeholder="El día que Luna subió al sofá" />
                <Campo label="Enlace" name="enlace" type="url" placeholder="https://www.instagram.com/reel/…" />
                <CampoTexto label="Qué decías" name="contenido" rows={6} required ayuda="El guion o contado con tus palabras. Puedes dictarlo." />
                <CampoTexto label="Por qué crees que funcionó" name="porQue" rows={2} />
                <CampoTexto label="Resultados" name="resultados" rows={2} placeholder="Vistas, mensajes, adopción, lo que recaudó…" />
                <CampoSelect label="Para qué era" name="objetivo" opciones={OBJETIVO_GUION} vacio="Sin elegir" />
              </Formulario>
            </Tarjeta>
            <Tarjeta titulo="Agregar algo de mi estilo">
              <Formulario accion={registrarAprendizaje}>
                <input type="hidden" name="tipo" value="preferencia" />
                <Campo label="Título" name="titulo" required maxLength={120} placeholder="Cómo empiezo" />
                <CampoTexto label="La regla" name="contenido" rows={3} required placeholder="Empiezo con el animal haciendo algo, nunca saludando." />
              </Formulario>
            </Tarjeta>
          </div>
        )}
      </div>
    </>
  );
}
