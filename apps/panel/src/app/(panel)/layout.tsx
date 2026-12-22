import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirUsuario, type UsuarioActual } from "@/lib/sesion";
import { ROL_INFO, type Permiso } from "@/lib/permisos";
import { Nav, NavMovil, type GrupoNav } from "@/components/nav";
import { BotonEnviar } from "@/components/formulario";
import { salir } from "../login/acciones";

type Seccion = {
  href: string;
  texto: string;
  permiso?: Permiso;
  /** Orden para ocupar un lugar en la barra del teléfono (caben cuatro). Sin él, va en "Más". */
  movil?: number;
};

/**
 * El menú: áreas de trabajo agrupadas por para qué sirven. Lo que es parte de
 * un área (guiones, movimientos, metas) va como pestaña dentro de ella, no aquí.
 */
const MENU: { titulo?: string; alPie?: boolean; items: Seccion[] }[] = [
  { items: [{ href: "/", texto: "Inicio", movil: 0 }] },
  {
    titulo: "Día a día",
    items: [
      { href: "/animales", texto: "Animales", permiso: "animales:ver", movil: 1 },
      { href: "/adopciones", texto: "Adopciones", permiso: "adopciones:ver", movil: 2 },
      { href: "/personas", texto: "Personas", permiso: "personas:ver", movil: 3 },
    ],
  },
  {
    titulo: "Fondos y difusión",
    items: [
      { href: "/contenido", texto: "Contenido", permiso: "contenido:ver", movil: 5 },
      { href: "/rifas", texto: "Rifas", permiso: "rifas:ver", movil: 6 },
      { href: "/finanzas", texto: "Finanzas", permiso: "dinero:ver", movil: 4 },
    ],
  },
  {
    titulo: "Administración",
    alPie: true,
    items: [
      { href: "/usuarios", texto: "Usuarios", permiso: "usuarios:administrar" },
      { href: "/auditoria", texto: "Auditoría", permiso: "auditoria:ver" },
    ],
  },
];

/** Cuánto espera a que alguien actúe en cada sección. Solo lo que esta persona puede resolver. */
async function pendientes(usuario: UsuarioActual): Promise<Record<string, number>> {
  const s = schema.solicitudesAdopcion;
  const g = schema.guiones;
  const [adopciones, guiones] = await Promise.all([
    usuario.permisos.has("adopciones:editar") ? db().select({ n: count() }).from(s).where(eq(s.estado, "recibida")) : [],
    usuario.permisos.has("contenido:editar")
      ? db().select({ n: count() }).from(g).where(and(eq(g.estado, "sugerido"), eq(g.respuestaPendiente, false)))
      : [],
  ]);
  return { "/adopciones": adopciones[0]?.n ?? 0, "/contenido": guiones[0]?.n ?? 0 };
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const usuario = await requerirUsuario();
  const avisos = await pendientes(usuario);
  const grupos: GrupoNav[] = MENU.map((g) => ({
    titulo: g.titulo,
    alPie: g.alPie,
    items: g.items
      .filter((s) => !s.permiso || usuario.permisos.has(s.permiso))
      .map(({ href, texto, movil }) => ({ href, texto, movil, pendientes: avisos[href] ?? 0 })),
  })).filter((g) => g.items.length > 0);
  const roles = usuario.roles.map((r) => ROL_INFO[r]?.etiqueta ?? r).join(", ");

  const cuenta = (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{usuario.nombre}</p>
        <p className="truncate text-xs text-muted">{roles || "Sin roles"}</p>
      </div>
      <form action={salir}>
        <BotonEnviar variante="fantasma" className="px-2 py-1 text-xs">
          Salir
        </BotonEnviar>
      </form>
    </div>
  );

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
      {/* Escritorio: barra lateral, siempre a la vista aunque la página sea larga */}
      <aside className="hidden border-r border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-5 lg:overflow-y-auto lg:p-4">
        <p className="px-3 pt-2 font-display text-lg font-semibold">Panel</p>
        <Nav grupos={grupos} />
        <div className="border-t border-border px-3 pt-4">{cuenta}</div>
      </aside>

      {/* Móvil: barra inferior */}
      <NavMovil grupos={grupos} cuenta={cuenta} />

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
