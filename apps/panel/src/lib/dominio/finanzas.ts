import "server-only";
import { and, desc, eq, gte, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db, schema } from "../db";
import { auditar } from "../auditoria";
import { type Actor, ErrorDominio, aCentavos, dolares, exigir, fecha, hoyQuito, mediodia, textoOpcional, validar, vacioANull } from "./base";

/**
 * Finanzas de la fundación. Todo en centavos de dólar (enteros).
 *
 * Definiciones (las mismas en el panel y para los agentes):
 * - Caja: ingresos aprobados − gastos pagados por la fundación − reembolsos hechos.
 * - Por reembolsar: gastos que alguien pagó de su bolsillo y aún no se le devuelven.
 * - Disponible: caja − por reembolsar.
 * - Costo mensual comprometido: suma de costos previstos mensuales vigentes.
 * - Gasto real mensual: promedio de los gastos de los últimos 3 meses.
 * - Costo mensual de referencia: el mayor de los dos (para no subestimar).
 * - Ingreso recurrente: padrinazgos activos. Ingreso puntual: promedio mensual
 *   de las donaciones no recurrentes de los últimos 3 meses.
 * - Equilibrio estructural: ingreso recurrente − costo de referencia (lo seguro).
 * - Resultado mensual esperado: (recurrente + puntual promedio) − costo de referencia.
 * - Reserva: disponible / costo de referencia, en meses.
 * - Capacidad: cuántos animales más se pueden sostener con el resultado esperado,
 *   al costo mensual promedio por animal.
 */

export const ESTADOS_A_CARGO = ["rescatado", "en_tratamiento", "en_hogar_temporal", "en_adopcion", "reservado"] as const;
const VENTANA_MESES = 3;
const PESO_PRIORIDAD: Record<string, number> = { urgente: 0, alta: 1, normal: 2, baja: 3 };

const p = schema.pagos;
const g = schema.gastos;
const cp = schema.costosPrevistos;
const suma = (col: SQL | AnyPgColumn) => sql<number>`coalesce(sum(${col}), 0)::int`;
const fechaPago = sql`coalesce(${p.aprobadoAt}, ${p.createdAt})`;

function haceMeses(meses: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - meses);
  return d.toISOString().slice(0, 10);
}
const inicioMes = () => `${hoyQuito().slice(0, 7)}-01`;

/** Costos previstos mensuales que están corriendo hoy. */
function mensualVigente(hoy: string) {
  return and(
    eq(cp.recurrencia, "mensual"),
    eq(cp.estado, "pendiente"),
    or(isNull(cp.fecha), lte(cp.fecha, hoy)),
    or(isNull(cp.hasta), gte(cp.hasta, hoy)),
  );
}

export type Resumen = Awaited<ReturnType<typeof resumenFinanciero>>;

