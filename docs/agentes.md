# Agentes de IA (MCP)

Buena parte de la operación la van a llevar agentes de IA: registrar solicitudes que llegan por WhatsApp, avanzar adopciones, recordar seguimientos, registrar gastos y donaciones, armar el resumen financiero, priorizar a qué animal buscarle padrino. El panel expone todo eso como un **servidor MCP**, así que cualquier harness que hable MCP (Claude Code, Claude Desktop, el Agent SDK u otro) se conecta igual.

## Cómo funciona

- **Endpoint:** `https://panel.<dominio>/api/mcp`. En local: `http://localhost:3001/api/mcp`. Transporte Streamable HTTP, sin sesión: cada petición se autentica sola.
- **Identidad:** cada agente es un usuario de tipo `agente` con sus roles, como una persona del equipo. Entra solo con su clave (`Authorization: Bearer fnd_…`), nunca por el login, y no puede tener el rol de administración.
- **Mismas reglas:** las herramientas llaman a la misma capa de dominio que el panel (`apps/panel/src/lib/dominio/`). Un agente no puede saltarse una transición de adopción ni ver datos de contacto sin `personas:contacto`.
- **Trazabilidad:** todo lo que escribe queda en la auditoría con su nombre, marcado como "agente IA", y en el libro de movimientos como "Registró <agente>".
- **Solo ve lo que puede usar:** la lista de herramientas se arma según sus permisos.

## Dar de alta un agente

1. Usuarios → **Nuevo agente de IA**: nombre (p. ej. "Agente de seguimientos") y roles.
2. Copiar la clave que aparece: se muestra una sola vez. En la base solo queda su SHA-256.
3. En la ficha del agente se generan claves nuevas (una por harness o entorno) y se revocan. Revocar corta el acceso al instante. Desactivar el agente corta todas sus claves.
4. **Borrar** (en su ficha) corta sus claves en el acto. Si nunca hizo nada desaparece; si ya registró algo se archiva, para que la auditoría siga diciendo quién fue.

Los agentes no tienen herramientas para borrar: eso lo hace una persona desde el panel.

**Agente con casi todo (pseudo administrador):** marcarle Coordinación, Finanzas y Contenido. Junta todos los permisos menos administrar usuarios y ver la auditoría, que ningún agente puede tener.

Conviene un agente por función, con el mínimo de roles: así la auditoría dice qué agente hizo qué y una clave filtrada expone poco.

El equipo de bots, sus límites y las instrucciones de cada uno están en `docs/equipo-agentes/README.md`.

## Conectar un harness

Claude Code:

```bash
claude mcp add --transport http fundacion https://panel.<dominio>/api/mcp --header "Authorization: Bearer fnd_..."
```

Configuración JSON (Claude Desktop y otros clientes que aceptan servidores HTTP):

```json
{
  "mcpServers": {
    "fundacion": {
      "type": "http",
      "url": "https://panel.<dominio>/api/mcp",
      "headers": { "Authorization": "Bearer fnd_..." }
    }
  }
}
```

La clave va en una variable de entorno o en el gestor de secretos del harness, nunca en el repositorio.

## Herramientas

Empieza siempre por `contexto_fundacion`: trae tus permisos, la fecha de hoy (America/Guayaquil), los estados válidos, las transiciones de adopción con sus efectos y las definiciones financieras.

| Área | Lectura | Escritura |
| --- | --- | --- |
| Contexto | `contexto_fundacion` | |
| Animales | `buscar_animales`, `ficha_animal` (con dinero si hay permiso) | `cambiar_estado_animal`, `registrar_evento_animal` (vacunas con `producto` y `proximaFecha`), `mover_animal` |
| Ficha médica | `ficha_medica`, `refuerzos_pendientes` | `actualizar_datos_clinicos`, `registrar_tratamiento`, `terminar_tratamiento`, `registrar_peso`, `crear_enlace_ficha_medica` |
| Personas | `buscar_personas`, `ficha_persona` | `crear_persona` (solo Coordinación; no edita ni da acceso al panel) |
| Adopciones | `listar_solicitudes`, `ficha_solicitud`, `seguimientos_pendientes` | `crear_solicitud_adopcion`, `cambiar_estado_solicitud`, `actualizar_solicitud`, `registrar_seguimiento` |
| Contenido | `contexto_contenido`, `pendientes_guiones`, `listar_guiones`, `ficha_guion` | `crear_guion`, `actualizar_guion`, `registrar_aprendizaje` |
| Finanzas | `resumen_financiero`, `prioridad_animales`, `movimientos`, `costos_previstos`, `metas` | `registrar_gasto`, `registrar_ingreso`, `crear_costo_previsto`, `cerrar_costo_previsto`, `crear_meta` |
| Rifas | `listar_rifas`, `ficha_rifa` | `apartar_numeros_rifa` (el pago lo confirma una persona) |

## Convenciones de datos

- Ids: UUID. Fechas: `AAAA-MM-DD`. Momentos: ISO 8601.
- Dinero: en las respuestas, centavos enteros (`montoCentavos`, `costoMensual`…); al escribir, `monto` en dólares (`12.5`).
- Estados y categorías: valores fijos (enums) que lista `contexto_fundacion`.
- Errores: si algo no se puede (permiso, transición inválida, dato faltante), la herramienta responde `isError` con un mensaje que dice qué falta. Corregir y reintentar, no repetir igual.
- Las respuestas traen `structuredContent` (JSON) además del texto.

## Agregar una herramienta

1. Escribir la regla en `src/lib/dominio/<área>.ts`: esquema zod exportado, `exigir(actor, permiso)`, validar, transacción y `auditar`.
2. Si el panel la usa, la acción del servidor solo llama a esa función (`conActor`).
3. Registrarla en `src/lib/mcp/herramientas.ts` con nombre en `snake_case`, descripción para el agente, permisos y si es de lectura.
4. Probarla con un cliente MCP (por ejemplo el `Client` de `@modelcontextprotocol/sdk`) contra el panel local.

## Próximo

- Herramientas de WhatsApp (fase 3): enviar plantillas y leer conversaciones, con las mismas reglas de ventana de 24 h y bajas (ver `docs/evaluacion-varys.md`).
- Mensajes programados: los agentes podrán encolar recordatorios (seguimientos, cobros de padrinazgo) en `mensajes_programados`.
