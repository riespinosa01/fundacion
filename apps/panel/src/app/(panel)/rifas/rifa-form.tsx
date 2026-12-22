import { and, asc, eq, isNull, notInArray, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { Formulario } from "@/components/formulario";
import { BotonLink, Campo, CampoSelect, CampoTexto, Tarjeta } from "@/components/ui";
import type { fichaRifa } from "@/lib/dominio/rifas";
import { PremiosCampos } from "./premios-campos";
import { guardarRifa } from "./acciones";

type Rifa = Awaited<ReturnType<typeof fichaRifa>>["rifa"];

/** `fijos`: ya hay ventas, así que precio y cantidad no se cambian. */
export async function RifaForm({ rifa, fijos = false }: { rifa?: Rifa; fijos?: boolean }) {
  const a = schema.animales;
  const animales = await db()
    .select({ id: a.id, nombre: a.nombre, slug: a.slug })
    .from(a)
    .where(or(and(notInArray(a.estado, ["adoptado", "fallecido"]), isNull(a.archivadoAt)), rifa?.animalId ? eq(a.id, rifa.animalId) : undefined))
    .orderBy(asc(a.nombre));
  const dia = rifa?.fechaSorteo?.toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });
  return (
    <Tarjeta>
      <Formulario
        accion={guardarRifa}
        boton={rifa ? "Guardar" : "Crear rifa"}
        className="space-y-5"
        extra={<BotonLink href={rifa ? `/rifas/${rifa.id}` : "/rifas"} variante="secundario">Cancelar</BotonLink>}
      >
        {rifa && <input type="hidden" name="id" value={rifa.id} />}
        <Campo label="Nombre" name="titulo" required maxLength={120} defaultValue={rifa?.titulo} placeholder="Rifa por Kira" />
        <PremiosCampos iniciales={rifa?.premios} />
        <CampoSelect label="Se recauda para" name="animalId" vacio="La fundación en general" defaultValue={rifa?.animalId ?? ""} opciones={animales.map((x): [string, string] => [x.id, `${x.nombre} (${x.slug})`])} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo label="Precio de cada número ($)" name="precio" inputMode="decimal" required readOnly={fijos} defaultValue={rifa ? (rifa.precioCentavos / 100).toFixed(2) : "2.00"} ayuda={fijos ? "Ya hay ventas: no se puede cambiar." : undefined} />
          <Campo label="Cuántos números" name="total" type="number" min={2} max={10000} required readOnly={fijos} defaultValue={rifa?.total ?? 1000} ayuda={fijos ? "Ya hay ventas: no se puede cambiar." : "Van del 1 al total."} />
        </div>
        <CampoTexto label="Descripción pública (opcional)" name="descripcion" defaultValue={rifa?.descripcion ?? ""} placeholder="Para qué se va a usar lo recaudado." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo label="Fecha del sorteo (opcional)" name="fechaSorteo" type="date" defaultValue={dia} />
          <Campo label="Cómo se sortea (opcional)" name="metodoSorteo" defaultValue={rifa?.metodoSorteo ?? ""} placeholder="En vivo por Instagram" />
        </div>
      </Formulario>
    </Tarjeta>
  );
}
