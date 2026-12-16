CREATE TYPE "public"."categoria_gasto" AS ENUM('veterinaria', 'medicinas', 'esterilizacion', 'alimento', 'arena_e_higiene', 'accesorios', 'transporte', 'otros');--> statement-breakpoint
CREATE TYPE "public"."direccion_apoyo" AS ENUM('pedimos', 'nos_piden');--> statement-breakpoint
CREATE TYPE "public"."direccion_mensaje" AS ENUM('entrante', 'saliente');--> statement-breakpoint
CREATE TYPE "public"."especie" AS ENUM('perro', 'gato', 'otro');--> statement-breakpoint
CREATE TYPE "public"."estado_adopcion" AS ENUM('recibida', 'en_revision', 'entrevista', 'visita', 'aprobada', 'rechazada', 'concretada', 'devuelta');--> statement-breakpoint
CREATE TYPE "public"."estado_animal" AS ENUM('rescatado', 'en_tratamiento', 'en_hogar_temporal', 'en_adopcion', 'reservado', 'adoptado', 'fallecido');--> statement-breakpoint
CREATE TYPE "public"."estado_apoyo" AS ENUM('borrador', 'enviada', 'aceptada', 'cumplida', 'rechazada', 'sin_respuesta');--> statement-breakpoint
CREATE TYPE "public"."estado_boleto" AS ENUM('reservado', 'pagado', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."estado_campana" AS ENUM('borrador', 'activa', 'cerrada');--> statement-breakpoint
CREATE TYPE "public"."estado_conversacion" AS ENUM('abierta', 'pendiente', 'cerrada');--> statement-breakpoint
CREATE TYPE "public"."estado_pago" AS ENUM('pendiente', 'aprobado', 'rechazado', 'reembolsado', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."estado_pedido_hogar" AS ENUM('abierto', 'asignado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."estado_publicacion" AS ENUM('borrador', 'aprobada', 'programada', 'publicada', 'fallida');--> statement-breakpoint
CREATE TYPE "public"."estado_reembolso" AS ENUM('no_aplica', 'pendiente', 'aprobado', 'reembolsado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."estado_rol" AS ENUM('activo', 'en_pausa', 'baja');--> statement-breakpoint
CREATE TYPE "public"."estado_suscripcion" AS ENUM('pendiente', 'activa', 'en_pausa', 'fallida', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."estado_traslado" AS ENUM('pendiente', 'confirmado', 'realizado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."formato_publicacion" AS ENUM('imagen', 'carrusel', 'reel', 'historia');--> statement-breakpoint
CREATE TYPE "public"."metodo_pago" AS ENUM('payphone_tarjeta', 'payphone_saldo', 'transferencia', 'efectivo', 'intermediario_eeuu', 'otro');--> statement-breakpoint
CREATE TYPE "public"."red_social" AS ENUM('instagram', 'facebook');--> statement-breakpoint
CREATE TYPE "public"."respuesta_pedido" AS ENUM('si', 'no', 'tal_vez', 'sin_respuesta');--> statement-breakpoint
CREATE TYPE "public"."rol_persona" AS ENUM('donante', 'hogar_temporal', 'voluntaria', 'adoptante', 'transportista', 'veterinario', 'proveedor', 'aliado_difusion');--> statement-breakpoint
CREATE TYPE "public"."sexo" AS ENUM('macho', 'hembra', 'desconocido');--> statement-breakpoint
CREATE TYPE "public"."tamano" AS ENUM('pequeno', 'mediano', 'grande');--> statement-breakpoint
CREATE TYPE "public"."tipo_aliado" AS ENUM('influencer', 'fundacion', 'medio', 'marca', 'veterinaria', 'otro');--> statement-breakpoint
CREATE TYPE "public"."tipo_campana" AS ENUM('animal', 'emergencia', 'general', 'rifa', 'padrinazgo');--> statement-breakpoint
CREATE TYPE "public"."tipo_evento_animal" AS ENUM('rescate', 'atencion_veterinaria', 'vacuna', 'desparasitacion', 'esterilizacion', 'cambio_estado', 'cambio_hogar', 'actualizacion', 'adopcion', 'seguimiento_adopcion', 'devolucion', 'fallecimiento');--> statement-breakpoint
CREATE TYPE "public"."tipo_persona" AS ENUM('persona', 'organizacion');--> statement-breakpoint
CREATE TABLE "aliados" (
	"persona_id" uuid PRIMARY KEY NOT NULL,
	"tipo" "tipo_aliado" NOT NULL,
	"temas" text[] DEFAULT '{}',
	"canal_preferido" text DEFAULT 'whatsapp',
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "animal_eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"tipo" "tipo_evento_animal" NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"descripcion" text,
	"datos" jsonb,
	"publico" boolean DEFAULT true NOT NULL,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "animales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nombre" text NOT NULL,
	"especie" "especie" NOT NULL,
	"sexo" "sexo" DEFAULT 'desconocido' NOT NULL,
	"fecha_nacimiento_estimada" date,
	"tamano" "tamano",
	"color" text,
	"historia" text,
	"personalidad" text,
	"estado" "estado_animal" DEFAULT 'rescatado' NOT NULL,
	"fecha_rescate" date,
	"sector_rescate" text,
	"rescatado_por" uuid,
	"esterilizado" boolean DEFAULT false NOT NULL,
	"microchip" text,
	"necesidades_especiales" text,
	"hogar_actual_id" uuid,
	"publicado" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid,
	"accion" text NOT NULL,
	"tabla" text NOT NULL,
	"fila_id" uuid,
	"antes" jsonb,
	"despues" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "boletos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rifa_id" uuid NOT NULL,
	"numero" integer NOT NULL,
	"persona_id" uuid,
	"pago_id" uuid,
	"estado" "estado_boleto" DEFAULT 'reservado' NOT NULL,
	"reservado_hasta" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campanas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"tipo" "tipo_campana" NOT NULL,
	"titulo" text NOT NULL,
	"descripcion" text,
	"meta_centavos" integer,
	"animal_id" uuid,
	"inicio" date,
	"fin" date,
	"estado" "estado_campana" DEFAULT 'borrador' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"wa_id" text NOT NULL,
	"ventana_abierta_hasta" timestamp with time zone,
	"estado" "estado_conversacion" DEFAULT 'abierta' NOT NULL,
	"asignada_a" uuid,
	"ultimo_mensaje_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disponibilidades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"desde" date NOT NULL,
	"hasta" date NOT NULL,
	"disponible" boolean NOT NULL,
	"nota" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enlaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" text NOT NULL,
	"destino" text NOT NULL,
	"publicacion_id" uuid,
	"aliado_id" uuid,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"clics" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estancias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"hogar_id" uuid,
	"lugar" text,
	"desde" date NOT NULL,
	"hasta" date,
	"motivo_salida" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fundacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text DEFAULT 'Fundación (nombre pendiente)' NOT NULL,
	"ruc" text,
	"ciudad" text DEFAULT 'Quito' NOT NULL,
	"direccion" text,
	"email" text,
	"whatsapp" text,
	"redes" jsonb DEFAULT '{}'::jsonb,
	"cuentas_bancarias" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gastos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"categoria" "categoria_gasto" NOT NULL,
	"descripcion" text,
	"monto_centavos" integer NOT NULL,
	"fecha" date NOT NULL,
	"animal_id" uuid,
	"campana_id" uuid,
	"estancia_id" uuid,
	"traslado_id" uuid,
	"proveedor_id" uuid,
	"pagado_por" uuid,
	"estado_reembolso" "estado_reembolso" DEFAULT 'no_aplica' NOT NULL,
	"reembolso_id" uuid,
	"comprobante_medio_id" uuid,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hogares_temporales" (
	"persona_id" uuid PRIMARY KEY NOT NULL,
	"acepta_especies" "especie"[] DEFAULT '{"perro","gato"}' NOT NULL,
	"acepta_tamanos" "tamano"[] DEFAULT '{"pequeno","mediano"}' NOT NULL,
	"acepta_cachorros" boolean DEFAULT true NOT NULL,
	"acepta_tratamiento_medico" boolean DEFAULT false NOT NULL,
	"otros_animales" jsonb DEFAULT '[]'::jsonb,
	"tiene_ninos" boolean,
	"tipo_vivienda" text,
	"capacidad" integer DEFAULT 1 NOT NULL,
	"puede_transportar" boolean DEFAULT false NOT NULL,
	"lat" numeric(9, 6),
	"lng" numeric(9, 6),
	"pautas_enviadas_at" timestamp with time zone,
	"notas_internas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid,
	"ruta_storage" text NOT NULL,
	"tipo" text NOT NULL,
	"ancho" integer,
	"alto" integer,
	"orden" integer DEFAULT 0 NOT NULL,
	"portada" boolean DEFAULT false NOT NULL,
	"texto_alternativo" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mensajes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversacion_id" uuid NOT NULL,
	"direccion" "direccion_mensaje" NOT NULL,
	"tipo" text NOT NULL,
	"contenido" text,
	"plantilla_id" uuid,
	"wa_message_id" text,
	"estado_entrega" text,
	"generado_por_ia" boolean DEFAULT false NOT NULL,
	"aprobado_por" uuid,
	"pedido_hogar_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid,
	"campana_id" uuid,
	"animal_id" uuid,
	"suscripcion_id" uuid,
	"monto_centavos" integer NOT NULL,
	"moneda" text DEFAULT 'USD' NOT NULL,
	"metodo" "metodo_pago" NOT NULL,
	"estado" "estado_pago" DEFAULT 'pendiente' NOT NULL,
	"client_transaction_id" text,
	"payphone_transaction_id" text,
	"es_recurrente" boolean DEFAULT false NOT NULL,
	"intento" integer DEFAULT 1 NOT NULL,
	"respuesta_pasarela" jsonb,
	"comprobante_medio_id" uuid,
	"publicacion_id" uuid,
	"enlace_id" uuid,
	"referido_por" uuid,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"recibo_enviado_at" timestamp with time zone,
	"aprobado_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedidos_hogar" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"desde" date NOT NULL,
	"hasta" date,
	"requisitos" text,
	"estado" "estado_pedido_hogar" DEFAULT 'abierto' NOT NULL,
	"asignado_a" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "persona_roles" (
	"persona_id" uuid NOT NULL,
	"rol" "rol_persona" NOT NULL,
	"estado" "estado_rol" DEFAULT 'activo' NOT NULL,
	"desde" date DEFAULT now(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "persona_roles_persona_id_rol_pk" PRIMARY KEY("persona_id","rol")
);
--> statement-breakpoint
CREATE TABLE "personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" "tipo_persona" DEFAULT 'persona' NOT NULL,
	"nombre" text NOT NULL,
	"whatsapp" text,
	"email" text,
	"cedula" text,
	"sector" text,
	"ciudad" text DEFAULT 'Quito',
	"pais" text DEFAULT 'EC' NOT NULL,
	"idioma" text DEFAULT 'es' NOT NULL,
	"consentimiento_whatsapp" boolean DEFAULT false NOT NULL,
	"consentimiento_email" boolean DEFAULT false NOT NULL,
	"consentimiento_at" timestamp with time zone,
	"origen" text,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plantillas_whatsapp" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"idioma" text DEFAULT 'es' NOT NULL,
	"categoria" text NOT NULL,
	"estado_meta" text DEFAULT 'pendiente' NOT NULL,
	"cuerpo" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publicacion_medios" (
	"publicacion_id" uuid NOT NULL,
	"medio_id" uuid NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "publicacion_medios_publicacion_id_medio_id_pk" PRIMARY KEY("publicacion_id","medio_id")
);
--> statement-breakpoint
CREATE TABLE "publicaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid,
	"campana_id" uuid,
	"red" "red_social" NOT NULL,
	"formato" "formato_publicacion" NOT NULL,
	"texto" text NOT NULL,
	"estado" "estado_publicacion" DEFAULT 'borrador' NOT NULL,
	"generada_por_ia" boolean DEFAULT false NOT NULL,
	"aprobada_por" uuid,
	"programada_para" timestamp with time zone,
	"publicada_at" timestamp with time zone,
	"meta_media_id" text,
	"permalink" text,
	"error" text,
	"metricas" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "redes_persona" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"red" text NOT NULL,
	"usuario" text NOT NULL,
	"seguidores_aprox" integer,
	"actualizado_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reembolsos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"monto_centavos" integer NOT NULL,
	"fecha" date NOT NULL,
	"metodo" "metodo_pago" DEFAULT 'transferencia' NOT NULL,
	"comprobante_medio_id" uuid,
	"nota" text,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "respuestas_pedido" (
	"pedido_id" uuid NOT NULL,
	"persona_id" uuid NOT NULL,
	"respuesta" "respuesta_pedido" DEFAULT 'sin_respuesta' NOT NULL,
	"canal" text DEFAULT 'whatsapp' NOT NULL,
	"nota" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "respuestas_pedido_pedido_id_persona_id_pk" PRIMARY KEY("pedido_id","persona_id")
);
--> statement-breakpoint
CREATE TABLE "rifas" (
	"campana_id" uuid PRIMARY KEY NOT NULL,
	"precio_boleto_centavos" integer NOT NULL,
	"total_boletos" integer NOT NULL,
	"premio" text NOT NULL,
	"fecha_sorteo" timestamp with time zone,
	"metodo_sorteo" text,
	"numero_ganador" integer,
	"evidencia_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solicitudes_adopcion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"persona_id" uuid NOT NULL,
	"estado" "estado_adopcion" DEFAULT 'recibida' NOT NULL,
	"respuestas" jsonb,
	"notas_internas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "solicitudes_apoyo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"direccion" "direccion_apoyo" NOT NULL,
	"aliado_id" uuid NOT NULL,
	"publicacion_id" uuid,
	"animal_id" uuid,
	"campana_id" uuid,
	"enlace_id" uuid,
	"pedido" text NOT NULL,
	"canal" text DEFAULT 'whatsapp' NOT NULL,
	"estado" "estado_apoyo" DEFAULT 'borrador' NOT NULL,
	"enviada_at" timestamp with time zone,
	"cumplida_at" timestamp with time zone,
	"evidencia_url" text,
	"mensaje_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suscripciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"campana_id" uuid,
	"animal_id" uuid,
	"monto_centavos" integer NOT NULL,
	"metodo" "metodo_pago" DEFAULT 'transferencia' NOT NULL,
	"dia_cobro" integer NOT NULL,
	"tarjeta_id" uuid,
	"estado" "estado_suscripcion" DEFAULT 'activa' NOT NULL,
	"proximo_cobro" date,
	"intentos_fallidos" integer DEFAULT 0 NOT NULL,
	"cancelada_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarjetas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"token_cifrado" text NOT NULL,
	"titular_cifrado" text,
	"marca" text,
	"ultimos4" text,
	"vencimiento" text,
	"activa" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "traslados" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"origen" text NOT NULL,
	"destino" text NOT NULL,
	"fecha_hora" timestamp with time zone NOT NULL,
	"conductor_id" uuid,
	"estado" "estado_traslado" DEFAULT 'pendiente' NOT NULL,
	"nota" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY NOT NULL,
	"persona_id" uuid,
	"email" text NOT NULL,
	"nombre" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "aliados" ADD CONSTRAINT "aliados_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "animal_eventos" ADD CONSTRAINT "animal_eventos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "animal_eventos" ADD CONSTRAINT "animal_eventos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "animales" ADD CONSTRAINT "animales_rescatado_por_personas_id_fk" FOREIGN KEY ("rescatado_por") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "animales" ADD CONSTRAINT "animales_hogar_actual_id_personas_id_fk" FOREIGN KEY ("hogar_actual_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boletos" ADD CONSTRAINT "boletos_rifa_id_rifas_campana_id_fk" FOREIGN KEY ("rifa_id") REFERENCES "public"."rifas"("campana_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boletos" ADD CONSTRAINT "boletos_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boletos" ADD CONSTRAINT "boletos_pago_id_pagos_id_fk" FOREIGN KEY ("pago_id") REFERENCES "public"."pagos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campanas" ADD CONSTRAINT "campanas_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversaciones" ADD CONSTRAINT "conversaciones_asignada_a_usuarios_id_fk" FOREIGN KEY ("asignada_a") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disponibilidades" ADD CONSTRAINT "disponibilidades_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enlaces" ADD CONSTRAINT "enlaces_publicacion_id_publicaciones_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicaciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enlaces" ADD CONSTRAINT "enlaces_aliado_id_personas_id_fk" FOREIGN KEY ("aliado_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estancias" ADD CONSTRAINT "estancias_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estancias" ADD CONSTRAINT "estancias_hogar_id_personas_id_fk" FOREIGN KEY ("hogar_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_estancia_id_estancias_id_fk" FOREIGN KEY ("estancia_id") REFERENCES "public"."estancias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_traslado_id_traslados_id_fk" FOREIGN KEY ("traslado_id") REFERENCES "public"."traslados"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_proveedor_id_personas_id_fk" FOREIGN KEY ("proveedor_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_pagado_por_personas_id_fk" FOREIGN KEY ("pagado_por") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_reembolso_id_reembolsos_id_fk" FOREIGN KEY ("reembolso_id") REFERENCES "public"."reembolsos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_comprobante_medio_id_medios_id_fk" FOREIGN KEY ("comprobante_medio_id") REFERENCES "public"."medios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hogares_temporales" ADD CONSTRAINT "hogares_temporales_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medios" ADD CONSTRAINT "medios_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_conversacion_id_conversaciones_id_fk" FOREIGN KEY ("conversacion_id") REFERENCES "public"."conversaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_plantilla_id_plantillas_whatsapp_id_fk" FOREIGN KEY ("plantilla_id") REFERENCES "public"."plantillas_whatsapp"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_aprobado_por_usuarios_id_fk" FOREIGN KEY ("aprobado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_pedido_hogar_id_pedidos_hogar_id_fk" FOREIGN KEY ("pedido_hogar_id") REFERENCES "public"."pedidos_hogar"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_suscripcion_id_suscripciones_id_fk" FOREIGN KEY ("suscripcion_id") REFERENCES "public"."suscripciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_comprobante_medio_id_medios_id_fk" FOREIGN KEY ("comprobante_medio_id") REFERENCES "public"."medios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_publicacion_id_publicaciones_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicaciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_enlace_id_enlaces_id_fk" FOREIGN KEY ("enlace_id") REFERENCES "public"."enlaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_referido_por_personas_id_fk" FOREIGN KEY ("referido_por") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos_hogar" ADD CONSTRAINT "pedidos_hogar_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos_hogar" ADD CONSTRAINT "pedidos_hogar_asignado_a_personas_id_fk" FOREIGN KEY ("asignado_a") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persona_roles" ADD CONSTRAINT "persona_roles_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicacion_medios" ADD CONSTRAINT "publicacion_medios_publicacion_id_publicaciones_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicacion_medios" ADD CONSTRAINT "publicacion_medios_medio_id_medios_id_fk" FOREIGN KEY ("medio_id") REFERENCES "public"."medios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_aprobada_por_usuarios_id_fk" FOREIGN KEY ("aprobada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redes_persona" ADD CONSTRAINT "redes_persona_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reembolsos" ADD CONSTRAINT "reembolsos_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reembolsos" ADD CONSTRAINT "reembolsos_comprobante_medio_id_medios_id_fk" FOREIGN KEY ("comprobante_medio_id") REFERENCES "public"."medios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reembolsos" ADD CONSTRAINT "reembolsos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respuestas_pedido" ADD CONSTRAINT "respuestas_pedido_pedido_id_pedidos_hogar_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos_hogar"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respuestas_pedido" ADD CONSTRAINT "respuestas_pedido_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rifas" ADD CONSTRAINT "rifas_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ADD CONSTRAINT "solicitudes_adopcion_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ADD CONSTRAINT "solicitudes_adopcion_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_aliado_id_personas_id_fk" FOREIGN KEY ("aliado_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_publicacion_id_publicaciones_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicaciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_enlace_id_enlaces_id_fk" FOREIGN KEY ("enlace_id") REFERENCES "public"."enlaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ADD CONSTRAINT "solicitudes_apoyo_mensaje_id_mensajes_id_fk" FOREIGN KEY ("mensaje_id") REFERENCES "public"."mensajes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_tarjeta_id_tarjetas_id_fk" FOREIGN KEY ("tarjeta_id") REFERENCES "public"."tarjetas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarjetas" ADD CONSTRAINT "tarjetas_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_conductor_id_personas_id_fk" FOREIGN KEY ("conductor_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "animal_eventos_animal_idx" ON "animal_eventos" USING btree ("animal_id","fecha");--> statement-breakpoint
CREATE UNIQUE INDEX "animales_slug_uq" ON "animales" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "animales_estado_idx" ON "animales" USING btree ("estado");--> statement-breakpoint
CREATE UNIQUE INDEX "boletos_rifa_numero_uq" ON "boletos" USING btree ("rifa_id","numero");--> statement-breakpoint
CREATE UNIQUE INDEX "campanas_slug_uq" ON "campanas" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "conversaciones_wa_id_uq" ON "conversaciones" USING btree ("wa_id");--> statement-breakpoint
CREATE INDEX "disponibilidades_persona_idx" ON "disponibilidades" USING btree ("persona_id","desde");--> statement-breakpoint
CREATE UNIQUE INDEX "enlaces_codigo_uq" ON "enlaces" USING btree ("codigo");--> statement-breakpoint
CREATE INDEX "estancias_animal_idx" ON "estancias" USING btree ("animal_id","desde");--> statement-breakpoint
CREATE INDEX "gastos_animal_idx" ON "gastos" USING btree ("animal_id");--> statement-breakpoint
CREATE INDEX "gastos_campana_idx" ON "gastos" USING btree ("campana_id");--> statement-breakpoint
CREATE INDEX "gastos_reembolso_idx" ON "gastos" USING btree ("pagado_por","estado_reembolso");--> statement-breakpoint
CREATE INDEX "medios_animal_idx" ON "medios" USING btree ("animal_id","orden");--> statement-breakpoint
CREATE UNIQUE INDEX "mensajes_wa_message_id_uq" ON "mensajes" USING btree ("wa_message_id");--> statement-breakpoint
CREATE INDEX "mensajes_conversacion_idx" ON "mensajes" USING btree ("conversacion_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "pagos_client_tx_uq" ON "pagos" USING btree ("client_transaction_id");--> statement-breakpoint
CREATE INDEX "pagos_campana_idx" ON "pagos" USING btree ("campana_id","estado");--> statement-breakpoint
CREATE INDEX "pagos_animal_idx" ON "pagos" USING btree ("animal_id","estado");--> statement-breakpoint
CREATE UNIQUE INDEX "personas_whatsapp_uq" ON "personas" USING btree ("whatsapp");--> statement-breakpoint
CREATE INDEX "personas_email_idx" ON "personas" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "plantillas_nombre_idioma_uq" ON "plantillas_whatsapp" USING btree ("nombre","idioma");--> statement-breakpoint
CREATE INDEX "publicaciones_estado_idx" ON "publicaciones" USING btree ("estado","programada_para");--> statement-breakpoint
CREATE UNIQUE INDEX "redes_persona_red_usuario_uq" ON "redes_persona" USING btree ("red","usuario");--> statement-breakpoint
CREATE INDEX "reembolsos_persona_idx" ON "reembolsos" USING btree ("persona_id","fecha");--> statement-breakpoint
CREATE INDEX "solicitudes_apoyo_aliado_idx" ON "solicitudes_apoyo" USING btree ("aliado_id","created_at");--> statement-breakpoint
CREATE INDEX "suscripciones_proximo_cobro_idx" ON "suscripciones" USING btree ("estado","proximo_cobro");