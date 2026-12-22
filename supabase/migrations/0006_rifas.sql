CREATE TYPE "public"."canal_venta_rifa" AS ENUM('whatsapp', 'instagram', 'en_persona', 'otro');--> statement-breakpoint
CREATE TYPE "public"."estado_venta_rifa" AS ENUM('apartada', 'pagada', 'anulada');--> statement-breakpoint
CREATE TABLE "ventas_rifa" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rifa_id" uuid NOT NULL,
	"canal" "canal_venta_rifa" NOT NULL,
	"nombre" text NOT NULL,
	"whatsapp" text,
	"instagram" text,
	"persona_id" uuid,
	"numeros" integer[] NOT NULL,
	"monto_centavos" integer NOT NULL,
	"metodo" "metodo_pago",
	"estado" "estado_venta_rifa" DEFAULT 'apartada' NOT NULL,
	"pago_id" uuid,
	"vendida_at" timestamp with time zone DEFAULT now() NOT NULL,
	"nota" text,
	"id_externo" text,
	"registrada_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ventas_rifa" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "boletos" ADD COLUMN "venta_id" uuid;--> statement-breakpoint
ALTER TABLE "ventas_rifa" ADD CONSTRAINT "ventas_rifa_rifa_id_rifas_campana_id_fk" FOREIGN KEY ("rifa_id") REFERENCES "public"."rifas"("campana_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventas_rifa" ADD CONSTRAINT "ventas_rifa_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventas_rifa" ADD CONSTRAINT "ventas_rifa_pago_id_pagos_id_fk" FOREIGN KEY ("pago_id") REFERENCES "public"."pagos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventas_rifa" ADD CONSTRAINT "ventas_rifa_registrada_por_usuarios_id_fk" FOREIGN KEY ("registrada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ventas_rifa_externo_uq" ON "ventas_rifa" USING btree ("rifa_id","id_externo");--> statement-breakpoint
CREATE INDEX "ventas_rifa_idx" ON "ventas_rifa" USING btree ("rifa_id","estado");--> statement-breakpoint
ALTER TABLE "boletos" ADD CONSTRAINT "boletos_venta_id_ventas_rifa_id_fk" FOREIGN KEY ("venta_id") REFERENCES "public"."ventas_rifa"("id") ON DELETE cascade ON UPDATE no action;