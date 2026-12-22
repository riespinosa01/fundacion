import type { Metadata } from "next";
import { and, asc, isNull, notInArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { ESTADO_ANIMAL } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { BotonLink, Campo, CampoSelect, CampoTexto, PageHeader, Tarjeta } from "@/components/ui";
import { crearSolicitud } from "../acciones";

export const metadata: Metadata = { title: "Registrar solicitud" };

export default async function NuevaSolicitud({ searchParams }: { searchParams: Promise<{ animal?: string }> }) {
  const usuario = await requerirPermiso("adopciones:editar");
  const { animal } = await searchParams;
  const [animales, personas] = await Promise.all([
    db()
      .select({ id: schema.animales.id, nombre: schema.animales.nombre, slug: schema.animales.slug, estado: schema.animales.estado })
      .from(schema.animales)
      .where(and(notInArray(schema.animales.estado, ["adoptado", "fallecido"]), isNull(schema.animales.archivadoAt)))
      .orderBy(asc(schema.animales.nombre)),
    db()
      .select({ id: schema.personas.id, nombre: schema.personas.nombre, sector: schema.personas.sector })
      .from(schema.personas)
      .where(isNull(schema.personas.archivadoAt))
      .orderBy(asc(schema.personas.nombre)),
  ]);

  const vistos = new Set<string>();
  const repetidos = new Set(animales.map((a) => a.nombre).filter((n) => vistos.has(n) || !vistos.add(n)));

  return (
    <div className="max-w-2xl">
      <PageHeader
        titulo="Registrar solicitud"
        descripcion="Para las que llegan por WhatsApp, redes o en persona. Las del formulario de la web se crean solas."
        volver={{ href: "/adopciones", texto: "Adopciones" }}
      />
      <Tarjeta>
        <Formulario
          accion={crearSolicitud}
          boton="Registrar"
          className="space-y-5"
          extra={<BotonLink href="/adopciones" variante="secundario">Cancelar</BotonLink>}
        >
          <CampoSelect
            label="Animal"
            name="animalId"
            required
            vacio="Elige…"
            defaultValue={animal ?? ""}
            opciones={animales.map((a): [string, string] => [
              a.id,
              `${a.nombre}${repetidos.has(a.nombre) ? ` · ${a.slug}` : ""} (${ESTADO_ANIMAL[a.estado].toLowerCase()})`,
            ])}
          />
          <CampoSelect
            label="Persona"
            name="personaId"
            vacio="Alguien nuevo (escribe sus datos abajo)"
            opciones={personas.map((p): [string, string] => [p.id, p.sector ? `${p.nombre} (${p.sector})` : p.nombre])}
          />
          <fieldset className="grid gap-4 rounded-lg border border-dashed border-border p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm text-muted">Si es alguien nuevo</legend>
            <Campo label="Nombre" name="nombre" />
            {usuario.permisos.has("personas:contacto") && <Campo label="WhatsApp" name="whatsapp" inputMode="tel" placeholder="0991234567" />}
          </fieldset>
          <CampoTexto label="Notas internas" name="notasInternas" rows={4} placeholder="Lo que contó: vivienda, quién vive en casa, otros animales…" />
        </Formulario>
      </Tarjeta>
    </div>
  );
}
