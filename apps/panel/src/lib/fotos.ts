/** Límites de las fotos, compartidos por el navegador y el servidor. */

/** Tipos que se aceptan. Con esta lista, el iPhone convierte sus HEIC a JPG al elegirlos. */
export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
/** Vercel corta las peticiones de más de 4,5 MB: el navegador achica cada foto y las manda de una en una. */
export const MAX_BYTES_ENVIO = 4 * 1024 * 1024;
/** Lado mayor con que se guarda. */
export const MAX_LADO = 2000;
export const MAX_FOTOS = 20;
export const MAX_TEXTO_ALTERNATIVO = 200;