export async function resumenFinanciero(actor: Actor) {
  exigir(actor, "dinero:ver");
  const hoy = hoyQuito();
  const desdeVentana = haceMeses(VENTANA_MESES);
  const mes = inicioMes();
  const d = db();

  const [ingresos, gastosFund, reembolsos, porReembolsar, mesIngresos, mesGastos, recurrente, puntual, gastoVentana, gastoAnimalesVentana, comprometido, unicos, aCargo] =
    await Promise.all([
      d.select({ v: suma(p.montoCentavos) }).from(p).where(eq(p.estado, "aprobado")),
      d.select({ v: suma(g.montoCentavos) }).from(g).where(isNull(g.pagadoPor)),
      d.select({ v: suma(schema.reembolsos.montoCentavos) }).from(schema.reembolsos),
      d.select({ v: suma(g.montoCentavos) }).from(g).where(inArray(g.estadoReembolso, ["pendiente", "aprobado"])),
      d.select({ v: suma(p.montoCentavos) }).from(p).where(and(eq(p.estado, "aprobado"), sql`${fechaPago} >= ${mes}::date`)),
      d.select({ v: suma(g.montoCentavos) }).from(g).where(gte(g.fecha, mes)),
      d
        .select({ v: suma(schema.suscripciones.montoCentavos), n: sql<number>`count(*)::int` })
        .from(schema.suscripciones)
        .where(eq(schema.suscripciones.estado, "activa")),
      d
        .select({ v: suma(p.montoCentavos) })
        .from(p)
        .where(and(eq(p.estado, "aprobado"), eq(p.esRecurrente, false), isNull(p.suscripcionId), sql`${fechaPago} >= ${desdeVentana}::date`)),
      d.select({ v: suma(g.montoCentavos) }).from(g).where(gte(g.fecha, desdeVentana)),
      d.select({ v: suma(g.montoCentavos) }).from(g).where(and(gte(g.fecha, desdeVentana), sql`${g.animalId} is not null`)),
      d.select({ v: suma(cp.montoCentavos) }).from(cp).where(mensualVigente(hoy)),
      d
        .select({ prioridad: cp.prioridad, v: suma(cp.montoCentavos), n: sql<number>`count(*)::int` })
        .from(cp)
        .where(and(eq(cp.recurrencia, "unica"), eq(cp.estado, "pendiente")))
        .groupBy(cp.prioridad),
      d
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.animales)
        .where(and(inArray(schema.animales.estado, [...ESTADOS_A_CARGO]), isNull(schema.animales.archivadoAt))),
    ]);

  const caja = ingresos[0].v - gastosFund[0].v - reembolsos[0].v;
  const disponible = caja - porReembolsar[0].v;
  const gastoRealMensual = Math.round(gastoVentana[0].v / VENTANA_MESES);
  const costoComprometidoMensual = comprometido[0].v;
  const costoMensual = Math.max(gastoRealMensual, costoComprometidoMensual);
  const ingresoRecurrente = recurrente[0].v;
  const ingresoPuntualMensual = Math.round(puntual[0].v / VENTANA_MESES);
  const animalesACargo = aCargo[0].n;
  const costoPorAnimalMes = animalesACargo
    ? Math.round(Math.max(gastoAnimalesVentana[0].v / VENTANA_MESES, 0) / animalesACargo) || null
    : null;
  const resultadoMensual = ingresoRecurrente + ingresoPuntualMensual - costoMensual;

  return {
    calculadoEl: new Date().toISOString(),
    caja,
    porReembolsar: porReembolsar[0].v,
    disponible,
    mes: { desde: mes, ingresos: mesIngresos[0].v, gastos: mesGastos[0].v },
    ingresoRecurrente,
    padrinazgosActivos: recurrente[0].n,
    ingresoPuntualMensual,
    gastoRealMensual,
    costoComprometidoMensual,
    costoMensual,
    equilibrioEstructural: ingresoRecurrente - costoMensual,
    coberturaRecurrentePct: costoMensual ? Math.round((ingresoRecurrente / costoMensual) * 100) : null,
    resultadoMensual,
    reservaMeses: costoMensual ? Math.round((disponible / costoMensual) * 10) / 10 : null,
    animalesACargo,
    costoPorAnimalMes,
    capacidadAnimalesAdicionales: costoPorAnimalMes ? Math.max(0, Math.floor(resultadoMensual / costoPorAnimalMes)) : null,
    costosUnicosPendientes: unicos
      .map((u) => ({ prioridad: u.prioridad, montoCentavos: u.v, cantidad: u.n }))
      .sort((a, b) => PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad]),
  };
}

