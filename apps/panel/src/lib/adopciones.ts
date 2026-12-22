import "server-only";
import { and, eq, gte, isNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "./db";
import { SEGUIMIENTOS_DIAS } from "./formato";

const DIA = 24 * 3600 * 1000;

export type Seguimiento = {
  solicitudId: string;
  animalId: string;
  animal: string;
  personaId: string;
  persona: string;
  concretadaAt: Date;
  /** Seguimientos registrados desde la entrega. */
  hechos: number;
  /** Próximo seguimiento pendiente (null = ya se hicieron todos). */
  proximo: { dia: number; fecha: Date } | null;
};

/**
 * Seguimientos de adopciones concretadas. Un seguimiento hecho es un evento
 * `seguimiento_adopcion` del animal posterior a la entrega; el n-ésimo evento
 * cubre el n-ésimo plazo de SEGUIMIENTOS_DIAS.
 */
export async function seguimientos(filtro?: SQL): Promise<Seguimiento[]> {
  const s = schema.solicitudesAdopcion;
  const filas = await db()
    .select({
      solicitudId: s.id,
      animalId: s.animalId,
      animal: schema.animales.nombre,
      personaId: s.personaId,
      persona: schema.personas.nombre,
      concretadaAt: s.concretadaAt,
      hechos: sql<number>`(
        select count(*)::int from ${schema.animalEventos} e
        where e.animal_id = "solicitudes_adopcion"."animal_id" and e.tipo = 'seguimiento_adopcion'
          and e.fecha >= "solicitudes_adopcion"."concretada_at"
      )`,
    })
    .from(s)
    .innerJoin(schema.animales, eq(s.animalId, schema.animales.id))
    .innerJoin(schema.personas, eq(s.personaId, schema.personas.id))
    .where(and(eq(s.estado, "concretada"), filtro));

  return filas
    .filter((f): f is typeof f & { concretadaAt: Date } => f.concretadaAt !== null)
    .map((f) => {
      const dia = SEGUIMIENTOS_DIAS[f.hechos];
      return {
        ...f,
        proximo: dia === undefined ? null : { dia, fecha: new Date(f.concretadaAt.getTime() + dia * DIA) },
      };
    });
}

/** Seguimientos vencidos o que vencen en los próximos `dias` días, el más urgente primero. */
export async function seguimientosPorVencer(dias = 7): Promise<Seguimiento[]> {
  const ultimoPlazo = SEGUIMIENTOS_DIAS[SEGUIMIENTOS_DIAS.length - 1];
  const desde = new Date(Date.now() - (ultimoPlazo + 60) * DIA);
  const limite = Date.now() + dias * DIA;
  return (await seguimientos(and(gte(schema.solicitudesAdopcion.concretadaAt, desde), isNull(schema.animales.archivadoAt))))
    .filter((x) => x.proximo && x.proximo.fecha.getTime() <= limite)
    .sort((a, b) => a.proximo!.fecha.getTime() - b.proximo!.fecha.getTime());
}
