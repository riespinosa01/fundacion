# Intranet (`apps/panel`)

Back office de la fundación en un subdominio propio (p. ej. `panel.<dominio>`). La web pública (`apps/web`) no cambia. Las dos apps comparten la base y el esquema (`packages/db`).

## Por qué una app aparte

- **Separación:** el código interno no viaja en el sitio público, cada una se despliega sola y un error en el panel no tumba la web de donaciones.
- **Sin indexar nunca:** `robots.txt` cerrado, `X-Robots-Tag: noindex` y `X-Frame-Options: DENY` en todas las respuestas.
- **Un proyecto de Vercel por app**, ambos desde este repositorio (Root Directory `apps/panel` y `apps/web`).

## Qué hay (v1)

| Sección | Qué permite | Permiso |
| --- | --- | --- |
| Inicio | Animales por estado, pedidos de hogar abiertos, solicitudes de adopción, traslados de la semana, vacunas y desparasitaciones por vencer, dinero pendiente | según rol |
| Animales | Lista con filtros, ficha, crear y editar, cambiar estado, mover a un hogar temporal u otro lugar, registrar eventos (veterinaria, vacunas con fecha de refuerzo…), publicar en la web, borrar o archivar | `animales:ver` / `animales:editar` |
| Ficha médica | Por animal (`/animales/<id>/medica`): cuidado al manipularlo, alergias, condiciones crónicas, alimentación, veterinario de referencia, tratamientos, peso, vacunas y desparasitaciones con aviso de refuerzo, consultas. Enlace de solo lectura para un veterinario o un hogar, sin cuenta, que vence (1 a 30 días) y se puede revocar | `animales:ver` / `animales:editar` (contacto del hogar en el enlace: `personas:contacto`) |
| Adopciones | Embudo por estado (recibida → en revisión → entrevista → visita → aprobada), solicitudes cerradas, registrar a mano las que llegan por WhatsApp o redes, ficha con respuestas del formulario, responsable, notas e historial. Aprobar reserva al animal; concretar lo marca adoptado, cierra su estancia y cancela sus costos mensuales; devolver lo deja otra vez a cargo. Seguimientos a los 3, 15, 30 y 90 días de la entrega | `adopciones:ver` / `adopciones:editar` |
| Personas | Lista por rol, ficha (roles, contacto, hogar temporal, animales en su casa, adopciones, donaciones, reembolsos), crear, editar y borrar o archivar | `personas:ver` / `personas:editar` / `personas:contacto` |
| Finanzas | Resumen (disponible, costo mensual, ingreso recurrente, punto de equilibrio, reserva, capacidad para más animales), prioridad de financiamiento por animal, libro de movimientos con autor de cada registro (los gastos se pueden borrar), costos previstos y metas. Ver `docs/finanzas.md` | `dinero:ver` / `dinero:editar` |
| Contenido | Guiones de video que sugiere el agente de contenido: responder sus preguntas, marcarlos como grabados, publicados o descartados y anotar cómo les fue. "Lo que funciona" guarda los videos de referencia y el estilo de quien graba; el agente lo lee antes de escribir | `contenido:ver` / `contenido:editar` |
| Rifas | Crear, vender números (elegidos, al azar o siguientes), confirmar pagos, tablero público sin contactos, importar de la hoja y registrar el sorteo. Ver `docs/rifas.md` | `rifas:ver` / `rifas:editar` |
| Usuarios | Dar acceso por correo, asignar roles, desactivar; crear agentes de IA y sus claves de MCP, borrarlos o archivarlos | `usuarios:administrar` |
| Auditoría | Últimos 200 cambios: quién (persona o agente), qué y cuándo | `auditoria:ver` |

La ficha de cada animal muestra además sus costos previstos, padrinos, lo gastado, lo donado para él y cuánto falta cubrir.

Próximas secciones, en este orden: hogares y traslados (pedidos de hogar), reembolsos, WhatsApp (fase 3, ver `docs/evaluacion-varys.md`) y publicaciones.

## Borrar y archivar

Animales, personas, agentes de IA y gastos tienen un botón **Borrar**. Antes de confirmar, el panel dice qué se pierde, qué se conserva y qué cambia. Según lo que haya detrás pasa una de tres cosas:

