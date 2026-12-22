import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type DbOTx } from "../db";
import { auditar } from "../auditoria";
import { dinero, normalizarWhatsapp, slugificar } from "../formato";
import { MAX_PREMIOS, compradorPublico, leerGanadores, leerHoja, leerNumeros, listaNumeros, numeroRifa } from "../rifas";
import { type Actor, ErrorDominio, aCentavos, dolares, exigir, fecha, textoOpcional, validar, vacioANull } from "./base";
import { animalVigente } from "./borrado";

/**
 * Rifas. Una rifa es una campaña de tipo "rifa" más sus reglas (precio,
 * cuántos números) y sus premios. Los números van del 1 al total. Un número tomado es una
 * fila en `boletos`: el índice único (rifa, número) impide venderlo dos veces,
 * aunque dos personas vendan a la vez.
 *
 * Una venta pagada crea un ingreso en `pagos`, así que la rifa entra sola en
 * Finanzas. Un agente de IA solo puede apartar: el pago lo confirma una persona.
 */

const c = schema.campanas;
const r = schema.rifas;
const v = schema.ventasRifa;
const b = schema.boletos;
const p = schema.premiosRifa;

/** `cantidad` elementos distintos de la lista, al azar (criptográfico) y en el orden en que salieron. */
function alAzar<T>(lista: T[], cantidad: number): T[] {
  const x = [...lista];
  for (let i = 0; i < cantidad; i++) {
    const j = randomInt(i, x.length);
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x.slice(0, cantidad);
}

const METODOS = ["transferencia", "efectivo", "otro"] as const;

// ─── Lectura ────────────────────────────────────────────────────────────────

const avance = {
  vendidos: sql<number>`(select count(*)::int from boletos x where x.rifa_id = "campanas"."id" and x.estado = 'pagado')`,
  apartados: sql<number>`(select count(*)::int from boletos x where x.rifa_id = "campanas"."id" and x.estado = 'reservado')`,
  recaudadoCentavos: sql<number>`(select coalesce(sum(x.monto_centavos), 0)::int from ventas_rifa x where x.rifa_id = "campanas"."id" and x.estado = 'pagada')`,
  porCobrarCentavos: sql<number>`(select coalesce(sum(x.monto_centavos), 0)::int from ventas_rifa x where x.rifa_id = "campanas"."id" and x.estado = 'apartada')`,
};
/** Como sale del JSON de Postgres: las fechas son texto. */
export type Premio = { id: string; nombre: string; donante: string | null; numero: number | null; ventaId: string | null; avisadoAt: string | null };
const premios = sql<Premio[]>`(select coalesce(json_agg(json_build_object('id', x.id, 'nombre', x.nombre, 'donante', x.donante, 'numero', x.numero, 'ventaId', x.venta_id, 'avisadoAt', x.avisado_at) order by x.orden), '[]'::json) from premios_rifa x where x.rifa_id = "campanas"."id")`;
const columnas = {
  id: c.id,
  slug: c.slug,
  titulo: c.titulo,
  descripcion: c.descripcion,
  estado: c.estado,
  animalId: c.animalId,
  animal: schema.animales.nombre,
  premios,
  precioCentavos: r.precioBoletoCentavos,
  total: r.totalBoletos,
  fechaSorteo: r.fechaSorteo,
  metodoSorteo: r.metodoSorteo,
  evidenciaUrl: r.evidenciaUrl,
  ...avance,
};
const consulta = () =>
  db().select(columnas).from(c).innerJoin(r, eq(r.campanaId, c.id)).leftJoin(schema.animales, eq(c.animalId, schema.animales.id));

export async function listarRifas(actor: Actor) {
  exigir(actor, "rifas:ver");
  return consulta().orderBy(sql`array_position(array['activa','borrador','cerrada'], ${c.estado}::text)`, desc(c.createdAt));
}

/** La rifa, sus ventas y qué números están tomados. El contacto solo sale con personas:contacto. */
export async function fichaRifa(actor: Actor, id: string) {
  exigir(actor, "rifas:ver");
  const [rifa] = await consulta().where(eq(c.id, id));
  if (!rifa) throw new ErrorDominio("Rifa no encontrada.");
  const contacto = actor.permisos.has("personas:contacto");
  const [ventas, tomados] = await Promise.all([
    db()
      .select({ venta: v, registro: schema.usuarios.nombre })
      .from(v)
      .leftJoin(schema.usuarios, eq(v.registradaPor, schema.usuarios.id))
      .where(eq(v.rifaId, id))
      .orderBy(desc(v.vendidaAt)),
    db().select({ numero: b.numero, estado: b.estado, ventaId: b.ventaId }).from(b).where(eq(b.rifaId, id)).orderBy(asc(b.numero)),
  ]);
  return {
    rifa,
    tomados,
    ventas: ventas.map(({ venta, registro }) => ({
      ...venta,
      nombre: contacto ? venta.nombre : compradorPublico(venta),
      whatsapp: contacto ? venta.whatsapp : null,
      instagram: contacto ? venta.instagram : null,
      nota: contacto ? venta.nota : null,
      registro,
    })),
  };
}

/** Tablero público (/r/<slug>), sin sesión: números tomados con el comprador abreviado. Nunca el contacto ni montos por persona. */
export async function rifaPublica(slug: string) {
  const [rifa] = await consulta().where(and(eq(c.slug, slug), ne(c.estado, "borrador")));
  if (!rifa) return null;
  const [filas, [fundacion]] = await Promise.all([
    db()
      .select({ numero: b.numero, ventaId: b.ventaId, nombre: v.nombre, instagram: v.instagram })
      .from(b)
      .leftJoin(v, eq(b.ventaId, v.id))
      .where(eq(b.rifaId, rifa.id))
      .orderBy(asc(b.numero)),
    db().select({ nombre: schema.fundacion.nombre }).from(schema.fundacion).limit(1),
  ]);
  const ganador = new Map(filas.map((f) => [f.numero, f.nombre && compradorPublico({ nombre: f.nombre, instagram: f.instagram })]));
  const compradores = new Map<string, { nombre: string; numeros: number[] }>();
  for (const f of filas) {
    if (!f.ventaId || !f.nombre) continue;
    const x = compradores.get(f.ventaId) ?? { nombre: compradorPublico({ nombre: f.nombre, instagram: f.instagram }), numeros: [] };
    x.numeros.push(f.numero);
    compradores.set(f.ventaId, x);
  }
  return {
    titulo: rifa.titulo,
    descripcion: rifa.descripcion,
    premios: rifa.premios.map((x) => ({ nombre: x.nombre, donante: x.donante, numero: x.numero, ganador: (x.numero && ganador.get(x.numero)) || null })),
    estado: rifa.estado,
    animal: rifa.animal,
    precioCentavos: rifa.precioCentavos,
    total: rifa.total,
    fechaSorteo: rifa.fechaSorteo,
    metodoSorteo: rifa.metodoSorteo,
    evidenciaUrl: rifa.evidenciaUrl,
    fundacion: fundacion?.nombre ?? null,
    tomados: filas.map((f) => f.numero),
    compradores: [...compradores.values()].sort((x, y) => x.nombre.localeCompare(y.nombre, "es")),
  };
}

// ─── Crear y editar ─────────────────────────────────────────────────────────

const enteroPositivo = (mensaje: string) => z.coerce.number({ error: mensaje }).int(mensaje).positive(mensaje);

const leerJson = (x: unknown) => {
  if (typeof x !== "string") return x;
  try {
    return JSON.parse(x);
  } catch {
    return x;
  }
};

export const DatosRifa = z.object({
  id: z.preprocess(vacioANull, z.uuid().nullable().optional()),
  titulo: z.string().trim().min(1, "Ponle un nombre a la rifa.").max(120),
  premios: z
    .preprocess(
      leerJson,
      z
        .array(z.object({ nombre: z.string().trim().min(1, "Escribe qué es cada premio.").max(200), donante: textoOpcional }))
        .min(1, "Agrega al menos un premio.")
        .max(MAX_PREMIOS, `Puede haber hasta ${MAX_PREMIOS} premios.`),
    )
    .describe("En orden: el primero es el primer premio. El formulario los manda como JSON."),
  descripcion: textoOpcional,
  animalId: z.preprocess(vacioANull, z.uuid().nullable().optional()).describe("Para qué animal se recauda. Vacío = general."),
  precio: dolares.describe("Precio de cada número, en dólares."),
  total: enteroPositivo("Escribe cuántos números tiene la rifa.").refine((n) => n >= 2 && n <= 10_000, "La rifa puede tener entre 2 y 10 000 números."),
  fechaSorteo: z.preprocess(vacioANull, fecha.nullable().optional()),
  metodoSorteo: textoOpcional.describe("Cómo se elige el número ganador."),
});

export async function guardarRifa(actor: Actor, datos: unknown): Promise<string> {
  exigir(actor, "rifas:editar");
  const d = validar(DatosRifa, datos);
  const precio = aCentavos(d.precio);
  const campana = { titulo: d.titulo, descripcion: d.descripcion ?? null, animalId: d.animalId ?? null, metaCentavos: precio * d.total };
  const rifa = {
    precioBoletoCentavos: precio,
    totalBoletos: d.total,
    fechaSorteo: d.fechaSorteo ? new Date(`${d.fechaSorteo}T12:00:00-05:00`) : null,
    metodoSorteo: d.metodoSorteo ?? null,
  };
  const lista = d.premios.map((x, i) => ({ orden: i + 1, nombre: x.nombre, donante: x.donante ?? null }));
  return db().transaction(async (tx) => {
    if (d.id) {
      const antes = await bloquear(tx, d.id);
      if (antes.estado === "cerrada") throw new ErrorDominio("La rifa ya está cerrada.");
      if (d.animalId && d.animalId !== antes.animalId) await animalVigente(tx, d.animalId);
      if (antes.precioBoletoCentavos !== precio || antes.totalBoletos !== d.total) {
        const [venta] = await tx.select({ id: v.id }).from(v).where(eq(v.rifaId, d.id)).limit(1);
        if (venta) throw new ErrorDominio("Ya hay ventas: el precio y la cantidad de números no se pueden cambiar.");
      }
      await tx.update(c).set({ ...campana, updatedAt: new Date() }).where(eq(c.id, d.id));
      await tx.update(r).set({ ...rifa, updatedAt: new Date() }).where(eq(r.campanaId, d.id));
      const previos = await tx.delete(p).where(eq(p.rifaId, d.id)).returning({ orden: p.orden, nombre: p.nombre, donante: p.donante });
      await tx.insert(p).values(lista.map((x) => ({ ...x, rifaId: d.id! })));
      await auditar(tx, actor.id, "update", "rifas", d.id, { ...antes, premios: previos }, { ...antes, ...campana, ...rifa, premios: lista });
      return d.id;
    }
    if (d.animalId) await animalVigente(tx, d.animalId);
    const base = slugificar(d.titulo) || "rifa";
    const [repetida] = await tx.select({ id: c.id }).from(c).where(eq(c.slug, base));
    const slug = repetida ? `${base}-${randomInt(1000, 10_000)}` : base;
    const [fila] = await tx.insert(c).values({ ...campana, slug, tipo: "rifa" }).returning();
    await tx.insert(r).values({ campanaId: fila.id, ...rifa });
    await tx.insert(p).values(lista.map((x) => ({ ...x, rifaId: fila.id })));
    await auditar(tx, actor.id, "insert", "rifas", fila.id, null, { ...campana, ...rifa, slug, premios: lista });
    return fila.id;
  });
}

/** Trae la rifa y la bloquea hasta el fin de la transacción: vender, anular y sortear van de a uno. */
async function bloquear(tx: DbOTx, id: string) {
  const [rifa] = await tx.select().from(r).where(eq(r.campanaId, id)).for("update");
  const [campana] = rifa ? await tx.select().from(c).where(eq(c.id, id)) : [];
  if (!campana) throw new ErrorDominio("Rifa no encontrada.");
  return { ...rifa, titulo: campana.titulo, descripcion: campana.descripcion, animalId: campana.animalId, metaCentavos: campana.metaCentavos, estado: campana.estado };
}
type RifaBloqueada = Awaited<ReturnType<typeof bloquear>>;

export async function abrirVenta(actor: Actor, id: string) {
  exigir(actor, "rifas:editar");
  await db().transaction(async (tx) => {
    const rifa = await bloquear(tx, id);
    if (rifa.estado !== "borrador") throw new ErrorDominio("Solo se abre una rifa en borrador.");
    await tx.update(c).set({ estado: "activa", inicio: sql`(now() at time zone 'America/Guayaquil')::date`, updatedAt: new Date() }).where(eq(c.id, id));
    await auditar(tx, actor.id, "abrir_venta", "rifas", id, { estado: "borrador" }, { estado: "activa" });
  });
}

// ─── Ventas ─────────────────────────────────────────────────────────────────

export const NuevaVenta = z.object({
  rifaId: z.uuid(),
  canal: z.enum(schema.canalVentaRifa.enumValues),
  nombre: z.string().trim().min(1, "Escribe el nombre de quien compra."),
  whatsapp: textoOpcional,
  instagram: textoOpcional.describe("Usuario, con o sin @."),
  numeros: textoOpcional.describe('Números elegidos: "7, 23, 100-104". Vacío = se asignan.'),
  cantidad: z.preprocess(vacioANull, z.coerce.number().int().min(1).max(500).nullable().optional()).describe("Cuántos, si no eligió números."),
  asignar: z.enum(["azar", "siguientes"]).default("azar").describe("Cómo elegir si no pidió números: al azar o los siguientes libres."),
  monto: z.preprocess(vacioANull, dolares.nullable().optional()).describe("Solo si pagó distinto de números × precio."),
  pagada: z.boolean().default(false).describe("true = ya se comprobó el pago. Un agente no puede usarlo."),
  metodo: z.enum(METODOS).default("transferencia"),
  nota: textoOpcional,
});

const vendible = (rifa: RifaBloqueada) => {
  if (rifa.estado === "borrador") throw new ErrorDominio("Abre la venta de la rifa antes de vender.");
  if (rifa.estado === "cerrada") throw new ErrorDominio("La rifa ya está cerrada.");
};

/** Números tomados de una rifa ya bloqueada: nadie más los puede cambiar mientras tanto. */
async function tomadosDe(tx: DbOTx, rifaId: string) {
  return new Set((await tx.select({ n: b.numero }).from(b).where(eq(b.rifaId, rifaId))).map((x) => x.n));
}

function comprobarNumeros(rifa: RifaBloqueada, numeros: number[], tomados: Set<number>) {
  const total = rifa.totalBoletos;
  const fuera = numeros.filter((n) => n < 1 || n > total);
  if (fuera.length) throw new ErrorDominio(`Fuera de rango (van del ${numeroRifa(1, total)} al ${numeroRifa(total, total)}): ${fuera.join(", ")}.`);
  const ocupados = numeros.filter((n) => tomados.has(n));
  if (ocupados.length) throw new ErrorDominio(`Ya ${ocupados.length === 1 ? "está tomado" : "están tomados"}: ${listaNumeros(ocupados, total)}.`);
}

async function personaDe(tx: DbOTx, whatsapp: string | null) {
  if (!whatsapp) return null;
  const [p] = await tx.select({ id: schema.personas.id }).from(schema.personas).where(eq(schema.personas.whatsapp, whatsapp));
  return p?.id ?? null;
}

type DatosPago = { rifa: RifaBloqueada; venta: Pick<typeof v.$inferSelect, "personaId" | "numeros" | "montoCentavos">; metodo: (typeof METODOS)[number]; aprobadoAt: Date };
async function crearPago(tx: DbOTx, actor: Actor, { rifa, venta, metodo, aprobadoAt }: DatosPago) {
  const [pago] = await tx
    .insert(schema.pagos)
    .values({
      personaId: venta.personaId,
      campanaId: rifa.campanaId,
      animalId: rifa.animalId,
      montoCentavos: venta.montoCentavos,
      metodo,
      estado: "aprobado",
      aprobadoAt,
      nota: `${rifa.titulo}: ${venta.numeros.length} ${venta.numeros.length === 1 ? "número" : "números"}`,
      registradoPor: actor.id,
    })
    .returning();
  await auditar(tx, actor.id, "insert", "pagos", pago.id, null, pago);
  return pago.id;
}

export async function registrarVenta(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  const d = validar(NuevaVenta, datos);
  if (d.pagada && actor.tipo === "agente") throw new ErrorDominio("Un agente solo puede apartar números (pagada: false). El pago lo confirma una persona en el panel.");
  const whatsapp = d.whatsapp ? normalizarWhatsapp(d.whatsapp) : null;
  if (d.whatsapp && !whatsapp) throw new ErrorDominio("El WhatsApp no parece válido. Usa 09… o el número con código de país (+…).");
  const { numeros: elegidos, malos } = leerNumeros(d.numeros ?? "");
  if (malos.length) throw new ErrorDominio(`No se entiende: ${malos.join(", ")}. Escribe los números separados por comas, o un rango como 20-25.`);
  if (elegidos.length && d.cantidad && d.cantidad !== elegidos.length) throw new ErrorDominio(`Escribiste ${elegidos.length} números, pero la cantidad dice ${d.cantidad}.`);
  if (!elegidos.length && !d.cantidad) throw new ErrorDominio("Escribe los números o cuántos quiere.");

  return db().transaction(async (tx) => {
    const rifa = await bloquear(tx, d.rifaId);
    vendible(rifa);
    const tomados = await tomadosDe(tx, d.rifaId);
    let numeros = elegidos;
    if (!numeros.length) {
      const libres = Array.from({ length: rifa.totalBoletos }, (_, i) => i + 1).filter((n) => !tomados.has(n));
      if (libres.length < d.cantidad!) throw new ErrorDominio(`Solo quedan ${libres.length} números libres.`);
      if (d.asignar === "siguientes") numeros = libres.slice(0, d.cantidad!);
      else numeros = alAzar(libres, d.cantidad!).sort((x, y) => x - y);
    }
    comprobarNumeros(rifa, numeros, tomados);

    const justo = numeros.length * rifa.precioBoletoCentavos;
    const montoCentavos = d.monto ? aCentavos(d.monto) : justo;
    if (montoCentavos < justo && !d.nota) throw new ErrorDominio(`Son ${dinero(justo)}. Si cobras menos, explica por qué en la nota.`);
    const base = {
      rifaId: d.rifaId,
      canal: d.canal,
      nombre: d.nombre,
      whatsapp,
      instagram: d.instagram?.replace(/^@/, "") ?? null,
      personaId: await personaDe(tx, whatsapp),
      numeros,
      montoCentavos,
      nota: d.nota ?? null,
      registradaPor: actor.id,
    };
    const pagoId = d.pagada ? await crearPago(tx, actor, { rifa, venta: base, metodo: d.metodo, aprobadoAt: new Date() }) : null;
    const [venta] = await tx.insert(v).values({ ...base, pagoId, metodo: d.pagada ? d.metodo : null, estado: d.pagada ? "pagada" : "apartada" }).returning();
    await tx.insert(b).values(numeros.map((numero) => ({ rifaId: d.rifaId, numero, personaId: base.personaId, pagoId, ventaId: venta.id, estado: d.pagada ? ("pagado" as const) : ("reservado" as const) })));
    await auditar(tx, actor.id, "insert", "ventas_rifa", venta.id, null, venta);
    return { ...venta, total: rifa.totalBoletos };
  });
}

async function ventaBloqueada(tx: DbOTx, id: string) {
  const [ref] = await tx.select({ rifaId: v.rifaId }).from(v).where(eq(v.id, id));
  if (!ref) throw new ErrorDominio("Venta no encontrada.");
  const rifa = await bloquear(tx, ref.rifaId);
  const [venta] = await tx.select().from(v).where(eq(v.id, id));
  return { rifa, venta };
}

export const PagoVenta = z.object({ id: z.uuid(), metodo: z.enum(METODOS).default("transferencia") });

/** Alguien comprobó que el dinero llegó. Solo personas. */
export async function confirmarPago(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  if (actor.tipo === "agente") throw new ErrorDominio("El pago lo confirma una persona en el panel.");
  const d = validar(PagoVenta, datos);
  return db().transaction(async (tx) => {
    const { rifa, venta } = await ventaBloqueada(tx, d.id);
    vendible(rifa);
    if (venta.estado !== "apartada") throw new ErrorDominio(venta.estado === "pagada" ? "Esa venta ya estaba pagada." : "Esa venta está anulada.");
    const pagoId = await crearPago(tx, actor, { rifa, venta, metodo: d.metodo, aprobadoAt: new Date() });
    const [despues] = await tx.update(v).set({ estado: "pagada", pagoId, metodo: d.metodo, updatedAt: new Date() }).where(eq(v.id, d.id)).returning();
    await tx.update(b).set({ estado: "pagado", pagoId, updatedAt: new Date() }).where(eq(b.ventaId, d.id));
    await auditar(tx, actor.id, "confirmar_pago", "ventas_rifa", d.id, venta, despues);
    return despues;
  });
}

export const Anulacion = z.object({ id: z.uuid(), motivo: z.string().trim().min(1, "Escribe por qué se anula.") });

/** Libera los números y, si estaba pagada, anula su ingreso en Finanzas. No devuelve dinero. */
export async function anularVenta(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  if (actor.tipo === "agente") throw new ErrorDominio("Las ventas las anula una persona en el panel.");
  const d = validar(Anulacion, datos);
  return db().transaction(async (tx) => {
    const { rifa, venta } = await ventaBloqueada(tx, d.id);
    vendible(rifa);
    if (venta.estado === "anulada") throw new ErrorDominio("Esa venta ya estaba anulada.");
    await tx.delete(b).where(eq(b.ventaId, d.id));
    if (venta.pagoId) {
      const [pago] = await tx.select().from(schema.pagos).where(eq(schema.pagos.id, venta.pagoId));
      const [anulado] = await tx.update(schema.pagos).set({ estado: "anulado", updatedAt: new Date() }).where(eq(schema.pagos.id, venta.pagoId)).returning();
      await auditar(tx, actor.id, "anular", "pagos", venta.pagoId, pago, anulado);
    }
    const nota = [venta.nota, `Anulada: ${d.motivo}`].filter(Boolean).join(" · ");
    const [despues] = await tx.update(v).set({ estado: "anulada", nota, updatedAt: new Date() }).where(eq(v.id, d.id)).returning();
    await auditar(tx, actor.id, "anular", "ventas_rifa", d.id, venta, despues);
    return despues;
  });
}

// ─── Importar de la hoja ────────────────────────────────────────────────────

/** Todo o nada. Las ventas que ya se importaron (mismo ID) se saltan: se puede volver a pegar la hoja completa. */
export async function importarVentas(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  exigir(actor, "personas:contacto");
  if (actor.tipo === "agente") throw new ErrorDominio("La importación la hace una persona en el panel.");
  const d = validar(z.object({ rifaId: z.uuid(), texto: z.string().trim().min(1, "Pega las filas de la hoja.") }), datos);
  const { filas, errores } = leerHoja(d.texto);
  const fallar = (lista: string[]): never => {
    throw new ErrorDominio(`No se importó nada. ${lista.slice(0, 8).join(" ")}${lista.length > 8 ? ` Y ${lista.length - 8} errores más.` : ""}`);
  };
  if (errores.length) fallar(errores);

  return db().transaction(async (tx) => {
    const rifa = await bloquear(tx, d.rifaId);
    vendible(rifa);
    const ya = new Set((await tx.select({ x: v.idExterno }).from(v).where(eq(v.rifaId, d.rifaId))).map((x) => x.x));
    const nuevas = filas.filter((f) => !ya.has(f.idExterno));
    const tomados = await tomadosDe(tx, d.rifaId);
    const problemas: string[] = [];
    const preparadas = nuevas.map((f) => {
      const whatsapp = f.whatsapp ? normalizarWhatsapp(f.whatsapp) : null;
      if (f.whatsapp && !whatsapp) problemas.push(`Venta ${f.idExterno}: el WhatsApp no parece válido.`);
      try {
        comprobarNumeros(rifa, f.numeros, tomados);
      } catch (e) {
        problemas.push(`Venta ${f.idExterno}: ${(e as Error).message}`);
      }
      f.numeros.forEach((n) => tomados.add(n));
      return { ...f, whatsapp };
    });
    if (problemas.length) fallar(problemas);

    let total = 0;
    let distintas = 0;
    for (const f of preparadas) {
      const base = {
        rifaId: d.rifaId, canal: f.canal, nombre: f.nombre, whatsapp: f.whatsapp, instagram: f.instagram,
        personaId: await personaDe(tx, f.whatsapp), numeros: f.numeros, montoCentavos: aCentavos(f.monto),
        vendidaAt: f.vendidaAt, idExterno: f.idExterno, registradaPor: actor.id,
      };
      const pagoId = await crearPago(tx, actor, { rifa, venta: base, metodo: "transferencia", aprobadoAt: f.vendidaAt });
      const [venta] = await tx.insert(v).values({ ...base, pagoId, metodo: "transferencia", estado: "pagada" }).returning();
      await tx.insert(b).values(f.numeros.map((numero) => ({ rifaId: d.rifaId, numero, personaId: base.personaId, pagoId, ventaId: venta.id, estado: "pagado" as const })));
      await auditar(tx, actor.id, "importar", "ventas_rifa", venta.id, null, venta);
      total += base.montoCentavos;
      if (base.montoCentavos !== f.numeros.length * rifa.precioBoletoCentavos) distintas++;
    }
    const vendidos = preparadas.reduce((s, f) => s + f.numeros.length, 0);
    const partes = [`Ventas importadas: ${preparadas.length} (números: ${vendidos}, ${dinero(total)}).`];
    if (filas.length > nuevas.length) partes.push(`Ya estaban y se saltaron: ${filas.length - nuevas.length}.`);
    if (distintas) partes.push(`Con un monto distinto de números × precio: ${distintas}; se guardó el de la hoja.`);
    return partes.join(" ");
  });
}

// ─── Sorteo ─────────────────────────────────────────────────────────────────

const enlace = z.url({ protocol: /^https?$/, error: "El enlace debe empezar con https://" });

export const Sorteo = z.object({
  id: z.uuid(),
  cantidad: z.preprocess(vacioANull, enteroPositivo("Escribe cuántos números ganan.").nullable().optional()).describe("Cuántos números ganadores generar."),
  numeros: textoOpcional.describe("Solo si ya se sorteó por otro medio: los números ganadores, en el orden de los premios."),
  metodoSorteo: textoOpcional,
  evidenciaUrl: z.preprocess(vacioANull, enlace.nullable().optional()),
});

/**
 * Elige los ganadores (o registra los que salieron por otro medio), le asigna
 * uno a cada premio en orden y cierra la rifa. Solo entran números pagados y
 * ninguno gana dos veces. No se puede repetir: así nadie sortea hasta que salga
 * quien quiere.
 */
export async function sortear(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  if (actor.tipo === "agente") throw new ErrorDominio("El sorteo lo hace una persona en el panel.");
  const d = validar(Sorteo, datos);
  const manuales = d.numeros ? leerGanadores(d.numeros) : null;
  if (manuales?.malos.length) throw new ErrorDominio(`No se entiende: ${manuales.malos.join(", ")}. Escribe los números separados por comas.`);
  if (manuales?.repetidos.length) throw new ErrorDominio(`Números repetidos: ${manuales.repetidos.join(", ")}. Cada premio lleva un número distinto.`);
  if (manuales && !d.metodoSorteo) throw new ErrorDominio("Escribe cómo se eligieron los números.");
  const cantidad = manuales ? manuales.numeros.length : d.cantidad;
  if (!cantidad) throw new ErrorDominio("Escribe cuántos números ganan.");
  if (cantidad > MAX_PREMIOS) throw new ErrorDominio(`Puede haber hasta ${MAX_PREMIOS} números ganadores.`);

  return db().transaction(async (tx) => {
    const rifa = await bloquear(tx, d.id);
    vendible(rifa);
    const total = rifa.totalBoletos;
    const [pendiente] = await tx.select({ n: sql<number>`count(*)::int` }).from(v).where(and(eq(v.rifaId, d.id), eq(v.estado, "apartada")));
    if (pendiente.n) throw new ErrorDominio(`Ventas sin pagar: ${pendiente.n}. Confírmalas o anúlalas antes del sorteo.`);
    const premios = await tx.select().from(p).where(eq(p.rifaId, d.id)).orderBy(asc(p.orden));
    if (cantidad < premios.length) throw new ErrorDominio(`La rifa tiene ${premios.length} premios y hay ${cantidad} para ganar. Pon ${premios.length} o quita premios en Editar.`);

    const pagados = await tx.select({ numero: b.numero, ventaId: b.ventaId }).from(b).where(and(eq(b.rifaId, d.id), eq(b.estado, "pagado"))).orderBy(asc(b.numero));
    const ventaDe = new Map(pagados.map((x) => [x.numero, x.ventaId]));
    if (cantidad > pagados.length) throw new ErrorDominio(`Solo hay ${pagados.length} números pagados: no alcanzan para ${cantidad} premios.`);
    const sinVender = manuales?.numeros.filter((n) => !ventaDe.has(n)) ?? [];
    if (sinVender.length) throw new ErrorDominio(`No se vendió: ${sinVender.map((n) => numeroRifa(n, total)).join(", ")}. Sortea otra vez ese premio según las reglas de la rifa.`);
    const numeros = manuales?.numeros ?? alAzar(pagados.map((x) => x.numero), cantidad);

    for (const [i, numero] of numeros.entries()) {
      const resultado = { numero, ventaId: ventaDe.get(numero) ?? null };
      if (premios[i]) await tx.update(p).set({ ...resultado, updatedAt: new Date() }).where(eq(p.id, premios[i].id));
      else await tx.insert(p).values({ rifaId: d.id, orden: (premios.at(-1)?.orden ?? 0) + i - premios.length + 1, nombre: `Premio ${i + 1}`, ...resultado });
    }
    const cambios = {
      metodoSorteo: manuales ? d.metodoSorteo! : [rifa.metodoSorteo, "Números elegidos al azar por el generador del panel"].filter(Boolean).join(" · "),
      evidenciaUrl: d.evidenciaUrl ?? null,
    };
    await tx.update(r).set({ ...cambios, updatedAt: new Date() }).where(eq(r.campanaId, d.id));
    await tx.update(c).set({ estado: "cerrada", fin: sql`(now() at time zone 'America/Guayaquil')::date`, updatedAt: new Date() }).where(eq(c.id, d.id));
    await auditar(tx, actor.id, "sortear", "rifas", d.id, { estado: rifa.estado }, { estado: "cerrada", ...cambios, numeros, generador: !manuales, participaban: pagados.length });
    return `Ganaron: ${numeros.map((n) => numeroRifa(n, total)).join(", ")}. La rifa quedó cerrada.`;
  });
}

/** El video del sorteo suele existir después de cerrar la rifa. */
export async function guardarEvidencia(actor: Actor, datos: unknown) {
  exigir(actor, "rifas:editar");
  const d = validar(z.object({ id: z.uuid(), evidenciaUrl: enlace }), datos);
  await db().transaction(async (tx) => {
    const rifa = await bloquear(tx, d.id);
    if (rifa.estado !== "cerrada") throw new ErrorDominio("Todavía no se ha sorteado.");
    await tx.update(r).set({ evidenciaUrl: d.evidenciaUrl, updatedAt: new Date() }).where(eq(r.campanaId, d.id));
    await auditar(tx, actor.id, "evidencia_sorteo", "rifas", d.id, { evidenciaUrl: rifa.evidenciaUrl }, { evidenciaUrl: d.evidenciaUrl });
  });
}

/** Alguien ya le escribió a quien ganó este premio. */
export async function marcarAvisado(actor: Actor, premioId: string) {
  exigir(actor, "rifas:editar");
  if (actor.tipo === "agente") throw new ErrorDominio("A los ganadores les avisa una persona en el panel.");
  const id = validar(z.uuid(), premioId);
  await db().transaction(async (tx) => {
    const [premio] = await tx.select().from(p).where(eq(p.id, id)).for("update");
    if (!premio?.numero) throw new ErrorDominio("Ese premio todavía no tiene ganador.");
    if (premio.avisadoAt) return;
    const avisadoAt = new Date();
    await tx.update(p).set({ avisadoAt, updatedAt: avisadoAt }).where(eq(p.id, id));
    await auditar(tx, actor.id, "avisar_ganador", "rifas", premio.rifaId, null, { premio: premio.nombre, numero: premio.numero, avisadoAt });
  });
}
