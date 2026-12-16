import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { PERMISOS, ROLES, ROL_INFO, esRol, puede } from "@/lib/permisos";
import { fechaHora } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { Badge, Campo, PageHeader, Tarjeta } from "@/components/ui";
import { crearUsuario } from "./acciones";
import { RolesCampos } from "./roles-campos";

export const metadata: Metadata = { title: "Usuarios" };
export const dynamic = "force-dynamic";

const PERMISO_TEXTO: Record<string, string> = {
  "animales:ver": "Ver animales",
  "animales:editar": "Editar animales",
  "personas:ver": "Ver personas",
  "personas:editar": "Editar personas",
  "personas:contacto": "Ver datos de contacto",
  "adopciones:ver": "Ver adopciones",
  "adopciones:editar": "Gestionar adopciones",
  "dinero:ver": "Ver dinero",
  "dinero:editar": "Registrar dinero",
  "contenido:ver": "Ver publicaciones",
  "contenido:editar": "Publicar",
  "whatsapp:ver": "Ver WhatsApp",
  "whatsapp:enviar": "Enviar WhatsApp",
  "usuarios:administrar": "Administrar usuarios",
  "auditoria:ver": "Ver auditoría",
};

export default async function Usuarios() {
  await requerirPermiso("usuarios:administrar");
  const usuarios = await db()
    .select()
    .from(schema.usuarios)
    .orderBy(desc(schema.usuarios.activo), asc(schema.usuarios.nombre));

  return (
    <>
      <PageHeader titulo="Usuarios" descripcion="Quién entra al panel y qué puede hacer." />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {usuarios.map((u) => (
              <li key={u.id}>
                <Link href={`/usuarios/${u.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-surface-alt">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {u.nombre} {!u.activo && <Badge tono="apagado">Desactivado</Badge>}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {u.email} · {u.ultimoAccesoAt ? `entró ${fechaHora(u.ultimoAccesoAt)}` : "nunca entró"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {u.roles.filter(esRol).map((r) => (
                      <Badge key={r} tono={r === "admin" ? "info" : "neutro"}>{ROL_INFO[r].etiqueta}</Badge>
                    ))}
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <Tarjeta titulo="Qué puede hacer cada rol">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-medium">Permiso</th>
                    {ROLES.map((r) => (
                      <th key={r} className="px-2 py-2 text-center font-medium">{ROL_INFO[r].etiqueta}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {PERMISOS.map((p) => (
                    <tr key={p}>
                      <td className="py-1.5 pr-3">{PERMISO_TEXTO[p] ?? p}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="px-2 py-1.5 text-center">
                          {puede([r], p) ? <span aria-label="Sí" className="text-ok">●</span> : <span aria-label="No" className="text-border">·</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Tarjeta>
        </div>

        <Tarjeta titulo="Dar acceso">
          <Formulario accion={crearUsuario} boton="Dar acceso">
            <Campo label="Nombre" name="nombre" required />
            <Campo label="Correo" name="email" type="email" required ayuda="Con este correo entrará: recibe un enlace o código, sin contraseña." />
            <RolesCampos />
          </Formulario>
        </Tarjeta>
      </div>
    </>
  );
}
