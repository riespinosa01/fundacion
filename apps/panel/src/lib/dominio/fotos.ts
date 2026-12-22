import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { db, schema, type DbOTx } from "../db";
import { auditar } from "../auditoria";
import { MAX_BYTES_ENVIO, MAX_FOTOS, MAX_LADO, MAX_TEXTO_ALTERNATIVO } from "../fotos";
import { BUCKET_FOTOS, borrarArchivos, storageConfigurado, subirArchivo, urlPublica } from "../storage";
import { type Actor, ErrorDominio, exigir, validar, vacioANull } from "./base";
import { animalVigente } from "./borrado";

/**
 * Fotos de los animales: el archivo va a Supabase Storage y la fila a `medios`.
 * La portada es siempre la primera: `portada` y `orden` se escriben juntos, en
 * `guardarOrden`. Las fotos las gestiona Coordinación o Contenido.
 */

const m = schema.medios;
const FORMATOS = ["jpeg", "png", "webp"];

const editarFotos = (actor: Actor) => exigir(actor, "animales:editar", "contenido:editar");

/** En el orden en que se ven en la web. */
function fotosDe(tx: DbOTx, animalId: string) {
  return tx
    .select()
    .from(m)
    .where(and(eq(m.animalId, animalId), eq(m.tipo, "imagen")))
    .orderBy(desc(m.portada), asc(m.orden), asc(m.createdAt));
}
type Foto = Awaited<ReturnType<typeof fotosDe>>[number];

export async function fotosAnimal(actor: Actor, animalId: string) {
  exigir(actor, "animales:ver");
  const fotos = await fotosDe(db(), animalId);
  return fotos.map((f) => ({ id: f.id, url: urlPublica(f.rutaStorage), textoAlternativo: f.textoAlternativo }));
}

/** Bloquea al animal: dos personas cambiando sus fotos a la vez lo hacen por turnos. */
async function bloquearAnimal(tx: DbOTx, animalId: string) {
  const a = schema.animales;
  await tx.select({ id: a.id }).from(a).where(eq(a.id, animalId)).for("update");
  await animalVigente(tx, animalId);
}

/** La foto pedida y todas las de su animal, ya bloqueado. */
async function abrirFoto(tx: DbOTx, id: string) {
  const [previa] = await tx.select({ animalId: m.animalId }).from(m).where(and(eq(m.id, id), eq(m.tipo, "imagen")));
  if (previa?.animalId) {
    await bloquearAnimal(tx, previa.animalId);
    const fotos = await fotosDe(tx, previa.animalId);
    const foto = fotos.find((f) => f.id === id);
    if (foto) return { foto, fotos };
  }
  throw new ErrorDominio("Esa foto ya no existe. Recarga la página.");
}

async function guardarOrden(tx: DbOTx, fotos: Foto[]) {
  for (const [orden, f] of fotos.entries()) {
    const portada = orden === 0;
    if (f.orden !== orden || f.portada !== portada) {
      await tx.update(m).set({ orden, portada, updatedAt: new Date() }).where(eq(m.id, f.id));
    }
  }
}

/**
 * Vuelve a codificar la foto: comprueba que de verdad sea una imagen, la
 * endereza y la deja sin metadatos (EXIF trae la ubicación donde se tomó, que
 * puede ser la casa de un hogar temporal).
 */
