"use client";

import { useState } from "react";
import { EVENTOS_CON_REFUERZO, EVENTOS_MANUALES, TIPO_EVENTO } from "@/lib/formato";
import { Campo, CampoSelect } from "./ui";

/**
 * Tipo de evento y, solo para vacunas y desparasitaciones, el producto y la
 * fecha del refuerzo (con ella el panel avisa cuando toca).
 */
export function CamposEvento({ hoy, tipoInicial = "atencion_veterinaria" }: { hoy: string; tipoInicial?: string }) {
  const [tipo, setTipo] = useState(tipoInicial);
  const conRefuerzo = (EVENTOS_CON_REFUERZO as readonly string[]).includes(tipo);
  return (
    <>
      <CampoSelect
        label="Tipo"
        name="tipo"
        opciones={EVENTOS_MANUALES.map((t): [string, string] => [t, TIPO_EVENTO[t]])}
        value={tipo}
        onChange={(e) => setTipo(e.target.value)}
      />
      {conRefuerzo && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Producto" name="producto" placeholder={tipo === "vacuna" ? "Triple felina, rabia…" : "Bravecto, Drontal…"} />
          <Campo label="Próximo refuerzo" name="proximaFecha" type="date" min={hoy} ayuda="El panel avisa cuando se acerca." />
        </div>
      )}
    </>
  );
}
