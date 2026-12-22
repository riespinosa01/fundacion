import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

type Rol = (typeof schema.rolPersona.enumValues)[number];

/** Normaliza un número a E.164; asume Ecuador si empieza con 0. */
export function normalizarWhatsapp(v?: string | null): string | null {
  if (!v) return null;
  const digitos = v.replace(/\D/g, "");
  if (!digitos) return null;
  if (v.trim().startsWith("+")) return `+${digitos}`;
  if (digitos.startsWith("0")) return `+593${digitos.slice(1)}`;
  if (digitos.startsWith("593")) return `+${digitos}`;
  return `+${digitos}`;
}

/**
 * Busca a la persona por WhatsApp (único) o correo; si no existe, la crea.
 * Completa campos vacíos sin pisar lo que ya había cargado el equipo.
 */
export async function upsertPersona(input: {
  nombre: string;
  email?: string | null;
  whatsapp?: string | null;
  pais?: string;
  idioma?: string;
  sector?: string | null;
  origen?: string;
  consentimientoEmail?: boolean;
  consentimientoWhatsapp?: boolean;
  rol?: Rol;
}) {
  const db = getDb();
  if (!db) throw new Error("sin base");
  const whatsapp = normalizarWhatsapp(input.whatsapp);
  const email = input.email?.trim().toLowerCase() || null;

  let persona =
    (whatsapp && (await db.query.personas.findFirst({ where: eq(schema.personas.whatsapp, whatsapp) }))) ||
    (email && (await db.query.personas.findFirst({ where: eq(schema.personas.email, email) }))) ||
    null;

  const consiente = !!(input.consentimientoEmail || input.consentimientoWhatsapp);
  if (!persona) {
    [persona] = await db
      .insert(schema.personas)
      .values({
        nombre: input.nombre,
        email,
        whatsapp,
        pais: input.pais ?? "EC",
        idioma: input.idioma ?? "es",
        sector: input.sector ?? null,
        origen: input.origen ?? "web",
        consentimientoEmail: !!input.consentimientoEmail,
        consentimientoWhatsapp: !!input.consentimientoWhatsapp,
        consentimientoAt: consiente ? new Date() : null,
      })
      .returning();
  } else {
    await db
      .update(schema.personas)
      .set({
        email: persona.email ?? email,
        whatsapp: persona.whatsapp ?? whatsapp,
        sector: persona.sector ?? input.sector ?? null,
        consentimientoEmail: persona.consentimientoEmail || !!input.consentimientoEmail,
        consentimientoWhatsapp: persona.consentimientoWhatsapp || !!input.consentimientoWhatsapp,
        // Si el equipo la había archivado y vuelve a escribir, reaparece en el panel.
        archivadoAt: null,
        consentimientoAt: consiente ? new Date() : persona.consentimientoAt,
        updatedAt: new Date(),
      })
      .where(eq(schema.personas.id, persona.id));
  }

  if (input.rol) {
    await db
      .insert(schema.personaRoles)
      .values({ personaId: persona.id, rol: input.rol })
      .onConflictDoUpdate({
        target: [schema.personaRoles.personaId, schema.personaRoles.rol],
        set: { estado: "activo", updatedAt: sql`now()` },
      });
  }
  return persona;
}

export async function animalIdPorSlug(slug?: string | null) {
  if (!slug) return null;
  const db = getDb();
  if (!db) return null;
  const a = await db.query.animales.findFirst({
    where: and(eq(schema.animales.slug, slug), eq(schema.animales.publicado, true)),
    columns: { id: true },
  });
  return a?.id ?? null;
}
