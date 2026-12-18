import { schema } from "@/lib/db";
import { ROL_PERSONA, TIPO_PERSONA } from "@/lib/formato";
import { Formulario } from "@/components/formulario";
import { BotonLink, Campo, CampoSelect, CampoTexto, Casilla } from "@/components/ui";
import { guardarPersona } from "./acciones";

type Persona = typeof schema.personas.$inferSelect;

export function PersonaForm({
  persona,
  rolesActivos = [],
  conContacto,
  rolInicial,
}: {
  persona?: Persona;
  rolesActivos?: string[];
  conContacto: boolean;
  rolInicial?: string;
}) {
  const cancelar = persona ? `/personas/${persona.id}` : "/personas";
  const marcados = new Set(persona ? rolesActivos : rolInicial ? [rolInicial] : []);
  return (
    <Formulario
      accion={guardarPersona}
      boton={persona ? "Guardar cambios" : "Crear persona"}
      className="space-y-6"
      extra={<BotonLink href={cancelar} variante="secundario">Cancelar</BotonLink>}
    >
      {persona && <input type="hidden" name="id" value={persona.id} />}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-muted">Quién es</legend>
        <Campo label="Nombre" name="nombre" required defaultValue={persona?.nombre} />
        <CampoSelect label="Tipo" name="tipo" opciones={TIPO_PERSONA} defaultValue={persona?.tipo ?? "persona"} />
        <Campo label="Sector" name="sector" placeholder="Barrio o parroquia" defaultValue={persona?.sector ?? ""} />
        <Campo label="Ciudad" name="ciudad" defaultValue={persona?.ciudad ?? "Quito"} />
        <Campo label="País" name="pais" maxLength={2} defaultValue={persona?.pais ?? "EC"} ayuda="Código de dos letras: EC, US…" />
        <CampoSelect label="Idioma" name="idioma" opciones={{ es: "Español", en: "Inglés" }} defaultValue={persona?.idioma ?? "es"} />
        <Campo label="Cómo llegó" name="origen" placeholder="Instagram, referido, evento…" defaultValue={persona?.origen ?? ""} />
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-muted">Roles</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {schema.rolPersona.enumValues.map((r) => (
            <Casilla key={r} label={ROL_PERSONA[r]} name="roles" value={r} defaultChecked={marcados.has(r)} />
          ))}
        </div>
      </fieldset>

      {conContacto && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold text-muted">Contacto (datos personales)</legend>
          <Campo
            label="WhatsApp"
            name="whatsapp"
            inputMode="tel"
            placeholder="0991234567"
            defaultValue={persona?.whatsapp ?? ""}
            ayuda="Se guarda con código de país (+593…)."
          />
          <Campo label="Correo" name="email" type="email" defaultValue={persona?.email ?? ""} />
          <Campo label="Cédula" name="cedula" defaultValue={persona?.cedula ?? ""} />
          <div className="space-y-2 self-end pb-1">
            <Casilla label="Aceptó recibir WhatsApp" name="consentimientoWhatsapp" defaultChecked={persona?.consentimientoWhatsapp} />
            <Casilla label="Aceptó recibir correos" name="consentimientoEmail" defaultChecked={persona?.consentimientoEmail} />
          </div>
        </fieldset>
      )}

      <CampoTexto label="Notas internas" name="notas" defaultValue={persona?.notas ?? ""} />
    </Formulario>
  );
}
