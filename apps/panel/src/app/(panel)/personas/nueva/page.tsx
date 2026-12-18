import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { PageHeader, Tarjeta } from "@/components/ui";
import { PersonaForm } from "../persona-form";

export const metadata: Metadata = { title: "Nueva persona" };

export default async function NuevaPersona({ searchParams }: { searchParams: Promise<{ rol?: string }> }) {
  const usuario = await requerirPermiso("personas:editar");
  const { rol } = await searchParams;
  return (
    <div className="max-w-3xl">
      <PageHeader titulo="Nueva persona" volver={{ href: "/personas", texto: "Personas" }} />
      <Tarjeta>
        <PersonaForm conContacto={usuario.permisos.has("personas:contacto")} rolInicial={rol} />
      </Tarjeta>
    </div>
  );
}
