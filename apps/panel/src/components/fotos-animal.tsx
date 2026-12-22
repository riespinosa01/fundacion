"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { borrarFoto, describirFoto, moverFoto, subirFoto } from "@/app/(panel)/animales/acciones-fotos";
import { MAX_BYTES_ENVIO, MAX_FOTOS, MAX_LADO, MAX_TEXTO_ALTERNATIVO, TIPOS_FOTO } from "@/lib/fotos";
import { Formulario } from "./formulario";
import { Badge, CampoTexto, botonClases } from "./ui";

type Foto = { id: string; url: string; textoAlternativo: string | null };
type Resultado = { error?: string; ok?: string } | undefined;

/**
 * Achica la foto en el teléfono antes de mandarla: una de 12 MB no pasa el
 * límite de Vercel. De paso se pierden los metadatos (ubicación); el servidor
 * los quita otra vez, porque no confía en lo que llega.
 */
async function achicar(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = document.createElement("img");
    img.src = url;
    await img.decode();
    const escala = Math.min(1, MAX_LADO / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(img.naturalWidth * escala));
    lienzo.height = Math.max(1, Math.round(img.naturalHeight * escala));
    const ctx = lienzo.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    for (const calidad of [0.9, 0.7, 0.5]) {
      const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, "image/jpeg", calidad));
      if (blob && blob.size <= MAX_BYTES_ENVIO) return blob;
    }
    throw new Error("demasiado grande");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function subirUna(animalId: string, archivo: File): Promise<string | undefined> {
  if (!TIPOS_FOTO.includes(archivo.type)) return "solo se aceptan JPG, PNG o WebP.";
  let foto: Blob;
  try {
    foto = await achicar(archivo);
  } catch {
    return "no se pudo leer; prueba con otra foto.";
  }
  const form = new FormData();
  form.set("animalId", animalId);
  form.set("archivo", foto, "foto.jpg");
  try {
    return (await subirFoto(form))?.error;
  } catch {
    return "no se pudo subir. Revisa tu conexión e inténtalo otra vez.";
  }
}