/** Por animal a cargo: cuánto cuesta, cuánto está cubierto y en qué orden buscarle fondos. */
export async function prioridadAnimales(actor: Actor, opciones: { animalId?: string; incluirCerrados?: boolean } = {}) {
  exigir(actor, "dinero:ver");
  const hoy = hoyQuito();
  const a = schema.animales;
  // En subconsultas correlacionadas hay que nombrar la tabla de afuera: drizzle
  // escribiría solo "id", que dentro de la subconsulta sería la columna equivocada.
  const animalIdExterno = sql.raw(`"animales"."id"`);
  const filtro = opciones.animalId ? eq(a.id, opciones.animalId) : opciones.incluirCerrados ? undefined : and(inArray(a.estado, [...ESTADOS_A_CARGO]), isNull(a.archivadoAt));

  const filas = await db()
    .select({
      id: a.id,
      nombre: a.nombre,
      especie: a.especie,
      estado: a.estado,
      desde: sql<string>`coalesce(${a.fechaRescate}, ${a.createdAt}::date)::text`,
      costoMensualPrevisto: sql<number>`(select coalesce(sum(c.monto_centavos),0)::int from ${cp} c
        where c.animal_id = ${animalIdExterno} and c.recurrencia = 'mensual' and c.estado = 'pendiente'
        and (c.fecha is null or c.fecha <= ${hoy}::date) and (c.hasta is null or c.hasta >= ${hoy}::date))`,
      pendienteUnico: sql<number>`(select coalesce(sum(c.monto_centavos),0)::int from ${cp} c
        where c.animal_id = ${animalIdExterno} and c.recurrencia = 'unica' and c.estado = 'pendiente')`,
      prioridadMaxima: sql<string | null>`(select c.prioridad::text from ${cp} c
        where c.animal_id = ${animalIdExterno} and c.estado = 'pendiente'
        order by array_position(array['urgente','alta','normal','baja'], c.prioridad::text) limit 1)`,
      gastado: sql<number>`(select coalesce(sum(x.monto_centavos),0)::int from ${g} x where x.animal_id = ${animalIdExterno})`,
      recibidoDirigido: sql<number>`(select coalesce(sum(x.monto_centavos),0)::int from ${p} x where x.animal_id = ${animalIdExterno} and x.estado = 'aprobado')`,
      padrinazgoMensual: sql<number>`(select coalesce(sum(s.monto_centavos),0)::int from ${schema.suscripciones} s where s.animal_id = ${animalIdExterno} and s.estado = 'activa')`,
    })
    .from(a)
    .where(filtro);

  return filas
    .map((f) => {
      const deficitMensual = Math.max(0, f.costoMensualPrevisto - f.padrinazgoMensual);
      return {
        ...f,
        saldoDirigido: f.recibidoDirigido - f.gastado,
        deficitMensual,
        coberturaMensualPct: f.costoMensualPrevisto ? Math.round((f.padrinazgoMensual / f.costoMensualPrevisto) * 100) : null,
        /** Lo que falta para dejarlo cubierto: déficit de este mes + costos únicos pendientes. */
        necesita: deficitMensual + f.pendienteUnico,
      };
    })
    .sort(
      (x, y) =>
        (PESO_PRIORIDAD[x.prioridadMaxima ?? ""] ?? 9) - (PESO_PRIORIDAD[y.prioridadMaxima ?? ""] ?? 9) || y.necesita - x.necesita,
    );
}

/** Libro de movimientos: ingresos, gastos y reembolsos en una sola lista, con su origen. */
export const FiltroMovimientos = z.object({
  desde: fecha.optional(),
  hasta: fecha.optional(),
  animalId: z.uuid().optional(),
  campanaId: z.uuid().optional(),
  tipo: z.enum(["ingreso", "gasto", "reembolso"]).optional(),
  limite: z.number().int().min(1).max(500).default(100),
});

export type Movimiento = {
  tipo: "ingreso" | "gasto" | "reembolso";
  id: string;
  fecha: string;
  /** Positivo entra, negativo sale (los gastos pagados por una persona salen cuando se reembolsan). */
  montoCentavos: number;
  concepto: string;
  categoria: string | null;
  metodo: string | null;
  estado: string | null;
  animal: { id: string; nombre: string } | null;
  persona: { id: string; nombre: string } | null;
  registradoPor: string | null;
};

