import "server-only";
import { and, asc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "../db";
import { type Actor, ErrorDominio, exigir, validar } from "./base";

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
