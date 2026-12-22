/**
 * Esquema de datos de la fundación (borrador v0).
 *
 * Tres ejes: animales (con historial), personas (una sola tabla con roles)
 * y dinero (campañas, pagos, gastos). Publicaciones y WhatsApp cuelgan de ahí.
 * Ver docs/modelo-de-datos.md para las decisiones de diseño.
 *
 * Convenciones:
 * - IDs UUID; slugs para lo que se publica en la web.
 * - Dinero en centavos de USD (integer).
 * - created_at / updated_at en todas las tablas.
 */
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  date,
  timestamp,
  jsonb,
  numeric,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};
/**
 * Archivado = "borrado" para el equipo, pero con dinero, adopciones o autoría
 * que hay que conservar: sale de listas, formularios y la web.
 * Ver apps/panel/src/lib/dominio/borrado.ts.
 */
const archivado = { archivadoAt: timestamp("archivado_at", { withTimezone: true }) };

// ─── Enums ──────────────────────────────────────────────────────────────────

export const especie = pgEnum("especie", ["perro", "gato", "otro"]);
export const sexo = pgEnum("sexo", ["macho", "hembra", "desconocido"]);
export const tamano = pgEnum("tamano", ["pequeno", "mediano", "grande"]);
export const estadoAnimal = pgEnum("estado_animal", [
  "rescatado",
  "en_tratamiento",
  "en_hogar_temporal",
  "en_adopcion",
  "reservado",
  "adoptado",
  "fallecido",
]);
export const tipoEventoAnimal = pgEnum("tipo_evento_animal", [
  "rescate",
  "atencion_veterinaria",
  "vacuna",
  "desparasitacion",
  "esterilizacion",
  "cambio_estado",
  "cambio_hogar",
  "actualizacion",
  "adopcion",
  "seguimiento_adopcion",
  "devolucion",
  "fallecimiento",
]);
export const rolPersona = pgEnum("rol_persona", [
  "donante",
  "hogar_temporal",
  "voluntaria",
  "adoptante",
  "transportista",
  "veterinario",
  "proveedor",
  "aliado_difusion", // influencer, fundación aliada, medio, marca que repostea
]);
export const tipoPersona = pgEnum("tipo_persona", ["persona", "organizacion"]);
export const tipoAliado = pgEnum("tipo_aliado", [
  "influencer",
  "fundacion",
  "medio",
  "marca",
  "veterinaria",
  "otro",
]);
export const direccionApoyo = pgEnum("direccion_apoyo", [
  "pedimos", // la fundación pide que reposteen o ayuden
  "nos_piden", // otra fundación o persona nos pide ayuda
]);
export const estadoApoyo = pgEnum("estado_apoyo", [
  "borrador",
  "enviada",
  "aceptada",
  "cumplida", // publicó, ayudó
  "rechazada",
  "sin_respuesta",
]);
export const estadoRol = pgEnum("estado_rol", ["activo", "en_pausa", "baja"]);
export const estadoPedidoHogar = pgEnum("estado_pedido_hogar", [
  "abierto",
  "asignado",
  "cancelado",
]);
export const respuestaPedido = pgEnum("respuesta_pedido", ["si", "no", "tal_vez", "sin_respuesta"]);
export const estadoTraslado = pgEnum("estado_traslado", [
  "pendiente",
  "confirmado",
  "realizado",
  "cancelado",
]);
export const estadoAdopcion = pgEnum("estado_adopcion", [
  "recibida",
  "en_revision",
  "entrevista",
  "visita",
  "aprobada",
  "rechazada",
  "concretada",
  "devuelta",
]);
export const tipoCampana = pgEnum("tipo_campana", [
  "animal",
  "emergencia",
  "general",
  "rifa",
  "padrinazgo",
]);
export const estadoCampana = pgEnum("estado_campana", ["borrador", "activa", "cerrada"]);
export const estadoBoleto = pgEnum("estado_boleto", ["reservado", "pagado", "anulado"]);
/** apartada: números guardados, falta el pago. anulada: los números volvieron a estar libres. */
export const estadoVentaRifa = pgEnum("estado_venta_rifa", ["apartada", "pagada", "anulada"]);
export const canalVentaRifa = pgEnum("canal_venta_rifa", ["whatsapp", "instagram", "en_persona", "otro"]);
export const metodoPago = pgEnum("metodo_pago", [
  "payphone_tarjeta",
  "payphone_saldo",
  "transferencia",
  "efectivo",
  "intermediario_eeuu", // patrocinador fiscal 501(c)(3) o plataforma (fase 5)
  "otro",
]);
export const estadoPago = pgEnum("estado_pago", [
  "pendiente",
  "aprobado",
  "rechazado",
  "reembolsado",
  "anulado",
]);
export const estadoSuscripcion = pgEnum("estado_suscripcion", [
  "pendiente", // compromiso recibido desde la web; falta el primer pago o la tarjeta
  "activa",
  "en_pausa",
  "fallida",
  "cancelada",
]);
export const categoriaGasto = pgEnum("categoria_gasto", [
  "veterinaria",
  "medicinas",
  "esterilizacion",
  "alimento",
  "arena_e_higiene",
  "accesorios", // platos, camas, correas, transportadoras
  "transporte",
  "operacion", // plataformas, banco, servicios, papelería
  "comisiones", // pasarela de pago y bancos
  "difusion", // publicidad, impresión, eventos
  "personal", // honorarios o pagos a personas que trabajan para la fundación
  "otros",
]);
/** Si un costo previsto se paga una vez o cada mes. */
export const recurrenciaCosto = pgEnum("recurrencia_costo", ["unica", "mensual"]);
export const prioridad = pgEnum("prioridad", ["urgente", "alta", "normal", "baja"]);
export const estadoCostoPrevisto = pgEnum("estado_costo_previsto", ["pendiente", "cubierto", "cancelado"]);
/**
 * Qué mide una meta. Unidad de `metas.objetivo` según la métrica:
 * centavos (ingreso_recurrente, recaudacion), animales (animales_a_cargo),
 * adopciones (adopciones), porcentaje entero (cobertura_mensual) o meses (reserva_meses).
 */
