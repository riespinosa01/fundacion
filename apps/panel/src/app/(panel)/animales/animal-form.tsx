import { schema } from "@/lib/db";
import { ESPECIE, ESTADO_ANIMAL, SEXO, TAMANO, hoyISO } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { BotonLink, Campo, CampoSelect, CampoTexto, Casilla } from "@/components/ui";
import { guardarAnimal } from "./acciones";

type Animal = typeof schema.animales.$inferSelect;

export function AnimalForm({ animal }: { animal?: Animal }) {
  const cancelar = animal ? `/animales/${animal.id}` : "/animales";
  return (
    <Formulario
      accion={guardarAnimal}
      boton={animal ? "Guardar cambios" : "Crear ficha"}
      className="space-y-6"
      extra={<BotonLink href={cancelar} variante="secundario">Cancelar</BotonLink>}
    >
      {animal && <input type="hidden" name="id" value={animal.id} />}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-muted">Datos básicos</legend>
        <Campo label="Nombre" name="nombre" required defaultValue={animal?.nombre} />
        <CampoSelect label="Especie" name="especie" opciones={ESPECIE} defaultValue={animal?.especie ?? "perro"} />
        <CampoSelect label="Sexo" name="sexo" opciones={SEXO} defaultValue={animal?.sexo ?? "desconocido"} />
        <CampoSelect label="Tamaño" name="tamano" opciones={TAMANO} vacio="Sin dato" defaultValue={animal?.tamano ?? ""} />
        <Campo
          label="Nacimiento (estimado)"
          name="fechaNacimientoEstimada"
          type="date"
          max={hoyISO()}
          defaultValue={animal?.fechaNacimientoEstimada ?? ""}
          ayuda="Aproximado: sirve para calcular la edad."
        />
        <Campo label="Color" name="color" defaultValue={animal?.color ?? ""} />
        {!animal && (
          <CampoSelect label="Estado inicial" name="estado" opciones={ESTADO_ANIMAL} defaultValue="rescatado" />
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-muted">Rescate y salud</legend>
        <Campo label="Fecha de rescate" name="fechaRescate" type="date" max={hoyISO()} defaultValue={animal?.fechaRescate ?? ""} />
        <Campo label="Sector del rescate" name="sectorRescate" placeholder="Barrio o parroquia" defaultValue={animal?.sectorRescate ?? ""} />
        <Campo label="Microchip" name="microchip" defaultValue={animal?.microchip ?? ""} />
        <div className="self-end pb-2">
          <Casilla label="Esterilizado" name="esterilizado" defaultChecked={animal?.esterilizado ?? false} />
        </div>
        <div className="sm:col-span-2">
          <CampoTexto label="Necesidades especiales" name="necesidadesEspeciales" defaultValue={animal?.necesidadesEspeciales ?? ""} />
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm font-semibold text-muted">Para la ficha pública</legend>
        <CampoTexto label="Historia" name="historia" rows={4} defaultValue={animal?.historia ?? ""} />
        <CampoTexto label="Personalidad" name="personalidad" defaultValue={animal?.personalidad ?? ""} />
      </fieldset>
    </Formulario>
  );
}
