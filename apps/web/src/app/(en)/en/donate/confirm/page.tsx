import { Suspense } from "react";
import { en } from "@/content/en";
import { rutas } from "@/lib/routes";
import { buildMetadata } from "@/lib/seo";
import { Confirmacion } from "@/components/confirmacion";
import { Container } from "@/components/ui";

export const metadata = buildMetadata({ lang: "en", path: rutas.en.donaConfirmacion, title: en.confirmacion.metaTitulo, description: "", noindex: true });

export default function Page() {
  return (
    <Container className="py-20">
      <Suspense>
        <Confirmacion t={en.confirmacion} graciasHref={rutas.en.donaGracias} donaHref={rutas.en.dona} />
      </Suspense>
    </Container>
  );
}
