"use client";
import { useEffect, useState } from "react";

/**
 * Botón fijo abajo en móvil que lleva a un formulario de la misma página.
 * Se oculta cuando el formulario ya está a la vista, para no tapar sus campos ni el botón de enviar.
 */
export function BarraCta({ destino, texto }: { destino: string; texto: string }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = document.getElementById(destino);
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting && e.boundingClientRect.top > 0), {
      threshold: 0,
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [destino]);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 p-3 backdrop-blur transition-transform md:hidden ${visible ? "" : "translate-y-full"}`}
    >
      <a
        href={`#${destino}`}
        tabIndex={visible ? 0 : -1}
        className="flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-on-primary"
      >
        {texto}
      </a>
    </div>
  );
}
