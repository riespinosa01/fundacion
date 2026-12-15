"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Dict } from "@/content/es";
import { botonClases } from "./ui";
import { track } from "./track";

/**
 * Página de retorno de Payphone. Confirma de inmediato: si no se confirma en 5 minutos,
 * Payphone reversa el pago. El ctoken (token de la tarjeta) llega en la URL.
 */
export function Confirmacion({ t, graciasHref, donaHref }: { t: Dict["confirmacion"]; graciasHref: string; donaHref: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const [estado, setEstado] = useState<"verificando" | "aprobado" | "rechazado">("verificando");
  const [mensaje, setMensaje] = useState(t.verificando);
  const enviado = useRef(false);

  useEffect(() => {
    if (enviado.current) return;
    enviado.current = true;
    const id = params.get("id");
    const clientTransactionId = params.get("clientTransactionId");
    if (!id || !clientTransactionId) {
      setEstado("rechazado");
      setMensaje(t.rechazado);
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/donaciones/confirmar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, clientTransactionId, ctoken: params.get("ctoken") }),
        });
        const data = await res.json();
        if (!res.ok || data.estado !== "aprobado") {
          setEstado("rechazado");
          setMensaje(t.rechazado);
          return;
        }
        setEstado("aprobado");
        track("purchase", { transaction_id: clientTransactionId, currency: "USD" });
        if (data.mensual && data.tarjetaGuardada === false) {
          setMensaje(t.sinTarjeta);
        } else {
          setMensaje(data.mensual ? t.aprobadoMensual : t.aprobado);
          setTimeout(() => router.replace(graciasHref), 1800);
        }
      } catch {
        setEstado("rechazado");
        setMensaje(t.rechazado);
      }
    })();
  }, [params, router, graciasHref, t]);

  return (
    <div className="mx-auto max-w-lg rounded-brand border border-border bg-surface p-8 text-center" aria-live="polite">
      <p className="text-xl font-semibold">{mensaje}</p>
      {estado === "rechazado" && (
        <a href={donaHref} className={botonClases("primary", "mt-6")}>{t.reintentar}</a>
      )}
      {estado === "aprobado" && (
        <a href={graciasHref} className={botonClases("outline", "mt-6")}>{t.volver}</a>
      )}
    </div>
  );
}