export async function movimientos(actor: Actor, filtros: unknown = {}): Promise<Movimiento[]> {
  exigir(actor, "dinero:ver");
  const f = validar(FiltroMovimientos, filtros);
  const per = schema.personas;
  const an = schema.animales;
  const us = schema.usuarios;
  const quiere = (t: Movimiento["tipo"]) => !f.tipo || f.tipo === t;
  const tareas: Promise<Movimiento[]>[] = [];

  if (quiere("ingreso")) {
    const c: SQL[] = [eq(p.estado, "aprobado")];
    if (f.desde) c.push(sql`${fechaPago} >= ${f.desde}::date`);
    if (f.hasta) c.push(sql`${fechaPago} < (${f.hasta}::date + 1)`);
    if (f.animalId) c.push(eq(p.animalId, f.animalId));
    if (f.campanaId) c.push(eq(p.campanaId, f.campanaId));
    tareas.push(
      db()
        .select({ p, animal: an.nombre, persona: per.nombre, quien: us.nombre })
        .from(p)
        .leftJoin(an, eq(p.animalId, an.id))
        .leftJoin(per, eq(p.personaId, per.id))
        .leftJoin(us, eq(p.registradoPor, us.id))
        .where(and(...c))
        .orderBy(desc(fechaPago))
        .limit(f.limite)
        .then((rs) =>
          rs.map((r) => ({
            tipo: "ingreso" as const,
            id: r.p.id,
            fecha: (r.p.aprobadoAt ?? r.p.createdAt).toISOString().slice(0, 10),
            montoCentavos: r.p.montoCentavos,
            concepto: r.p.nota ?? (r.p.esRecurrente || r.p.suscripcionId ? "Padrinazgo mensual" : "Donación"),
            categoria: r.p.esRecurrente || r.p.suscripcionId ? "padrinazgo" : "donacion",
            metodo: r.p.metodo,
            estado: r.p.estado,
            animal: r.p.animalId && r.animal ? { id: r.p.animalId, nombre: r.animal } : null,
            persona: r.p.personaId && r.persona ? { id: r.p.personaId, nombre: r.persona } : null,
            registradoPor: r.quien ?? (r.p.payphoneTransactionId ? "Payphone" : null),
          })),
        ),
    );
  }

  if (quiere("gasto")) {
    const c: SQL[] = [];
    if (f.desde) c.push(gte(g.fecha, f.desde));
    if (f.hasta) c.push(lte(g.fecha, f.hasta));
    if (f.animalId) c.push(eq(g.animalId, f.animalId));
    if (f.campanaId) c.push(eq(g.campanaId, f.campanaId));
    tareas.push(
      db()
        .select({ g, animal: an.nombre, persona: per.nombre, quien: us.nombre })
        .from(g)
        .leftJoin(an, eq(g.animalId, an.id))
        .leftJoin(per, eq(g.pagadoPor, per.id))
        .leftJoin(us, eq(g.registradoPor, us.id))
        .where(c.length ? and(...c) : undefined)
        .orderBy(desc(g.fecha))
        .limit(f.limite)
        .then((rs) =>
          rs.map((r) => ({
            tipo: "gasto" as const,
            id: r.g.id,
            fecha: r.g.fecha,
            montoCentavos: -r.g.montoCentavos,
            concepto: r.g.descripcion ?? r.g.categoria,
            categoria: r.g.categoria,
            metodo: r.g.metodo,
            estado: r.g.pagadoPor ? `reembolso_${r.g.estadoReembolso}` : null,
            animal: r.g.animalId && r.animal ? { id: r.g.animalId, nombre: r.animal } : null,
            persona: r.g.pagadoPor && r.persona ? { id: r.g.pagadoPor, nombre: r.persona } : null,
            registradoPor: r.quien,
          })),
        ),
    );
  }

  if (quiere("reembolso") && !f.animalId && !f.campanaId) {
    const re = schema.reembolsos;
    const c: SQL[] = [];
    if (f.desde) c.push(gte(re.fecha, f.desde));
    if (f.hasta) c.push(lte(re.fecha, f.hasta));
    tareas.push(
      db()
        .select({ re, persona: per.nombre, quien: us.nombre })
        .from(re)
        .leftJoin(per, eq(re.personaId, per.id))
        .leftJoin(us, eq(re.registradoPor, us.id))
        .where(c.length ? and(...c) : undefined)
        .orderBy(desc(re.fecha))
        .limit(f.limite)
        .then((rs) =>
          rs.map((r) => ({
            tipo: "reembolso" as const,
            id: r.re.id,
            fecha: r.re.fecha,
            montoCentavos: -r.re.montoCentavos,
            concepto: r.re.nota ?? "Reembolso de gastos",
            categoria: null,
            metodo: r.re.metodo,
            estado: null,
            animal: null,
            persona: r.persona ? { id: r.re.personaId, nombre: r.persona } : null,
            registradoPor: r.quien,
          })),
        ),
    );
  }

  return (await Promise.all(tareas))
    .flat()
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, f.limite);
}

