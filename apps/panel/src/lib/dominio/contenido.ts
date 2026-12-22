import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, lte, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { auditar } from "../auditoria";
import { ESTADO_GUION, SIGUIENTES_GUION } from "../formato";
import { type Actor, ErrorDominio, exigir, textoOpcional, validar, vacioANull } from "./base";
import { animalVigente } from "./borrado";

/**
 * Guiones de video y lo que se aprende de ellos.
 *
 * Un agente sugiere y corrige guiones; una persona decide: solo ella los marca
 * como grabados, publicados o descartados. Lo que ella responde, cambia y cuenta
 * que funcionó vuelve al agente por `contextoContenido`.
 */
const g = schema.guiones;
const ap = schema.aprendizajesContenido;

/** Con tantos sugeridos sin grabar, un agente no puede agregar más. */
export const MAX_SUGERIDOS = 5;
const OBJETIVOS = schema.objetivoGuion.enumValues;
const uuidOpcional = z.preprocess(vacioANull, z.uuid().nullable().optional());
const lista = (max: number) => z.array(z.string().trim().min(1)).max(max);

// ─── Lectura ────────────────────────────────────────────────────────────────

export const FiltroGuiones = z.object({
  estado: z.enum(schema.estadoGuion.enumValues).optional(),
  animalId: z.uuid().optional(),
  limite: z.number().int().min(1).max(200).default(50),
});

export async function listarGuiones(actor: Actor, filtros: unknown = {}) {
  exigir(actor, "contenido:ver");
  const f = validar(FiltroGuiones, filtros);
  return db()
    .select({
      id: g.id,
      titulo: g.titulo,
      objetivo: g.objetivo,
      estado: g.estado,
      motivo: g.motivo,
      animalId: g.animalId,
      animal: schema.animales.nombre,
      preguntas: sql<number>`cardinality(${g.preguntas})`,
      respuestaPendiente: g.respuestaPendiente,
      resultados: g.resultados,
      creado: g.createdAt,
      publicadoAt: g.publicadoAt,
    })
    .from(g)
    .leftJoin(schema.animales, eq(g.animalId, schema.animales.id))
    .where(and(f.estado ? eq(g.estado, f.estado) : undefined, f.animalId ? eq(g.animalId, f.animalId) : undefined))
    .orderBy(desc(g.createdAt))
    .limit(f.limite);
}

export async function fichaGuion(actor: Actor, id: string) {
  exigir(actor, "contenido:ver");
  const [fila] = await db()
    .select({ guion: g, animal: schema.animales.nombre, estadoAnimal: schema.animales.estado, creadoPor: schema.usuarios.nombre, tipoAutor: schema.usuarios.tipo })
    .from(g)
    .leftJoin(schema.animales, eq(g.animalId, schema.animales.id))
    .leftJoin(schema.usuarios, eq(g.creadoPor, schema.usuarios.id))
    .where(eq(g.id, id));
  if (!fila) throw new ErrorDominio("Guion no encontrado.");
  return { ...fila.guion, animal: fila.animal, estadoAnimal: fila.estadoAnimal, autor: fila.creadoPor, autorTipo: fila.tipoAutor };
}

export async function listarAprendizajes(actor: Actor, opciones: { incluirArchivados?: boolean } = {}) {
  exigir(actor, "contenido:ver");
  return db()
    .select({ a: ap, autor: schema.usuarios.nombre })
    .from(ap)
    .leftJoin(schema.usuarios, eq(ap.registradoPor, schema.usuarios.id))
    .where(opciones.incluirArchivados ? undefined : eq(ap.activo, true))
    .orderBy(desc(ap.createdAt))
    .limit(200)
    .then((rs) => rs.map((r) => ({ ...r.a, autor: r.autor })));
}

/** Lo que hay que leer antes de escribir: preferencias, videos que funcionaron y qué pasó con los últimos guiones. */
export async function contextoContenido(actor: Actor) {
  const aprendizajes = await listarAprendizajes(actor);
  const recientes = await db()
    .select({
      id: g.id,
      titulo: g.titulo,
      objetivo: g.objetivo,
      estado: g.estado,
      ganchos: g.ganchos,
      escenas: g.escenas,
      versionFinal: g.versionFinal,
      resultados: g.resultados,
      motivoDescarte: g.motivoDescarte,
    })
    .from(g)
    .where(inArray(g.estado, ["grabado", "publicado", "descartado"]))
    .orderBy(desc(g.updatedAt))
    .limit(10);
  const breve = (a: (typeof aprendizajes)[number]) => ({
    id: a.id, titulo: a.titulo, contenido: a.contenido, porQue: a.porQue, resultados: a.resultados, enlace: a.enlace, objetivo: a.objetivo, guionId: a.guionId,
  });
  return {
    preferencias: aprendizajes.filter((a) => a.tipo === "preferencia").map(breve),
    videosQueFuncionaron: aprendizajes.filter((a) => a.tipo === "referencia").map(breve),
    ultimosGuiones: recientes.map(({ escenas, ...r }) => ({ ...r, sugerido: escenas.map((e) => e.dice).join(" ") })),
    faltanReferencias: !aprendizajes.some((a) => a.tipo === "referencia"),
  };
}

