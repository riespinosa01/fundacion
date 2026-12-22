/**
 * Imita lo mínimo de Supabase Storage (subir, ver y borrar) para probar las
 * fotos sin tocar producción. Guarda en apps/panel/.storage-local/.
 * Uso: npm run storage:local   (ver docs/intranet.md, "Desarrollo local")
 */
import { createServer } from "node:http";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PUERTO = 54321;
const RAIZ = fileURLToPath(new URL("../.storage-local", import.meta.url));
const BASE = "/storage/v1/object/";

function enDisco(ruta) {
  const r = resolve(RAIZ, ruta);
  if (!r.startsWith(RAIZ + sep)) throw new Error("ruta fuera de la carpeta");
  return r;
}

createServer(async (req, res) => {
  const json = (estado, cuerpo) => res.writeHead(estado, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
  try {
    const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (!ruta.startsWith(BASE)) return json(404, { message: "no existe" });
    const objeto = ruta.slice(BASE.length);
    const partes = [];
    for await (const p of req) partes.push(p);
    const cuerpo = Buffer.concat(partes);

    if (req.method === "GET" && objeto.startsWith("public/")) {
      const archivo = await readFile(enDisco(objeto.slice("public/".length))).catch(() => null);
      if (!archivo) return json(404, { message: "Object not found" });
      return res.writeHead(200, { "content-type": "image/jpeg" }).end(archivo);
    }
    if (req.method === "POST") {
      const destino = enDisco(objeto);
      await mkdir(dirname(destino), { recursive: true });
      await writeFile(destino, cuerpo);
      return json(200, { Id: objeto, Key: objeto });
    }
    if (req.method === "DELETE") {
      const { prefixes } = JSON.parse(cuerpo.toString());
      for (const p of prefixes) await rm(enDisco(`${objeto}/${p}`), { force: true });
      return json(200, prefixes.map((name) => ({ name })));
    }
    json(405, { message: "método no soportado" });
  } catch (e) {
    json(400, { message: String(e) });
  }
}).listen(PUERTO, "127.0.0.1", () => console.log(`Storage local en http://127.0.0.1:${PUERTO}`));
