CREATE TABLE "premios_rifa" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rifa_id" uuid NOT NULL,
	"orden" integer NOT NULL,
	"nombre" text NOT NULL,
	"donante" text,
	"numero" integer,
	"venta_id" uuid,
	"avisado_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "premios_rifa" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "rifas" ALTER COLUMN "premio" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "premios_rifa" ADD CONSTRAINT "premios_rifa_rifa_id_rifas_campana_id_fk" FOREIGN KEY ("rifa_id") REFERENCES "public"."rifas"("campana_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "premios_rifa" ADD CONSTRAINT "premios_rifa_venta_id_ventas_rifa_id_fk" FOREIGN KEY ("venta_id") REFERENCES "public"."ventas_rifa"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "premios_rifa_orden_uq" ON "premios_rifa" USING btree ("rifa_id","orden");--> statement-breakpoint
CREATE UNIQUE INDEX "premios_rifa_numero_uq" ON "premios_rifa" USING btree ("rifa_id","numero");--> statement-breakpoint
INSERT INTO "premios_rifa" ("rifa_id", "orden", "nombre", "numero", "venta_id")
SELECT r."campana_id", 1, r."premio", r."numero_ganador", b."venta_id"
FROM "rifas" r
LEFT JOIN "boletos" b ON b."rifa_id" = r."campana_id" AND b."numero" = r."numero_ganador"
WHERE r."premio" IS NOT NULL;
