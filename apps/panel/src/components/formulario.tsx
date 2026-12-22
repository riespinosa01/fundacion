"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { botonClases, type Variante } from "./ui";

type Resultado = { error?: string; ok?: string } | undefined;

/**
 * Formulario ligado a una acción del servidor `(previo, formData) => Resultado`.
 * Muestra el error o la confirmación que devuelve la acción. Si la acción
 * redirige, no hay mensaje.
 */
export function Formulario({
  accion,
  children,
  boton = "Guardar",
  variante = "primario",
  className = "space-y-4",
  extra,
  limpiarAlGuardar = true,
  confirmar,
}: {
  accion: (previo: Resultado, form: FormData) => Promise<Resultado>;
  children?: ReactNode;
  boton?: string;
  variante?: Variante;
  className?: string;
  /** Botones adicionales junto al de enviar (p. ej. Cancelar). */
  extra?: ReactNode;
  /** false: tras guardar, los campos quedan con lo enviado (formularios de edición). */
  limpiarAlGuardar?: boolean;
  /** Pregunta antes de enviar, para lo que no se puede deshacer. */
  confirmar?: string;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, undefined);
  const ref = useRef<HTMLFormElement>(null);

  // Con `action={...}` React vacía el formulario después de cada envío, también
  // cuando la acción devuelve un error, y se pierde lo escrito. Por eso se envía
  // a mano y solo se limpia cuando la acción confirma (`ok`).
  useEffect(() => {
    if (estado?.ok && limpiarAlGuardar) ref.current?.reset();
  }, [estado, limpiarAlGuardar]);

  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirmar && !window.confirm(confirmar)) return;
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      {children}
      {estado?.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {estado.error}
        </p>
      )}
      {estado?.ok && (
        <p role="status" className="rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok [overflow-wrap:anywhere]">
          {estado.ok}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pendiente} className={botonClases(variante)}>
          {pendiente ? "Guardando…" : boton}
        </button>
        {extra}
      </div>
    </form>
  );
}

/** Botón de envío para formularios simples con `action={...}` directo. */
export function BotonEnviar({ children, variante = "primario", className = "" }: { children: ReactNode; variante?: Variante; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={botonClases(variante, className)}>
      {pending ? "…" : children}
    </button>
  );
}
