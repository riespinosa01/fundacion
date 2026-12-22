# fundacion

Herramientas e infraestructura para una fundación de rescate animal en Quito.
El nombre de la fundación aún no está decidido; este repositorio se renombrará.

## Qué hay aquí

| Carpeta | Contenido |
| --- | --- |
| `apps/web` | Next.js: sitio público (inicio, adopta, dona en ES/EN, FAQs, contacto, formularios). Ver `docs/web.md`. |
| `apps/panel` | Next.js: intranet en su propio subdominio, con usuarios, roles, auditoría, finanzas y un servidor MCP para agentes de IA. Ver `docs/intranet.md`, `docs/finanzas.md` y `docs/agentes.md`. |
| `packages/db` | Esquema de datos en Drizzle (`src/schema.ts`). |
| `supabase/migrations` | SQL generado desde el esquema (42 tablas, RLS activado). `supabase/seed.sql`: datos de prueba. |
| `docs` | Plan, modelo de datos, intranet y evaluación de Varys. |

## Plan

Plan completo y vivo: ver `docs/plan.md`.

Fases:

1. **Cimientos.** Base de datos, panel con la ficha del animal, cuentas nuevas de Meta. Trámite de personería en paralelo.
2. **Contenido y donaciones.** Posts con IA y aprobación, publicación en Instagram y Facebook, página por animal, donaciones por transferencia registradas en el panel.
3. **WhatsApp y hogares temporales.** Cloud API, plantillas, bandeja compartida, agente que coordina disponibilidad y transporte.
4. **Padrinazgo y rifas.** Payphone con cobro recurrente (cuando haya RUC), rifas, recibos y transparencia.
5. **Crecimiento.** Google Ad Grants (requiere personería), SEO y AEO.

## Base de datos

```bash
npm install
npm run dev:panel                                   # intranet en :3001 (ver docs/intranet.md)
npm run typecheck                                   # valida el esquema
DATABASE_URL=... npm -w @fundacion/db run generate  # nueva migración tras cambiar schema.ts
```

Variables de entorno: ver `.env.example`.
