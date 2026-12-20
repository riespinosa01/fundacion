import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { auditar } from "../auditoria";
import { EVENTOS_CON_REFUERZO, EVENTOS_MEDICOS, diasHasta } from "../formato";
import { type Actor, ErrorDominio, exigir, fecha, hoyQuito, textoOpcional, validar, vacioANull } from "./base";

/**
 * Ficha médica de un animal: datos clínicos, tratamientos, peso, vacunas,
 * desparasitaciones y consultas. Es interna (nunca va a la web pública) y se
 * comparte con un veterinario o un hogar mediante un enlace de solo lectura
 * que vence.
 */

const fm = schema.fichasMedicas;
const tr = schema.tratamientos;
const ps = schema.pesos;
const ev = schema.animalEventos;
const en = schema.enlacesFichaMedica;

const FUERA_DE_CARGO = ["adoptado", "fallecido"] as const;

/** AAAA-MM-DD + n días. */
function sumarDias(fechaISO: string, dias: number): string {
  const d = new Date(`${fechaISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}


/** Datos médicos sin control de permisos: los usan la ficha del panel y el enlace compartido. */
async function cargarSalud(animalId: string) {
  const hoy = hoyQuito();
  const vet = schema.personas;
  const [[ficha], tratamientos, pesos, eventos] = await Promise.all([
    db()
      .select({
        alergias: fm.alergias,
        condicionesCronicas: fm.condicionesCronicas,
        advertenciasManejo: fm.advertenciasManejo,
        alimentacion: fm.alimentacion,
        notas: fm.notas,
        veterinarioId: fm.veterinarioId,
        veterinario: vet.nombre,
        actualizada: fm.updatedAt,
      })
      .from(fm)
      .leftJoin(vet, eq(fm.veterinarioId, vet.id))
      .where(eq(fm.animalId, animalId)),
    db().select().from(tr).where(eq(tr.animalId, animalId)).orderBy(desc(tr.desde), desc(tr.createdAt)),
    db().select({ id: ps.id, fecha: ps.fecha, kg: ps.kg, nota: ps.nota }).from(ps).where(eq(ps.animalId, animalId)).orderBy(desc(ps.fecha), desc(ps.createdAt)),
    db()
      .select({ id: ev.id, tipo: ev.tipo, fecha: ev.fecha, descripcion: ev.descripcion, producto: ev.producto, proximaFecha: ev.proximaFecha })
      .from(ev)
      .where(and(eq(ev.animalId, animalId), inArray(ev.tipo, [...EVENTOS_MEDICOS])))
      .orderBy(desc(ev.fecha), desc(ev.createdAt)),
  ]);
  const activo = (t: { hasta: string | null; terminadoAt: Date | null }) => !t.terminadoAt && (!t.hasta || t.hasta >= hoy);
  return {
    ficha: ficha ?? null,
    tratamientosActivos: tratamientos.filter(activo),
    tratamientosAnteriores: tratamientos.filter((t) => !activo(t)),
    pesos: pesos.map((p) => ({ ...p, kg: Number(p.kg) })),
    preventivos: eventos.filter((e) => (EVENTOS_CON_REFUERZO as readonly string[]).includes(e.tipo)),
    consultas: eventos.filter((e) => !(EVENTOS_CON_REFUERZO as readonly string[]).includes(e.tipo)),
  };
}

export async function fichaMedica(actor: Actor, animalId: string) {
  exigir(actor, "animales:ver");
  const [animal] = await db()
    .select({ id: schema.animales.id, nombre: schema.animales.nombre, estado: schema.animales.estado })
    .from(schema.animales)
    .where(eq(schema.animales.id, animalId));
  if (!animal) throw new ErrorDominio("Animal no encontrado.");
  const salud = await cargarSalud(animalId);
  const enlaces = actor.permisos.has("animales:editar")
    ? await db()
        .select({
          id: en.id,
          destinatario: en.destinatario,
          incluyeContactoHogar: en.incluyeContactoHogar,
          expiraAt: en.expiraAt,
          accesos: en.accesos,
          ultimoAccesoAt: en.ultimoAccesoAt,
          creado: en.createdAt,
        })
        .from(en)
        .where(and(eq(en.animalId, animalId), isNull(en.revocadoAt), gte(en.expiraAt, new Date())))
        .orderBy(desc(en.createdAt))
    : undefined;
  return { animal, ...salud, enlacesVigentes: enlaces };
}

// ─── Datos clínicos ───

export const DatosClinicos = z.object({
  animalId: z.uuid(),
  alergias: textoOpcional,
  condicionesCronicas: textoOpcional.describe("Enfermedades de base: renal, FIV, epilepsia…"),
  advertenciasManejo: textoOpcional.describe("Cómo manipularlo sin riesgo: muerde, necesita bozal o toalla, se esconde."),
  alimentacion: textoOpcional,
  veterinarioId: z.preprocess(vacioANull, z.uuid().nullable().optional()).describe("Persona con rol veterinario."),
  notas: textoOpcional,
});

export async function actualizarDatosClinicos(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(DatosClinicos, datos);
  const valores = {
    alergias: d.alergias ?? null,
    condicionesCronicas: d.condicionesCronicas ?? null,
    advertenciasManejo: d.advertenciasManejo ?? null,
    alimentacion: d.alimentacion ?? null,
    veterinarioId: d.veterinarioId ?? null,
    notas: d.notas ?? null,
  };
  await db().transaction(async (tx) => {
    const [animal] = await tx.select({ id: schema.animales.id }).from(schema.animales).where(eq(schema.animales.id, d.animalId));
    if (!animal) throw new ErrorDominio("Animal no encontrado.");
    const [antes] = await tx.select().from(fm).where(eq(fm.animalId, d.animalId));
    const [despues] = await tx
      .insert(fm)
      .values({ animalId: d.animalId, ...valores })
      .onConflictDoUpdate({ target: fm.animalId, set: { ...valores, updatedAt: new Date() } })
      .returning();
    await auditar(tx, actor.id, antes ? "update" : "insert", "fichas_medicas", d.animalId, antes ?? null, despues);
  });
  return "Datos clínicos guardados.";
}

// ─── Tratamientos ───

export const NuevoTratamiento = z
  .object({
    animalId: z.uuid(),
    medicamento: z.string().trim().min(1, "Escribe el medicamento."),
    dosis: textoOpcional,
    frecuencia: textoOpcional.describe("p. ej. cada 12 horas"),
    via: textoOpcional.describe("oral, tópica, inyectable…"),
    desde: fecha,
    hasta: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Vacío = hasta nuevo aviso."),
    indicadoPor: textoOpcional,
    notas: textoOpcional,
  })
  .refine((d) => !d.hasta || d.hasta >= d.desde, { message: "La fecha de fin no puede ser anterior al inicio.", path: ["hasta"] });

export async function registrarTratamiento(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(NuevoTratamiento, datos);
  return db().transaction(async (tx) => {
    const [animal] = await tx.select({ id: schema.animales.id }).from(schema.animales).where(eq(schema.animales.id, d.animalId));
    if (!animal) throw new ErrorDominio("Animal no encontrado.");
    const [fila] = await tx
      .insert(tr)
      .values({
        animalId: d.animalId,
        medicamento: d.medicamento,
        dosis: d.dosis ?? null,
        frecuencia: d.frecuencia ?? null,
        via: d.via ?? null,
        desde: d.desde,
        hasta: d.hasta ?? null,
        indicadoPor: d.indicadoPor ?? null,
        notas: d.notas ?? null,
        registradoPor: actor.id,
      })
      .returning();
    await auditar(tx, actor.id, "insert", "tratamientos", fila.id, null, fila);
    return fila;
  });
}

export const FinTratamiento = z.object({
  id: z.uuid(),
  hasta: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Último día de tratamiento. Por defecto, hoy."),
});

/** Da por terminado un tratamiento: deja de figurar como activo desde ya. */
export async function terminarTratamiento(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(FinTratamiento, datos);
  return db().transaction(async (tx) => {
    const [antes] = await tx.select().from(tr).where(eq(tr.id, d.id));
    if (!antes) throw new ErrorDominio("Tratamiento no encontrado.");
    if (antes.terminadoAt) throw new ErrorDominio("Ese tratamiento ya estaba terminado.");
    const hoy = hoyQuito();
    // Si ya tenía una fecha de fin anterior a hoy, se respeta.
    const hasta = d.hasta ?? (antes.hasta && antes.hasta < hoy ? antes.hasta : hoy);
    if (hasta < antes.desde) throw new ErrorDominio("La fecha de fin no puede ser anterior al inicio.");
    const [despues] = await tx.update(tr).set({ hasta, terminadoAt: new Date(), updatedAt: new Date() }).where(eq(tr.id, d.id)).returning();
    await auditar(tx, actor.id, "terminar", "tratamientos", d.id, antes, despues);
    return despues;
  });
}

// ─── Peso ───

export const NuevoPeso = z.object({
  animalId: z.uuid(),
  fecha: fecha,
  kg: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? Number(v.trim().replace(",", ".")) : v),
    z.number({ error: "Escribe el peso en kilos, p. ej. 4.2." }).positive("El peso debe ser mayor que cero.").max(150, "Revisa el peso: más de 150 kg."),
  ),
  nota: textoOpcional,
});

export async function registrarPeso(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const d = validar(NuevoPeso, datos);
  if (d.fecha > hoyQuito()) throw new ErrorDominio("La fecha no puede ser futura.");
  return db().transaction(async (tx) => {
    const [animal] = await tx.select({ id: schema.animales.id }).from(schema.animales).where(eq(schema.animales.id, d.animalId));
    if (!animal) throw new ErrorDominio("Animal no encontrado.");
    const [fila] = await tx
      .insert(ps)
      .values({ animalId: d.animalId, fecha: d.fecha, kg: d.kg.toFixed(2), nota: d.nota ?? null, registradoPor: actor.id })
      .returning();
    await auditar(tx, actor.id, "insert", "pesos", fila.id, null, fila);
    return fila;
  });
}

// ─── Refuerzos ───

export const FiltroRefuerzos = z.object({
  dias: z.number().int().min(0).max(90).default(14).describe("Incluye los que vencen dentro de estos días; los vencidos siempre."),
});

/**
 * Vacunas y desparasitaciones cuyo refuerzo vence pronto o ya venció, de
 * animales a cargo de la fundación. Por animal, tipo y producto cuenta solo la
 * última aplicación: registrar el refuerzo hace desaparecer el aviso.
 */
export async function refuerzosPendientes(actor: Actor, filtros: unknown = {}) {
  exigir(actor, "animales:ver");
  const f = validar(FiltroRefuerzos, filtros);
  const filas = await db()
    .select({
      animalId: ev.animalId,
      animal: schema.animales.nombre,
      tipo: ev.tipo,
      producto: ev.producto,
      fecha: ev.fecha,
      proximaFecha: ev.proximaFecha,
    })
    .from(ev)
    .innerJoin(schema.animales, eq(ev.animalId, schema.animales.id))
    .where(and(inArray(ev.tipo, [...EVENTOS_CON_REFUERZO]), notInArray(schema.animales.estado, [...FUERA_DE_CARGO])))
    .orderBy(desc(ev.fecha), desc(ev.createdAt));

  const limite = sumarDias(hoyQuito(), f.dias);
  const vistos = new Set<string>();
  const pendientes: (Omit<(typeof filas)[number], "proximaFecha"> & { proximaFecha: string; dias: number })[] = [];
  for (const x of filas) {
    const clave = `${x.animalId}|${x.tipo}|${(x.producto ?? "").trim().toLowerCase()}`;
    if (vistos.has(clave)) continue; // ya hay una aplicación más reciente
    vistos.add(clave);
    if (x.proximaFecha && x.proximaFecha <= limite) pendientes.push({ ...x, proximaFecha: x.proximaFecha, dias: diasHasta(x.proximaFecha) });
  }
  return pendientes.sort((a, b) => a.proximaFecha.localeCompare(b.proximaFecha));
}

// ─── Enlaces compartidos ───

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const NuevoEnlace = z.object({
  animalId: z.uuid(),
  destinatario: textoOpcional.describe("Para quién es: \"Dra. Pérez\", \"hogar de Ana\"."),
  dias: z.coerce.number().int().min(1).max(30).default(7).describe("Días hasta que vence (1 a 30)."),
  incluyeContactoHogar: z.boolean().default(false).describe("Muestra nombre y WhatsApp del hogar actual. Pide personas:contacto."),
});

/**
 * Crea un enlace de solo lectura a la ficha médica. Devuelve la URL completa:
 * se muestra una sola vez, en la base queda solo el hash del token.
 */
export async function crearEnlaceFicha(actor: Actor, datos: unknown, origen: string) {
  exigir(actor, "animales:editar");
  const d = validar(NuevoEnlace, datos);
  if (d.incluyeContactoHogar) exigir(actor, "personas:contacto");
  const token = randomBytes(24).toString("base64url");
  const expiraAt = new Date(Date.now() + d.dias * 86_400_000);
  const fila = await db().transaction(async (tx) => {
    const [animal] = await tx.select({ id: schema.animales.id }).from(schema.animales).where(eq(schema.animales.id, d.animalId));
    if (!animal) throw new ErrorDominio("Animal no encontrado.");
    const [f] = await tx
      .insert(en)
      .values({ animalId: d.animalId, hashSha256: hashToken(token), destinatario: d.destinatario ?? null, incluyeContactoHogar: d.incluyeContactoHogar, expiraAt, creadoPor: actor.id })
      .returning();
    // Sin el hash en la auditoría: con él no se reconstruye el enlace, pero no hace falta guardarlo dos veces.
    await auditar(tx, actor.id, "crear_enlace", "enlaces_ficha_medica", f.id, null, { animalId: d.animalId, destinatario: f.destinatario, incluyeContactoHogar: f.incluyeContactoHogar, expiraAt });
    return f;
  });
  return { id: fila.id, url: `${origen.replace(/\/$/, "")}/f/${token}`, expiraAt };
}

export async function revocarEnlaceFicha(actor: Actor, datos: unknown) {
  exigir(actor, "animales:editar");
  const { id } = validar(z.object({ id: z.uuid() }), datos);
  return db().transaction(async (tx) => {
    const [f] = await tx
      .update(en)
      .set({ revocadoAt: new Date(), updatedAt: new Date() })
      .where(and(eq(en.id, id), isNull(en.revocadoAt)))
      .returning({ id: en.id, animalId: en.animalId });
    if (!f) throw new ErrorDominio("El enlace no existe o ya estaba revocado.");
    await auditar(tx, actor.id, "revocar_enlace", "enlaces_ficha_medica", id, null, { animalId: f.animalId });
    return f;
  });
}

/**
 * Lo que ve quien abre un enlace compartido. Sin actor: el token es la
 * autorización. null si el enlace no existe; `{ vencido }` si venció o se revocó.
 */
export async function fichaCompartida(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [enlace] = await db().select().from(en).where(eq(en.hashSha256, hashToken(token)));
  if (!enlace) return null;
  if (enlace.revocadoAt || enlace.expiraAt.getTime() < Date.now()) return { vencido: true as const };

  await db()
    .update(en)
    .set({ accesos: sql`${en.accesos} + 1`, ultimoAccesoAt: new Date() })
    .where(eq(en.id, enlace.id));

  const a = schema.animales;
  const [animal] = await db()
    .select({
      nombre: a.nombre,
      especie: a.especie,
      sexo: a.sexo,
      tamano: a.tamano,
      color: a.color,
      fechaNacimientoEstimada: a.fechaNacimientoEstimada,
      esterilizado: a.esterilizado,
      microchip: a.microchip,
      hogarActualId: a.hogarActualId,
    })
    .from(a)
    .where(eq(a.id, enlace.animalId));
  if (!animal) return null;

  const [salud, [fundacion], hogar] = await Promise.all([
    cargarSalud(enlace.animalId),
    db().select({ nombre: schema.fundacion.nombre, whatsapp: schema.fundacion.whatsapp }).from(schema.fundacion).limit(1),
    enlace.incluyeContactoHogar && animal.hogarActualId
      ? db()
          .select({ nombre: schema.personas.nombre, whatsapp: schema.personas.whatsapp, sector: schema.personas.sector })
          .from(schema.personas)
          .where(eq(schema.personas.id, animal.hogarActualId))
          .then((r) => r[0] ?? null)
      : Promise.resolve(null),
  ]);
  const { hogarActualId: _omitido, ...datosAnimal } = animal;
  return {
    vencido: false as const,
    expiraAt: enlace.expiraAt,
    animal: datosAnimal,
    ...salud,
    hogar,
    fundacion: fundacion ?? null,
  };
}

/** Veterinarios activos, para elegir el de referencia. */
export async function veterinarios() {
  return db()
    .select({ id: schema.personas.id, nombre: schema.personas.nombre })
    .from(schema.personas)
    .innerJoin(schema.personaRoles, eq(schema.personaRoles.personaId, schema.personas.id))
    .where(and(eq(schema.personaRoles.rol, "veterinario"), or(eq(schema.personaRoles.estado, "activo"), eq(schema.personaRoles.estado, "en_pausa"))))
    .orderBy(asc(schema.personas.nombre));
}
