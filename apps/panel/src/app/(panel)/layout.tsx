import { requerirUsuario } from "@/lib/sesion";
import { ROL_INFO, type Permiso } from "@/lib/permisos";
import { Nav, NavMovil, type ItemNav } from "@/components/nav";
import { BotonEnviar } from "@/components/formulario";
import { salir } from "../login/acciones";

/** Secciones del menú y el permiso que pide cada una. */
const SECCIONES: (ItemNav & { permiso?: Permiso })[] = [
  { href: "/", texto: "Inicio" },
  { href: "/animales", texto: "Animales", permiso: "animales:ver" },
  { href: "/adopciones", texto: "Adopciones", permiso: "adopciones:ver" },
  { href: "/personas", texto: "Personas", permiso: "personas:ver" },
  { href: "/guiones", texto: "Guiones", permiso: "contenido:ver" },
  { href: "/finanzas", texto: "Finanzas", permiso: "dinero:ver" },
  { href: "/rifas", texto: "Rifas", permiso: "rifas:ver" },
  { href: "/usuarios", texto: "Usuarios", permiso: "usuarios:administrar" },
  { href: "/auditoria", texto: "Auditoría", permiso: "auditoria:ver" },
];

const PROXIMAMENTE = ["Hogares y traslados", "WhatsApp", "Publicaciones"];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const usuario = await requerirUsuario();
  const items = SECCIONES.filter((s) => !s.permiso || usuario.permisos.has(s.permiso)).map(({ href, texto }) => ({
    href,
    texto,
  }));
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
      {/* Escritorio: barra lateral */}
      <aside className="hidden border-r border-border bg-surface lg:flex lg:flex-col lg:gap-6 lg:p-4">
        <p className="px-3 pt-2 font-display text-lg font-semibold">Panel</p>
        <Nav items={items} />
        <div className="px-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Próximamente</p>
          <ul className="mt-2 space-y-1 text-sm text-muted/80">
            {PROXIMAMENTE.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="mt-auto border-t border-border px-3 pt-4">{cuenta}</div>
      </aside>

      {/* Móvil: barra superior */}
      {/* Móvil: barra inferior */}
      <NavMovil items={items} cuenta={cuenta} />

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
