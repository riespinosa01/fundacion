import "server-only";
import { z } from "zod";
import { schema } from "../db";
import type { Permiso } from "../permisos";
import { seguimientosPorVencer } from "../adopciones";
import { ADOPCION_ABIERTA, EVENTOS_CON_REFUERZO, EVENTOS_MANUALES, SEGUIMIENTOS_DIAS, SIGUIENTES_ADOPCION } from "../formato";
import { type Actor, exigir, hoyQuito } from "../dominio/base";
import * as adopciones from "../dominio/adopciones";
import * as animales from "../dominio/animales";
import * as contenido from "../dominio/contenido";
import * as finanzas from "../dominio/finanzas";
import * as personas from "../dominio/personas";
import * as rifas from "../dominio/rifas";
import * as salud from "../dominio/salud";
import { origenPanel } from "../origen";

/**
 * Catálogo de herramientas MCP. Cada una llama a la capa de dominio (las mismas
 * reglas, permisos y auditoría que el panel). Un agente solo ve las
 * herramientas que sus roles le permiten.
 *
 * Convenciones para agentes:
 * - Ids: UUID. Fechas: AAAA-MM-DD (zona America/Guayaquil).
 * - Dinero en respuestas: centavos enteros (`...Centavos`). Al escribir: `monto` en dólares.
 * - Empieza por `contexto_fundacion` para conocer estados, transiciones y definiciones.
 */
export type Herramienta = {
  nombre: string;
  titulo: string;
  descripcion: string;
  /** Basta con uno. */
  permisos: Permiso[];
  lectura: boolean;
  entrada?: z.ZodType;
  ejecutar: (actor: Actor, args: Record<string, unknown>) => Promise<unknown>;
};

const PorId = z.object({ id: z.uuid() });
const Vacio = z.object({});

