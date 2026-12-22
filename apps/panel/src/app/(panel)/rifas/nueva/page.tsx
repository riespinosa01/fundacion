import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { PageHeader } from "@/components/ui";
import { RifaForm } from "../rifa-form";

export const metadata: Metadata = { title: "Nueva rifa" };

export default async function NuevaRifa() {
  await requerirPermiso("rifas:editar");
  return (
    <div className="max-w-2xl">
      <PageHeader titulo="Nueva rifa" descripcion="Queda en borrador hasta que abras la venta." volver={{ href: "/rifas", texto: "Rifas" }} />
      <RifaForm />
    </div>
  );
}
