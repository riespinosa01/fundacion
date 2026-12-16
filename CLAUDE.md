# Instrucciones para Claude

## Pull requests: consolidar, no segmentar

Claude hace la mayoría de las revisiones de este repositorio, así que no hace falta partir el trabajo en muchos PR pequeños para facilitar la revisión humana.

- **Un PR abierto a la vez.** Si ya hay uno abierto de la sesión o del tema en curso, el trabajo nuevo va como commits en esa misma rama, no en un PR nuevo.
- **Pocos push.** Cada push dispara verificaciones y gasta minutos de GitHub: agrupar los commits y empujar una vez, al terminar un bloque de trabajo probado, no después de cada commit.
- **Commits separados por tema dentro del PR** (p. ej. esquema, una sección del panel, documentación), para que el historial se pueda leer.
- **Abrir otro PR solo si** el usuario lo pide, el cambio es urgente y no puede esperar al PR abierto, o va a otro repositorio.
- Al agregar trabajo a un PR abierto, actualizar su descripción para que siga diciendo todo lo que trae.

## Proyecto

- Monorepo npm: `apps/web` (sitio público), `apps/panel` (intranet), `packages/db` (esquema Drizzle). Ver `README.md`.
- Textos, nombres y documentación en español.
- Esquema: se edita `packages/db/src/schema.ts` y se genera la migración con `npm -w @fundacion/db exec -- drizzle-kit generate --name <nombre>`. Nunca editar a mano una migración ya aplicada.
- Antes de cerrar un bloque: `npm run typecheck` y, si se tocó una app, su build (`npm run build` o `npm run build:panel`).
- Permisos del panel: `apps/panel/src/lib/permisos.ts`. Toda página protegida llama a `requerirPermiso` y toda acción del servidor a `autorizar`.
