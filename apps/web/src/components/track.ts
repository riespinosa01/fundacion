"use client";
/** Evento de analítica (GA4) si está cargado. No hace nada si no hay GA. */
export function track(evento: string, params: Record<string, unknown> = {}) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.("event", evento, params);
}
