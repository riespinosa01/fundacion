import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { animalIdPorSlug, upsertPersona } from "@/lib/personas";

const base = {
  nombre: z.string().trim().min(2).max(120),
  whatsapp: z.string().trim().min(7).max(30),
  email: z.email().max(200).optional().or(z.literal("")),
  sector: z.string().trim().max(120).optional(),
  mensaje: z.string().trim().max(2000).optional(),
  consentimiento: z.literal(true),
  website: z.string().max(0).optional(), // honeypot
};

const formulario = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("hogar_temporal"),
    ...base,
    vivienda: z.string().max(60).optional(),
    especies: z.array(z.enum(["perro", "gato"])).min(1),
    tamanos: z.array(z.enum(["pequeno", "mediano", "grande"])).min(1),
    otrosAnimales: z.string().max(300).optional(),
    ninos: z.boolean().default(false),
    transporte: z.boolean().default(false),
    tratamiento: z.boolean().default(false),
    capacidad: z.coerce.number().int().min(1).max(10).default(1),
  }),
  z.object({
    tipo: z.literal("voluntariado"),
    ...base,
    areas: z.array(z.string().max(40)).min(1),
    disponibilidad: z.string().max(200).optional(),
  }),
  z.object({
    tipo: z.literal("adopcion"),
    ...base,
    animalSlug: z.string().max(80),
    vivienda: z.string().max(60).optional(),
    porQue: z.string().trim().min(10).max(2000),
    otrosEnCasa: z.string().trim().max(1000).optional(),
  }),
]);

/** Formularios públicos: hogar temporal, voluntariado y solicitud de adopción. */
export async function POST(req: Request) {
  const parsed = formulario.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "datos_invalidos", detalle: parsed.error.issues }, { status: 400 });
  const d = parsed.data;
  if (d.website) return NextResponse.json({ ok: true });

  const db = getDb();
  if (!db) {
    console.info("[formularios] sin base de datos: formulario de prueba no guardado", d.tipo);
    return NextResponse.json({ ok: true, demo: true });
  }

  try {
    const rol = d.tipo === "hogar_temporal" ? "hogar_temporal" : d.tipo === "voluntariado" ? "voluntaria" : "adoptante";
    const persona = await upsertPersona({
      nombre: d.nombre,
      whatsapp: d.whatsapp,
      email: d.email || null,
      sector: d.sector ?? null,
      consentimientoWhatsapp: true,
      rol,
    });

    if (d.tipo === "hogar_temporal") {
      const valores = {
        aceptaEspecies: d.especies,
        aceptaTamanos: d.tamanos,
        aceptaTratamientoMedico: d.tratamiento,
        tieneNinos: d.ninos,
        tipoVivienda: d.vivienda ?? null,
        capacidad: d.capacidad,
        puedeTransportar: d.transporte,
        notasInternas: [d.otrosAnimales && `Otros animales: ${d.otrosAnimales}`, d.mensaje].filter(Boolean).join("\n") || null,
      };
      await db
        .insert(schema.hogaresTemporales)
        .values({ personaId: persona.id, ...valores })
        .onConflictDoUpdate({ target: schema.hogaresTemporales.personaId, set: { ...valores, updatedAt: new Date() } });
    } else if (d.tipo === "voluntariado") {
      const nota = `[Voluntariado ${new Date().toISOString().slice(0, 10)}] Áreas: ${d.areas.join(", ")}. ${d.disponibilidad ?? ""} ${d.mensaje ?? ""}`.trim();
      await db
        .update(schema.personas)
        .set({ notas: persona.notas ? `${persona.notas}\n${nota}` : nota, updatedAt: new Date() })
        .where(eq(schema.personas.id, persona.id));
    } else {
      const animalId = await animalIdPorSlug(d.animalSlug);
      if (!animalId) return NextResponse.json({ error: "animal_no_encontrado" }, { status: 404 });
      await db.insert(schema.solicitudesAdopcion).values({
        animalId,
        personaId: persona.id,
        respuestas: { vivienda: d.vivienda, porQue: d.porQue, otrosEnCasa: d.otrosEnCasa, mensaje: d.mensaje },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[formularios]", err);
    return NextResponse.json({ error: "no_disponible" }, { status: 503 });
  }
}
