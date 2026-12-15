"use client";
/**
 * Monta la Cajita de pagos de Payphone (widget hospedado por Payphone).
 * Adaptado de deley (src/components/billing/payphone-cajita.tsx). v2.0: la v1.1 no completaba
 * el 3DS con tokenización. Al pagar, Payphone redirige a responseUrl con ?id&clientTransactionId&ctoken.
 */
import { useEffect, useId, useState } from "react";

const CDN = "https://cdn.payphonetodoesposible.com/box/v2.0";

type Config = Record<string, unknown>;
declare global {
  interface Window {
    PPaymentButtonBox?: new (c: Config) => { render: (id: string) => void };
  }
}

function cargar(tag: "script" | "link", id: string, url: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.getElementById(id)) return resolve();
    const el = document.createElement(tag);
    el.id = id;
    if (tag === "script") {
      (el as HTMLScriptElement).src = url;
      (el as HTMLScriptElement).async = true;
    } else {
      (el as HTMLLinkElement).rel = "stylesheet";
      (el as HTMLLinkElement).href = url;
    }
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
    document.head.appendChild(el);
  });
}

export function PayphoneCajita({ config, onError }: { config: Config; onError: (m: string) => void }) {
  const id = `pp-${useId().replace(/:/g, "")}`;
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        await Promise.all([
          cargar("link", "pp-css", `${CDN}/payphone-payment-box.css`),
          cargar("script", "pp-js", `${CDN}/payphone-payment-box.js`),
        ]);
        for (let i = 0; i < 50 && !window.PPaymentButtonBox; i++) await new Promise((r) => setTimeout(r, 100));
        if (cancelado) return;
        if (!window.PPaymentButtonBox) throw new Error("Payphone no respondió");
        // Solo tarjeta: el pago con saldo Payphone no deja token para la mensualidad.
        new window.PPaymentButtonBox({
          ...config,
          defaultMethod: "card",
          showPayphonePayment: false,
          showPaymentMethodSelector: false,
        }).render(id);
        setListo(true);
      } catch (e) {
        onError(e instanceof Error ? e.message : "Error");
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [config, id, onError]);

  return (
    <div>
      {!listo && <p className="text-sm text-muted">…</p>}
      <div id={id} />
    </div>
  );
}
