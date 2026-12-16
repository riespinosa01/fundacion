import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { esUuid, fechaHora } from "@/lib/formato";
import { BotonEnviar, Formulario } from "@/components/formulario";
import { BotonLink, Campo, Casilla, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { desvincularCuenta, editarUsuario } from "../acciones";
import { RolesCampos } from "../roles-campos";

export const metadata: Metadata = { title: "Editar usuario" };

export default async function EditarUsuario({ params }: { params: Promise<{ id: string }> }) {
  const yo = await requerirPermiso("usuarios:administrar");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id));
  if (!u) notFound();
  const esYo = u.id === yo.id;

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader titulo={u.nombre} descripcion={u.email} volver={{ href: "/usuarios", texto: "Usuarios" }} />
      <Tarjeta>
        <Formulario accion={editarUsuario} extra={<BotonLink href="/usuarios" variante="secundario">Volver</BotonLink>}>
          <input type="hidden" name="id" value={u.id} />
          <Campo label="Nombre" name="nombre" required defaultValue={u.nombre} />
          <RolesCampos marcados={u.roles} />
          <Casilla
            name="activo"
            defaultChecked={u.activo}
            label="Acceso activo"
            ayuda={esYo ? "No puedes desactivar tu propia cuenta." : "Desactivar quita el acceso y conserva su historial."}
          />
        </Formulario>
      </Tarjeta>
      <Tarjeta titulo="Cuenta">
        <Datos>
          <Dato etiqueta="Último ingreso">{u.ultimoAccesoAt ? fechaHora(u.ultimoAccesoAt) : "Nunca"}</Dato>
          <Dato etiqueta="Cuenta de acceso">{u.authUserId ? "Ligada" : "Se liga en el primer ingreso"}</Dato>
        </Datos>
        {u.authUserId && !esYo && (
          <form action={desvincularCuenta} className="mt-4">
            <input type="hidden" name="id" value={u.id} />
            <p className="mb-2 text-xs text-muted">Úsalo si la persona cambió de correo de acceso: su próximo ingreso vuelve a ligar la cuenta.</p>
            <BotonEnviar variante="secundario">Desvincular cuenta de acceso</BotonEnviar>
          </form>
        )}
      </Tarjeta>
    </div>
  );
}