async function procesar(original: Buffer) {
  try {
    const { format } = await sharp(original).metadata();
    if (!format || !FORMATOS.includes(format)) throw new ErrorDominio("Solo se aceptan fotos JPG, PNG o WebP.");
    // sharp no copia los metadatos salvo que se le pida. JPG y no WebP: es lo que mejor muestran WhatsApp y las redes al compartir.
    const { data, info } = await sharp(original)
      .rotate()
      .resize(MAX_LADO, MAX_LADO, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { data, ancho: info.width, alto: info.height };
  } catch (e) {
    if (e instanceof ErrorDominio) throw e;
    throw new ErrorDominio("No se pudo leer la foto: el archivo está dañado o no es una imagen.");
  }
}

export const NuevaFoto = z.object({
  animalId: z.uuid(),
  archivo: z
    .instanceof(File, { error: "Elige una foto." })
    .refine((f) => f.size > 0, "Elige una foto.")
    .refine((f) => f.size <= MAX_BYTES_ENVIO, "La foto pesa demasiado."),
});

export async function subirFoto(actor: Actor, datos: unknown) {
  editarFotos(actor);
  const r = NuevaFoto.safeParse(datos);
  if (!r.success) throw new ErrorDominio(r.error.issues[0]?.message ?? "Elige una foto.");
  if (!storageConfigurado()) throw new ErrorDominio("Falta configurar dónde se guardan las fotos. Avisa a quien mantiene el sistema.");
  const { animalId, archivo } = r.data;
  const { data, ancho, alto } = await procesar(Buffer.from(await archivo.arrayBuffer()));
  const ruta = `${BUCKET_FOTOS}/${animalId}/${randomUUID()}.jpg`;

  let subida = false;
  try {
    await db().transaction(async (tx) => {
      await bloquearAnimal(tx, animalId);
      const fotos = await fotosDe(tx, animalId);
      if (fotos.length >= MAX_FOTOS) throw new ErrorDominio(`Ya tiene ${MAX_FOTOS} fotos, el máximo. Borra alguna para subir otra.`);
      const [fila] = await tx
        .insert(m)
        .values({ animalId, rutaStorage: ruta, tipo: "imagen", ancho, alto, orden: fotos.length, portada: fotos.length === 0 })
        .returning();
      await auditar(tx, actor.id, "subir_foto", "medios", fila.id, null, fila);
      await subirArchivo(ruta, data, "image/jpeg");
      subida = true;
    });
  } catch (e) {
    // La base no confirmó: el archivo no debe quedar suelto.
    if (subida) await borrarArchivos([ruta]).catch((err) => console.error("[fotos] archivo sin fila", ruta, err));
    throw e;
  }
}

export const MoverFoto = z.object({ id: z.uuid(), a: z.enum(["portada", "antes", "despues"]) });

/** Cambia el lugar de una foto. La que queda primera es la portada. */
export async function moverFoto(actor: Actor, datos: unknown) {
  editarFotos(actor);
  const d = validar(MoverFoto, datos);
  await db().transaction(async (tx) => {
    const { foto, fotos } = await abrirFoto(tx, d.id);
    const desde = fotos.indexOf(foto);
    const hasta = d.a === "portada" ? 0 : Math.min(Math.max(desde + (d.a === "antes" ? -1 : 1), 0), fotos.length - 1);
    if (desde === hasta) return;
    const nuevas = fotos.filter((f) => f !== foto);
    nuevas.splice(hasta, 0, foto);
    await guardarOrden(tx, nuevas);
    await auditar(tx, actor.id, d.a === "portada" ? "elegir_portada" : "ordenar_fotos", "medios", foto.id, { orden: desde, portada: desde === 0 }, { orden: hasta, portada: hasta === 0 });
  });
}

export const DescribirFoto = z.object({
  id: z.uuid(),
  textoAlternativo: z.preprocess(vacioANull, z.string().trim().max(MAX_TEXTO_ALTERNATIVO, `Máximo ${MAX_TEXTO_ALTERNATIVO} caracteres.`).nullable()),
});

export async function describirFoto(actor: Actor, datos: unknown) {
  editarFotos(actor);
  const { id, textoAlternativo } = validar(DescribirFoto, datos);
  await db().transaction(async (tx) => {
    const { foto } = await abrirFoto(tx, id);
    await tx.update(m).set({ textoAlternativo, updatedAt: new Date() }).where(eq(m.id, id));
    await auditar(tx, actor.id, "update", "medios", id, { textoAlternativo: foto.textoAlternativo }, { textoAlternativo });
  });
}

export const BorrarFoto = z.object({ id: z.uuid() });

export async function borrarFoto(actor: Actor, datos: unknown) {
  editarFotos(actor);
  const { id } = validar(BorrarFoto, datos);
  await db().transaction(async (tx) => {
    const { foto, fotos } = await abrirFoto(tx, id);
    const pm = schema.publicacionMedios;
    const [enUso] = await tx.select({ id: pm.medioId }).from(pm).where(eq(pm.medioId, id)).limit(1);
    if (enUso) throw new ErrorDominio("No se puede borrar: se usa en una publicación.");
    await tx.delete(m).where(eq(m.id, id));
    await guardarOrden(tx, fotos.filter((f) => f !== foto));
    await auditar(tx, actor.id, "delete", "medios", id, foto, null);
    // Al final: si Storage falla, la base se deshace y la foto se puede volver a borrar.
    await borrarArchivos([foto.rutaStorage]);
  });
}