export function FotosAnimal({ animalId, nombre, fotos, editar }: { animalId: string; nombre: string; fotos: Foto[]; editar: boolean }) {
  const [avance, setAvance] = useState<{ va: number; total: number } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [abierta, setAbierta] = useState<string | null>(null);
  const indice = fotos.findIndex((f) => f.id === abierta);
  const llena = fotos.length >= MAX_FOTOS;

  async function subir(archivos: File[]) {
    const fallos: string[] = [];
    setErrores([]);
    for (const [i, archivo] of archivos.entries()) {
      setAvance({ va: i + 1, total: archivos.length });
      const error = await subirUna(animalId, archivo);
      if (error) fallos.push(`${archivo.name}: ${error}`);
    }
    setErrores(fallos);
    setAvance(null);
  }

  return (
    <div className="space-y-4">
      {fotos.length === 0 ? (
        <p className="text-sm text-muted">Todavía no tiene fotos. En la web se ve una ilustración.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {fotos.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => setAbierta(f.id)}
                aria-label={`${editar ? "Editar" : "Ver"} foto ${i + 1} de ${fotos.length}${i === 0 ? ", portada" : ""}`}
                className="relative block aspect-square w-full overflow-hidden rounded-lg bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Image src={f.url} alt={f.textoAlternativo ?? ""} fill sizes="(min-width:640px) 180px, 33vw" className="object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5"><Badge tono="info">Portada</Badge></span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {editar && (
        <div>
          <label className={botonClases("secundario", `cursor-pointer focus-within:outline-2 focus-within:outline-primary ${avance || llena ? "pointer-events-none opacity-60" : ""}`)}>
            {avance ? `Subiendo ${avance.va} de ${avance.total}…` : "Subir fotos"}
            <input
              type="file"
              multiple
              accept={TIPOS_FOTO.join(",")}
              disabled={Boolean(avance) || llena}
              className="sr-only"
              onChange={(e) => {
                const archivos = [...(e.target.files ?? [])];
                e.target.value = "";
                if (archivos.length) void subir(archivos);
              }}
            />
          </label>
          <p className="mt-2 text-xs text-muted">
            {llena ? `Ya tiene ${MAX_FOTOS} fotos, el máximo.` : "JPG, PNG o WebP. Se les quita la ubicación. Toca una foto para describirla, ordenarla o borrarla."}
          </p>
          <p role="status" className="sr-only">{avance ? `Subiendo ${avance.va} de ${avance.total}` : ""}</p>
          {errores.length > 0 && (
            <ul role="alert" className="mt-2 space-y-1 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger [overflow-wrap:anywhere]">
              {errores.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
        </div>
      )}

      {indice >= 0 && (
        <DetalleFoto key={fotos[indice].id} foto={fotos[indice]} indice={indice} total={fotos.length} nombre={nombre} editar={editar} cerrar={() => setAbierta(null)} />
      )}
    </div>
  );
}

function DetalleFoto({ foto, indice, total, nombre, editar, cerrar }: { foto: Foto; indice: number; total: number; nombre: string; editar: boolean; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string>();
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const correr = (accion: () => Promise<Resultado>) =>
    iniciar(async () => {
      setError(undefined);
      try {
        const r = await accion();
        if (r?.error) setError(r.error);
      } catch {
        setError("No se pudo guardar. Revisa tu conexión e inténtalo otra vez.");
      }
    });

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      aria-label={`Foto ${indice + 1} de ${total}`}
      className="m-auto max-h-[92dvh] w-[min(36rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-border bg-surface p-0 text-ink backdrop:bg-black/50"
    >
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            Foto {indice + 1} de {total}
            {indice === 0 && <Badge tono="info">Portada</Badge>}
          </p>
          <button type="button" onClick={cerrar} className={botonClases("fantasma")}>Cerrar</button>
        </div>
        <div className="relative h-[42dvh] overflow-hidden rounded-lg bg-surface-alt">
          <Image src={foto.url} alt={foto.textoAlternativo ?? `Foto de ${nombre}`} fill loading="eager" sizes="(min-width:640px) 36rem, 100vw" className="object-contain" />
        </div>
        {editar && (
          <>
            <div className="flex flex-wrap gap-2">
              {indice > 0 && <button type="button" disabled={pendiente} onClick={() => correr(() => moverFoto(foto.id, "portada"))} className={botonClases("secundario")}>Hacer portada</button>}
              {indice > 0 && <button type="button" disabled={pendiente} onClick={() => correr(() => moverFoto(foto.id, "antes"))} className={botonClases("secundario")}>← Antes</button>}
              {indice < total - 1 && <button type="button" disabled={pendiente} onClick={() => correr(() => moverFoto(foto.id, "despues"))} className={botonClases("secundario")}>Después →</button>}
            </div>
            <Formulario accion={describirFoto} boton="Guardar descripción" variante="secundario" className="space-y-3" limpiarAlGuardar={false}>
              <input type="hidden" name="id" value={foto.id} />
              <CampoTexto
                label="Qué se ve en la foto"
                name="textoAlternativo"
                rows={2}
                maxLength={MAX_TEXTO_ALTERNATIVO}
                defaultValue={foto.textoAlternativo ?? ""}
                placeholder={`${nombre} echada en el pasto, mirando a la cámara`}
                ayuda="La leen las personas ciegas y los buscadores."
              />
            </Formulario>
            {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <div className="border-t border-border pt-4">
              {confirmar ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="w-full text-sm">Se borra del panel y de la web. No se puede recuperar.</p>
                  <button type="button" disabled={pendiente} onClick={() => correr(() => borrarFoto(foto.id))} className={botonClases("peligro")}>{pendiente ? "Borrando…" : "Sí, borrar"}</button>
                  <button type="button" disabled={pendiente} onClick={() => setConfirmar(false)} className={botonClases("fantasma")}>Cancelar</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmar(true)} className={botonClases("peligro")}>Borrar foto</button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
