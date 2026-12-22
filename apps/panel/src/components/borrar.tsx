"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import type { Plan } from "@/lib/dominio/borrado";
import { Formulario } from "./formulario";
import { botonClases } from "./ui";

type Resultado = { error?: string; ok?: string } | undefined;
export type ResultadoPlan = { error: string } | { plan: Plan };

function Lista({ titulo, items }: { titulo: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-sm font-medium">{titulo}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Botón "Borrar" con su confirmación. Al abrirse pide el plan al servidor:
 * dice qué se pierde, si en vez de borrar se archiva, o por qué no se puede y
 * qué hacer. El servidor lo vuelve a comprobar al confirmar.
 */
export function Borrar({
  id,
  etiqueta,
  plan: pedirPlan,
  accion,
  compacto = false,
}: {
  id: string;
  /** Qué se borra, para lectores de pantalla: "Borrar a Luna". */
  etiqueta: string;
  plan: (id: string) => Promise<ResultadoPlan>;
  accion: (previo: Resultado, form: FormData) => Promise<Resultado>;
  /** En filas de listas: texto más chico, misma área para el dedo. */
  compacto?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={etiqueta}
        aria-haspopup="dialog"
        onClick={() => setAbierto(true)}
        className={
          compacto
            ? "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-danger hover:bg-danger-soft"
            : botonClases("peligro", "min-h-11")
        }
      >
        Borrar
      </button>
      {abierto && <Dialogo id={id} pedirPlan={pedirPlan} accion={accion} cerrar={() => setAbierto(false)} />}
    </>
  );
}

function Dialogo({
  id,
  pedirPlan,
  accion,
  cerrar,
}: {
  id: string;
  pedirPlan: (id: string) => Promise<ResultadoPlan>;
  accion: (previo: Resultado, form: FormData) => Promise<Resultado>;
  cerrar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();
  const [r, setR] = useState<ResultadoPlan | null>(null);
  const [estado, enviar, pendiente] = useActionState(accion, undefined);

  useEffect(() => {
    ref.current?.showModal();
    let vigente = true;
    pedirPlan(id)
      .catch((): ResultadoPlan => ({ error: "No pudimos revisar qué depende de este registro. Revisa tu conexión e intenta de nuevo." }))
      .then((x) => {
        if (vigente) setR(x);
      });
    return () => {
      vigente = false;
    };
  }, [id, pedirPlan]);

  useEffect(() => {
    if (estado?.ok) cerrar();
  }, [estado, cerrar]);

  const plan = r && "plan" in r ? r.plan : null;
  const titulo = !r
    ? "Revisando…"
    : !plan || plan.modo === "bloqueado"
      ? plan
        ? `No se puede borrar «${plan.nombre}»`
        : "No se puede borrar"
      : plan.modo === "archivar"
        ? `¿Archivar «${plan.nombre}»?`
        : `¿Borrar «${plan.nombre}»?`;

  return (
    <dialog
      ref={ref}
      aria-labelledby={tituloId}
      onClose={cerrar}
      onCancel={(e) => pendiente && e.preventDefault()}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pendiente) cerrar();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-visible rounded-xl border border-border bg-surface p-0 text-left text-ink shadow-xl backdrop:bg-ink/50"
    >
      <div className="max-h-[85dvh] space-y-4 overflow-y-auto p-5" aria-busy={!r}>
        <h2 id={tituloId} className="font-display text-xl font-semibold [overflow-wrap:anywhere]">
          {titulo}
        </h2>

        {!r && <p className="text-sm text-muted">Buscando qué depende de este registro.</p>}
        {r && "error" in r && <p className="text-sm">{r.error}</p>}

        {plan?.modo === "bloqueado" && (
          <ul className="space-y-3">
            {plan.motivos.map((m) => (
              <li key={m.que} className="rounded-lg bg-warn-soft px-3 py-2 text-sm">
                <p className="font-semibold">{m.que}</p>
                <p className="mt-0.5">{m.hacer}</p>
              </li>
            ))}
          </ul>
        )}
        {plan?.modo === "archivar" && (
          <>
            <p className="text-sm">Hay registros que no se pueden perder, así que no se borra: se archiva. Lo puedes restaurar cuando quieras.</p>
            <Lista titulo="Qué cambia" items={plan.cambia} />
            <Lista titulo="Qué se conserva" items={plan.conserva} />
          </>
        )}
        {plan?.modo === "borrar" && (
          <>
            <p className="text-sm">Se borra para siempre: no se puede deshacer desde el panel.</p>
            <Lista titulo="Qué se pierde" items={plan.pierde} />
            <Lista titulo="Qué cambia" items={plan.cambia} />
          </>
        )}

        {estado?.error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {estado.error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={cerrar} disabled={pendiente} className={botonClases("secundario", "min-h-11")}>
            {plan && plan.modo !== "bloqueado" ? "Cancelar" : "Cerrar"}
          </button>
          {plan && plan.modo !== "bloqueado" && (
            <button
              type="button"
              disabled={pendiente}
              className={
                // Rojo solo para lo que no se puede deshacer.
                plan.modo === "archivar"
                  ? botonClases("primario", "min-h-11")
                  : "inline-flex min-h-11 items-center justify-center rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              }
              onClick={() => {
                const datos = new FormData();
                datos.set("id", id);
                datos.set("modo", plan.modo);
                startTransition(() => enviar(datos));
              }}
            >
              {plan.modo === "archivar" ? (pendiente ? "Archivando…" : "Archivar") : pendiente ? "Borrando…" : "Borrar para siempre"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Aviso en la ficha de algo archivado, con el botón para restaurarlo. */
export function AvisoArchivado({
  id,
  texto,
  accion,
}: {
  id: string;
  texto: string;
  /** Sin ella (por permisos) solo se muestra el aviso. */
  accion?: (previo: Resultado, form: FormData) => Promise<Resultado>;
}) {
  return (
    <div role="note" className="mb-5 space-y-3 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm">
      <p>{texto}</p>
      {accion && (
        <Formulario accion={accion} boton="Restaurar" variante="secundario" className="space-y-3">
          <input type="hidden" name="id" value={id} />
        </Formulario>
      )}
    </div>
  );
}
