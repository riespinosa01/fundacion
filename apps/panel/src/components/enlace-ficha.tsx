"use client";

import { startTransition, useActionState, useState } from "react";
import type { ResultadoEnlace } from "@/app/(panel)/animales/acciones";
import { DURACION_ENLACE, fechaHora } from "@/lib/formato";
import { Campo, CampoSelect, Casilla, botonClases } from "./ui";

/**
 * Crea un enlace de solo lectura a la ficha médica y lo muestra una vez, con
 * botones para copiarlo o mandarlo por WhatsApp.
 */
export function CrearEnlaceFicha({
  accion,
  animalId,
  animal,
  puedeContacto,
  tieneHogar,
}: {
  accion: (previo: ResultadoEnlace, form: FormData) => Promise<ResultadoEnlace>;
  animalId: string;
  animal: string;
  puedeContacto: boolean;
  tieneHogar: boolean;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, undefined);
  const [copiado, setCopiado] = useState(false);

  if (estado?.url) {
    const mensaje = `Ficha médica de ${animal}: ${estado.url}`;
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium">Enlace listo. Cópialo ahora: no se vuelve a mostrar.</p>
        <p className="rounded-lg bg-surface-alt px-3 py-2 font-mono text-xs [overflow-wrap:anywhere]">{estado.url}</p>
        <p className="text-xs text-muted">Vence el {fechaHora(estado.expiraAt)}.</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={botonClases("primario")}
            onClick={async () => {
              await navigator.clipboard.writeText(estado.url!);
              setCopiado(true);
            }}
          >
            {copiado ? "Copiado" : "Copiar enlace"}
          </button>
          <a className={botonClases("secundario")} href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">
            Enviar por WhatsApp
          </a>
          <button type="button" className={botonClases("fantasma")} onClick={() => location.reload()}>
            Crear otro
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <input type="hidden" name="animalId" value={animalId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo label="Para quién" name="destinatario" placeholder="Dra. Pérez, hogar de Ana…" />
        <CampoSelect label="Vence en" name="dias" opciones={DURACION_ENLACE} defaultValue="7" />
      </div>
      {puedeContacto && tieneHogar && (
        <Casilla
          label="Incluir el contacto del hogar"
          name="incluyeContactoHogar"
          ayuda="Nombre, sector y WhatsApp de quien lo cuida ahora, para que el veterinario coordine la visita."
        />
      )}
      {estado?.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {estado.error}
        </p>
      )}
      <button type="submit" disabled={pendiente} className={botonClases("primario")}>
        {pendiente ? "Creando…" : "Crear enlace"}
      </button>
    </form>
  );
}
