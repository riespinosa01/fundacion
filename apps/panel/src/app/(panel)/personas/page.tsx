import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, ilike, inArray, isNotNull, isNull, ne, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { ROL_PERSONA } from "@/lib/formato";
import { Badge, BotonLink, PageHeader, Vacio, botonClases } from "@/components/ui";

export const metadata: Metadata = { title: "Personas" };
export const dynamic = "force-dynamic";

type Filtros = { rol?: string; q?: string };
type Rol = (typeof schema.rolPersona.enumValues)[number];

export default async function Personas({ searchParams }: { searchParams: Promise<Filtros> }) {
  const usuario = await requerirPermiso("personas:ver");
  const conContacto = usuario.permisos.has("personas:contacto");
  const f = await searchParams;
  const per = schema.personas;
  const pr = schema.personaRoles;

  const archivadas = f.rol === "archivadas";
  const condiciones: SQL[] = [archivadas ? isNotNull(per.archivadoAt) : isNull(per.archivadoAt)];
  const q = f.q?.trim();
  if (q) {
    const patron = `%${q}%`;
    condiciones.push(
      conContacto ? or(ilike(per.nombre, patron), ilike(per.email, patron), ilike(per.whatsapp, patron))! : ilike(per.nombre, patron),
    );
  }
  if (f.rol && f.rol in ROL_PERSONA) {
    const conRol = db()
      .select({ id: pr.personaId })
      .from(pr)
      .where(and(eq(pr.rol, f.rol as Rol), ne(pr.estado, "baja")));
    condiciones.push(inArray(per.id, conRol));
  }

  const personas = await db()
    .select({ id: per.id, nombre: per.nombre, tipo: per.tipo, sector: per.sector, whatsapp: per.whatsapp, email: per.email })
    .from(per)
    .where(and(...condiciones))
    .orderBy(asc(per.nombre))
    .limit(300);

  const roles = personas.length
    ? await db()
        .select({ personaId: pr.personaId, rol: pr.rol })
        .from(pr)
        .where(and(inArray(pr.personaId, personas.map((x) => x.id)), ne(pr.estado, "baja")))
    : [];
  const rolesDe = new Map<string, Rol[]>();
  for (const r of roles) rolesDe.set(r.personaId, [...(rolesDe.get(r.personaId) ?? []), r.rol]);

  const hayFiltros = Boolean(f.rol || q);

  return (
    <>
      <PageHeader
        titulo="Personas"
        descripcion="Donantes, hogares temporales, adoptantes, voluntariado y aliados: una persona, un registro."
        acciones={
          usuario.permisos.has("personas:editar") && (
            <BotonLink href={f.rol && !archivadas ? `/personas/nueva?rol=${f.rol}` : "/personas/nueva"}>Nueva persona</BotonLink>
          )
        }
      />

      <form className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input
          name="q"
          defaultValue={q}
          placeholder={conContacto ? "Buscar por nombre, correo o WhatsApp" : "Buscar por nombre"}
          aria-label="Buscar"
          className="rounded-lg border border-border bg-surface px-3 py-2"
        />
        <select name="rol" defaultValue={f.rol ?? ""} aria-label="Rol" className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Todos los roles</option>
          {Object.entries(ROL_PERSONA).map(([v, t]) => (
            <option key={v} value={v}>{t}</option>
          ))}
          <option value="archivadas">Archivadas</option>
        </select>
        <button className={botonClases("secundario")}>Filtrar</button>
      </form>

      {personas.length === 0 ? (
        <Vacio
          titulo={hayFiltros ? "Nadie con estos filtros" : "Todavía no hay personas"}
          accion={hayFiltros && <Link href="/personas" className="text-sm text-primary hover:underline">Quitar filtros</Link>}
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {personas.map((x) => (
            <li key={x.id}>
              <Link href={`/personas/${x.id}`} className="grid gap-1 px-4 py-3 hover:bg-surface-alt sm:grid-cols-[1.2fr_1.5fr_1fr] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{x.nombre}</p>
                  <p className="truncate text-xs text-muted">
                    {[x.tipo === "organizacion" ? "Organización" : null, x.sector].filter(Boolean).join(" · ") || " "}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(rolesDe.get(x.id) ?? []).map((r) => (
                    <Badge key={r} tono={r === "hogar_temporal" ? "info" : r === "donante" ? "exito" : "neutro"}>{ROL_PERSONA[r]}</Badge>
                  ))}
                </div>
                <p className="truncate text-sm text-muted sm:text-right">{conContacto ? x.whatsapp ?? x.email ?? "" : ""}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
