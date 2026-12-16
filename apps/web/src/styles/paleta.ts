/** Paleta activa (ver src/styles/theme.css). Se puede forzar con NEXT_PUBLIC_PALETA para probar. */
export const PALETAS = ["oceano", "ciruela", "mostaza"] as const;
export type Paleta = (typeof PALETAS)[number];

const elegida = process.env.NEXT_PUBLIC_PALETA as Paleta | undefined;
export const paleta: Paleta = elegida && PALETAS.includes(elegida) ? elegida : "oceano";

/** Color de la barra del navegador y del manifiesto, por paleta. */
export const colorTema: Record<Paleta, { fondo: string; primario: string }> = {
  oceano: { fondo: "#f6f8fa", primario: "#0b5c8e" },
  ciruela: { fondo: "#fbf8fa", primario: "#7a2e6e" },
  mostaza: { fondo: "#fffdf6", primario: "#1c1c1c" },
};