// ─── Escritura ──────────────────────────────────────────────────────────────

const uuidOpcional = z.preprocess(vacioANull, z.uuid().nullable().optional());

export const NuevoGasto = z.object({
  categoria: z.enum(schema.categoriaGasto.enumValues),
  monto: dolares.describe("Monto en dólares, p. ej. 12.50 (se guarda en centavos)."),
  fecha: fecha,
  descripcion: z.string().trim().min(1, "Describe el gasto."),
  animalId: uuidOpcional,
  campanaId: uuidOpcional,
  costoPrevistoId: uuidOpcional.describe("Costo previsto que este gasto cubre."),
  pagadoPorId: uuidOpcional.describe("Persona que lo pagó de su bolsillo; queda pendiente de reembolso. Vacío = pagó la fundación."),
  proveedorId: uuidOpcional,
  metodo: z.preprocess(vacioANull, z.enum(schema.metodoPago.enumValues).nullable().optional()),
});

export async function registrarGasto(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar");
  const d = validar(NuevoGasto, datos);
  return db().transaction(async (tx) => {
    if (d.costoPrevistoId) {
      const [c] = await tx.select().from(cp).where(eq(cp.id, d.costoPrevistoId));
      if (!c) throw new ErrorDominio("El costo previsto no existe.");
      if (c.recurrencia === "unica" && c.estado === "pendiente") {
        await tx.update(cp).set({ estado: "cubierto", updatedAt: new Date() }).where(eq(cp.id, c.id));
        await auditar(tx, actor.id, "cubrir", "costos_previstos", c.id, { estado: c.estado }, { estado: "cubierto" });
      }
      d.animalId ??= c.animalId;
      d.campanaId ??= c.campanaId;
    }
    const [fila] = await tx
      .insert(g)
      .values({
        categoria: d.categoria,
        montoCentavos: aCentavos(d.monto),
        fecha: d.fecha,
        descripcion: d.descripcion,
        animalId: d.animalId ?? null,
        campanaId: d.campanaId ?? null,
        costoPrevistoId: d.costoPrevistoId ?? null,
        pagadoPor: d.pagadoPorId ?? null,
        proveedorId: d.proveedorId ?? null,
        metodo: d.metodo ?? null,
        estadoReembolso: d.pagadoPorId ? "pendiente" : "no_aplica",
        registradoPor: actor.id,
      })
      .returning();
    await auditar(tx, actor.id, "insert", "gastos", fila.id, null, fila);
    return fila;
  });
}

export const NuevoIngreso = z.object({
  monto: dolares.describe("Monto en dólares, p. ej. 12.50 (se guarda en centavos)."),
  fecha: fecha,
  metodo: z.enum(["transferencia", "efectivo", "otro"]),
  personaId: uuidOpcional.describe("Quién donó, si se sabe."),
  animalId: uuidOpcional.describe("Si la donación es para un animal (fondo dirigido)."),
  campanaId: uuidOpcional,
  nota: textoOpcional,
});

/** Ingresos que no pasan por la web: transferencias y efectivo. Entran ya aprobados. */
export async function registrarIngreso(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar");
  const d = validar(NuevoIngreso, datos);
  return db().transaction(async (tx) => {
    const [fila] = await tx
      .insert(p)
      .values({
        montoCentavos: aCentavos(d.monto),
        metodo: d.metodo,
        estado: "aprobado",
        aprobadoAt: mediodia(d.fecha),
        personaId: d.personaId ?? null,
        animalId: d.animalId ?? null,
        campanaId: d.campanaId ?? null,
        nota: d.nota ?? null,
        registradoPor: actor.id,
      })
      .returning();
    await auditar(tx, actor.id, "insert", "pagos", fila.id, null, fila);
    return fila;
  });
}