export const metricaMeta = pgEnum("metrica_meta", [
  "animales_a_cargo",
  "adopciones",
  "ingreso_recurrente",
  "recaudacion",
  "cobertura_mensual",
  "reserva_meses",
]);
export const estadoReembolso = pgEnum("estado_reembolso", [
  "no_aplica", // lo pagó la fundación directamente
  "pendiente", // lo pagó una persona y hay que devolvérselo
  "aprobado",
  "reembolsado",
  "rechazado",
]);
export const redSocial = pgEnum("red_social", ["instagram", "facebook"]);
export const formatoPublicacion = pgEnum("formato_publicacion", [
  "imagen",
  "carrusel",
  "reel",
  "historia",
]);
export const estadoPublicacion = pgEnum("estado_publicacion", [
  "borrador",
  "aprobada",
  "programada",
  "publicada",
  "fallida",
]);
/** Qué busca un guion de video. Uno solo por guion. */
export const objetivoGuion = pgEnum("objetivo_guion", ["presentar", "hogar_temporal", "adopcion", "recaudar", "celebrar"]);
/** sugerido: lo dejó un bot (o una persona) y espera a que alguien lo grabe. */
export const estadoGuion = pgEnum("estado_guion", ["sugerido", "grabado", "publicado", "descartado"]);
/** referencia: un video que funcionó. preferencia: una regla de estilo de quien graba. */
export const tipoAprendizaje = pgEnum("tipo_aprendizaje", ["referencia", "preferencia"]);
export const direccionMensaje = pgEnum("direccion_mensaje", ["entrante", "saliente"]);
export const estadoConversacion = pgEnum("estado_conversacion", ["abierta", "pendiente", "cerrada"]);
/** Roles del panel interno. Un usuario puede tener varios. */
/** humano: entra al panel con su correo. agente: un agente de IA que entra por MCP con una clave. */
export const tipoUsuario = pgEnum("tipo_usuario", ["humano", "agente"]);
export const rolUsuario = pgEnum("rol_usuario", [
  "admin", // todo, incluidos usuarios y auditoría
  "coordinacion", // animales, personas, hogares, adopciones
  "finanzas", // pagos, gastos, reembolsos, campañas
  "contenido", // publicaciones y fichas públicas
  "voluntariado", // solo lectura de animales
]);

// ─── Sistema ────────────────────────────────────────────────────────────────

/** Datos de la organización. Una sola fila; placeholders hasta tener personería. */
export const fundacion = pgTable("fundacion", {
  id: id(),
  nombre: text("nombre").notNull().default("Fundación (nombre pendiente)"),
  ruc: text("ruc"),
  ciudad: text("ciudad").notNull().default("Quito"),
  direccion: text("direccion"),
  email: text("email"),
  whatsapp: text("whatsapp"),
  redes: jsonb("redes").$type<Record<string, string>>().default({}),
  cuentasBancarias: jsonb("cuentas_bancarias").$type<
    { banco: string; tipo: string; numero: string; titular: string }[]
  >().default([]),
  ...timestamps,
}).enableRLS();

/**
 * Personas con acceso al panel. Un administrador las da de alta por correo; el
 * primer ingreso con Supabase Auth liga `auth_user_id`. Los permisos salen de
 * `roles` (ver apps/panel/src/lib/permisos.ts).
 */
export const usuarios = pgTable("usuarios", {
  id: id(),
  /** auth.users.id; null hasta el primer ingreso. */
  authUserId: uuid("auth_user_id").unique(),
  personaId: uuid("persona_id").references(() => personas.id),
  /** Siempre en minúsculas. */
  email: text("email").notNull().unique(),
  nombre: text("nombre").notNull(),
  tipo: tipoUsuario("tipo").notNull().default("humano"),
  roles: rolUsuario("roles").array().notNull().default([]),
  /** false = sin acceso, sin borrar su historial en auditoría. */
  activo: boolean("activo").notNull().default(true),
  ultimoAccesoAt: timestamp("ultimo_acceso_at", { withTimezone: true }),
  /** Solo agentes: a las personas con acceso se las desactiva. */
  ...archivado,
  ...timestamps,
}).enableRLS();

/**
 * Claves de API para agentes (MCP). Se guarda solo el SHA-256; la clave se
 * muestra una vez al crearla. El agente actúa con los roles de su usuario.
 */
