import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { PageHeader } from "@/components/ui";
import { Subnav } from "@/components/subnav";

export const metadata: Metadata = { title: { template: "%s · Contenido · Panel", default: "Contenido" } };

export default async function ContenidoLayout({ children }: { children: React.ReactNode }) {
  await requerirPermiso("contenido:ver");
  return (
    <>
      <PageHeader titulo="Contenido" descripcion="Ideas de video para encontrar hogares y recaudar, y lo que mejor funciona." />
      <Subnav
        etiqueta="Contenido"
        items={[
          { href: "/contenido", texto: "Guiones" },
          { href: "/contenido/aprendizajes", texto: "Lo que funciona" },
        ]}
      />
      {children}
    </>
  );
}
