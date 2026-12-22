"use client";

import { useState } from "react";
import { Campo, botonClases } from "@/components/ui";
import { MAX_PREMIOS } from "@/lib/rifas";

type Fila = { clave: number; nombre: string; donante: string };

/** Lista de premios de una rifa. Viaja en un solo campo `premios`, como JSON y en orden. */
export function PremiosCampos({ iniciales }: { iniciales?: { nombre: string; donante: string | null }[] }) {
  const [filas, setFilas] = useState<Fila[]>(() =>
    (iniciales?.length ? iniciales : [{ nombre: "", donante: null }]).map((x, i) => ({ clave: i, nombre: x.nombre, donante: x.donante ?? "" })),
  );
  const cambiar = (clave: number, cambio: Partial<Fila>) => setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambio } : f)));
  const agregar = () => setFilas((fs) => [...fs, { clave: Math.max(-1, ...fs.map((f) => f.clave)) + 1, nombre: "", donante: "" }]);
  return (
    <fieldset>
      <legend className="text-sm font-medium">Premios</legend>
      <p className="mt-1 text-xs text-muted">En orden: el primer número que salga gana el premio 1. Quién lo donó se muestra en el tablero público.</p>
      <input type="hidden" name="premios" value={JSON.stringify(filas.map(({ nombre, donante }) => ({ nombre, donante })))} />
      <ol className="mt-3 space-y-3">
        {filas.map((f, i) => (
          <li key={f.clave} className="rounded-lg border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label={`Premio ${i + 1}`} required maxLength={200} value={f.nombre} onChange={(e) => cambiar(f.clave, { nombre: e.target.value })} />
              <Campo label="Lo dona (opcional)" value={f.donante} onChange={(e) => cambiar(f.clave, { donante: e.target.value })} />
            </div>
            {filas.length > 1 && (
              <button type="button" aria-label={`Quitar premio ${i + 1}`} onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))} className="mt-2 text-sm font-medium text-danger hover:underline">
                Quitar
              </button>
            )}
          </li>
        ))}
      </ol>
      <button type="button" disabled={filas.length >= MAX_PREMIOS} onClick={agregar} className={botonClases("secundario", "mt-3")}>
        Agregar premio
      </button>
    </fieldset>
  );
}
