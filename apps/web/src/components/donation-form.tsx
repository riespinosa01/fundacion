"use client";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { es } from "@/content/es";
import { en } from "@/content/en";
import { PayphoneCajita } from "./payphone-cajita";
import { botonClases } from "./ui";
import { track } from "./track";

type Cuenta = { banco: string; tipo: string; numero: string; titular: string; identificacion: string };

const PAISES = ["EC", "US", "CA", "CO", "PE", "MX", "AR", "CL", "ES", "GB", "DE", "FR", "IT"];

const campo = "w-full rounded-brand-sm border border-border bg-surface px-3.5 py-2.5 text-base outline-none focus:border-primary";
const etiqueta = "mb-1.5 block text-sm font-medium";

export function DonationForm(props: {
  lang: "es" | "en";
  terminosHref: string;
  payphoneActivo: boolean;
  montosMensuales: readonly number[];
  montosUnicos: readonly number[];
  montoMinimo: number;
  frecuenciaInicial: "mensual" | "unica";
  animal: { slug: string; nombre: string } | null;
  cuentas: readonly Cuenta[];
  whatsappComprobante: string;
  emailContacto: string;
}) {
  const { lang } = props;
  const t = lang === "es" ? es.form : en.form;
  const [frecuencia, setFrecuencia] = useState(props.frecuenciaInicial);
  const montos = frecuencia === "mensual" ? props.montosMensuales : props.montosUnicos;
  const [monto, setMonto] = useState<number | null>(montos[1] ?? montos[0]);
  const [otro, setOtro] = useState("");
  const [animal, setAnimal] = useState(props.animal);
  const [metodo, setMetodo] = useState<"tarjeta" | "transferencia">(props.payphoneActivo ? "tarjeta" : "transferencia");
  const [paso, setPaso] = useState<1 | 2>(1);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<
    { tipo: "transferencia"; demo?: boolean } | { tipo: "payphone"; config: Record<string, unknown> } | null
  >(null);

  const montoFinal = otro ? Math.round(Number(otro.replace(",", ".")) * 100) / 100 : monto;
  const formato = useMemo(() => {
    const locale = lang === "es" ? "es-EC" : "en-US";
    const entero = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
    const decimal = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
    // "$10" en vez de "$10,00": más corto en el botón y más fácil de leer.
    return { format: (n: number) => (Number.isInteger(n) ? entero : decimal).format(n) };
  }, [lang]);
  const nombresPais = useMemo(() => new Intl.DisplayNames([lang], { type: "region" }), [lang]);
  const onCajitaError = useCallback(() => setError(t.errorGenerico), [t.errorGenerico]);

  const montoValido = !!montoFinal && Number.isFinite(montoFinal) && montoFinal >= props.montoMinimo;
  const resumen = montoFinal ? t.resumen(formato.format(montoFinal), frecuencia === "mensual") : "";

  /** Lleva el inicio de la tarjeta a la vista si quedó arriba (al cambiar de paso en móvil). */
  function mostrarTarjeta() {
    requestAnimationFrame(() => {
      const el = document.getElementById("formulario");
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function irAPaso2() {
    setError(null);
    if (!montoValido) {
      setError(t.errorMonto);
      return;
    }
    setPaso(2);
    mostrarTarjeta();
    track("donation_amount", { value: montoFinal, currency: "USD", frecuencia });
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!montoFinal || !montoValido) {
      setError(t.errorMonto);
      setPaso(1);
      return;
    }
    const f = new FormData(e.currentTarget);
    const utm = new URLSearchParams(window.location.search);
    setEnviando(true);
    try {
      const res = await fetch("/api/donaciones/preparar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frecuencia,
          montoCentavos: Math.round(montoFinal * 100),
          metodo,
          nombre: f.get("nombre"),
          email: f.get("email"),
          whatsapp: f.get("whatsapp") || "",
          pais: f.get("pais"),
          idioma: lang,
          animalSlug: animal?.slug ?? "",
          consentimientoEmail: f.get("consentimientoEmail") === "on",
          aceptaTerminos: f.get("aceptaTerminos") === "on",
          utmSource: utm.get("utm_source") ?? undefined,
          utmMedium: utm.get("utm_medium") ?? undefined,
          utmCampaign: utm.get("utm_campaign") ?? undefined,
          website: f.get("website") || undefined,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setResultado(data);
      mostrarTarjeta();
      track(data.tipo === "payphone" ? "begin_checkout" : "donation_pledge", {
        value: montoFinal,
        currency: "USD",
        frecuencia,
      });
    } catch {
      setError(t.errorGenerico);
    } finally {
      setEnviando(false);
    }
  }

  if (resultado?.tipo === "payphone") {
    return (
      <div className="space-y-4">
        <p className="text-lg font-semibold">{t.resumen(formato.format(montoFinal ?? 0), frecuencia === "mensual")}</p>
        <p className="text-sm text-muted">{t.pagarCon}</p>
        <PayphoneCajita config={resultado.config} onError={onCajitaError} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <p className="text-xs text-muted">{t.seguridad}</p>
      </div>
    );
  }

  if (resultado?.tipo === "transferencia") {
    return (
      <div className="space-y-5" aria-live="polite">
        {resultado.demo && <p className="rounded-brand-sm bg-warning-soft p-3 text-sm">{t.demo}</p>}
        <h3 className="text-2xl font-semibold">{t.transferenciaTitulo}</h3>
        <p className="text-muted">
          {t.transferenciaTexto} {frecuencia === "mensual" && t.transferenciaMensual}
        </p>
        <p className="text-lg font-semibold">{t.resumen(formato.format(montoFinal ?? 0), frecuencia === "mensual")}</p>
        {props.cuentas.map((c) => (
          <dl key={c.numero} className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-brand-sm border border-border p-4 text-sm">
            <dt className="text-muted">{t.banco}</dt><dd className="font-medium">{c.banco}</dd>
            <dt className="text-muted">{t.tipoCuenta}</dt><dd className="font-medium">{c.tipo}</dd>
            <dt className="text-muted">{t.numeroCuenta}</dt><dd className="font-mono font-medium">{c.numero}</dd>
            <dt className="text-muted">{t.titular}</dt><dd className="font-medium">{c.titular}</dd>
            <dt className="text-muted">{t.identificacion}</dt><dd className="font-medium">{c.identificacion}</dd>
          </dl>
        ))}
        <a href={props.whatsappComprobante} className={botonClases("accent")} target="_blank" rel="noopener">
          {t.enviarComprobante}
        </a>
      </div>
    );
  }

  const pasos = (
    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
      {t.paso(paso, 2)}
      {paso === 2 && ` · ${t.tusDatos}`}
    </p>
  );

  if (paso === 1) {
    return (
      <div className="space-y-5">
        {pasos}
        <fieldset>
          <legend className={etiqueta}>{t.frecuencia}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-surface-alt p-1">
            {(["mensual", "unica"] as const).map((f) => (
              <label key={f} className="cursor-pointer rounded-full px-4 py-2 text-center font-semibold transition-colors has-[:checked]:bg-surface has-[:checked]:shadow-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
                <input
                  type="radio"
                  name="frecuencia"
                  value={f}
                  checked={frecuencia === f}
                  onChange={() => {
                    setFrecuencia(f);
                    const m = f === "mensual" ? props.montosMensuales : props.montosUnicos;
                    setMonto(m[1] ?? m[0]);
                    setOtro("");
                  }}
                  className="sr-only"
                />
                {f === "mensual" ? t.mensual : t.unica}
              </label>
            ))}
          </div>
        </fieldset>

        {animal && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-brand-sm bg-accent-soft px-4 py-2.5 text-sm">
            <span className="font-semibold text-accent">{t.apadrinando(animal.nombre)}</span>
            <button type="button" className="underline" onClick={() => setAnimal(null)}>
              {t.quitarAnimal}
            </button>
          </div>
        )}

        <fieldset>
          <legend className={etiqueta}>{t.monto}</legend>
          <div className="grid grid-cols-4 gap-2">
            {montos.map((m) => (
              <label key={m} className="cursor-pointer rounded-brand-sm border border-border bg-surface px-2 py-2.5 text-center text-lg font-semibold has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-on-primary has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
                <input
                  type="radio"
                  name="monto"
                  value={m}
                  checked={!otro && monto === m}
                  onChange={() => {
                    setMonto(m);
                    setOtro("");
                  }}
                  className="sr-only"
                />
                ${m}
              </label>
            ))}
          </div>
          <label className="relative mt-2 block">
            <span className="sr-only">{t.otroMonto}</span>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">$</span>
            <input
              inputMode="decimal"
              placeholder={t.otroMonto}
              value={otro}
              onChange={(e) => setOtro(e.target.value.replace(/[^\d.,]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  irAPaso2();
                }
              }}
              className={`${campo} pl-7`}
            />
          </label>
        </fieldset>

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <button type="button" onClick={irAPaso2} className={botonClases("primary", "w-full text-lg")}>
          {t.continuar}{resumen && ` · ${resumen}`}
        </button>
        <p className="text-center text-xs text-muted">{t.seguridad}</p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {pasos}
      <div className="flex items-center justify-between gap-3 rounded-brand-sm bg-surface-alt px-4 py-2.5">
        <p className="font-semibold">
          {resumen}
          {animal && <span className="block text-sm font-normal text-muted">{t.apadrinando(animal.nombre)}</span>}
        </p>
        <button type="button" onClick={() => setPaso(1)} className="text-sm font-semibold text-primary underline">
          {t.cambiar}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={etiqueta}>{t.nombre}</span>
          <input name="nombre" required minLength={2} autoComplete="name" autoFocus className={campo} />
        </label>
        <label>
          <span className={etiqueta}>{t.email}</span>
          <input name="email" type="email" required autoComplete="email" className={campo} />
        </label>
      </div>
      <div className="grid grid-cols-2 items-end gap-3">
        <label>
          <span className={etiqueta}>{t.whatsapp}</span>
          <input name="whatsapp" type="tel" autoComplete="tel" className={campo} />
        </label>
        <label>
          <span className={etiqueta}>{t.pais}</span>
          <select name="pais" defaultValue={lang === "en" ? "US" : "EC"} autoComplete="country" className={campo}>
            {PAISES.map((p) => (
              <option key={p} value={p}>{nombresPais.of(p)}</option>
            ))}
          </select>
        </label>
      </div>

      {props.payphoneActivo && (
        <fieldset>
          <legend className={etiqueta}>{t.metodo}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["tarjeta", "transferencia"] as const).map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-3 rounded-brand-sm border border-border bg-surface px-3.5 py-2.5 text-sm has-[:checked]:border-primary">
                <input type="radio" name="metodo" value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="accent-[var(--brand-primary)]" />
                {m === "tarjeta" ? t.tarjeta : t.transferencia}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* Honeypot anti-spam: invisible para personas. */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="space-y-2 text-sm">
        <label className="flex gap-3">
          <input type="checkbox" name="aceptaTerminos" required className="mt-1 accent-[var(--brand-primary)]" />
          <span>
            <Link href={props.terminosHref} className="underline" target="_blank">{t.aceptoTerminos}</Link>
          </span>
        </label>
        <label className="flex gap-3">
          <input type="checkbox" name="consentimientoEmail" className="mt-1 accent-[var(--brand-primary)]" />
          <span>{t.consentimientoEmail}</span>
        </label>
        {frecuencia === "mensual" && metodo === "tarjeta" && props.payphoneActivo && (
          <p className="text-xs text-muted">
            {t.consentimientoRecurrente} {props.emailContacto}.
          </p>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      <button type="submit" disabled={enviando} className={botonClases("primary", "w-full text-lg")}>
        {enviando ? t.procesando : t.donar(resumen)}
      </button>
    </form>
  );
}
