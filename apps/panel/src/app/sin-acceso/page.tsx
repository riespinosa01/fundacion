import type { Metadata } from "next";
import { salir } from "../login/acciones";
import { BotonEnviar } from "@/components/formulario";

export const metadata: Metadata = { title: "Sin acceso" };

export default function SinAcceso() {
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="max-w-sm text-center">
        <h1 className="font-display text-2xl font-semibold">Tu cuenta no tiene acceso</h1>
        <p className="mt-2 text-muted">
          Entraste con un correo que no está dado de alta en el panel, o tu acceso fue desactivado. Pide a quien
          administra el panel que te agregue.
        </p>
        <form action={salir} className="mt-6">
          <BotonEnviar variante="secundario">Salir</BotonEnviar>
        </form>
      </div>
    </main>
  );
}
