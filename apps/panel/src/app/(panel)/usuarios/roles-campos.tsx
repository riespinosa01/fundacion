import { ROLES, ROL_INFO } from "@/lib/permisos";
import { Casilla } from "@/components/ui";

/** `sinAdmin`: para agentes de IA, que nunca administran usuarios. */
export function RolesCampos({ marcados = [], sinAdmin = false }: { marcados?: readonly string[]; sinAdmin?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">Roles</legend>
      <div className="space-y-3">
        {ROLES.filter((r) => !sinAdmin || r !== "admin").map((r) => (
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
