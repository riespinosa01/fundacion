import Image from "next/image";
import Link from "next/link";
import type { AnimalWeb } from "@/lib/animales";
import { edadTexto } from "@/lib/animales";
import { es } from "@/content/es";

export function AnimalCard({ animal, prioridad = false }: { animal: AnimalWeb; prioridad?: boolean }) {
  const t = es.animal;
  const foto = animal.fotos[0];
  return (
    <article className="group overflow-hidden rounded-brand border border-border bg-surface transition-shadow hover:shadow-lg">
      <Link href={`/adopta/${animal.slug}`} className="block">
        <div className="relative aspect-square bg-surface-alt">
          <Image
            src={foto.url}
            alt={foto.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
            priority={prioridad}
            unoptimized={foto.url.endsWith(".svg")}
          />
          {t.estados[animal.estado] && (
            <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-accent">
              {t.estados[animal.estado]}
            </span>
          )}
        </div>
        <div className="p-5">
          <h3 className="text-xl font-semibold group-hover:text-primary">{animal.nombre}</h3>
          <p className="mt-1 text-sm text-muted">
            {t.especies[animal.especie]} · {t.sexos[animal.sexo]} · {edadTexto(animal.fechaNacimientoEstimada)}
          </p>
        </div>
      </Link>
    </article>
  );
}
