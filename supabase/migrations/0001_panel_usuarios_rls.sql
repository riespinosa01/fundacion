CREATE TYPE "public"."rol_usuario" AS ENUM('admin', 'coordinacion', 'finanzas', 'contenido', 'voluntariado');--> statement-breakpoint
ALTER TABLE "aliados" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "animal_eventos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "animales" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "auditoria" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "boletos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "campanas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "conversaciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "disponibilidades" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "enlaces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "estancias" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fundacion" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gastos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "hogares_temporales" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "medios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mensajes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pagos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pedidos_hogar" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "persona_roles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "personas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "plantillas_whatsapp" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "publicacion_medios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "publicaciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "redes_persona" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reembolsos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "respuestas_pedido" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "rifas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "solicitudes_apoyo" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "suscripciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tarjetas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "traslados" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "usuarios" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "auth_user_id" uuid;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "roles" "rol_usuario"[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "activo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "ultimo_acceso_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_auth_user_id_unique" UNIQUE("auth_user_id");