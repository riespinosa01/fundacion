import "server-only";
import { and, asc, isNull, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { CATEGORIA_GASTO, ESTADO_ANIMAL } from "@/lib/formato";

/** Opciones de los selects de finanzas. */
export async function opcionesFinanzas() {
  const [animales, personas] = await Promise.all([
    db()
      .select({ id: schema.animales.id, nombre: schema.animales.nombre, slug: schema.animales.slug, estado: schema.animales.estado })
      .from(schema.animales)
      .where(and(ne(schema.animales.estado, "fallecido"), isNull(schema.animales.archivadoAt)))
      .orderBy(asc(schema.animales.nombre)),
    db().select({ id: schema.personas.id, nombre: schema.personas.nombre }).from(schema.personas).where(isNull(schema.personas.archivadoAt)).orderBy(asc(schema.personas.nombre)),
  ]);
  const vistos = new Set<string>();
  const repetidos = new Set(animales.map((a) => a.nombre).filter((n) => vistos.has(n) || !vistos.add(n)));
  return {
    animales: animales.map((a): [string, string] => [
      a.id,
      `${a.nombre}${repetidos.has(a.nombre) ? ` · ${a.slug}` : ""} (${ESTADO_ANIMAL[a.estado].toLowerCase()})`,
    ]),
    personas: personas.map((p): [string, string] => [p.id, p.nombre]),
    categorias: Object.entries(CATEGORIA_GASTO) as [string, string][],
  };
}
