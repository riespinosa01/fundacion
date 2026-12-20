CREATE TABLE "enlaces_ficha_medica" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"hash_sha256" text NOT NULL,
	"destinatario" text,
	"incluye_contacto_hogar" boolean DEFAULT false NOT NULL,
	"expira_at" timestamp with time zone NOT NULL,
	"revocado_at" timestamp with time zone,
	"accesos" integer DEFAULT 0 NOT NULL,
	"ultimo_acceso_at" timestamp with time zone,
	"creado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enlaces_ficha_medica" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "fichas_medicas" (
	"animal_id" uuid PRIMARY KEY NOT NULL,
	"alergias" text,
	"condiciones_cronicas" text,
	"advertencias_manejo" text,
	"alimentacion" text,
	"veterinario_id" uuid,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fichas_medicas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pesos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"kg" numeric(5, 2) NOT NULL,
	"nota" text,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pesos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tratamientos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"medicamento" text NOT NULL,
	"dosis" text,
	"frecuencia" text,
	"via" text,
	"desde" date NOT NULL,
	"hasta" date,
	"indicado_por" text,
	"notas" text,
	"terminado_at" timestamp with time zone,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tratamientos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "animal_eventos" ADD COLUMN "producto" text;--> statement-breakpoint
ALTER TABLE "animal_eventos" ADD COLUMN "proxima_fecha" date;--> statement-breakpoint
ALTER TABLE "enlaces_ficha_medica" ADD CONSTRAINT "enlaces_ficha_medica_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enlaces_ficha_medica" ADD CONSTRAINT "enlaces_ficha_medica_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fichas_medicas" ADD CONSTRAINT "fichas_medicas_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fichas_medicas" ADD CONSTRAINT "fichas_medicas_veterinario_id_personas_id_fk" FOREIGN KEY ("veterinario_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesos" ADD CONSTRAINT "pesos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesos" ADD CONSTRAINT "pesos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tratamientos" ADD CONSTRAINT "tratamientos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tratamientos" ADD CONSTRAINT "tratamientos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "enlaces_ficha_medica_hash_uq" ON "enlaces_ficha_medica" USING btree ("hash_sha256");--> statement-breakpoint
CREATE INDEX "enlaces_ficha_medica_animal_idx" ON "enlaces_ficha_medica" USING btree ("animal_id");--> statement-breakpoint
CREATE INDEX "pesos_animal_idx" ON "pesos" USING btree ("animal_id","fecha");--> statement-breakpoint
CREATE INDEX "tratamientos_animal_idx" ON "tratamientos" USING btree ("animal_id","desde");