/** La lista de trabajo del agente de contenido. */
export async function pendientesGuiones(actor: Actor) {
  exigir(actor, "contenido:ver");
  const a = schema.animales;
  const hace7dias = new Date(Date.now() - 7 * 86_400_000);
  const [sinGuion, sugeridos, sinResultados] = await Promise.all([
    db()
      .select({ id: a.id, nombre: a.nombre, estado: a.estado, fechaRescate: a.fechaRescate })
      .from(a)
      .leftJoin(g, eq(g.animalId, a.id))
      .where(and(isNull(g.id), isNull(a.archivadoAt), notInArray(a.estado, ["adoptado", "fallecido"])))
      .orderBy(sql`${a.fechaRescate} desc nulls last`, desc(a.createdAt)),
    db()
      .select({ id: g.id, titulo: g.titulo, animalId: g.animalId, respuestaPendiente: g.respuestaPendiente, creado: g.createdAt })
      .from(g)
      .where(eq(g.estado, "sugerido"))
      .orderBy(asc(g.createdAt)),
    db()
      .select({ id: g.id, titulo: g.titulo, publicadoAt: g.publicadoAt })
      .from(g)
      .where(and(eq(g.estado, "publicado"), isNull(g.resultados), lte(g.publicadoAt, hace7dias))),
  ]);
  return {
    animalesSinGuion: sinGuion,
    porGrabar: sugeridos,
    conRespuestasPorIncorporar: sugeridos.filter((s) => s.respuestaPendiente).map((s) => s.id),
    publicadosSinResultados: sinResultados,
    cuposDisponibles: Math.max(0, MAX_SUGERIDOS - sugeridos.length),
  };
}

// ─── Escritura ──────────────────────────────────────────────────────────────

const Escena = z.object({
  segundos: z.string().trim().min(1).describe("Tramo, p. ej. \"0-3\"."),
  seVe: z.string().trim().min(1).describe("Qué se ve."),
  dice: z.string().trim().describe("Lo que se dice en voz alta. Vacío si solo hay imagen."),
  enPantalla: textoOpcional.describe("Texto sobre el video."),
});

const Cuerpo = z.object({
  titulo: z.string().trim().min(1, "Ponle un título.").max(120),
  objetivo: z.enum(OBJETIVOS).describe("presentar, hogar_temporal, adopcion (solo si el animal está en adopción), recaudar o celebrar."),
  ganchos: lista(3).min(1, "Falta al menos un gancho.").describe("Opciones para los primeros 3 segundos."),
  escenas: z.array(Escena).min(1, "Falta el guion.").max(12),
  tomas: lista(10).default([]).describe("Tomas fáciles de grabar con el celular."),
  textoPublicacion: textoOpcional.describe("Texto del post, con la llamada a la acción y los hashtags."),
  historias: lista(6).default([]).describe("Versión corta: una entrada por pantalla."),
  porConfirmar: lista(10).default([]).describe("Datos dudosos, de salud o permisos que una persona debe confirmar."),
  preguntas: lista(5).default([]).describe("Preguntas cortas para quien graba. Máximo 5."),
});

export const NuevoGuion = Cuerpo.extend({
  animalId: uuidOpcional.describe("Vacío si el video no es de un animal."),
  motivo: textoOpcional.describe("Por qué ahora: animal nuevo, pasó a adopción, costo urgente…"),
  tarea: textoOpcional.describe("Id de la bitácora: T-AAAAMMDD-NN."),
});

type Lector = Pick<ReturnType<typeof db>, "select">;
async function comprobarObjetivo(tx: Lector, animalId: string | null | undefined, objetivo: string) {
  if (!animalId) return;
  const [animal] = await tx.select({ nombre: schema.animales.nombre, estado: schema.animales.estado }).from(schema.animales).where(eq(schema.animales.id, animalId));
  if (!animal) throw new ErrorDominio("Animal no encontrado.");
  if (objetivo === "adopcion" && animal.estado !== "en_adopcion") {
    throw new ErrorDominio(`${animal.nombre} no está en adopción (estado: ${animal.estado}). Elige otro objetivo.`);
  }
}