export const NuevoCostoPrevisto = z.object({
  categoria: z.enum(schema.categoriaGasto.enumValues),
  descripcion: z.string().trim().min(1, "Describe el costo."),
  monto: dolares.describe("Monto en dólares: por mes si es mensual, total si es único."),
  recurrencia: z.enum(schema.recurrenciaCosto.enumValues),
  prioridad: z.enum(schema.prioridad.enumValues).default("normal"),
  animalId: uuidOpcional.describe("Vacío = costo general de la fundación."),
  campanaId: uuidOpcional,
  fecha: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Mensual: desde cuándo. Única: fecha límite."),
  hasta: z.preprocess(vacioANull, fecha.nullable().optional()).describe("Mensual: hasta cuándo (vacío = sigue)."),
  notas: textoOpcional,
});

export async function crearCostoPrevisto(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar", "animales:editar");
  const { monto, ...d } = validar(NuevoCostoPrevisto, datos);
  return db().transaction(async (tx) => {
    const [fila] = await tx
      .insert(cp)
      .values({ ...d, montoCentavos: aCentavos(monto), animalId: d.animalId ?? null, campanaId: d.campanaId ?? null, fecha: d.fecha ?? null, hasta: d.hasta ?? null, notas: d.notas ?? null, registradoPor: actor.id })
      .returning();
    await auditar(tx, actor.id, "insert", "costos_previstos", fila.id, null, fila);
    return fila;
  });
}

export const CambioCostoPrevisto = z.object({
  id: z.uuid(),
  estado: z.enum(["cubierto", "cancelado"]).describe("Los mensuales se cierran con fecha de fin de hoy."),
});

export async function cerrarCostoPrevisto(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar", "animales:editar");
  const d = validar(CambioCostoPrevisto, datos);
  return db().transaction(async (tx) => {
    const [antes] = await tx.select().from(cp).where(eq(cp.id, d.id));
    if (!antes) throw new ErrorDominio("Costo previsto no encontrado.");
    if (antes.estado !== "pendiente") throw new ErrorDominio("Ese costo ya estaba cerrado.");
    const [despues] = await tx
      .update(cp)
      .set({ estado: d.estado, hasta: antes.recurrencia === "mensual" ? hoyQuito() : antes.hasta, updatedAt: new Date() })
      .where(eq(cp.id, d.id))
      .returning();
    await auditar(tx, actor.id, "cerrar", "costos_previstos", d.id, antes, despues);
    return despues;
  });
}

export async function costosPrevistos(actor: Actor, filtro: { animalId?: string; soloPendientes?: boolean } = {}) {
  exigir(actor, "dinero:ver", "animales:ver");
  const c: SQL[] = [];
  if (filtro.animalId) c.push(eq(cp.animalId, filtro.animalId));
  if (filtro.soloPendientes ?? true) c.push(eq(cp.estado, "pendiente"));
  return db()
    .select({ c: cp, animal: schema.animales.nombre })
    .from(cp)
    .leftJoin(schema.animales, eq(cp.animalId, schema.animales.id))
    .where(c.length ? and(...c) : undefined)
    .orderBy(sql`array_position(array['urgente','alta','normal','baja'], ${cp.prioridad}::text)`, desc(cp.montoCentavos))
    .then((rs) => rs.map((r) => ({ ...r.c, animal: r.animal })));
}

// ─── Metas ──────────────────────────────────────────────────────────────────

export const UNIDAD_META: Record<string, "centavos" | "animales" | "adopciones" | "pct" | "meses"> = {
  animales_a_cargo: "animales",
  adopciones: "adopciones",
  ingreso_recurrente: "centavos",
  recaudacion: "centavos",
  cobertura_mensual: "pct",
  reserva_meses: "meses",
};

