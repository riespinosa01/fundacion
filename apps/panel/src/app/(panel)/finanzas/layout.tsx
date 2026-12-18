import type { Metadata } from "next";
import { requerirPermiso } from "@/lib/sesion";
import { PageHeader } from "@/components/ui";
import { Subnav } from "@/components/subnav";

export const metadata: Metadata = { title: { template: "%s · Finanzas · Panel", default: "Finanzas" } };

export default async function FinanzasLayout({ children }: { children: React.ReactNode }) {
  await requerirPermiso("dinero:ver");
  return (
    <>
      <PageHeader titulo="Finanzas" descripcion="De dónde viene el dinero, en qué se va y cuánto podemos crecer." />
      <Subnav
        etiqueta="Finanzas"
        items={[
          { href: "/finanzas", texto: "Resumen" },
          { href: "/finanzas/movimientos", texto: "Movimientos" },
          { href: "/finanzas/costos", texto: "Costos" },
          { href: "/finanzas/metas", texto: "Metas" },
        ]}
      />
      {children}
    </>
  );
}
