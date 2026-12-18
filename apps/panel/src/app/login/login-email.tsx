"use client";

import { useActionState, useState } from "react";
import { enviarCodigo, verificarCodigo } from "./acciones";
import { botonClases } from "@/components/ui";

const input =
  "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-[15px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export function LoginEmail() {
  const [email, setEmail] = useState("");
  const [envio, enviar, enviando] = useActionState(enviarCodigo, undefined);
  const [verif, verificar, verificando] = useActionState(verificarCodigo, undefined);
  const enviado = Boolean(envio?.ok);

  if (!enviado) {
    return (
      <form action={enviar} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Tu correo</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
          />
        </label>
        {envio?.error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{envio.error}</p>}
        <button type="submit" disabled={enviando} className={botonClases("primario", "w-full py-2.5")}>
          {enviando ? "Enviando…" : "Enviarme el acceso"}
        </button>
        <p className="text-xs text-muted">Sin contraseña: te mandamos un enlace y un código cada vez que entras.</p>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p role="status" className="rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">{envio?.ok}</p>
      <form action={verificar} className="space-y-4">
        <input type="hidden" name="email" value={email} />
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Código</span>
          <input
            name="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={10}
            required
            autoFocus
            className={`${input} tracking-[0.4em]`}
          />
        </label>
        {verif?.error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{verif.error}</p>}
        <button type="submit" disabled={verificando} className={botonClases("primario", "w-full py-2.5")}>
          {verificando ? "Verificando…" : "Entrar"}
        </button>
      </form>
      <form action={enviar}>
        <input type="hidden" name="email" value={email} />
        <button type="submit" disabled={enviando} className="text-sm text-primary hover:underline">
          {enviando ? "Enviando…" : "Enviar otro código"}
        </button>
      </form>
    </div>
  );
}
