import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { fechaHora } from "@/lib/formato";
import { Badge, PageHeader, Vacio } from "@/components/ui";

export const metadata: Metadata = { title: "Auditoría" };
export const dynamic = "force-dynamic";

/** Tablas con ficha propia (enlace a /base/id) y tablas que solo tienen lista. */
const FICHA: Record<string, string> = {
  animales: "/animales",
  personas: "/personas",
  usuarios: "/usuarios",
  solicitudes_adopcion: "/adopciones",
  guiones: "/contenido/guiones",
  rifas: "/rifas",
};
const LISTA: Record<string, string> = {
  gastos: "/finanzas/movimientos",
  pagos: "/finanzas/movimientos",
  costos_previstos: "/finanzas/costos",
  metas: "/finanzas/metas",
  aprendizajes_contenido: "/contenido/aprendizajes",
  ventas_rifa: "/rifas",
};
const IGNORAR = new Set(["updatedAt", "createdAt", "tambien"]);

/** Campos que cambiaron entre `antes` y `despues`. */
function cambios(antes: unknown, despues: unknown): string[] {
  if (!antes || !despues || typeof antes !== "object" || typeof despues !== "object") return [];
  const a = antes as Record<string, unknown>;
  const d = despues as Record<string, unknown>;
  return Object.keys(d).filter((k) => !IGNORAR.has(k) && JSON.stringify(a[k]) !== JSON.stringify(d[k]));
}

export default async function Auditoria() {
  await requerirPermiso("auditoria:ver");
  const filas = await db()
    .select({
      id: schema.auditoria.id,
      accion: schema.auditoria.accion,
      tabla: schema.auditoria.tabla,
      filaId: schema.auditoria.filaId,
      antes: schema.auditoria.antes,
      despues: schema.auditoria.despues,
      fecha: schema.auditoria.createdAt,
      quien: schema.usuarios.nombre,
      tipo: schema.usuarios.tipo,
    })
    .from(schema.auditoria)
    .leftJoin(schema.usuarios, eq(schema.auditoria.usuarioId, schema.usuarios.id))
    .orderBy(desc(schema.auditoria.createdAt))
    .limit(200);

  return (
    <>
      <PageHeader titulo="Auditoría" descripcion="Los últimos 200 cambios, hechos por personas en el panel o por agentes de IA por MCP." />
      {filas.length === 0 ? (
        <Vacio titulo="Sin cambios registrados" />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface text-sm">
          {filas.map((f) => {
            const campos = cambios(f.antes, f.despues);
            const borrado = f.accion === "delete";
            // Lo borrado ya no tiene ficha: se muestra cómo se llamaba.
            const copia = borrado ? (f.antes as { nombre?: string; descripcion?: string } | null) : null;
            const nombre = copia?.nombre ?? copia?.descripcion;
            const href = !borrado && FICHA[f.tabla] && f.filaId ? `${FICHA[f.tabla]}/${f.filaId}` : LISTA[f.tabla];
            return (
              <li key={f.id} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[9rem_1fr_auto] sm:gap-4">
                <span className="text-muted">{fechaHora(f.fecha)}</span>
                <span>
                  <span className="font-medium">{f.quien ?? "Sistema"}</span>
                  {f.tipo === "agente" && (
                    <span className="ml-1.5 align-middle">
                      <Badge tono="info">agente IA</Badge>
                    </span>
                  )}{" "}
                  · {f.accion} en{" "}
                  {href ? (
                    <Link href={href} className="text-primary hover:underline">{f.tabla}</Link>
                  ) : (
                    f.tabla
                  )}
                  {nombre && <span className="text-muted">: {nombre}</span>}
                  {campos.length > 0 && <span className="text-muted"> ({campos.join(", ")})</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
