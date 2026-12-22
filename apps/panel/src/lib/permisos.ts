/**
 * Roles y permisos del panel. Única fuente de verdad: las páginas, las acciones
 * del servidor y el menú preguntan aquí con `puede(roles, permiso)`.
 *
 * Un usuario puede tener varios roles; sus permisos son la unión.
 * Para cambiar qué puede hacer un rol, se edita MATRIZ. Para un rol nuevo,
 * además hay que agregarlo al enum `rol_usuario` en packages/db/src/schema.ts.
 */

export const ROLES = ["admin", "coordinacion", "finanzas", "contenido", "voluntariado"] as const;
export type Rol = (typeof ROLES)[number];

export const PERMISOS = [
  "animales:ver",
  "animales:editar",
  "personas:ver",
  "personas:editar",
  "personas:crear_mcp", // que un agente de IA cree personas; en el panel basta con personas:editar
  "personas:contacto", // WhatsApp, correo y cédula (datos personales, LOPDP)
  "adopciones:ver",
  "adopciones:editar",
  "dinero:ver",
  "dinero:editar",
  "rifas:ver",
  "rifas:editar", // crear rifas, vender números, confirmar pagos y registrar el sorteo
  "contenido:ver",
  "contenido:editar",
  "whatsapp:ver",
  "whatsapp:enviar",
  "usuarios:administrar",
  "auditoria:ver",
] as const;
export type Permiso = (typeof PERMISOS)[number];

const MATRIZ: Record<Rol, readonly Permiso[]> = {
  admin: PERMISOS,
  coordinacion: [
    "animales:ver",
    "animales:editar",
    "personas:ver",
    "personas:editar",
    "personas:crear_mcp",
    "personas:contacto",
    "adopciones:ver",
    "adopciones:editar",
    "rifas:ver",
    "rifas:editar",
    "whatsapp:ver",
    "whatsapp:enviar",
  ],
  finanzas: [
    "animales:ver",
    "personas:ver",
    "personas:editar",
    "personas:contacto",
    "dinero:ver",
    "dinero:editar",
    "rifas:ver",
    "rifas:editar",
  ],
  contenido: ["animales:ver", "rifas:ver", "contenido:ver", "contenido:editar"],
  voluntariado: ["animales:ver"],
};

export const ROL_INFO: Record<Rol, { etiqueta: string; descripcion: string }> = {
  admin: { etiqueta: "Administración", descripcion: "Todo, incluidos usuarios y auditoría." },
  coordinacion: {
    etiqueta: "Coordinación",
    descripcion: "Animales, personas, hogares temporales, adopciones y WhatsApp.",
  },
  finanzas: { etiqueta: "Finanzas", descripcion: "Donaciones, gastos, reembolsos y campañas." },
  contenido: { etiqueta: "Contenido", descripcion: "Publicaciones y qué animales se muestran en la web." },
  voluntariado: { etiqueta: "Voluntariado", descripcion: "Ve las fichas de los animales, sin editar." },
};

export function esRol(valor: string): valor is Rol {
  return (ROLES as readonly string[]).includes(valor);
}

export function permisosDe(roles: readonly string[]): Set<Permiso> {
  const set = new Set<Permiso>();
  for (const rol of roles) {
    if (esRol(rol)) for (const p of MATRIZ[rol]) set.add(p);
  }
  return set;
}

export function puede(roles: readonly string[], permiso: Permiso): boolean {
  return permisosDe(roles).has(permiso);
}
