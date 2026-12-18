CREATE TYPE "public"."estado_costo_previsto" AS ENUM('pendiente', 'cubierto', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."metrica_meta" AS ENUM('animales_a_cargo', 'adopciones', 'ingreso_recurrente', 'recaudacion', 'cobertura_mensual', 'reserva_meses');--> statement-breakpoint
CREATE TYPE "public"."prioridad" AS ENUM('urgente', 'alta', 'normal', 'baja');--> statement-breakpoint
CREATE TYPE "public"."recurrencia_costo" AS ENUM('unica', 'mensual');--> statement-breakpoint
CREATE TYPE "public"."tipo_usuario" AS ENUM('humano', 'agente');--> statement-breakpoint
ALTER TYPE "public"."categoria_gasto" ADD VALUE 'operacion' BEFORE 'otros';--> statement-breakpoint
ALTER TYPE "public"."categoria_gasto" ADD VALUE 'comisiones' BEFORE 'otros';--> statement-breakpoint
ALTER TYPE "public"."categoria_gasto" ADD VALUE 'difusion' BEFORE 'otros';--> statement-breakpoint
ALTER TYPE "public"."categoria_gasto" ADD VALUE 'personal' BEFORE 'otros';--> statement-breakpoint
CREATE TABLE "claves_api" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"prefijo" text NOT NULL,
	"hash_sha256" text NOT NULL,
	"ultimo_uso_at" timestamp with time zone,
	"revocada_at" timestamp with time zone,
	"creada_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "claves_api" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "costos_previstos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid,
	"campana_id" uuid,
	"categoria" "categoria_gasto" NOT NULL,
	"descripcion" text NOT NULL,
	"monto_centavos" integer NOT NULL,
	"recurrencia" "recurrencia_costo" NOT NULL,
	"prioridad" "prioridad" DEFAULT 'normal' NOT NULL,
	"estado" "estado_costo_previsto" DEFAULT 'pendiente' NOT NULL,
	"fecha" date,
	"hasta" date,
	"notas" text,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "costos_previstos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "metas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"titulo" text NOT NULL,
	"metrica" "metrica_meta" NOT NULL,
	"objetivo" integer NOT NULL,
	"desde" date NOT NULL,
	"hasta" date NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"notas" text,
	"registrado_por" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "metas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gastos" ADD COLUMN "metodo" "metodo_pago";--> statement-breakpoint
ALTER TABLE "gastos" ADD COLUMN "costo_previsto_id" uuid;--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "nota" text;--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "registrado_por" uuid;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "tipo" "tipo_usuario" DEFAULT 'humano' NOT NULL;--> statement-breakpoint
ALTER TABLE "claves_api" ADD CONSTRAINT "claves_api_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claves_api" ADD CONSTRAINT "claves_api_creada_por_usuarios_id_fk" FOREIGN KEY ("creada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "costos_previstos" ADD CONSTRAINT "costos_previstos_animal_id_animales_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "costos_previstos" ADD CONSTRAINT "costos_previstos_campana_id_campanas_id_fk" FOREIGN KEY ("campana_id") REFERENCES "public"."campanas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "costos_previstos" ADD CONSTRAINT "costos_previstos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metas" ADD CONSTRAINT "metas_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "claves_api_hash_uq" ON "claves_api" USING btree ("hash_sha256");--> statement-breakpoint
CREATE INDEX "costos_previstos_estado_idx" ON "costos_previstos" USING btree ("estado","recurrencia");--> statement-breakpoint
CREATE INDEX "costos_previstos_animal_idx" ON "costos_previstos" USING btree ("animal_id");--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_costo_previsto_id_costos_previstos_id_fk" FOREIGN KEY ("costo_previsto_id") REFERENCES "public"."costos_previstos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gastos_fecha_idx" ON "gastos" USING btree ("fecha");