export const NuevaMeta = z
  .object({
    titulo: z.string().trim().min(1, "Ponle un título."),
    metrica: z.enum(schema.metricaMeta.enumValues),
    objetivo: z.coerce.number().positive("El objetivo debe ser mayor que cero."),
    desde: fecha,
    hasta: fecha,
    notas: textoOpcional,
  })
  .describe("objetivo en la unidad natural: dólares para ingreso_recurrente y recaudacion; animales; adopciones; % para cobertura_mensual; meses para reserva_meses.")
  .refine((m) => m.hasta >= m.desde, { message: "La fecha final es anterior a la inicial.", path: ["hasta"] });

export async function crearMeta(actor: Actor, datos: unknown) {
  exigir(actor, "dinero:editar");
  const d = validar(NuevaMeta, datos);
  const objetivo = UNIDAD_META[d.metrica] === "centavos" ? Math.round(d.objetivo * 100) : Math.round(d.objetivo);
  return db().transaction(async (tx) => {
    const [fila] = await tx
      .insert(schema.metas)
      .values({ ...d, objetivo, notas: d.notas ?? null, registradoPor: actor.id })
      .returning();
    await auditar(tx, actor.id, "insert", "metas", fila.id, null, fila);
    return fila;
  });
}

export async function archivarMeta(actor: Actor, id: string) {
  exigir(actor, "dinero:editar");
  await db().transaction(async (tx) => {
    const [antes] = await tx.update(schema.metas).set({ activa: false, updatedAt: new Date() }).where(eq(schema.metas.id, id)).returning();
    if (!antes) throw new ErrorDominio("Meta no encontrada.");
    await auditar(tx, actor.id, "archivar", "metas", id, { activa: true }, { activa: false });
  });
}

/** Metas activas con su valor actual y avance. */
export async function progresoMetas(actor: Actor, resumen?: Resumen) {
  exigir(actor, "dinero:ver");
  const metas = await db().select().from(schema.metas).where(eq(schema.metas.activa, true)).orderBy(schema.metas.hasta);
  if (!metas.length) return [];
  const r = resumen ?? (await resumenFinanciero(actor));
  return Promise.all(
    metas.map(async (m) => {
      let actual: number;
      switch (m.metrica) {
        case "animales_a_cargo":
          actual = r.animalesACargo;
          break;
        case "ingreso_recurrente":
          actual = r.ingresoRecurrente;
          break;
        case "cobertura_mensual":
          actual = r.coberturaRecurrentePct ?? 0;
          break;
        case "reserva_meses":
          actual = Math.max(0, r.reservaMeses ?? 0);
          break;
        case "adopciones": {
          const s = schema.solicitudesAdopcion;
          const [x] = await db()
            .select({ n: sql<number>`count(*)::int` })
            .from(s)
            .where(and(eq(s.estado, "concretada"), sql`${s.concretadaAt} >= ${m.desde}::date`, sql`${s.concretadaAt} < (${m.hasta}::date + 1)`));
          actual = x.n;
          break;
        }
        case "recaudacion": {
          const [x] = await db()
            .select({ v: suma(p.montoCentavos) })
            .from(p)
            .where(and(eq(p.estado, "aprobado"), sql`${fechaPago} >= ${m.desde}::date`, sql`${fechaPago} < (${m.hasta}::date + 1)`));
          actual = x.v;
          break;
        }
      }
      const inicio = new Date(`${m.desde}T00:00:00-05:00`).getTime();
      const fin = new Date(`${m.hasta}T23:59:59-05:00`).getTime();
      const tiempoPct = Math.min(100, Math.max(0, Math.round(((Date.now() - inicio) / (fin - inicio)) * 100)));
      const avancePct = Math.max(0, Math.round((actual / m.objetivo) * 100));
      return { ...m, unidad: UNIDAD_META[m.metrica], actual, avancePct, tiempoPct, enCamino: avancePct >= tiempoPct };
    }),
  );
}
