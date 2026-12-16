# Intranet (`apps/panel`)

Back office de la fundación en un subdominio propio (p. ej. `panel.<dominio>`). La web pública (`apps/web`) no cambia. Las dos apps comparten la base y el esquema (`packages/db`).

## Por qué una app aparte

- **Separación:** el código interno no viaja en el sitio público, cada una se despliega sola y un error en el panel no tumba la web de donaciones.
- **Sin indexar nunca:** `robots.txt` cerrado, `X-Robots-Tag: noindex` y `X-Frame-Options: DENY` en todas las respuestas.
- **Un proyecto de Vercel por app**, ambos desde este repositorio (Root Directory `apps/panel` y `apps/web`).

## Qué hay (v1)

| Sección | Qué permite | Permiso |
| --- | --- | --- |
| Inicio | Animales por estado, pedidos de hogar abiertos, solicitudes de adopción, traslados de la semana, dinero pendiente | según rol |
| Animales | Lista con filtros, ficha, crear y editar, cambiar estado, mover a un hogar temporal u otro lugar, registrar eventos (veterinaria, vacunas…), publicar en la web | `animales:ver` / `animales:editar` |
| Personas | Lista por rol, ficha (roles, contacto, hogar temporal, animales en su casa, adopciones, donaciones, reembolsos), crear y editar | `personas:ver` / `personas:editar` / `personas:contacto` |
| Usuarios | Dar acceso por correo, asignar roles, desactivar | `usuarios:administrar` |
| Auditoría | Últimos 200 cambios: quién, qué y cuándo | `auditoria:ver` |

Próximas secciones, en este orden: adopciones (embudo), hogares y traslados (pedidos de hogar), donaciones y gastos (registrar transferencias y reembolsos), WhatsApp (fase 3, ver `docs/evaluacion-varys.md`) y publicaciones.

## Usuarios, roles y permisos

- Un usuario del panel es una fila en `usuarios`, dada de alta por un admin con correo, nombre y uno o más roles.
- Roles: **Administración**, **Coordinación**, **Finanzas**, **Contenido**, **Voluntariado**. Qué puede cada uno está en `apps/panel/src/lib/permisos.ts` (la tabla también se ve en la página Usuarios). Para cambiar lo que puede un rol se edita solo ese archivo.
- Los datos de contacto (WhatsApp, correo, cédula) tienen su propio permiso (`personas:contacto`): Contenido y Voluntariado no los ven.
- Cada página y cada acción del servidor comprueba el permiso; el menú solo esconde lo que no corresponde.
- Siempre queda al menos un admin activo, y nadie puede quitarse a sí mismo la administración.
- Cada cambio queda en `auditoria` con el antes y el después.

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
