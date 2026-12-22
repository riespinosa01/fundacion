import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requerirPermiso } from "@/lib/sesion";
import { esUuid, fecha, fechaHora } from "@/lib/formato";
import { BotonEnviar, Formulario } from "@/components/formulario";
import { Badge, BotonLink, Campo, Casilla, Dato, Datos, PageHeader, Tarjeta } from "@/components/ui";
import { AvisoArchivado, Borrar } from "@/components/borrar";
import { borrarAgente, desvincularCuenta, editarUsuario, nuevaClave, planBorrarAgente, restaurarAgente, revocarClave } from "../acciones";
import { RolesCampos } from "../roles-campos";

export const metadata: Metadata = { title: "Editar usuario" };

export default async function EditarUsuario({ params }: { params: Promise<{ id: string }> }) {
  const yo = await requerirPermiso("usuarios:administrar");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const [u] = await db().select().from(schema.usuarios).where(eq(schema.usuarios.id, id));
  if (!u) notFound();
  const esYo = u.id === yo.id;
  const agente = u.tipo === "agente";
  const claves = agente
    ? await db().select().from(schema.clavesApi).where(eq(schema.clavesApi.usuarioId, u.id)).orderBy(desc(schema.clavesApi.createdAt))
    : [];

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader titulo={u.nombre} descripcion={agente ? "Agente de IA · entra por MCP con su clave" : u.email} volver={{ href: "/usuarios", texto: "Usuarios" }}
        acciones={agente && !u.archivadoAt && <Borrar id={u.id} etiqueta={`Borrar el agente ${u.nombre}`} plan={planBorrarAgente} accion={borrarAgente} />}
      />
      {u.archivadoAt && (
        <AvisoArchivado
          id={u.id}
          texto={`Archivado el ${fecha(u.archivadoAt)}: no puede conectarse y sus claves están revocadas. Al restaurarlo vuelve desactivado; hay que activarlo y generarle una clave nueva.`}
          accion={restaurarAgente}
        />
      )}
      {!u.archivadoAt && <Tarjeta>
        <Formulario accion={editarUsuario} extra={<BotonLink href="/usuarios" variante="secundario">Volver</BotonLink>}>
          <input type="hidden" name="id" value={u.id} />
          <Campo label="Nombre" name="nombre" required defaultValue={u.nombre} />
          <RolesCampos marcados={u.roles} sinAdmin={agente} />
          <Casilla
            name="activo"
            defaultChecked={u.activo}
            label="Acceso activo"
            ayuda={esYo ? "No puedes desactivar tu propia cuenta." : "Desactivar quita el acceso y conserva su historial."}
          />
        </Formulario>
      </Tarjeta>}
      {agente && (
        <Tarjeta titulo="Claves de API">
          <ul className="mb-4 divide-y divide-border">
            {claves.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{c.nombre}</span> <code className="text-xs text-muted">{c.prefijo}…</code>
                  <span className="block text-xs text-muted">
                    Creada {fechaHora(c.createdAt)} · {c.ultimoUsoAt ? `usada ${fechaHora(c.ultimoUsoAt)}` : "sin usar"}
                  </span>
                </span>
                {c.revocadaAt ? (
                  <Badge tono="apagado">Revocada</Badge>
                ) : (
                  <form action={revocarClave}>
                    <input type="hidden" name="claveId" value={c.id} />
                    <BotonEnviar variante="peligro" className="px-3 py-1.5 text-xs">Revocar</BotonEnviar>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {!u.archivadoAt && <Formulario accion={nuevaClave} boton="Generar clave nueva" variante="secundario" className="space-y-3 border-t border-border pt-4">
            <input type="hidden" name="id" value={u.id} />
            <Campo label="Para qué es" name="nombre" placeholder="Harness de producción" />
          </Formulario>}
        </Tarjeta>
      )}

      {!agente && <Tarjeta titulo="Cuenta">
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
      </Tarjeta>}
    </div>
  );
}