export const clavesApi = pgTable(
  "claves_api",
  {
    id: id(),
    usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id),
    nombre: text("nombre").notNull(),
    /** Primeros caracteres, para reconocerla en la lista. */
    prefijo: text("prefijo").notNull(),
    hashSha256: text("hash_sha256").notNull(),
    ultimoUsoAt: timestamp("ultimo_uso_at", { withTimezone: true }),
    revocadaAt: timestamp("revocada_at", { withTimezone: true }),
    creadaPor: uuid("creada_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [uniqueIndex("claves_api_hash_uq").on(t.hashSha256)],
).enableRLS();

export const auditoria = pgTable("auditoria", {
  id: id(),
  usuarioId: uuid("usuario_id").references(() => usuarios.id),
  accion: text("accion").notNull(), // insert | update | delete | ...
  tabla: text("tabla").notNull(),
  filaId: uuid("fila_id"),
  antes: jsonb("antes"),
  despues: jsonb("despues"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

// ─── Personas ───────────────────────────────────────────────────────────────

export const personas = pgTable(
  "personas",
  {
    id: id(),
    tipo: tipoPersona("tipo").notNull().default("persona"),
    nombre: text("nombre").notNull(),
    /** Número en formato E.164 (+5939...). Identidad práctica en Ecuador. */
    whatsapp: text("whatsapp"),
    email: text("email"),
    cedula: text("cedula"),
    sector: text("sector"), // barrio o parroquia de Quito
    ciudad: text("ciudad").default("Quito"),
    pais: text("pais").notNull().default("EC"), // ISO 3166-1 alfa-2
    idioma: text("idioma").notNull().default("es"),
    consentimientoWhatsapp: boolean("consentimiento_whatsapp").notNull().default(false),
    consentimientoEmail: boolean("consentimiento_email").notNull().default(false),
    consentimientoAt: timestamp("consentimiento_at", { withTimezone: true }),
    origen: text("origen"), // instagram, referido, web, evento...
    notas: text("notas"),
    ...archivado,
    ...timestamps,
  },
  (t) => [
    uniqueIndex("personas_whatsapp_uq").on(t.whatsapp),
    index("personas_email_idx").on(t.email),
  ],
).enableRLS();

/** Cuentas en redes de una persona u organización (para aliados y donantes). */
export const redesPersona = pgTable(
  "redes_persona",
  {
    id: id(),
    personaId: uuid("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
    red: text("red").notNull(), // instagram, tiktok, facebook, x...
    usuario: text("usuario").notNull(), // sin @
    seguidoresAprox: integer("seguidores_aprox"),
    actualizadoAt: timestamp("actualizado_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("redes_persona_red_usuario_uq").on(t.red, t.usuario)],
).enableRLS();

/** Perfil de aliado de difusión (1:1 con persona u organización). */
export const aliados = pgTable("aliados", {
  personaId: uuid("persona_id")
    .primaryKey()
    .references(() => personas.id, { onDelete: "cascade" }),
  tipo: tipoAliado("tipo").notNull(),
  temas: text("temas").array().default([]), // perros, gatos, Quito, adopción...
  canalPreferido: text("canal_preferido").default("whatsapp"), // whatsapp | instagram_dm | email
  notas: text("notas"),
  ...timestamps,
}).enableRLS();

export const personaRoles = pgTable(
  "persona_roles",
  {
    personaId: uuid("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
    rol: rolPersona("rol").notNull(),
    estado: estadoRol("estado").notNull().default("activo"),
    desde: date("desde").defaultNow(),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.personaId, t.rol] })],
).enableRLS();

/** Perfil de hogar temporal (1:1 con persona). */
export const hogaresTemporales = pgTable("hogares_temporales", {
  personaId: uuid("persona_id")
    .primaryKey()
    .references(() => personas.id, { onDelete: "cascade" }),
  aceptaEspecies: especie("acepta_especies").array().notNull().default(["perro", "gato"]),
  aceptaTamanos: tamano("acepta_tamanos").array().notNull().default(["pequeno", "mediano"]),
  aceptaCachorros: boolean("acepta_cachorros").notNull().default(true),
  aceptaTratamientoMedico: boolean("acepta_tratamiento_medico").notNull().default(false),
  otrosAnimales: jsonb("otros_animales").$type<{ especie: string; cantidad: number }[]>().default([]),
  tieneNinos: boolean("tiene_ninos"),
  tipoVivienda: text("tipo_vivienda"), // casa con patio, departamento...
  capacidad: integer("capacidad").notNull().default(1),
  puedeTransportar: boolean("puede_transportar").notNull().default(false),
  lat: numeric("lat", { precision: 9, scale: 6 }),
  lng: numeric("lng", { precision: 9, scale: 6 }),
  pautasEnviadasAt: timestamp("pautas_enviadas_at", { withTimezone: true }),
  notasInternas: text("notas_internas"),
  ...timestamps,
}).enableRLS();

export const disponibilidades = pgTable(
  "disponibilidades",
  {
    id: id(),
    personaId: uuid("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
    desde: date("desde").notNull(),
    hasta: date("hasta").notNull(),
    disponible: boolean("disponible").notNull(),
    nota: text("nota"),
    ...timestamps,
  },
  (t) => [index("disponibilidades_persona_idx").on(t.personaId, t.desde)],
).enableRLS();

// ─── Animales ───────────────────────────────────────────────────────────────

export const animales = pgTable(
  "animales",
  {
    id: id(),
    slug: text("slug").notNull(),
    nombre: text("nombre").notNull(),
    especie: especie("especie").notNull(),
    sexo: sexo("sexo").notNull().default("desconocido"),
    fechaNacimientoEstimada: date("fecha_nacimiento_estimada"),
    tamano: tamano("tamano"),
    color: text("color"),
    historia: text("historia"),
    personalidad: text("personalidad"),
    /** Estado actual (caché). Cada cambio queda en animal_eventos. */
    estado: estadoAnimal("estado").notNull().default("rescatado"),
    fechaRescate: date("fecha_rescate"),
    sectorRescate: text("sector_rescate"),
    rescatadoPor: uuid("rescatado_por").references(() => personas.id),
    esterilizado: boolean("esterilizado").notNull().default(false),
    microchip: text("microchip"),
    necesidadesEspeciales: text("necesidades_especiales"),
    /** Hogar actual (caché de la estancia abierta). */
    hogarActualId: uuid("hogar_actual_id").references(() => personas.id),
    publicado: boolean("publicado").notNull().default(false),
    ...archivado,
    ...timestamps,
  },
  (t) => [uniqueIndex("animales_slug_uq").on(t.slug), index("animales_estado_idx").on(t.estado)],
).enableRLS();

export const animalEventos = pgTable(
  "animal_eventos",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id, { onDelete: "cascade" }),
    tipo: tipoEventoAnimal("tipo").notNull(),
    fecha: timestamp("fecha", { withTimezone: true }).notNull().defaultNow(),
    descripcion: text("descripcion"),
    datos: jsonb("datos"), // p. ej. { estadoAnterior, estadoNuevo } o { vacuna, lote }
    publico: boolean("publico").notNull().default(true), // ¿se muestra en la web?
    /** Vacunas y desparasitaciones: qué se aplicó ("Triple felina", "Rabia") y cuándo toca el refuerzo. */
    producto: text("producto"),
    proximaFecha: date("proxima_fecha"),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [index("animal_eventos_animal_idx").on(t.animalId, t.fecha)],
).enableRLS();

/** Dónde estuvo el animal y cuándo. Una estancia abierta = hasta IS NULL. */
export const estancias = pgTable(
  "estancias",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id, { onDelete: "cascade" }),
    hogarId: uuid("hogar_id").references(() => personas.id), // null = clínica u otro lugar
    lugar: text("lugar"),
    desde: date("desde").notNull(),
    hasta: date("hasta"),
    motivoSalida: text("motivo_salida"),
    ...timestamps,
  },
  (t) => [index("estancias_animal_idx").on(t.animalId, t.desde)],
).enableRLS();

// ─── Ficha médica ───────────────────────────────────────────────────────────
// Datos clínicos internos: nunca se publican en la web. Las vacunas,
// desparasitaciones y consultas siguen en animal_eventos.

/** Datos clínicos que no cambian a menudo (1:1 con animal). */
export const fichasMedicas = pgTable("fichas_medicas", {
  animalId: uuid("animal_id")
    .primaryKey()
    .references(() => animales.id, { onDelete: "cascade" }),
  alergias: text("alergias"),
  condicionesCronicas: text("condiciones_cronicas"),
  /** Cómo tratarlo sin riesgo: muerde al manipularlo, necesita bozal o toalla, se esconde... */
  advertenciasManejo: text("advertencias_manejo"),
  alimentacion: text("alimentacion"), // dieta especial, alimento renal...
  veterinarioId: uuid("veterinario_id").references(() => personas.id), // veterinario de referencia
  notas: text("notas"),
  ...timestamps,
}).enableRLS();

/** Medicamentos indicados. Activo = sin terminar y sin `hasta`, o con `hasta` desde hoy en adelante. */
export const tratamientos = pgTable(
  "tratamientos",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id, { onDelete: "cascade" }),
    medicamento: text("medicamento").notNull(),
    dosis: text("dosis"), // "1/2 tableta", "0,5 ml"
    frecuencia: text("frecuencia"), // "cada 12 horas"
    via: text("via"), // oral, tópica, inyectable...
    desde: date("desde").notNull(),
    hasta: date("hasta"),
    indicadoPor: text("indicado_por"),
    notas: text("notas"),
    /** Se terminó a mano (antes de `hasta` o sin fecha de fin). */
    terminadoAt: timestamp("terminado_at", { withTimezone: true }),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [index("tratamientos_animal_idx").on(t.animalId, t.desde)],
).enableRLS();

export const pesos = pgTable(
  "pesos",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id, { onDelete: "cascade" }),
    fecha: date("fecha").notNull(),
    kg: numeric("kg", { precision: 5, scale: 2 }).notNull(),
    nota: text("nota"),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [index("pesos_animal_idx").on(t.animalId, t.fecha)],
).enableRLS();

/**
 * Enlaces de solo lectura a la ficha médica, para un veterinario o un hogar sin
 * cuenta en el panel. Se guarda solo el SHA-256 del token; el enlace se muestra
 * una vez al crearlo. Vence en `expira_at` o al revocarlo.
 */
export const enlacesFichaMedica = pgTable(
  "enlaces_ficha_medica",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id, { onDelete: "cascade" }),
    hashSha256: text("hash_sha256").notNull(),
    destinatario: text("destinatario"), // "Dra. Pérez", "hogar de Ana"
    /** Muestra nombre y WhatsApp del hogar actual (dato personal: pide personas:contacto). */
    incluyeContactoHogar: boolean("incluye_contacto_hogar").notNull().default(false),
    expiraAt: timestamp("expira_at", { withTimezone: true }).notNull(),
    revocadoAt: timestamp("revocado_at", { withTimezone: true }),
    accesos: integer("accesos").notNull().default(0),
    ultimoAccesoAt: timestamp("ultimo_acceso_at", { withTimezone: true }),
    creadoPor: uuid("creado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [uniqueIndex("enlaces_ficha_medica_hash_uq").on(t.hashSha256), index("enlaces_ficha_medica_animal_idx").on(t.animalId)],
).enableRLS();

export const medios = pgTable(
  "medios",
  {
    id: id(),
    animalId: uuid("animal_id").references(() => animales.id, { onDelete: "cascade" }),
    rutaStorage: text("ruta_storage").notNull(),
    tipo: text("tipo").notNull(), // imagen | video
    ancho: integer("ancho"),
    alto: integer("alto"),
    orden: integer("orden").notNull().default(0),
    portada: boolean("portada").notNull().default(false),
    textoAlternativo: text("texto_alternativo"),
    ...timestamps,
  },
  (t) => [index("medios_animal_idx").on(t.animalId, t.orden)],
).enableRLS();

// ─── Coordinación ───────────────────────────────────────────────────────────

export const pedidosHogar = pgTable("pedidos_hogar", {
  id: id(),
  animalId: uuid("animal_id").notNull().references(() => animales.id),
  desde: date("desde").notNull(),
  hasta: date("hasta"),
  requisitos: text("requisitos"),
  estado: estadoPedidoHogar("estado").notNull().default("abierto"),
  asignadoA: uuid("asignado_a").references(() => personas.id),
  ...timestamps,
}).enableRLS();

export const respuestasPedido = pgTable(
  "respuestas_pedido",
  {
    pedidoId: uuid("pedido_id").notNull().references(() => pedidosHogar.id, { onDelete: "cascade" }),
    personaId: uuid("persona_id").notNull().references(() => personas.id),
    respuesta: respuestaPedido("respuesta").notNull().default("sin_respuesta"),
    canal: text("canal").notNull().default("whatsapp"),
    nota: text("nota"),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.pedidoId, t.personaId] })],
).enableRLS();

