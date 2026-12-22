import "server-only";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

export type AnimalWeb = {
  slug: string;
  nombre: string;
  especie: "perro" | "gato" | "otro";
  sexo: "macho" | "hembra" | "desconocido";
  tamano: "pequeno" | "mediano" | "grande" | null;
  fechaNacimientoEstimada: string | null;
  estado: string;
  esterilizado: boolean;
  historia: string | null;
  personalidad: string | null;
  necesidadesEspeciales: string | null;
  fotos: { url: string; alt: string; ancho: number; alto: number }[];
};

/** Estados que se listan en la web. El equipo decide qué animal aparece con "Publicar en la web" en el panel. */
const ESTADOS_PUBLICOS = ["rescatado", "en_adopcion", "reservado", "en_hogar_temporal", "en_tratamiento"] as const;

const FOTO_EJEMPLO = (especie: string, nombre: string) => ({
  url: `/placeholders/${especie === "gato" ? "gato" : "perro"}.svg`,
  alt: `[Foto de ${nombre}]`,
  ancho: 800,
  alto: 800,
});

/** Datos de ejemplo: solo se usan sin base de datos (desarrollo y vistas previas). */
const EJEMPLOS: AnimalWeb[] = [
  {
    slug: "luna",
    nombre: "[Luna]",
    especie: "perro",
    sexo: "hembra",
    tamano: "mediano",
    fechaNacimientoEstimada: "2024-03-01",
    estado: "en_adopcion",
    esterilizado: true,
    historia: "[Historia del rescate: dónde se encontró, en qué estado y cómo se recuperó.]",
    personalidad: "[Tranquila, cariñosa, se lleva bien con otros perros.]",
    necesidadesEspeciales: null,
    fotos: [],
  },
  {
    slug: "mishi",
    nombre: "[Mishi]",
    especie: "gato",
    sexo: "macho",
    tamano: "pequeno",
    fechaNacimientoEstimada: "2025-06-01",
    estado: "en_adopcion",
    esterilizado: true,
    historia: "[Historia del rescate.]",
    personalidad: "[Juguetón y curioso.]",
    necesidadesEspeciales: null,
    fotos: [],
  },
  {
    slug: "rocky",
    nombre: "[Rocky]",
    especie: "perro",
    sexo: "macho",
    tamano: "grande",
    fechaNacimientoEstimada: "2021-01-01",
    estado: "en_tratamiento",
    esterilizado: false,
    historia: "[Historia del rescate.]",
    personalidad: "[Noble y protector.]",
    necesidadesEspeciales: "[Tratamiento de piel en curso.]",
    fotos: [],
  },
  {
    slug: "nala",
    nombre: "[Nala]",
    especie: "gato",
    sexo: "hembra",
    tamano: "pequeno",
    fechaNacimientoEstimada: "2023-09-01",
    estado: "en_hogar_temporal",
    esterilizado: true,
    historia: "[Historia del rescate.]",
    personalidad: "[Independiente y dulce.]",
    necesidadesEspeciales: null,
    fotos: [],
  },
].map((a) => ({ ...a, fotos: [FOTO_EJEMPLO(a.especie, a.nombre)] })) as AnimalWeb[];

function urlStorage(ruta: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (/^https?:\/\//.test(ruta)) return ruta;
  return base ? `${base}/storage/v1/object/public/${ruta}` : ruta;
}

export async function listarAnimales(): Promise<AnimalWeb[]> {
  const db = getDb();
  if (!db) return EJEMPLOS;
  const filas = await db.query.animales.findMany({
    where: and(eq(schema.animales.publicado, true), inArray(schema.animales.estado, [...ESTADOS_PUBLICOS])),
    orderBy: [desc(schema.animales.updatedAt)],
  });
  return conFotos(filas);
}

export async function obtenerAnimal(slug: string): Promise<AnimalWeb | null> {
  const db = getDb();
  if (!db) return EJEMPLOS.find((a) => a.slug === slug) ?? null;
  const fila = await db.query.animales.findFirst({
    // La ficha de un adoptado sigue abierta para no romper enlaces compartidos.
    where: and(eq(schema.animales.slug, slug), eq(schema.animales.publicado, true), ne(schema.animales.estado, "fallecido")),
  });
  if (!fila) return null;
  const [animal] = await conFotos([fila]);
  return animal;
}

async function conFotos(filas: (typeof schema.animales.$inferSelect)[]): Promise<AnimalWeb[]> {
  const db = getDb();
  if (!db || filas.length === 0) return [];
  const medios = await db
    .select()
    .from(schema.medios)
    .where(and(inArray(schema.medios.animalId, filas.map((f) => f.id)), eq(schema.medios.tipo, "imagen")))
    .orderBy(desc(schema.medios.portada), asc(schema.medios.orden));
  return filas.map((f) => {
    const fotos = medios
      .filter((m) => m.animalId === f.id)
      .map((m) => ({
        url: urlStorage(m.rutaStorage),
        alt: m.textoAlternativo ?? f.nombre,
        ancho: m.ancho ?? 800,
        alto: m.alto ?? 800,
      }));
    return {
      slug: f.slug,
      nombre: f.nombre,
      especie: f.especie,
      sexo: f.sexo,
      tamano: f.tamano,
      fechaNacimientoEstimada: f.fechaNacimientoEstimada,
      estado: f.estado,
      esterilizado: f.esterilizado,
      historia: f.historia,
      personalidad: f.personalidad,
      necesidadesEspeciales: f.necesidadesEspeciales,
      fotos: fotos.length ? fotos : [{ ...FOTO_EJEMPLO(f.especie, f.nombre), alt: `Todavía no hay foto de ${f.nombre}` }],
    };
  });
}

export function edadTexto(fecha: string | null, lang: "es" | "en" = "es"): string {
  if (!fecha) return lang === "es" ? "Por confirmar" : "Unknown";
  const meses = Math.max(
    0,
    Math.round((Date.now() - new Date(fecha).getTime()) / (1000 * 60 * 60 * 24 * 30.44)),
  );
  if (meses < 12) return lang === "es" ? `${meses} ${meses === 1 ? "mes" : "meses"} aprox.` : `about ${meses} months`;
  const anios = Math.floor(meses / 12);
  return lang === "es" ? `${anios} ${anios === 1 ? "año" : "años"} aprox.` : `about ${anios} years`;
}
