import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { PageHeader, Tarjeta } from "@/components/ui";
import { AnimalForm } from "../animal-form";

export const metadata: Metadata = { title: "Nuevo animal" };

export default async function NuevoAnimal() {
  await requerirPermiso("animales:editar");
  return (
    <div className="max-w-3xl">
      <PageHeader titulo="Nuevo animal" volver={{ href: "/animales", texto: "Animales" }} />
      <Tarjeta>
        <AnimalForm />
      </Tarjeta>
    </div>
  );
}
