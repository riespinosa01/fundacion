CREATE TYPE "public"."estado_guion" AS ENUM('sugerido', 'grabado', 'publicado', 'descartado');--> statement-breakpoint
CREATE TYPE "public"."objetivo_guion" AS ENUM('presentar', 'hogar_temporal', 'adopcion', 'recaudar', 'celebrar');--> statement-breakpoint
CREATE TYPE "public"."tipo_aprendizaje" AS ENUM('referencia', 'preferencia');--> statement-breakpoint
CREATE TABLE "aprendizajes_contenido" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" "tipo_aprendizaje" NOT NULL,
	"titulo" text NOT NULL,
	"contenido" text NOT NULL,
	"por_que" text,
	"resultados" text,
	"enlace" text,
	"objetivo" "objetivo_guion",
	"guion_id" uuid,
	"activo" boolean DEFAULT true NOT NULL,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aprendizajes_contenido" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "guiones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid,
	"objetivo" "objetivo_guion" NOT NULL,
	"estado" "estado_guion" DEFAULT 'sugerido' NOT NULL,
	"titulo" text NOT NULL,
	"motivo" text,
	"ganchos" text[] DEFAULT '{}' NOT NULL,
	"escenas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tomas" text[] DEFAULT '{}' NOT NULL,
	"texto_publicacion" text,
	"historias" text[] DEFAULT '{}' NOT NULL,
	"por_confirmar" text[] DEFAULT '{}' NOT NULL,
	"preguntas" text[] DEFAULT '{}' NOT NULL,
	"respuestas" text,
	"respuesta_pendiente" boolean DEFAULT false NOT NULL,
	"version_final" text,
	"enlace_publicado" text,
	"publicado_at" timestamp with time zone,
	"resultados" text,
	"motivo_descarte" text,
	"tarea" text,
	"creado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guiones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "aprendizajes_contenido" ADD CONSTRAINT "aprendizajes_contenido_guion_id_guiones_id_fk" FOREIGN KEY ("guion_id") REFERENCES "public"."guiones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aprendizajes_contenido" ADD CONSTRAINT "aprendizajes_contenido_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guiones" ADD CONSTRAINT "guiones_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guiones" ADD CONSTRAINT "guiones_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guiones_estado_idx" ON "guiones" USING btree ("estado","created_at");--> statement-breakpoint
CREATE INDEX "guiones_animal_idx" ON "guiones" USING btree ("animal_id");