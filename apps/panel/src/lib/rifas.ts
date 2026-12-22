/** Rifas: formato, textos e importación. Sin dependencias de servidor. */

export const ESTADO_RIFA: Record<string, string> = { borrador: "Borrador", activa: "En venta", cerrada: "Cerrada" };
export const TONO_RIFA: Record<string, "alerta" | "exito" | "apagado"> = { borrador: "alerta", activa: "exito", cerrada: "apagado" };
export const ESTADO_VENTA: Record<string, string> = { apartada: "Falta el pago", pagada: "Pagada", anulada: "Anulada" };
export const TONO_VENTA: Record<string, "alerta" | "exito" | "apagado"> = { apartada: "alerta", pagada: "exito", anulada: "apagado" };
export const CANAL_VENTA: Record<string, string> = { whatsapp: "WhatsApp", instagram: "Instagram", en_persona: "En persona", otro: "Otro" };

/** 7 → "0007" (en una rifa de 1000). Siempre tantas cifras como el número más alto. */
export const numeroRifa = (n: number, total: number) => String(n).padStart(String(total).length, "0");
export const listaNumeros = (ns: number[], total: number) => [...ns].sort((a, b) => a - b).map((n) => numeroRifa(n, total)).join(", ");

/** "0001, 5 20-25" → [1, 5, 20, …, 25]. Devuelve también lo que no se entendió. */
export function leerNumeros(texto: string): { numeros: number[]; malos: string[] } {
  const numeros = new Set<number>();
  const malos: string[] = [];
  for (const parte of texto.replace(/\s*[-–]\s*/g, "-").split(/[\s,;]+/).filter(Boolean)) {
    const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(parte);
    const desde = m ? Number(m[1]) : NaN;
    const hasta = m?.[2] ? Number(m[2]) : desde;
    if (!m || hasta < desde || hasta - desde > 1000) malos.push(parte);
    else for (let n = desde; n <= hasta; n++) numeros.add(n);
  }
  return { numeros: [...numeros].sort((a, b) => a - b), malos };
}

export const MAX_PREMIOS = 100;

/** "Canasta navideña y 3 premios más". */
export const resumenPremios = (premios: { nombre: string }[]) =>
  premios.length === 0 ? "Sin premios" : premios.length === 1 ? premios[0].nombre : `${premios[0].nombre} y ${premios.length - 1} ${premios.length === 2 ? "premio" : "premios"} más`;

/** Números ganadores en el orden en que se escribieron: el primero es el del primer premio. */
export function leerGanadores(texto: string): { numeros: number[]; malos: string[]; repetidos: number[] } {
  const partes = texto.split(/[\s,;]+/).filter(Boolean);
  const numeros = partes.filter((x) => /^\d{1,5}$/.test(x)).map(Number);
  return { numeros, malos: partes.filter((x) => !/^\d{1,5}$/.test(x)), repetidos: [...new Set(numeros.filter((n, i) => numeros.indexOf(n) !== i))] };
}

/** Cómo aparece quien compró en el tablero público: "Myriam O." o "@kar***". Nunca el contacto. */
export function compradorPublico(v: { nombre: string; instagram: string | null }): string {
  if (v.instagram) return `@${v.instagram.slice(0, 3)}***`;
  const [nombre, apellido] = v.nombre.trim().split(/\s+/);
  return apellido ? `${nombre} ${apellido[0].toUpperCase()}.` : nombre;
}

/** Mensaje para mandarle a quien compró. */
export function mensajeVenta(v: { nombre: string; numeros: number[]; estado: string }, rifa: { titulo: string; total: number; montoTexto: string; url: string }) {
  const nombre = v.nombre.trim().split(/\s+/)[0];
  const uno = v.numeros.length === 1;
  const lista = listaNumeros(v.numeros, rifa.total);
  return v.estado === "pagada"
    ? `¡Gracias, ${nombre}! 🐾 Recibimos tu pago de ${rifa.montoTexto}. ${uno ? "Tu número" : "Tus números"} en "${rifa.titulo}": ${lista}. Puedes verlos aquí: ${rifa.url}`
    : `¡Hola, ${nombre}! 🐾 Te guardamos ${uno ? "este número" : "estos números"} en "${rifa.titulo}": ${lista}. El total es ${rifa.montoTexto}. Cuando hagas la transferencia, mándanos el comprobante por aquí para confirmarlos.`;
}

