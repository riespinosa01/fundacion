ALTER TABLE "solicitudes_adopcion" ADD COLUMN "asignada_a" uuid;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ADD COLUMN "motivo_cierre" text;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ADD COLUMN "concretada_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "solicitudes_adopcion" ADD CONSTRAINT "solicitudes_adopcion_asignada_a_usuarios_id_fk" FOREIGN KEY ("asignada_a") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "solicitudes_adopcion_estado_idx" ON "solicitudes_adopcion" USING btree ("estado","created_at");