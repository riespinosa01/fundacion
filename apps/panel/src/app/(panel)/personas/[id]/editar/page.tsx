import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { esUuid } from "@/lib/formato";
import { PageHeader, Tarjeta } from "@/components/ui";
import { PersonaForm } from "../../persona-form";

export const metadata: Metadata = { title: "Editar persona" };

export default async function EditarPersona({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await requerirPermiso("personas:editar");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const [persona] = await db().select().from(schema.personas).where(eq(schema.personas.id, id));
  if (!persona) notFound();
  const roles = await db()
    .select({ rol: schema.personaRoles.rol })
    .from(schema.personaRoles)
    .where(and(eq(schema.personaRoles.personaId, id), ne(schema.personaRoles.estado, "baja")));

  return (
    <div className="max-w-3xl">
      <PageHeader titulo={`Editar a ${persona.nombre}`} volver={{ href: `/personas/${id}`, texto: persona.nombre }} />
      <Tarjeta>
        <PersonaForm
          persona={persona}
          rolesActivos={roles.map((r) => r.rol)}
          conContacto={usuario.permisos.has("personas:contacto")}
        />
      </Tarjeta>
    </div>
  );
}