/** Mensaje para avisarle a quien ganó un premio. */
export function mensajeGanador(g: { nombre: string; numero: number; premio: string }, rifa: { titulo: string; total: number; url: string }) {
  const nombre = g.nombre.trim().split(/\s+/)[0];
  return `¡Felicidades, ${nombre}! 🎉 Tu número ${numeroRifa(g.numero, rifa.total)} ganó en "${rifa.titulo}". Tu premio: ${g.premio}. Escríbenos por aquí para coordinar la entrega. Los resultados están en ${rifa.url}. ¡Gracias por ayudar! 🐾`;
}

// ─── Importar desde la hoja de cálculo ───

export type FilaImportada = {
  idExterno: string;
  vendidaAt: Date;
  canal: "whatsapp" | "instagram" | "en_persona" | "otro";
  instagram: string | null;
  nombre: string;
  whatsapp: string | null;
  numeros: number[];
  monto: number;
};

/** "12/15/2026 17:40:47" (mes/día, como la hoja) en hora de Quito. Si el primer número pasa de 12, es día/mes. */
export function fechaHoja(texto: string): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(texto.trim());
  if (!m) return null;
  let [mes, dia] = [Number(m[1]), Number(m[2])];
  if (mes > 12) [mes, dia] = [dia, mes];
  const dd = (x: number | string) => String(x).padStart(2, "0");
  const d = new Date(`${m[3]}-${dd(mes)}-${dd(dia)}T${dd(m[4] ?? 12)}:${m[5] ?? "00"}:${m[6] ?? "00"}-05:00`);
  return Number.isNaN(d.getTime()) || new Date(d.getTime() - 5 * 3600_000).getUTCDate() !== dia ? null : d;
}

/**
 * Filas pegadas de la pestaña "Ventas" (celdas separadas por tabulador):
 * ID, Fecha, Canal, Instagram, Nombre, WhatsApp, Cantidad, Monto, Números, Estado.
 * Los encabezados son opcionales. Todo o nada: con un error no se importa ninguna.
 */
export function leerHoja(texto: string): { filas: FilaImportada[]; errores: string[] } {
  const filas: FilaImportada[] = [];
  const errores: string[] = [];
  const ids = new Set<string>();
  for (const linea of texto.split(/\r?\n/)) {
    if (!linea.trim()) continue;
    const c = linea.split("\t").map((x) => x.trim().replace(/^"|"$/g, ""));
    if (/^id$/i.test(c[0])) continue;
    const quien = `Venta ${c[0] || "sin ID"}`;
    if (c.length < 10) {
      errores.push(`${quien}: faltan columnas. Copia desde ID hasta Estado.`);
      continue;
    }
    const [id, fecha, canal, instagram, nombre, whatsapp, cantidad, monto, numeros, estado] = c;
    const vendidaAt = fechaHoja(fecha);
    const { numeros: ns, malos } = leerNumeros(numeros);
    const valor = Number(monto.replace(/[$\s]/g, "").replace(",", "."));
    const falla =
      !id ? "falta el ID"
      : ids.has(id) ? "el ID está repetido"
      : !vendidaAt ? `no se entiende la fecha "${fecha}"`
      : !nombre && !instagram ? "falta el nombre"
      : malos.length ? `no se entienden los números "${malos.join(", ")}"`
      : !ns.length ? "no tiene números"
      : Number(cantidad) !== ns.length ? `dice ${cantidad} números pero hay ${ns.length}`
      : !(valor > 0) ? `no se entiende el monto "${monto}"`
      : estado.toUpperCase() !== "OK" ? `tiene estado "${estado}" y solo se importan las OK; quítala de lo pegado`
      : null;
    if (falla) {
      errores.push(`${quien}: ${falla}.`);
      continue;
    }
    ids.add(id);
    const k = canal.toLowerCase();
    filas.push({
      idExterno: id,
      vendidaAt: vendidaAt!,
      canal: k === "whatsapp" || k === "instagram" ? k : "otro",
      instagram: instagram.replace(/^@/, "") || null,
      nombre: nombre || `@${instagram.replace(/^@/, "")}`,
      whatsapp: whatsapp || null,
      numeros: ns,
      monto: valor,
    });
  }
  if (!filas.length && !errores.length) errores.push("No hay filas para importar.");
  return { filas, errores };
}
