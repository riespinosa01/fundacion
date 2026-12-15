ALTER TYPE "public"."estado_suscripcion" ADD VALUE 'pendiente' BEFORE 'activa';--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "es_recurrente" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "intento" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "respuesta_pasarela" jsonb;--> statement-breakpoint
ALTER TABLE "suscripciones" ADD COLUMN "metodo" "metodo_pago" DEFAULT 'transferencia' NOT NULL;--> statement-breakpoint
ALTER TABLE "tarjetas" ADD COLUMN "titular_cifrado" text;