export const HERRAMIENTAS: Herramienta[] = [
  // ─── Contexto ───
  {
    nombre: "contexto_fundacion",
    titulo: "Contexto de la fundación",
    descripcion:
      "Quién eres (permisos), la fecha de hoy, los estados válidos y sus transiciones, las categorías y las definiciones financieras. Llámala primero.",
    permisos: [],
    lectura: true,
    entrada: Vacio,
    ejecutar: async (actor) => ({
      quienSoy: { id: actor.id, nombre: actor.nombre, tipo: actor.tipo, permisos: [...actor.permisos] },
      hoy: hoyQuito(),
      zonaHoraria: "America/Guayaquil",
      moneda: "USD. Respuestas en centavos enteros (campos ...Centavos); al escribir, `monto` en dólares.",
      animales: {
        estados: schema.estadoAnimal.enumValues,
        aCargoDeLaFundacion: finanzas.ESTADOS_A_CARGO,
        eventosManuales: EVENTOS_MANUALES,
        eventosConRefuerzo: EVENTOS_CON_REFUERZO,
      },
      adopciones: {
        estados: schema.estadoAdopcion.enumValues,
        abiertas: ADOPCION_ABIERTA,
        transiciones: SIGUIENTES_ADOPCION,
        efectos: {
          aprobada: "El animal queda reservado.",
          concretada: "El animal queda adoptado, se cierra su estancia, se cancelan sus costos mensuales y la persona queda como adoptante.",
          rechazada: "Si estaba aprobada y no hay otra aprobada, el animal vuelve a en_adopcion. Pide motivo.",
          devuelta: "El animal vuelve a rescatado (a cargo de la fundación). Pide motivo.",
        },
        seguimientosDiasDespuesDeLaEntrega: SEGUIMIENTOS_DIAS,
      },
      finanzas: {
        categoriasGasto: schema.categoriaGasto.enumValues,
        prioridades: schema.prioridad.enumValues,
        recurrencias: schema.recurrenciaCosto.enumValues,
        metricasMeta: finanzas.UNIDAD_META,
        definiciones: {
          caja: "ingresos aprobados − gastos pagados por la fundación − reembolsos hechos",
          porReembolsar: "gastos pagados de su bolsillo por alguien y aún no devueltos",
          disponible: "caja − por reembolsar",
          costoComprometidoMensual: "suma de costos previstos mensuales vigentes",
          gastoRealMensual: "promedio mensual de gastos de los últimos 3 meses",
          costoMensual: "el mayor entre comprometido y real (para no subestimar)",
          ingresoRecurrente: "padrinazgos activos por mes",
          ingresoPuntualMensual: "promedio mensual de donaciones no recurrentes de los últimos 3 meses",
          equilibrioEstructural: "ingreso recurrente − costo mensual",
          resultadoMensual: "(recurrente + puntual) − costo mensual",
          reservaMeses: "disponible / costo mensual",
          capacidadAnimalesAdicionales: "resultado mensual / costo mensual promedio por animal",
          ordenPrioridad: "primero el costo pendiente de mayor prioridad (urgente > alta > normal > baja), luego lo que más falta cubrir",
        },
      },
      rolesPersona: schema.rolPersona.enumValues,
    }),
  },

  // ─── Animales ───
  {
    nombre: "buscar_animales",
    titulo: "Buscar animales",
    descripcion: "Lista animales por texto, estados, especie o si están publicados en la web.",
    permisos: ["animales:ver"],
    lectura: true,
    entrada: animales.FiltroAnimales,
    ejecutar: (a, x) => animales.buscarAnimales(a, x),
  },
  {
    nombre: "ficha_animal",
    titulo: "Ficha de un animal",
    descripcion: "Todo de un animal: datos, ubicación, historial, solicitudes y (con dinero:ver) costos, recibido y déficit.",
    permisos: ["animales:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => animales.fichaAnimal(a, String(x.id)),
  },
  {
    nombre: "cambiar_estado_animal",
    titulo: "Cambiar el estado de un animal",
    descripcion: "Para adopciones usa cambiar_estado_solicitud (concretada): cierra estancia y arranca seguimientos.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: animales.CambioEstadoAnimal,
    ejecutar: (a, x) => animales.cambiarEstadoAnimal(a, x),
  },
  {
    nombre: "registrar_evento_animal",
    titulo: "Registrar un evento",
    descripcion: "Vacuna, desparasitación, esterilización (marca esterilizado), atención veterinaria o actualización.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: animales.NuevoEvento,
    ejecutar: (a, x) => animales.registrarEvento(a, x),
  },
  {
    nombre: "mover_animal",
    titulo: "Mover a otro hogar o lugar",
    descripcion: "Cierra la estancia actual y abre una nueva en un hogar temporal (persona) o un lugar (clínica…).",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: animales.Mover,
    ejecutar: (a, x) => animales.moverAnimal(a, x),
  },

  // ─── Ficha médica ───
  {
    nombre: "ficha_medica",
    titulo: "Ficha médica de un animal",
    descripcion:
      "Datos clínicos (alergias, condiciones, cuidado al manipularlo), tratamientos activos y anteriores, pesos, vacunas, desparasitaciones y consultas. Interna: no se publica.",
    permisos: ["animales:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => salud.fichaMedica(a, String(x.id)),
  },
  {
    nombre: "refuerzos_pendientes",
    titulo: "Refuerzos por vencer",
    descripcion: "Vacunas y desparasitaciones de animales a cargo cuyo refuerzo vence en los próximos días o ya venció.",
    permisos: ["animales:ver"],
    lectura: true,
    entrada: salud.FiltroRefuerzos,
    ejecutar: (a, x) => salud.refuerzosPendientes(a, x),
  },
  {
    nombre: "actualizar_datos_clinicos",
    titulo: "Actualizar datos clínicos",
    descripcion: "Reemplaza los datos clínicos del animal: manda todos los campos, los que falten quedan vacíos.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: salud.DatosClinicos,
    ejecutar: (a, x) => salud.actualizarDatosClinicos(a, x),
  },
  {
    nombre: "registrar_tratamiento",
    titulo: "Registrar un tratamiento",
    descripcion: "Medicamento con dosis, frecuencia y fechas. Sin `hasta` queda activo hasta terminarlo.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: salud.NuevoTratamiento,
    ejecutar: (a, x) => salud.registrarTratamiento(a, x),
  },
  {
    nombre: "terminar_tratamiento",
    titulo: "Terminar un tratamiento",
    descripcion: "Lo da por terminado desde ya; `hasta` es el último día de tratamiento (por defecto, hoy).",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: salud.FinTratamiento,
    ejecutar: (a, x) => salud.terminarTratamiento(a, x),
  },
  {
    nombre: "registrar_peso",
    titulo: "Registrar el peso",
    descripcion: "Peso en kilos en una fecha.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: salud.NuevoPeso,
    ejecutar: (a, x) => salud.registrarPeso(a, x),
  },
  {
    nombre: "crear_enlace_ficha_medica",
    titulo: "Enlace a la ficha médica",
    descripcion:
      "Crea un enlace de solo lectura, sin cuenta, para mandarlo a un veterinario o un hogar. Vence en `dias`. La URL se devuelve una sola vez: no se puede recuperar después.",
    permisos: ["animales:editar"],
    lectura: false,
    entrada: salud.NuevoEnlace,
    ejecutar: async (a, x) => salud.crearEnlaceFicha(a, x, await origenPanel()),
  },

  // ─── Personas ───
  {
    nombre: "buscar_personas",
    titulo: "Buscar personas",
    descripcion: "Por nombre, sector o rol. WhatsApp y correo solo aparecen con permiso de contacto.",
    permisos: ["personas:ver"],
    lectura: true,
    entrada: personas.FiltroPersonas,
    ejecutar: (a, x) => personas.buscarPersonas(a, x),
  },
  {
    nombre: "ficha_persona",
    titulo: "Ficha de una persona",
    descripcion: "Datos, roles y (con permiso) contacto.",
    permisos: ["personas:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => personas.fichaPersona(a, String(x.id)),
  },
  {
    nombre: "crear_persona",
    titulo: "Crear una persona",
    descripcion:
      "Ficha nueva en Personas (donante, hogar temporal, voluntaria, proveedor…). Antes usa buscar_personas para no duplicar: si el WhatsApp o el correo ya existen, no la crea. No da acceso al panel. Para una solicitud de adopción usa crear_solicitud_adopcion, que ya crea a la persona.",
    permisos: ["personas:crear_mcp"],
    lectura: false,
    entrada: personas.NuevaPersona,
    ejecutar: (a, x) => personas.crearPersona(a, x),
  },

  // ─── Adopciones ───
  {
    nombre: "listar_solicitudes",
    titulo: "Listar solicitudes de adopción",
    descripcion: "Abiertas por defecto; filtra por estado, animal, persona o responsable.",
    permisos: ["adopciones:ver"],
    lectura: true,
    entrada: adopciones.FiltroSolicitudes,
    ejecutar: (a, x) => adopciones.listarSolicitudes(a, x),
  },
  {
    nombre: "ficha_solicitud",
    titulo: "Ficha de una solicitud",
    descripcion: "Respuestas del formulario, notas, estado y a qué estados puede pasar.",
    permisos: ["adopciones:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => adopciones.fichaSolicitud(a, String(x.id)),
  },
  {
    nombre: "crear_solicitud_adopcion",
    titulo: "Registrar una solicitud de adopción",
    descripcion: "Con una persona existente (personaId) o alguien nuevo (nombre y WhatsApp). Indica el origen (whatsapp, instagram…).",
    permisos: ["adopciones:editar"],
    lectura: false,
    entrada: adopciones.NuevaSolicitud,
    ejecutar: (a, x) => adopciones.crearSolicitud(a, x),
  },
  {
    nombre: "cambiar_estado_solicitud",
    titulo: "Avanzar una solicitud",
    descripcion: "Respeta las transiciones de contexto_fundacion y aplica sus efectos sobre el animal. Devuelve qué falta hacer.",
    permisos: ["adopciones:editar"],
    lectura: false,
    entrada: adopciones.CambioEstadoSolicitud,
    ejecutar: async (a, x) => ({ mensaje: await adopciones.cambiarEstadoSolicitud(a, x) }),
  },
  {
    nombre: "actualizar_solicitud",
    titulo: "Responsable y notas de una solicitud",
    descripcion: "Asigna a alguien del equipo y reemplaza las notas internas.",
    permisos: ["adopciones:editar"],
    lectura: false,
    entrada: adopciones.ActualizarSolicitud,
    ejecutar: (a, x) => adopciones.actualizarSolicitud(a, x),
  },
  {
    nombre: "seguimientos_pendientes",
    titulo: "Seguimientos de adopción por hacer",
    descripcion: "Adopciones con un seguimiento vencido o que vence en los próximos `dias` días.",
    permisos: ["adopciones:ver"],
    lectura: true,
    entrada: z.object({ dias: z.number().int().min(0).max(90).default(7) }),
    ejecutar: async (a, x) => {
      exigir(a, "adopciones:ver");
      return seguimientosPorVencer(Number(x.dias ?? 7));
    },
  },
  {
    nombre: "registrar_seguimiento",
    titulo: "Registrar un seguimiento de adopción",
    descripcion: "Cómo está el animal después de la entrega. Cubre el siguiente plazo pendiente.",
    permisos: ["adopciones:editar"],
    lectura: false,
    entrada: adopciones.NuevoSeguimiento,
    ejecutar: async (a, x) => (await adopciones.registrarSeguimiento(a, x)).evento,
  },

  // ─── Contenido ───
  {
    nombre: "contexto_contenido",
    titulo: "Lo que funciona en los videos",
    descripcion:
      "Preferencias de quien graba, videos que le funcionaron y qué pasó con los últimos guiones (lo sugerido, lo que dijo de verdad, resultados o por qué lo descartó). Léelo SIEMPRE antes de escribir o corregir un guion.",
    permisos: ["contenido:ver"],
    lectura: true,
    entrada: Vacio,
    ejecutar: (a) => contenido.contextoContenido(a),
  },
  {
    nombre: "pendientes_guiones",
    titulo: "Trabajo pendiente de guiones",
    descripcion: "Animales sin guion, guiones por grabar, respuestas por incorporar, publicados hace 7 días sin resultados y cupos disponibles.",
    permisos: ["contenido:ver"],
    lectura: true,
    entrada: Vacio,
    ejecutar: (a) => contenido.pendientesGuiones(a),
  },
  {
    nombre: "listar_guiones",
    titulo: "Listar guiones",
    descripcion: "Por estado (sugerido, grabado, publicado, descartado) o animal.",
    permisos: ["contenido:ver"],
    lectura: true,
    entrada: contenido.FiltroGuiones,
    ejecutar: (a, x) => contenido.listarGuiones(a, x),
  },
  {
    nombre: "ficha_guion",
    titulo: "Un guion completo",
    descripcion: "Todo el guion, con las preguntas y las respuestas de quien graba.",
    permisos: ["contenido:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => contenido.fichaGuion(a, String(x.id)),
  },
  {
    nombre: "crear_guion",
    titulo: "Sugerir un guion",
    descripcion:
      "Deja un guion como sugerido en el panel y devuelve su url para avisar a quien graba. Uno por grabar por animal y máximo 5 en total. Una persona decide si se graba, se publica o se descarta.",
    permisos: ["contenido:editar"],
    lectura: false,
    entrada: contenido.NuevoGuion,
    ejecutar: async (a, x) => contenido.crearGuion(a, x, await origenPanel()),
  },
  {
    nombre: "actualizar_guion",
    titulo: "Corregir un guion sugerido",
    descripcion: "Reemplaza TODO el contenido (lee antes ficha_guion) y da por incorporadas las respuestas. Solo mientras siga sugerido.",
    permisos: ["contenido:editar"],
    lectura: false,
    entrada: contenido.CambioGuion,
    ejecutar: (a, x) => contenido.actualizarGuion(a, x),
  },
  {
    nombre: "registrar_aprendizaje",
    titulo: "Guardar lo que funciona",
    descripcion:
      "Un video que funcionó (referencia) o una regla de estilo (preferencia) que dijo quien graba. No guardes suposiciones tuyas. Revisa contexto_contenido para no repetir.",
    permisos: ["contenido:editar"],
    lectura: false,
    entrada: contenido.NuevoAprendizaje,
    ejecutar: (a, x) => contenido.registrarAprendizaje(a, x),
  },

  // ─── Finanzas ───
  {
    nombre: "resumen_financiero",
    titulo: "Resumen financiero",
    descripcion: "Caja, disponible, costo mensual, ingreso recurrente, equilibrio, reserva en meses y capacidad para más animales.",
    permisos: ["dinero:ver"],
    lectura: true,
    entrada: Vacio,
    ejecutar: (a) => finanzas.resumenFinanciero(a),
  },
  {
    nombre: "prioridad_animales",
    titulo: "Animales por prioridad de financiamiento",
    descripcion: "Por animal a cargo: costo mensual, padrinazgo, déficit, costos únicos pendientes, gastado y recibido. Ordenado por prioridad.",
    permisos: ["dinero:ver"],
    lectura: true,
    entrada: z.object({ incluirCerrados: z.boolean().default(false) }),
    ejecutar: (a, x) => finanzas.prioridadAnimales(a, { incluirCerrados: Boolean(x.incluirCerrados) }),
  },
  {
    nombre: "movimientos",
    titulo: "Libro de movimientos",
    descripcion: "Ingresos, gastos y reembolsos con fecha, monto firmado, animal, persona y quién lo registró.",
    permisos: ["dinero:ver"],
    lectura: true,
    entrada: finanzas.FiltroMovimientos,
    ejecutar: (a, x) => finanzas.movimientos(a, x),
  },
  {
    nombre: "costos_previstos",
    titulo: "Costos previstos",
    descripcion: "Lo que se sabe que va a costar (mensual o único), por prioridad. Filtra por animal.",
    permisos: ["dinero:ver", "animales:ver"],
    lectura: true,
    entrada: z.object({ animalId: z.uuid().optional(), soloPendientes: z.boolean().default(true) }),
    ejecutar: (a, x) => finanzas.costosPrevistos(a, x as { animalId?: string; soloPendientes?: boolean }),
  },
  {
    nombre: "metas",
    titulo: "Metas y avance",
    descripcion: "Metas activas con valor actual, % de avance y si van en camino según el tiempo transcurrido.",
    permisos: ["dinero:ver"],
    lectura: true,
    entrada: Vacio,
    ejecutar: (a) => finanzas.progresoMetas(a),
  },
  {
    nombre: "registrar_gasto",
    titulo: "Registrar un gasto",
    descripcion: "Con categoría, monto en dólares y fecha. Asócialo a un animal o a un costo previsto (lo marca cubierto si es único). Si lo pagó alguien de su bolsillo, pagadoPorId deja el reembolso pendiente.",
    permisos: ["dinero:editar"],
    lectura: false,
    entrada: finanzas.NuevoGasto,
    ejecutar: (a, x) => finanzas.registrarGasto(a, x),
  },
  {
    nombre: "registrar_ingreso",
    titulo: "Registrar un ingreso",
    descripcion: "Transferencia o efectivo (los pagos de la web llegan solos). animalId = donación dirigida a ese animal.",
    permisos: ["dinero:editar"],
    lectura: false,
    entrada: finanzas.NuevoIngreso,
    ejecutar: (a, x) => finanzas.registrarIngreso(a, x),
  },
  {
    nombre: "crear_costo_previsto",
    titulo: "Prever un costo",
    descripcion: "Mensual (comida, arena, medicación) o único (cirugía, esterilización). Sin animal = costo general.",
    permisos: ["dinero:editar", "animales:editar"],
    lectura: false,
    entrada: finanzas.NuevoCostoPrevisto,
    ejecutar: (a, x) => finanzas.crearCostoPrevisto(a, x),
  },
  {
    nombre: "cerrar_costo_previsto",
    titulo: "Cerrar un costo previsto",
    descripcion: "cubierto (ya se pagó o alguien lo donó) o cancelado (ya no hace falta).",
    permisos: ["dinero:editar", "animales:editar"],
    lectura: false,
    entrada: finanzas.CambioCostoPrevisto,
    ejecutar: (a, x) => finanzas.cerrarCostoPrevisto(a, x),
  },
  {
    nombre: "crear_meta",
    titulo: "Crear una meta",
    descripcion: "Objetivo en su unidad natural (dólares, animales, adopciones, %, meses) entre dos fechas.",
    permisos: ["dinero:editar"],
    lectura: false,
    entrada: finanzas.NuevaMeta,
    ejecutar: (a, x) => finanzas.crearMeta(a, x),
  },

  // ─── Rifas ───
  {
    nombre: "listar_rifas",
    titulo: "Rifas y su avance",
    descripcion: "Premios (con su número ganador si ya se sorteó), precio, números vendidos y apartados, recaudado, por cobrar y fecha del sorteo.",
    permisos: ["rifas:ver"],
    lectura: true,
    entrada: Vacio,
    ejecutar: (a) => rifas.listarRifas(a),
  },
  {
    nombre: "ficha_rifa",
    titulo: "Ficha de una rifa",
    descripcion: "Sus ventas (con contacto si hay permiso) y los números tomados. Un número que no aparece en `tomados` está libre.",
    permisos: ["rifas:ver"],
    lectura: true,
    entrada: PorId,
    ejecutar: (a, x) => rifas.fichaRifa(a, String(x.id)),
  },
  {
    nombre: "apartar_numeros_rifa",
    titulo: "Apartar números de una rifa",
    descripcion:
      "Guarda números para alguien: los que pidió (`numeros`) o una `cantidad` al azar o siguientes. Quedan sin pagar: el pago lo confirma una persona en el panel. Si alguno está tomado, no guarda ninguno.",
    permisos: ["rifas:editar"],
    lectura: false,
    entrada: rifas.NuevaVenta.omit({ pagada: true, metodo: true }),
    ejecutar: (a, x) => rifas.registrarVenta(a, { ...x, pagada: false }),
  },
];

export const herramientasPara = (actor: Actor) =>
  HERRAMIENTAS.filter((h) => !h.permisos.length || h.permisos.some((p) => actor.permisos.has(p)));
