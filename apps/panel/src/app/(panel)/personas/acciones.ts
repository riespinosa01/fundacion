"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import { autorizar, normalizarEmail, type Resultado } from "@/lib/sesion";
import { normalizarWhatsapp } from "@/lib/formato";
import { conActor, leerForm } from "@/lib/acciones";
import * as borrado from "@/lib/dominio/borrado";
import type { ResultadoPlan } from "@/components/borrar";

const per = schema.personas;
const vacioANull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const opcional = z.preprocess(vacioANull, z.string().trim().nullable());

const Datos = z.object({
  tipo: z.enum(schema.tipoPersona.enumValues),
  nombre: z.string().trim().min(1, "El nombre es obligatorio."),
  sector: opcional,
  ciudad: opcional,
  pais: z.string().trim().length(2).toUpperCase().catch("EC"),
  idioma: z.enum(["es", "en"]).catch("es"),
  origen: opcional,
  notas: opcional,
});

const Contacto = z.object({
  whatsapp: opcional,
  email: z.preprocess(vacioANull, z.email("Revisa el correo.").nullable()),
  cedula: opcional,
});

type Rol = (typeof schema.rolPersona.enumValues)[number];

function leer(form: FormData) {
  return Object.fromEntries([...form.keys()].map((k) => [k, form.get(k)]));
}

export async function guardarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const valores = leer(form);
  const datos = Datos.safeParse(valores);
  if (!datos.success) return { error: datos.error.issues[0]?.message ?? "Revisa los datos." };

  // Los datos de contacto solo se tocan con permiso para verlos.
  const conContacto = u.permisos.has("personas:contacto");
  let contacto: Partial<typeof per.$inferInsert> = {};
  if (conContacto) {
    const c = Contacto.safeParse(valores);
    if (!c.success) return { error: c.error.issues[0]?.message ?? "Revisa los datos de contacto." };
    let whatsapp: string | null = null;
    if (c.data.whatsapp) {
      whatsapp = normalizarWhatsapp(c.data.whatsapp);
      if (!whatsapp) return { error: "El WhatsApp no parece válido. Usa 09… o el número con código de país (+…)." };
    }
    contacto = {
      whatsapp,
      email: c.data.email ? normalizarEmail(c.data.email) : null,
      cedula: c.data.cedula,
      consentimientoWhatsapp: form.get("consentimientoWhatsapp") === "on",
      consentimientoEmail: form.get("consentimientoEmail") === "on",
    };
  }

  const roles = form.getAll("roles").map(String).filter((r): r is Rol => (schema.rolPersona.enumValues as readonly string[]).includes(r));
  const id = String(form.get("id") ?? "");

  if (contacto.whatsapp) {
    const [otra] = await db()
      .select({ id: per.id, nombre: per.nombre, archivadoAt: per.archivadoAt })
      .from(per)
      .where(id ? and(eq(per.whatsapp, contacto.whatsapp), ne(per.id, id)) : eq(per.whatsapp, contacto.whatsapp))
      .limit(1);
    if (otra?.archivadoAt) return { error: `Ese WhatsApp ya es de ${otra.nombre}, que está en Personas → Archivadas. Restaura su ficha en vez de crear otra.` };
    if (otra) return { error: `Ese WhatsApp ya es de ${otra.nombre}. Una persona, un registro: agrega el rol en su ficha.` };
  }

  const personaId = await db().transaction(async (tx) => {
    let filaId = id;
    if (id) {
      const [antes] = await tx.select().from(per).where(eq(per.id, id));
      if (!antes) throw new Error("Persona no encontrada");
      const consentAhora =
        (contacto.consentimientoWhatsapp && !antes.consentimientoWhatsapp) || (contacto.consentimientoEmail && !antes.consentimientoEmail);
      const [despues] = await tx
        .update(per)
        .set({ ...datos.data, ...contacto, ...(consentAhora ? { consentimientoAt: new Date() } : {}), updatedAt: new Date() })
        .where(eq(per.id, id))
        .returning();
      await auditar(tx, u.id, "update", "personas", id, antes, despues);
    } else {
      const consent = contacto.consentimientoWhatsapp || contacto.consentimientoEmail;
      const [fila] = await tx
        .insert(per)
        .values({ ...datos.data, ...contacto, origen: datos.data.origen ?? "panel", ...(consent ? { consentimientoAt: new Date() } : {}) })
        .returning();
      filaId = fila.id;
      await auditar(tx, u.id, "insert", "personas", fila.id, null, fila);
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

  revalidatePath("/personas");
  revalidatePath(`/personas/${personaId}`);
  redirect(`/personas/${personaId}`);
}

// ─── Borrar y restaurar ───

export async function planBorrarPersona(id: string): Promise<ResultadoPlan> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.planBorrarPersona(actor, { id }));
  return r.ok ? { plan: r.valor } : { error: r.error };
}

export async function borrarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.borrarPersona(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/personas");
  redirect("/personas");
}

export async function restaurarPersona(_previo: Resultado, form: FormData): Promise<Resultado> {
  const u = await autorizar("personas:editar");
  if ("error" in u) return u;
  const r = await conActor((actor) => borrado.restaurarPersona(actor, leerForm(form)));
  if (!r.ok) return { error: r.error };
  revalidatePath("/personas");
  revalidatePath(`/personas/${form.get("id")}`);
  return { ok: "Restaurado." };
}