| | Se borra de verdad | Se archiva | No se puede todavía |
| --- | --- | --- | --- |
| Animal | Solo tiene lo suyo: historial, ficha médica, pesos, estancias, costos previstos, pedidos, traslados | Tiene donaciones, gastos, padrinazgos terminados, solicitudes de adopción, campañas, guiones o publicaciones | Tiene una adopción en curso o un padrinazgo vigente |
| Persona | Solo tiene su ficha, roles y perfiles | Tiene donaciones, gastos, compras en rifas, adopciones, animales que rescató o tuvo en casa, traslados o conversaciones | Tiene animales en su casa, una adopción en curso, un padrinazgo vigente o un reembolso pendiente |
| Agente de IA | Nunca hizo nada | Tiene cambios en la auditoría o registros a su nombre | — |
| Gasto | Siempre que no esté reembolsado. Si cubría un costo previsto único, ese costo vuelve a estar pendiente | — | Ya se le reembolsó a quien lo pagó |

- **Archivar** saca la ficha de listas, formularios y totales sin tocar el dinero ni el historial. Se encuentra con el filtro "Archivados" (animales y personas) o en "Agentes archivados" (Usuarios), y se deshace con **Restaurar**.
- Al archivar un animal se cierra su estancia, deja de estar publicado, se revocan los enlaces a su ficha médica y se cancelan sus costos, pedidos y traslados pendientes y se descartan sus guiones por grabar. Restaurarlo no rehace nada de eso.
- Borrar o archivar un agente corta sus claves en el acto. Al restaurarlo vuelve desactivado y sin claves.
- Los usuarios humanos no se borran: se desactivan.
- El plan se vuelve a calcular al confirmar: si algo cambió mientras tanto, no se borra nada y se pide revisar otra vez.
- Todo queda en la auditoría, con una **copia completa de lo borrado**. Si alguien pide que se eliminen sus datos personales (LOPDP), borrar su ficha en el panel no basta: hay que quitar también esa copia de `auditoria`.
- Las reglas están en `src/lib/dominio/borrado.ts`. Al agregar una tabla que apunte a animales, personas, usuarios o gastos, hay que sumarla ahí.

## Enlaces a la ficha médica

`/f/<token>` se abre sin sesión (como el tablero público de rifas, `/r/<slug>`): el token (aleatorio, 24 bytes) es la autorización. En la base queda solo su SHA-256, así que el enlace se muestra una sola vez al crearlo. Vence solo, se revoca desde la ficha médica y cuenta cuántas veces se abrió. No muestra historia, dinero ni datos de personas, salvo el contacto del hogar si se marcó al crearlo.

## Menú

Tres grupos según para qué sirven: **Día a día** (Animales, Adopciones, Personas), **Fondos y difusión** (Contenido, Rifas, Finanzas) y **Administración** al pie (Usuarios, Auditoría). Se define en `MENU`, en `src/app/(panel)/layout.tsx`.

- En el menú van áreas de trabajo. Lo que es parte de un área (guiones, movimientos, metas) va como pestaña dentro de ella.
- Hogares y traslados y WhatsApp irán en Día a día; Publicaciones, como pestaña de Contenido.
- Quien ve menos de seis opciones no ve los títulos de grupo.
- El número junto a una sección es lo que espera a que esa persona actúe: solicitudes de adopción recibidas y guiones por grabar.

## Móvil

El panel se usa sobre todo desde el teléfono. En pantallas angostas el menú es una barra inferior con hasta cuatro secciones según el rol y "Más" con el resto, la cuenta y Salir, las pestañas se desplazan a lo ancho y ninguna página se desborda. Al tocar una página nueva hay que revisarla a 375 px de ancho.

## Agentes de IA (MCP)

Gran parte de la operación la van a llevar agentes. Se conectan al endpoint MCP del panel (`/api/mcp`) con una clave por agente y usan las mismas reglas, permisos y auditoría que las personas. Ver `docs/agentes.md`.

## Arquitectura del código

- `src/lib/dominio/`: las reglas del negocio (adopciones, animales, finanzas, personas). Cada función recibe un actor (persona o agente), valida con un esquema zod, comprueba el permiso y deja auditoría.
- `src/app/**/acciones.ts`: acciones del servidor del panel; solo leen el formulario y llaman al dominio.
- `src/lib/mcp/herramientas.ts`: las herramientas MCP; también llaman al dominio. Los esquemas zod del dominio son su `inputSchema`.
- Así, una regla nueva se escribe una vez y vale para el panel y para los agentes.

