import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { esUuid } from "@/lib/formato";
import { PageHeader, Tarjeta } from "@/components/ui";
import { AnimalForm } from "../../animal-form";

export const metadata: Metadata = { title: "Editar animal" };

export default async function EditarAnimal({ params }: { params: Promise<{ id: string }> }) {
  await requerirPermiso("animales:editar");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const [animal] = await db().select().from(schema.animales).where(eq(schema.animales.id, id));
  if (!animal) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader titulo={`Editar a ${animal.nombre}`} volver={{ href: `/animales/${id}`, texto: animal.nombre }} />
      <Tarjeta>
        <AnimalForm animal={animal} />
      </Tarjeta>
    </div>
  );
}
