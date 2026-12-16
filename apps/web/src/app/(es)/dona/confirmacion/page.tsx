import { Suspense } from "react";
import { es } from "@/content/es";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Confirmacion } from "@/components/confirmacion";
import { Container } from "@/components/ui";

export const metadata = buildMetadata({ lang: "es", path: rutas.es.donaConfirmacion, title: es.confirmacion.metaTitulo, description: "", noindex: true });

export default function Page() {
  return (
    <Container className="py-20">
      <Suspense>
        <Confirmacion t={es.confirmacion} graciasHref={rutas.es.donaGracias} donaHref={rutas.es.dona} />
      </Suspense>
    </Container>
  );
}