export const traslados = pgTable("traslados", {
  id: id(),
  animalId: uuid("animal_id").notNull().references(() => animales.id),
  origen: text("origen").notNull(),
  destino: text("destino").notNull(),
  fechaHora: timestamp("fecha_hora", { withTimezone: true }).notNull(),
  conductorId: uuid("conductor_id").references(() => personas.id),
  estado: estadoTraslado("estado").notNull().default("pendiente"),
  nota: text("nota"), // el costo del traslado va en gastos (traslado_id)
  ...timestamps,
}).enableRLS();

export const solicitudesAdopcion = pgTable(
  "solicitudes_adopcion",
  {
    id: id(),
    animalId: uuid("animal_id").notNull().references(() => animales.id),
    personaId: uuid("persona_id").notNull().references(() => personas.id),
    estado: estadoAdopcion("estado").notNull().default("recibida"),
    respuestas: jsonb("respuestas"), // formulario de adopción
    notasInternas: text("notas_internas"),
    /** Quién del equipo lleva esta solicitud. */
    asignadaA: uuid("asignada_a").references(() => usuarios.id),
    /** Por qué se rechazó o se devolvió. */
    motivoCierre: text("motivo_cierre"),
    /** Cuándo se entregó el animal: los seguimientos se cuentan desde aquí. */
    concretadaAt: timestamp("concretada_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("solicitudes_adopcion_estado_idx").on(t.estado, t.createdAt)],
).enableRLS();

// ─── Dinero ─────────────────────────────────────────────────────────────────

export const campanas = pgTable(
  "campanas",
  {
    id: id(),
    slug: text("slug").notNull(),
    tipo: tipoCampana("tipo").notNull(),
    titulo: text("titulo").notNull(),
    descripcion: text("descripcion"),
    metaCentavos: integer("meta_centavos"),
    animalId: uuid("animal_id").references(() => animales.id),
    inicio: date("inicio"),
    fin: date("fin"),
    estado: estadoCampana("estado").notNull().default("borrador"),
    ...timestamps,
  },
  (t) => [uniqueIndex("campanas_slug_uq").on(t.slug)],
).enableRLS();

export const rifas = pgTable("rifas", {
  campanaId: uuid("campana_id")
    .primaryKey()
    .references(() => campanas.id, { onDelete: "cascade" }),
  precioBoletoCentavos: integer("precio_boleto_centavos").notNull(),
  totalBoletos: integer("total_boletos").notNull(),
  /** En desuso: los premios están en `premios_rifa`. Se quita en una migración posterior. */
  premio: text("premio"),
  fechaSorteo: timestamp("fecha_sorteo", { withTimezone: true }),
  metodoSorteo: text("metodo_sorteo"),
  /** En desuso: cada premio tiene su número en `premios_rifa`. */
  numeroGanador: integer("numero_ganador"),
  evidenciaUrl: text("evidencia_url"),
  ...timestamps,
}).enableRLS();

/**
 * Una compra de números: quién, por dónde y cuánto pagó. El nombre va aquí y no
 * solo en `personas` porque desde un mismo WhatsApp se compra para varias
 * personas, y por Instagram a veces no hay número. Al pagarse crea su `pago`.
 */
export const ventasRifa = pgTable(
  "ventas_rifa",
  {
    id: id(),
    rifaId: uuid("rifa_id").notNull().references(() => rifas.campanaId, { onDelete: "cascade" }),
    canal: canalVentaRifa("canal").notNull(),
    nombre: text("nombre").notNull(),
    whatsapp: text("whatsapp"),
    /** Usuario, sin @. */
    instagram: text("instagram"),
    /** Persona ya registrada con ese WhatsApp, si existe. */
    personaId: uuid("persona_id").references(() => personas.id),
    /** Los números comprados. Quedan aquí aunque la venta se anule y se borren sus boletos. */
    numeros: integer("numeros").array().notNull(),
    /** Puede ser mayor que números × precio si la persona donó de más. */
    montoCentavos: integer("monto_centavos").notNull(),
    metodo: metodoPago("metodo"),
    estado: estadoVentaRifa("estado").notNull().default("apartada"),
    pagoId: uuid("pago_id").references(() => pagos.id),
    vendidaAt: timestamp("vendida_at", { withTimezone: true }).notNull().defaultNow(),
    nota: text("nota"),
    /** ID de la venta en la hoja de cálculo de la que se importó: evita importarla dos veces. */
    idExterno: text("id_externo"),
    registradaPor: uuid("registrada_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [uniqueIndex("ventas_rifa_externo_uq").on(t.rifaId, t.idExterno), index("ventas_rifa_idx").on(t.rifaId, t.estado)],
).enableRLS();

/** Un premio de la rifa (muchos son donados). El sorteo le pone el número que lo ganó y la venta de ese número. */
export const premiosRifa = pgTable(
  "premios_rifa",
  {
    id: id(),
    rifaId: uuid("rifa_id").notNull().references(() => rifas.campanaId, { onDelete: "cascade" }),
    /** 1 = primer premio. */
    orden: integer("orden").notNull(),
    nombre: text("nombre").notNull(),
    /** Quién lo donó. Sale en el tablero público. */
    donante: text("donante"),
    /** Número ganador; vacío hasta el sorteo. */
    numero: integer("numero"),
    ventaId: uuid("venta_id").references(() => ventasRifa.id),
    /** Cuándo se le avisó a quien ganó. */
    avisadoAt: timestamp("avisado_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("premios_rifa_orden_uq").on(t.rifaId, t.orden), uniqueIndex("premios_rifa_numero_uq").on(t.rifaId, t.numero)],
).enableRLS();

/** Un número tomado. Si no hay fila, está libre: el índice único impide venderlo dos veces. */
export const boletos = pgTable(
  "boletos",
  {
    id: id(),
    rifaId: uuid("rifa_id").notNull().references(() => rifas.campanaId, { onDelete: "cascade" }),
    numero: integer("numero").notNull(),
    personaId: uuid("persona_id").references(() => personas.id),
    pagoId: uuid("pago_id").references(() => pagos.id),
    ventaId: uuid("venta_id").references(() => ventasRifa.id, { onDelete: "cascade" }),
    estado: estadoBoleto("estado").notNull().default("reservado"),
    reservadoHasta: timestamp("reservado_hasta", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("boletos_rifa_numero_uq").on(t.rifaId, t.numero)],
).enableRLS();

/** Token de Payphone (mismo patrón que deley). Token cifrado en la app. */
export const tarjetas = pgTable("tarjetas", {
  id: id(),
  personaId: uuid("persona_id").notNull().references(() => personas.id),
  /** cardToken de Payphone cifrado con AES-256-GCM (CARD_VAULT_KEY). */
  tokenCifrado: text("token_cifrado").notNull(),
  /** Nombre del titular, cifrado igual: Payphone lo exige en cada cobro. */
  titularCifrado: text("titular_cifrado"),
  marca: text("marca"),
  ultimos4: text("ultimos4"),
  vencimiento: text("vencimiento"), // MM/AA
  activa: boolean("activa").notNull().default(true),
  ...timestamps,
}).enableRLS();

/** Padrinazgo mensual. */
export const suscripciones = pgTable(
  "suscripciones",
  {
    id: id(),
    personaId: uuid("persona_id").notNull().references(() => personas.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    animalId: uuid("animal_id").references(() => animales.id),
    montoCentavos: integer("monto_centavos").notNull(),
    /** Cómo paga: payphone_tarjeta (cobro automático) o transferencia (recordatorio mensual). */
    metodo: metodoPago("metodo").notNull().default("transferencia"),
    diaCobro: integer("dia_cobro").notNull(), // 1–28
    tarjetaId: uuid("tarjeta_id").references(() => tarjetas.id),
    estado: estadoSuscripcion("estado").notNull().default("activa"),
    proximoCobro: date("proximo_cobro"),
    intentosFallidos: integer("intentos_fallidos").notNull().default(0),
    canceladaAt: timestamp("cancelada_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("suscripciones_proximo_cobro_idx").on(t.estado, t.proximoCobro)],
).enableRLS();

/** Cada ingreso: Payphone, transferencia o efectivo. */
export const pagos = pgTable(
  "pagos",
  {
    id: id(),
    personaId: uuid("persona_id").references(() => personas.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    animalId: uuid("animal_id").references(() => animales.id),
    suscripcionId: uuid("suscripcion_id").references(() => suscripciones.id),
    montoCentavos: integer("monto_centavos").notNull(),
    moneda: text("moneda").notNull().default("USD"),
    metodo: metodoPago("metodo").notNull(),
    estado: estadoPago("estado").notNull().default("pendiente"),
    /** Idempotencia con Payphone. */
    clientTransactionId: text("client_transaction_id"),
    payphoneTransactionId: text("payphone_transaction_id"),
    /** true si lo creó el cron de cobros recurrentes. */
    esRecurrente: boolean("es_recurrente").notNull().default(false),
    /** 1, 2 o 3: reintentos del cobro recurrente. */
    intento: integer("intento").notNull().default(1),
    /** Respuesta de la pasarela, sin el token de la tarjeta. */
    respuestaPasarela: jsonb("respuesta_pasarela"),
    comprobanteMedioId: uuid("comprobante_medio_id").references(() => medios.id),
    // Atribución
    publicacionId: uuid("publicacion_id").references(() => publicaciones.id),
    enlaceId: uuid("enlace_id").references(() => enlaces.id),
    referidoPor: uuid("referido_por").references(() => personas.id), // aliado que trajo la donación
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    reciboEnviadoAt: timestamp("recibo_enviado_at", { withTimezone: true }),
    aprobadoAt: timestamp("aprobado_at", { withTimezone: true }),
    nota: text("nota"),
    /** Quién lo registró a mano (transferencia, efectivo); null = la web o la pasarela. */
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("pagos_client_tx_uq").on(t.clientTransactionId),
    index("pagos_campana_idx").on(t.campanaId, t.estado),
    index("pagos_animal_idx").on(t.animalId, t.estado),
  ],
).enableRLS();

/**
 * Reembolso a una persona (hogar temporal, voluntaria, transportista) que pagó
 * gastos de su bolsillo. Agrupa varios gastos en una sola transferencia.
 */
export const reembolsos = pgTable(
  "reembolsos",
  {
    id: id(),
    personaId: uuid("persona_id").notNull().references(() => personas.id),
    montoCentavos: integer("monto_centavos").notNull(),
    fecha: date("fecha").notNull(),
    metodo: metodoPago("metodo").notNull().default("transferencia"),
    comprobanteMedioId: uuid("comprobante_medio_id").references(() => medios.id),
    nota: text("nota"),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [index("reembolsos_persona_idx").on(t.personaId, t.fecha)],
).enableRLS();

/**
 * Cada egreso, para rendir cuentas por animal y campaña.
 * Si lo pagó una persona de su bolsillo (pagado_por), queda pendiente de
 * reembolso hasta que se incluye en un reembolso.
 */
export const gastos = pgTable(
  "gastos",
  {
    id: id(),
    categoria: categoriaGasto("categoria").notNull(),
    descripcion: text("descripcion"),
    montoCentavos: integer("monto_centavos").notNull(),
    fecha: date("fecha").notNull(),
    // A qué corresponde (todo opcional: un gasto general no lleva ninguno)
    animalId: uuid("animal_id").references(() => animales.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    estanciaId: uuid("estancia_id").references(() => estancias.id),
    trasladoId: uuid("traslado_id").references(() => traslados.id),
    // Quién vendió y quién pagó
    proveedorId: uuid("proveedor_id").references(() => personas.id),
    pagadoPor: uuid("pagado_por").references(() => personas.id), // null = la fundación
    metodo: metodoPago("metodo"),
    /** El costo previsto que este gasto cubre, si lo había. */
    costoPrevistoId: uuid("costo_previsto_id").references(() => costosPrevistos.id),
    estadoReembolso: estadoReembolso("estado_reembolso").notNull().default("no_aplica"),
    reembolsoId: uuid("reembolso_id").references(() => reembolsos.id),
    comprobanteMedioId: uuid("comprobante_medio_id").references(() => medios.id),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [
    index("gastos_animal_idx").on(t.animalId),
    index("gastos_campana_idx").on(t.campanaId),
    index("gastos_reembolso_idx").on(t.pagadoPor, t.estadoReembolso),
    index("gastos_fecha_idx").on(t.fecha),
  ],
).enableRLS();
/**
 * Lo que se sabe que va a costar: la comida mensual de un animal, una cirugía
 * pendiente, el hosting. Es la base del costo mensual comprometido, del punto
 * de equilibrio y del orden de prioridad. Sin animal = costo general.
 * Cuando se paga, el gasto apunta aquí (gastos.costo_previsto_id).
 */
export const costosPrevistos = pgTable(
  "costos_previstos",
  {
    id: id(),
    animalId: uuid("animal_id").references(() => animales.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    categoria: categoriaGasto("categoria").notNull(),
    descripcion: text("descripcion").notNull(),
    montoCentavos: integer("monto_centavos").notNull(),
    recurrencia: recurrenciaCosto("recurrencia").notNull(),
    prioridad: prioridad("prioridad").notNull().default("normal"),
    estado: estadoCostoPrevisto("estado").notNull().default("pendiente"),
    /** Mensual: desde cuándo corre. Única: cuándo hace falta (fecha límite). */
    fecha: date("fecha"),
    /** Mensual: hasta cuándo (null = sigue). */
    hasta: date("hasta"),
    notas: text("notas"),
    registradoPor: uuid("registrado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [
    index("costos_previstos_estado_idx").on(t.estado, t.recurrencia),
    index("costos_previstos_animal_idx").on(t.animalId),
  ],
).enableRLS();

/** Objetivos de la fundación: cuántos animales, cuánto ingreso recurrente, cuántos meses de reserva. */
export const metas = pgTable("metas", {
  id: id(),
  titulo: text("titulo").notNull(),
  metrica: metricaMeta("metrica").notNull(),
  /** Unidad según metrica_meta (centavos, animales, %, meses). */
  objetivo: integer("objetivo").notNull(),
  desde: date("desde").notNull(),
  hasta: date("hasta").notNull(),
  activa: boolean("activa").notNull().default(true),
  notas: text("notas"),
  registradoPor: uuid("registrado_por").references(() => usuarios.id),
  ...timestamps,
}).enableRLS();

// ─── Contenido ──────────────────────────────────────────────────────────────

export const publicaciones = pgTable(
  "publicaciones",
  {
    id: id(),
    animalId: uuid("animal_id").references(() => animales.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    red: redSocial("red").notNull(),
    formato: formatoPublicacion("formato").notNull(),
    texto: text("texto").notNull(),
    estado: estadoPublicacion("estado").notNull().default("borrador"),
    generadaPorIa: boolean("generada_por_ia").notNull().default(false),
    aprobadaPor: uuid("aprobada_por").references(() => usuarios.id),
    programadaPara: timestamp("programada_para", { withTimezone: true }),
    publicadaAt: timestamp("publicada_at", { withTimezone: true }),
    metaMediaId: text("meta_media_id"),
    permalink: text("permalink"),
    error: text("error"),
    metricas: jsonb("metricas"), // último snapshot de alcance, likes, guardados
    ...timestamps,
  },
  (t) => [index("publicaciones_estado_idx").on(t.estado, t.programadaPara)],
).enableRLS();

/**
 * Guiones de video sugeridos (casi siempre por el agente de contenido) para que
 * los grabe una persona. Guarda también lo que ella hizo con el guion: sus
 * respuestas, lo que dijo de verdad y cómo le fue. De ahí aprende el agente.
 */
export const guiones = pgTable(
  "guiones",
  {
    id: id(),
    animalId: uuid("animal_id").references(() => animales.id),
    objetivo: objetivoGuion("objetivo").notNull(),
    estado: estadoGuion("estado").notNull().default("sugerido"),
    titulo: text("titulo").notNull(),
    /** Por qué se sugiere ahora: "animal nuevo", "14 días sin solicitudes"… */
    motivo: text("motivo"),
    ganchos: text("ganchos").array().notNull().default([]),
    escenas: jsonb("escenas").$type<{ segundos: string; seVe: string; dice: string; enPantalla?: string | null }[]>().notNull().default([]),
    tomas: text("tomas").array().notNull().default([]),
    textoPublicacion: text("texto_publicacion"),
    historias: text("historias").array().notNull().default([]),
    porConfirmar: text("por_confirmar").array().notNull().default([]),
    preguntas: text("preguntas").array().notNull().default([]),
    respuestas: text("respuestas"),
    /** true: hay respuestas que el agente todavía no incorporó al guion. */
    respuestaPendiente: boolean("respuesta_pendiente").notNull().default(false),
    /** Lo que se dijo o cambió al grabar. */
    versionFinal: text("version_final"),
    enlacePublicado: text("enlace_publicado"),
    publicadoAt: timestamp("publicado_at", { withTimezone: true }),
    resultados: text("resultados"),
    motivoDescarte: text("motivo_descarte"),
    /** Id de la bitácora de agentes (T-AAAAMMDD-NN). */
    tarea: text("tarea"),
    creadoPor: uuid("creado_por").references(() => usuarios.id),
    ...timestamps,
  },
  (t) => [index("guiones_estado_idx").on(t.estado, t.createdAt), index("guiones_animal_idx").on(t.animalId)],
).enableRLS();

/** Lo que le funciona a quien graba. El agente lo lee antes de escribir cada guion. */
export const aprendizajesContenido = pgTable("aprendizajes_contenido", {
  id: id(),
  tipo: tipoAprendizaje("tipo").notNull(),
  titulo: text("titulo").notNull(),
  /** Referencia: qué dice el video. Preferencia: la regla. */
  contenido: text("contenido").notNull(),
  porQue: text("por_que"),
  resultados: text("resultados"),
  enlace: text("enlace"),
  objetivo: objetivoGuion("objetivo"),
  /** Guion del que salió, si salió de uno. */
  guionId: uuid("guion_id").references(() => guiones.id),
  activo: boolean("activo").notNull().default(true),
  registradoPor: uuid("registrado_por").references(() => usuarios.id),
  ...timestamps,
}).enableRLS();

export const publicacionMedios = pgTable(
  "publicacion_medios",
  {
    publicacionId: uuid("publicacion_id")
      .notNull()
      .references(() => publicaciones.id, { onDelete: "cascade" }),
    medioId: uuid("medio_id").notNull().references(() => medios.id),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.publicacionId, t.medioId] })],
).enableRLS();

export const enlaces = pgTable(
  "enlaces",
  {
    id: id(),
    codigo: text("codigo").notNull(),
    destino: text("destino").notNull(),
    publicacionId: uuid("publicacion_id").references(() => publicaciones.id),
    /** Aliado que comparte este link: sus clics y donaciones se le atribuyen. */
    aliadoId: uuid("aliado_id").references(() => personas.id),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    clics: integer("clics").notNull().default(0),
    ...timestamps,
  },
  (t) => [uniqueIndex("enlaces_codigo_uq").on(t.codigo)],
).enableRLS();

/**
 * Pedidos de apoyo en ambas direcciones: la fundación pide a un aliado que
 * repostee algo, o un aliado/otra fundación nos pide ayuda.
 */
export const solicitudesApoyo = pgTable(
  "solicitudes_apoyo",
  {
    id: id(),
    direccion: direccionApoyo("direccion").notNull(),
    aliadoId: uuid("aliado_id").notNull().references(() => personas.id),
    publicacionId: uuid("publicacion_id").references(() => publicaciones.id),
    animalId: uuid("animal_id").references(() => animales.id),
    campanaId: uuid("campana_id").references(() => campanas.id),
    enlaceId: uuid("enlace_id").references(() => enlaces.id), // link propio del aliado
    pedido: text("pedido").notNull(), // qué se pidió
    canal: text("canal").notNull().default("whatsapp"),
    estado: estadoApoyo("estado").notNull().default("borrador"),
    enviadaAt: timestamp("enviada_at", { withTimezone: true }),
    cumplidaAt: timestamp("cumplida_at", { withTimezone: true }),
    evidenciaUrl: text("evidencia_url"), // link al repost o historia
    mensajeId: uuid("mensaje_id").references(() => mensajes.id),
    ...timestamps,
  },
  (t) => [index("solicitudes_apoyo_aliado_idx").on(t.aliadoId, t.createdAt)],
).enableRLS();

// ─── WhatsApp ───────────────────────────────────────────────────────────────

export const plantillasWhatsapp = pgTable(
  "plantillas_whatsapp",
  {
    id: id(),
    nombre: text("nombre").notNull(),
    idioma: text("idioma").notNull().default("es"),
    categoria: text("categoria").notNull(), // utility | marketing | authentication
    estadoMeta: text("estado_meta").notNull().default("pendiente"),
    cuerpo: text("cuerpo").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("plantillas_nombre_idioma_uq").on(t.nombre, t.idioma)],
).enableRLS();

export const conversaciones = pgTable(
  "conversaciones",
  {
    id: id(),
    personaId: uuid("persona_id").notNull().references(() => personas.id),
    waId: text("wa_id").notNull(),
    /** Fin de la ventana gratuita de 24 h (último mensaje entrante + 24 h). */
    ventanaAbiertaHasta: timestamp("ventana_abierta_hasta", { withTimezone: true }),
    estado: estadoConversacion("estado").notNull().default("abierta"),
    asignadaA: uuid("asignada_a").references(() => usuarios.id),
    ultimoMensajeAt: timestamp("ultimo_mensaje_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("conversaciones_wa_id_uq").on(t.waId)],
).enableRLS();

export const mensajes = pgTable(
  "mensajes",
  {
    id: id(),
    conversacionId: uuid("conversacion_id")
      .notNull()
      .references(() => conversaciones.id, { onDelete: "cascade" }),
    direccion: direccionMensaje("direccion").notNull(),
    tipo: text("tipo").notNull(), // text | image | template | interactive ...
    contenido: text("contenido"),
    plantillaId: uuid("plantilla_id").references(() => plantillasWhatsapp.id),
    waMessageId: text("wa_message_id"),
    estadoEntrega: text("estado_entrega"), // sent | delivered | read | failed
    generadoPorIa: boolean("generado_por_ia").notNull().default(false),
    aprobadoPor: uuid("aprobado_por").references(() => usuarios.id),
    pedidoHogarId: uuid("pedido_hogar_id").references(() => pedidosHogar.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("mensajes_wa_message_id_uq").on(t.waMessageId),
    index("mensajes_conversacion_idx").on(t.conversacionId, t.createdAt),
  ],
).enableRLS();
