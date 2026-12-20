"use client";
import { useState } from "react";
import { es } from "@/content/es";
import { botonClases } from "./ui";
import { track } from "./track";

const campo = "w-full rounded-brand-sm border border-border bg-surface px-3.5 py-2.5 text-base outline-none focus:border-primary";
const etiqueta = "mb-1.5 block text-sm font-medium";
const t = es.formularios;

type Tipo = "hogar_temporal" | "voluntariado" | "adopcion";

/** Formulario público que guarda en /api/formularios. Un solo componente para los tres tipos. */
export function Formulario({ tipo, animalSlug }: { tipo: Tipo; animalSlug?: string }) {
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");
  const [demo, setDemo] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const todos = (k: string) => f.getAll(k).map(String);
    const comunes = {
      tipo,
      nombre: f.get("nombre"),
      whatsapp: f.get("whatsapp"),
      email: f.get("email") || "",
      sector: f.get("sector") || undefined,
      mensaje: f.get("mensaje") || undefined,
      consentimiento: f.get("consentimiento") === "on",
      website: f.get("website") || undefined,
    };
    const extra =
      tipo === "hogar_temporal"
        ? {
            vivienda: f.get("vivienda") || undefined,
            especies: todos("especies"),
            tamanos: todos("tamanos"),
            otrosAnimales: f.get("otrosAnimales") || undefined,
            ninos: f.get("ninos") === "on",
            transporte: f.get("transporte") === "on",
            tratamiento: f.get("tratamiento") === "on",
            capacidad: Number(f.get("capacidad") || 1),
          }
        : tipo === "voluntariado"
          ? { areas: todos("areas"), disponibilidad: f.get("disponibilidad") || undefined }
          : {
              animalSlug,
              vivienda: f.get("vivienda") || undefined,
              porQue: f.get("porQue"),
              otrosEnCasa: f.get("otrosEnCasa") || undefined,
            };
    setEstado("enviando");
    try {
      const res = await fetch("/api/formularios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...comunes, ...extra }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setDemo(!!data.demo);
      setEstado("ok");
      // El mensaje de éxito es más corto que el formulario: que no quede fuera de la vista.
      requestAnimationFrame(() => document.getElementById(`form-${tipo}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
      track("generate_lead", { form: tipo });
    } catch {
      setEstado("error");
    }
  }

  if (estado === "ok") {
    return (
      <div id={`form-${tipo}`} role="status" className="rounded-brand border border-accent/30 bg-accent-soft p-6">
        <p className="font-semibold text-accent">{t.exito}</p>
        {demo && <p className="mt-2 text-sm text-muted">{t.demo}</p>}
      </div>
    );
  }

  return (
    <form id={`form-${tipo}`} onSubmit={enviar} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={etiqueta}>{t.nombre}</span>
          <input name="nombre" required minLength={2} autoComplete="name" className={campo} />
        </label>
        <label>
          <span className={etiqueta}>{t.whatsapp}</span>
          <input name="whatsapp" type="tel" required autoComplete="tel" placeholder="09…" className={campo} />
        </label>
        <label>
          <span className={etiqueta}>{t.email}</span>
          <input name="email" type="email" autoComplete="email" className={campo} />
        </label>
        <label>
          <span className={etiqueta}>{t.sector}</span>
          <input name="sector" autoComplete="address-level3" className={campo} />
        </label>
      </div>

      {tipo === "adopcion" && (
        <label className="block">
          <span className={etiqueta}>{t.vivienda}</span>
          <select name="vivienda" className={campo}>
            {t.viviendas.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
      )}

      {tipo === "hogar_temporal" && (
        <>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <label>
              <span className={etiqueta}>{t.vivienda}</span>
              <select name="vivienda" className={campo}>
                {t.viviendas.map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
            <label>
              <span className={etiqueta}>{t.capacidad}</span>
              <input name="capacidad" type="number" min={1} max={10} defaultValue={1} className={`${campo} w-28`} />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className={etiqueta}>{t.especies}</legend>
              <div className="flex gap-4">
                <Check name="especies" value="perro" label={t.perros} defaultChecked />
                <Check name="especies" value="gato" label={t.gatos} defaultChecked />
              </div>
            </fieldset>
            <fieldset>
              <legend className={etiqueta}>{t.tamanos}</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <Check name="tamanos" value="pequeno" label={es.animal.tamanos.pequeno} defaultChecked />
                <Check name="tamanos" value="mediano" label={es.animal.tamanos.mediano} defaultChecked />
                <Check name="tamanos" value="grande" label={es.animal.tamanos.grande} />
              </div>
            </fieldset>
          </div>
          <label className="block">
            <span className={etiqueta}>{t.otrosAnimales}</span>
            <input name="otrosAnimales" className={campo} />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <Check name="ninos" label={t.ninos} />
            <Check name="transporte" label={t.transporte} />
            <Check name="tratamiento" label={t.tratamiento} />
          </div>
        </>
      )}

      {tipo === "voluntariado" && (
        <>
          <fieldset>
            <legend className={etiqueta}>{t.areas}</legend>
            <div className="grid grid-cols-2 gap-2">
              {t.areasOpciones.map((a) => <Check key={a} name="areas" value={a} label={a} />)}
            </div>
          </fieldset>
          <label className="block">
            <span className={etiqueta}>{t.disponibilidad}</span>
            <input name="disponibilidad" placeholder={t.disponibilidadEjemplo} className={campo} />
          </label>
        </>
      )}

      {tipo === "adopcion" && (
        <>
          <label className="block">
            <span className={etiqueta}>{t.porQue}</span>
            <textarea name="porQue" required minLength={10} rows={3} className={campo} />
          </label>
          <label className="block">
            <span className={etiqueta}>{t.otrosEnCasa}</span>
            <textarea name="otrosEnCasa" rows={2} className={campo} />
          </label>
        </>
      )}

      {tipo !== "adopcion" && (
        <label className="block">
          <span className={etiqueta}>{t.mensaje}</span>
          <textarea name="mensaje" rows={2} className={campo} />
        </label>
      )}

      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Check name="consentimiento" label={t.consentimiento} required />

      {estado === "error" && <p role="alert" className="text-sm text-danger">{t.error}</p>}
      <button type="submit" disabled={estado === "enviando"} className={botonClases("primary", "w-full")}>
        {estado === "enviando" ? t.enviando : t.enviar[tipo]}
      </button>
      <p className="text-center text-xs text-muted">{t.privacidad}</p>
    </form>
  );
}

function Check(props: { name: string; label: string; value?: string; defaultChecked?: boolean; required?: boolean }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        type="checkbox"
        name={props.name}
        value={props.value}
        defaultChecked={props.defaultChecked}
        required={props.required}
        className="mt-0.5 accent-[var(--brand-primary)]"
      />
      <span>{props.label}</span>
    </label>
  );
}
