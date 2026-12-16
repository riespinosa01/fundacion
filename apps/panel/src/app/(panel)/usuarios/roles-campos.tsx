import { ROLES, ROL_INFO } from "@/lib/permisos";
import { Casilla } from "@/components/ui";

export function RolesCampos({ marcados = [] }: { marcados?: readonly string[] }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">Roles</legend>
      <div className="space-y-3">
        {ROLES.map((r) => (
          <Casilla
            key={r}
            name="roles"
            value={r}
            defaultChecked={marcados.includes(r)}
            label={ROL_INFO[r].etiqueta}
            ayuda={ROL_INFO[r].descripcion}
          />
        ))}
      </div>
    </fieldset>
  );
}