## Usuarios, roles y permisos

- Un usuario del panel es una fila en `usuarios`, dada de alta por un admin con correo, nombre y uno o más roles.
- Roles: **Administración**, **Coordinación**, **Finanzas**, **Contenido**, **Voluntariado**. Qué puede cada uno está en `apps/panel/src/lib/permisos.ts` (la tabla también se ve en la página Usuarios). Para cambiar lo que puede un rol se edita solo ese archivo.
- Los datos de contacto (WhatsApp, correo, cédula) tienen su propio permiso (`personas:contacto`): Contenido y Voluntariado no los ven.
- Cada página y cada acción del servidor comprueba el permiso; el menú solo esconde lo que no corresponde.
- Siempre queda al menos un admin activo, y nadie puede quitarse a sí mismo la administración.
- Cada cambio queda en `auditoria` con el antes y el después.
- Los agentes de IA son usuarios de tipo `agente`: nunca entran por el login, solo por MCP con su clave, y no pueden tener el rol de administración.

## Inicio de sesión

Sin contraseñas: **Supabase Auth con enlace y código por correo**.

1. La persona escribe su correo. Si está dada de alta (o en `PANEL_ADMIN_EMAILS`), Supabase le manda un correo con un enlace y un código de 6 dígitos. La respuesta en pantalla es la misma para cualquier correo.
2. Entra con el enlace o escribiendo el código (sirve si abre el correo en el celular y el panel en la computadora).
3. El primer ingreso liga su cuenta de Supabase (`usuarios.auth_user_id`).

**Primer admin:** poner el correo de la primera persona en `PANEL_ADMIN_EMAILS`. Al entrar por primera vez se crea su usuario como admin; desde ahí da de alta al resto. Después se puede vaciar la variable.

## Configuración en Supabase

1. **Migraciones:** aplicar `supabase/migrations/0001_panel_usuarios_rls.sql`. Además de los roles, **activa RLS en todas las tablas sin políticas**: la clave pública (`anon`) de Supabase ya no puede leer ni escribir nada por la API REST. Las apps usan `DATABASE_URL` (rol con acceso directo), que no pasa por RLS.
2. **Authentication → URL Configuration:** Site URL = `https://panel.<dominio>`; agregar `https://panel.<dominio>/auth/confirmar` a Redirect URLs.
3. **Authentication → Email Templates → Magic Link:** incluir el código y usar el enlace que funciona en cualquier navegador:
   ```html
   <p>Tu código: <strong>{{ .Token }}</strong></p>
   <p><a href="{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email">Entrar al panel</a></p>
   ```
4. **SMTP propio (obligatorio en producción):** el correo incluido de Supabase envía muy pocos mensajes por hora. Configurar uno (p. ej. Resend) en Authentication → SMTP Settings, con remitente del dominio de la fundación.

## Variables de entorno (`apps/panel`)

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | La misma base que la web. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth. Sin ellas, en desarrollo se activa el modo dev; en producción el login muestra un error. |
| `PANEL_ADMIN_EMAILS` | Correos separados por coma que entran como admin la primera vez. |
| `PANEL_URL` | Opcional: `https://panel.<dominio>`, para los enlaces del correo. Si falta, se toma del host de la petición. |

## Desarrollo local

```bash
npm install
# Base local: crear la base, aplicar supabase/migrations/*.sql en orden y cargar los datos de prueba
psql "$DATABASE_URL" -f supabase/seed.sql
echo "DATABASE_URL=postgres://..." > apps/panel/.env.local
npm run dev:panel        # http://localhost:3001
```

Sin variables de Supabase y fuera de producción, el login ofrece **entrar como cualquier usuario activo** de la base local (uno por rol en `seed.sql`), para probar permisos sin correos. Este modo nunca se activa en un build de producción.

## Despliegue

1. Nuevo proyecto en Vercel desde este repo, Root Directory `apps/panel`.
2. Dominio `panel.<dominio>` (registro CNAME a Vercel).
3. Variables de entorno de arriba.
4. Opcional: Vercel Deployment Protection no hace falta (el panel exige sesión), pero se puede sumar.
