import type { Metadata } from "next";
import { BotonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Sin permiso" };

export default function SinPermiso() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-2xl font-semibold">No tienes permiso para ver esto</h1>
      <p className="mt-2 text-muted">Tus roles no incluyen esta sección. Si la necesitas, pídela a quien administra el panel.</p>
      <BotonLink href="/" variante="secundario" className="mt-6">
        Volver al inicio
      </BotonLink>
    </div>
  );
}
