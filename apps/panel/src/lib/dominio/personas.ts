import "server-only";
import { and, asc, eq, ilike, isNull, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { auditar } from "../auditoria";
import { normalizarWhatsapp } from "../formato";
import { type Actor, ErrorDominio, exigir, textoOpcional, vacioANull, validar } from "./base";

const per = schema.personas;
/** Subconsultas correlacionadas: drizzle escribiría solo "id" (sería r.id). */
const personaIdExterno = sql.raw(`"personas"."id"`);

export const FiltroPersonas = z.object({
  q: z.string().trim().optional().describe("Nombre o sector; con permiso de contacto también WhatsApp y correo."),
  rol: z.enum(schema.rolPersona.enumValues).optional(),
  limite: z.number().int().min(1).max(200).default(50),
});

/** Los datos de contacto (WhatsApp, correo) solo salen con personas:contacto. */
export async function buscarPersonas(actor: Actor, filtros: unknown = {}) {
  exigir(actor, "personas:ver");
  const f = validar(FiltroPersonas, filtros);
  const contacto = actor.permisos.has("personas:contacto");
  const c: SQL[] = [isNull(per.archivadoAt)];
  if (f.q) {
    const t = `%${f.q}%`;
    c.push(or(ilike(per.nombre, t), ilike(per.sector, t), ...(contacto ? [ilike(per.whatsapp, t), ilike(per.email, t)] : []))!);
  }
  if (f.rol) {
    c.push(sql`exists (select 1 from ${schema.personaRoles} r where r.persona_id = ${personaIdExterno} and r.rol = ${f.rol} and r.estado = 'activo')`);
  }
  const filas = await db()
    .select({
      id: per.id,
      nombre: per.nombre,
      tipo: per.tipo,
      sector: per.sector,
      whatsapp: per.whatsapp,
      email: per.email,
      roles: sql<string[]>`coalesce((select array_agg(r.rol::text) from ${schema.personaRoles} r where r.persona_id = ${personaIdExterno} and r.estado = 'activo'), '{}')`,
    })
    .from(per)
    .where(and(...c))
    .orderBy(asc(per.nombre))
    .limit(f.limite);
  return filas.map(({ whatsapp, email, ...resto }) => (contacto ? { ...resto, whatsapp, email } : resto));
}

export async function fichaPersona(actor: Actor, id: string) {
  exigir(actor, "personas:ver");
  const [p] = await buscarPersonasPorId(actor, id);
  if (!p) throw new ErrorDominio("Persona no encontrada.");
  return p;
}

async function buscarPersonasPorId(actor: Actor, id: string) {
  const contacto = actor.permisos.has("personas:contacto");
  const [fila] = await db().select().from(per).where(eq(per.id, id));
  if (!fila) return [];
  const roles = await db()
    .select({ rol: schema.personaRoles.rol, estado: schema.personaRoles.estado })
    .from(schema.personaRoles)
    .where(eq(schema.personaRoles.personaId, id));
  const { whatsapp, email, cedula, ...resto } = fila;
  return [{ ...resto, roles, ...(contacto ? { whatsapp, email, cedula } : {}) }];
}

// ─── Crear y editar ─────────────────────────────────────────────────────────

const ROLES_PERSONA = schema.rolPersona.enumValues;

export const DatosPersona = z.object({
  id: z.preprocess(vacioANull, z.uuid().nullable().optional()),
  tipo: z.enum(schema.tipoPersona.enumValues).default("persona"),
  nombre: z.string().trim().min(1, "El nombre es obligatorio."),
  sector: textoOpcional.describe("Barrio o parroquia."),
  ciudad: textoOpcional,
  pais: z.string().trim().length(2).toUpperCase().catch("EC").describe("ISO de dos letras. Por defecto EC."),
  idioma: z.enum(["es", "en"]).catch("es"),
  origen: textoOpcional.describe("De dónde llegó: whatsapp, instagram, referido, evento…"),
  notas: textoOpcional,
  whatsapp: textoOpcional.describe("09… o con código de país (+…)."),
  email: z.preprocess(vacioANull, z.email("Revisa el correo.").nullable().optional()),
  cedula: textoOpcional,
  consentimientoWhatsapp: z.boolean().default(false).describe("true solo si la persona aceptó expresamente recibir WhatsApp."),
  consentimientoEmail: z.boolean().default(false).describe("true solo si la persona aceptó expresamente recibir correos."),
  roles: z.array(z.enum(ROLES_PERSONA)).default([]).describe("Qué es para la fundación. No da acceso al panel."),
});

/** Crea (sin `id`) o edita una persona. Una persona, un registro. */
export async function guardarPersona(actor: Actor, datos: unknown): Promise<string> {
  exigir(actor, "personas:editar");
  const { id, roles, whatsapp: wa, email: correo, cedula, consentimientoWhatsapp, consentimientoEmail, ...resto } = validar(DatosPersona, datos);
  const base = { ...resto, sector: resto.sector ?? null, ciudad: resto.ciudad ?? null, origen: resto.origen ?? null, notas: resto.notas ?? null };

  // Los datos de contacto solo se tocan con permiso para verlos.
  let contacto: Partial<typeof per.$inferInsert> = {};
  if (actor.permisos.has("personas:contacto")) {
    const whatsapp = wa ? normalizarWhatsapp(wa) : null;
    if (wa && !whatsapp) throw new ErrorDominio("El WhatsApp no parece válido. Usa 09… o el número con código de país (+…).");
    contacto = { whatsapp, email: correo?.toLowerCase() ?? null, cedula: cedula ?? null, consentimientoWhatsapp, consentimientoEmail };
  }
  if (contacto.whatsapp) {
    const [otra] = await db()
      .select({ id: per.id, nombre: per.nombre, archivadoAt: per.archivadoAt })
      .from(per)
      .where(and(eq(per.whatsapp, contacto.whatsapp), id ? ne(per.id, id) : undefined))
      .limit(1);
    if (otra?.archivadoAt) throw new ErrorDominio(`Ese WhatsApp ya es de ${otra.nombre}, que está en Personas → Archivadas. Restaura su ficha en vez de crear otra.`);
    if (otra) throw new ErrorDominio(`Ese WhatsApp ya es de ${otra.nombre}. Una persona, un registro: agrega el rol en su ficha.`);
  }

  return db().transaction(async (tx) => {
    let filaId: string;
    if (id) {
      const [antes] = await tx.select().from(per).where(eq(per.id, id));
      if (!antes) throw new ErrorDominio("Persona no encontrada.");
      const consentAhora =
        (contacto.consentimientoWhatsapp && !antes.consentimientoWhatsapp) || (contacto.consentimientoEmail && !antes.consentimientoEmail);
      const [despues] = await tx
        .update(per)
        .set({ ...base, ...contacto, ...(consentAhora ? { consentimientoAt: new Date() } : {}), updatedAt: new Date() })
        .where(eq(per.id, id))
        .returning();
      await auditar(tx, actor.id, "update", "personas", id, antes, despues);
      filaId = id;
    } else {
      const consent = contacto.consentimientoWhatsapp || contacto.consentimientoEmail;
      const [fila] = await tx
        .insert(per)
        .values({ ...base, ...contacto, origen: base.origen ?? (actor.tipo === "agente" ? "agente" : "panel"), ...(consent ? { consentimientoAt: new Date() } : {}) })
        .returning();
      await auditar(tx, actor.id, "insert", "personas", fila.id, null, fila);
      filaId = fila.id;
    }

    // Roles: los marcados quedan activos; los desmarcados pasan a baja (se conserva desde cuándo).
    const pr = schema.personaRoles;
    for (const rol of roles) {
      await tx
        .insert(pr)
        .values({ personaId: filaId, rol })
        .onConflictDoUpdate({ target: [pr.personaId, pr.rol], set: { estado: "activo", updatedAt: new Date() } });
    }
    await tx
      .update(pr)
      .set({ estado: "baja", updatedAt: new Date() })
      .where(and(eq(pr.personaId, filaId), ne(pr.estado, "baja"), roles.length ? notInArray(pr.rol, roles) : undefined));
    return filaId;
  });
}

export const NuevaPersona = DatosPersona.omit({ id: true });

/** Para agentes de IA: solo crea, nunca edita una ficha que ya existe. */
export async function crearPersona(actor: Actor, datos: unknown) {
  exigir(actor, "personas:crear_mcp");
  const d = validar(NuevaPersona, datos);
  if (d.email) {
    const [otra] = await db().select({ id: per.id, nombre: per.nombre }).from(per).where(eq(per.email, d.email.toLowerCase())).limit(1);
    if (otra) throw new ErrorDominio(`Ese correo ya es de ${otra.nombre} (${otra.id}). Usa esa ficha.`);
  }
  return fichaPersona(actor, await guardarPersona(actor, d));
}