export async function crearGuion(actor: Actor, datos: unknown, origen: string) {
  exigir(actor, "contenido:editar");
  const d = validar(NuevoGuion, datos);
  const fila = await db().transaction(async (tx) => {
    // Una creación a la vez: dos llamadas juntas no pueden pasarse del tope ni repetir animal.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('crear_guion'))`);
    if (d.animalId) await animalVigente(tx, d.animalId);
    await comprobarObjetivo(tx, d.animalId, d.objetivo);
    if (d.animalId) {
      const [otro] = await tx.select({ id: g.id }).from(g).where(and(eq(g.animalId, d.animalId), eq(g.estado, "sugerido")));
      if (otro) throw new ErrorDominio(`Ese animal ya tiene un guion por grabar (${otro.id}). Corrígelo con actualizar_guion en vez de crear otro.`);
    }
    if (actor.tipo === "agente") {
      const [{ n }] = await tx.select({ n: count() }).from(g).where(eq(g.estado, "sugerido"));
      if (n >= MAX_SUGERIDOS) throw new ErrorDominio(`Ya hay ${n} guiones por grabar (máximo ${MAX_SUGERIDOS}). Espera a que se graben o descarten.`);
    }
    const [f] = await tx.insert(g).values({ ...d, creadoPor: actor.id }).returning();
    await auditar(tx, actor.id, "insert", "guiones", f.id, null, f);
    return f;
  });
  return { ...fila, url: `${origen.replace(/\/$/, "")}/contenido/guiones/${fila.id}` };
}

export const CambioGuion = Cuerpo.extend({ id: z.uuid() });

/** Reemplaza el contenido de un guion que sigue sugerido y da por incorporadas las respuestas. */
export async function actualizarGuion(actor: Actor, datos: unknown) {
  exigir(actor, "contenido:editar");
  const { id, ...d } = validar(CambioGuion, datos);
  return db().transaction(async (tx) => {
    const [antes] = await tx.select().from(g).where(eq(g.id, id)).for("update");
    if (!antes) throw new ErrorDominio("Guion no encontrado.");
    if (antes.estado !== "sugerido") throw new ErrorDominio(`Ya no se puede cambiar: está ${ESTADO_GUION[antes.estado].toLowerCase()}.`);
    await comprobarObjetivo(tx, antes.animalId, d.objetivo);
    const [despues] = await tx
      .update(g)
      .set({ ...d, textoPublicacion: d.textoPublicacion ?? null, respuestaPendiente: false, updatedAt: new Date() })
      .where(eq(g.id, id))
      .returning();
    await auditar(tx, actor.id, "update", "guiones", id, antes, despues);
    return despues;
  });
}

export const NuevoAprendizaje = z.object({
  tipo: z.enum(schema.tipoAprendizaje.enumValues).describe("referencia: un video que funcionó. preferencia: una regla de estilo."),
  titulo: z.string().trim().min(1, "Ponle un título.").max(120),
  contenido: z.string().trim().min(1, "Cuenta qué decía el video o cuál es la regla.").max(8000).describe("Referencia: qué dice o cómo va el video. Preferencia: la regla, en una frase."),
  porQue: textoOpcional.describe("Por qué funcionó, según quien graba."),
  resultados: textoOpcional.describe("Vistas, mensajes, adopción, dinero… lo que se sepa."),
  enlace: z.preprocess(vacioANull, z.url({ protocol: /^https?$/, error: "El enlace debe empezar con https://" }).nullable().optional()),
  objetivo: z.preprocess(vacioANull, z.enum(OBJETIVOS).nullable().optional()),
  guionId: uuidOpcional.describe("Guion del que salió, si salió de uno."),
});

export async function registrarAprendizaje(actor: Actor, datos: unknown) {
  exigir(actor, "contenido:editar");
  const d = validar(NuevoAprendizaje, datos);
  return db().transaction(async (tx) => {
    const [f] = await tx.insert(ap).values({ ...d, registradoPor: actor.id }).returning();
    await auditar(tx, actor.id, "insert", "aprendizajes_contenido", f.id, null, f);
    return f;
  });
}

// ─── Solo personas ──────────────────────────────────────────────────────────

function soloPersonas(actor: Actor) {
  exigir(actor, "contenido:editar");
  if (actor.tipo === "agente") throw new ErrorDominio("Esto lo decide una persona en el panel.");
}

export async function archivarAprendizaje(actor: Actor, id: unknown) {
  soloPersonas(actor);
  const filaId = validar(z.uuid(), id);
  await db().transaction(async (tx) => {
    const [f] = await tx.update(ap).set({ activo: false, updatedAt: new Date() }).where(eq(ap.id, filaId)).returning();
    if (!f) throw new ErrorDominio("No encontrado.");
    await auditar(tx, actor.id, "archivar", "aprendizajes_contenido", filaId, { activo: true }, { activo: false });
  });
}

