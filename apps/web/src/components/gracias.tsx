import type { Dict } from "@/content/es";
import { whatsappLink } from "@/content/site";
import { ButtonLink, Container } from "./ui";

export function Gracias({ t, inicio, compartirTexto }: { t: Dict["gracias"]; inicio: string; compartirTexto: string }) {
  return (
    <Container className="max-w-2xl py-24 text-center">
      <h1 className="text-4xl font-semibold sm:text-5xl">{t.titulo}</h1>
      <p className="mt-5 text-lg text-muted">{t.texto}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={whatsappLink(compartirTexto)} target="_blank" rel="noopener" className="inline-flex items-center rounded-full bg-accent px-6 py-3 font-semibold text-on-accent">
          {t.compartir}
        </a>
        <ButtonLink href={inicio} variante="outline">{t.volver}</ButtonLink>
      </div>
    </Container>
  );
}
