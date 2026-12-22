import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requerirPermiso } from "@/lib/sesion";
import { listarRifas, fichaRifa } from "@/lib/dominio/rifas";
import { PageHeader } from "@/components/ui";
import { RifaForm } from "../../rifa-form";

export const metadata: Metadata = { title: "Editar rifa" };

export default async function EditarRifa({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await requerirPermiso("rifas:editar");
  const { id } = await params;
  if (!(await listarRifas(usuario)).some((x) => x.id === id)) notFound();
  const { rifa, ventas } = await fichaRifa(usuario, id);
  return (
    <div className="max-w-2xl">
      <PageHeader titulo={`Editar ${rifa.titulo}`} volver={{ href: `/rifas/${id}`, texto: rifa.titulo }} />
      <RifaForm rifa={rifa} fijos={ventas.length > 0} />
    </div>
  );
}