export async function responderGuion(actor: Actor, datos: unknown) {
  soloPersonas(actor);
  const d = validar(z.object({ id: z.uuid(), respuestas: z.string().trim().min(1, "Escribe tus respuestas o cambios.") }), datos);
  await db().transaction(async (tx) => {
    const [antes] = await tx.select().from(g).where(eq(g.id, d.id)).for("update");
    if (!antes) throw new ErrorDominio("Guion no encontrado.");
    if (antes.estado !== "sugerido") throw new ErrorDominio("Ese guion ya no está por grabar.");
    await tx.update(g).set({ respuestas: d.respuestas, respuestaPendiente: true, updatedAt: new Date() }).where(eq(g.id, d.id));
    await auditar(tx, actor.id, "responder", "guiones", d.id, { respuestas: antes.respuestas }, { respuestas: d.respuestas });
  });
}

export const AvanceGuion = z.object({
  id: z.uuid(),
  estado: z.enum(schema.estadoGuion.enumValues),
  versionFinal: textoOpcional,
  enlacePublicado: NuevoAprendizaje.shape.enlace,
  motivoDescarte: textoOpcional,
});

export async function cambiarEstadoGuion(actor: Actor, datos: unknown) {
  soloPersonas(actor);
  const d = validar(AvanceGuion, datos);
  return db().transaction(async (tx) => {
    const [antes] = await tx.select().from(g).where(eq(g.id, d.id)).for("update");
    if (!antes) throw new ErrorDominio("Guion no encontrado.");
    if (!SIGUIENTES_GUION[antes.estado].includes(d.estado)) {
      throw new ErrorDominio(`No puede pasar de ${ESTADO_GUION[antes.estado].toLowerCase()} a ${ESTADO_GUION[d.estado].toLowerCase()}.`);
    }
    if (d.estado === "descartado" && !d.motivoDescarte) throw new ErrorDominio("Cuenta por qué no sirvió: con eso mejora el próximo.");
    const [despues] = await tx
      .update(g)
      .set({
        estado: d.estado,
        versionFinal: d.versionFinal ?? antes.versionFinal,
        enlacePublicado: d.enlacePublicado ?? antes.enlacePublicado,
        motivoDescarte: d.estado === "descartado" ? d.motivoDescarte : null,
        publicadoAt: d.estado === "publicado" ? new Date() : antes.publicadoAt,
        updatedAt: new Date(),
      })
      .where(eq(g.id, d.id))
      .returning();
    await auditar(tx, actor.id, "cambiar_estado", "guiones", d.id, antes, despues);
    return despues;
  });
}

export const ResultadoGuion = z.object({
  id: z.uuid(),
  resultados: z.string().trim().min(1, "Cuenta cómo le fue."),
  versionFinal: textoOpcional,
  guardarReferencia: z.boolean().default(false),
  porQue: textoOpcional,
});

/** Cómo le fue a un video publicado. Si funcionó, queda como referencia para los próximos. */
export async function registrarResultado(actor: Actor, datos: unknown) {
  soloPersonas(actor);
  const d = validar(ResultadoGuion, datos);
  await db().transaction(async (tx) => {
    const [antes] = await tx.select().from(g).where(eq(g.id, d.id)).for("update");
    if (!antes) throw new ErrorDominio("Guion no encontrado.");
    if (antes.estado !== "publicado") throw new ErrorDominio("Primero marca el video como publicado.");
    const versionFinal = d.versionFinal ?? antes.versionFinal;
    await tx.update(g).set({ resultados: d.resultados, versionFinal, updatedAt: new Date() }).where(eq(g.id, d.id));
    await auditar(tx, actor.id, "resultados", "guiones", d.id, { resultados: antes.resultados, versionFinal: antes.versionFinal }, { resultados: d.resultados, versionFinal });
    if (!d.guardarReferencia) return;
    const valores = {
      tipo: "referencia" as const,
      titulo: antes.titulo,
      contenido: versionFinal ?? antes.escenas.map((e) => e.dice).filter(Boolean).join("\n"),
      porQue: d.porQue ?? null,
      resultados: d.resultados,
      enlace: antes.enlacePublicado,
      objetivo: antes.objetivo,
      activo: true,
    };
    const [previa] = await tx.select().from(ap).where(and(eq(ap.guionId, d.id), eq(ap.tipo, "referencia")));
    const [ref] = previa
      ? await tx.update(ap).set({ ...valores, updatedAt: new Date() }).where(eq(ap.id, previa.id)).returning()
      : await tx.insert(ap).values({ ...valores, guionId: d.id, registradoPor: actor.id }).returning();
    await auditar(tx, actor.id, previa ? "update" : "insert", "aprendizajes_contenido", ref.id, previa ?? null, ref);
  });
}
