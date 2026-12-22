# Web pública (`apps/web`)

Next.js 16 (App Router) + Tailwind 4. Lee la misma base que el panel; sin base configurada muestra datos de ejemplo.

```bash
npm install
cp .env.example apps/web/.env.local   # ajustar valores
npm -w @fundacion/web run dev
```

## Páginas

| Español | Inglés | Notas |
| --- | --- | --- |
| `/` | `/en` | Navbar ES: Inicio, Adopta, Dona, Preguntas frecuentes, Contacto |
| `/adopta`, `/adopta/[slug]` | — | Ficha con solicitud de adopción y CTA de padrinazgo |
| `/dona` | `/en/donate` | Única o mensual; `?frecuencia=mensual&animal=slug` para apadrinar a un animal |
| `/preguntas-frecuentes` | — | FAQ con JSON-LD |
| `/contacto` | — | WhatsApp, correo, redes |
| `/hogar-temporal`, `/voluntariado` | — | Desde el footer y CTAs en Dona y Adopta |
| `/nosotros`, `/privacidad`, `/terminos` | `/en/about`, `/en/privacy`, `/en/terms` | Footer |

## Animales: vienen del panel

- La web muestra los animales con **Publicar en la web** activado en su ficha del panel. Un animal nuevo no aparece hasta publicarlo.
- La lista incluye todos los estados menos adoptado y fallecido. La página de un adoptado sigue abierta por los enlaces ya compartidos; la de un fallecido se cierra.
- Los cambios del panel tardan unos 5 minutos en verse (ISR).
- Conexión: `DATABASE_URL` o, si falta, `POSTGRES_URL` (la crea la integración de Supabase en Vercel, solo en producción). Las vistas previas no tienen base: usan animales de ejemplo y no guardan formularios.
- Con la base conectada, las solicitudes de adopción, los hogares temporales, el voluntariado y las donaciones de la web se guardan y se ven en el panel.
- Las fotos se suben en la ficha del panel (tabla `medios`, archivos en Supabase Storage). La primera es la portada, y también la imagen al compartir el enlace. Un animal sin fotos muestra una ilustración.
- `NEXT_PUBLIC_SUPABASE_URL` es necesaria **al construir**: de ahí sale el servidor de imágenes permitido en `next.config.ts`. Si falta, las fotos no cargan.

## Cambiar contenido y diseño

- **Textos:** `src/content/es.ts` y `src/content/en.ts`. Todo es borrador; lo que está `[entre corchetes]` es un dato que falta.
- **Datos de la fundación** (nombre, correo, WhatsApp, cuentas, montos sugeridos): `src/content/site.ts`.
- **Colores, radios y ancho:** `src/styles/theme.css`. Trae tres paletas (océano, ciruela, mostaza); la activa se elige en `src/styles/paleta.ts` o con `NEXT_PUBLIC_PALETA`. `logo.png` y `og-default.png` usan los colores de océano.
- **Fuentes:** `src/styles/fonts.ts`.
- **Imágenes provisionales:** `public/placeholders/`, `public/og-default.png`, `public/logo.png`, `src/app/icon.svg`.

## Interruptores (variables de entorno)

| Variable | Efecto |
| --- | --- |
| `SITE_INDEXABLE` | `false` (por defecto): `noindex` en todo y `robots.txt` cerrado. Poner `true` al aprobar el contenido. |
| `NEXT_PUBLIC_CONTENIDO_PROVISIONAL` | Franja amarilla de contenido provisional. |
| `NEXT_PUBLIC_PAYPHONE_ENABLED` | `false`: el formulario guarda el compromiso (persona, pago y suscripción pendientes) y muestra los datos de transferencia. `true`: ofrece tarjeta con la Cajita de Payphone. |
| `RECURRING_BILLING_ENABLED` | Interruptor del cron de cobro mensual (`/api/cron/cobros-recurrentes`, diario 08:00 Ecuador vía `vercel.json`). |
| `NEXT_PUBLIC_GA_ID` | GA4 para medir conversiones (requisito de Ad Grants). Eventos: `donation_pledge`, `begin_checkout`, `purchase`, `generate_lead`. |

## Donación recurrente con Payphone

Mismo patrón que deley (ver su `BILLING.md` §2 y §15):

1. `/api/donaciones/preparar` crea persona, pago `pendiente` con `client_transaction_id` y, si es mensual, suscripción `pendiente`. Devuelve la config de la Cajita v2.0.
2. Payphone redirige a `/dona/confirmacion` (o `/en/donate/confirm`) con `id`, `clientTransactionId` y `ctoken`. La página llama a `/api/donaciones/confirmar` al instante (Payphone reversa si no se confirma en 5 minutos).
3. Si aprueba y la tarjeta es Visa/Mastercard con token, se guarda cifrada (AES-256-GCM, `CARD_VAULT_KEY`) en `tarjetas` y la suscripción pasa a `activa` con `proximo_cobro`.
4. El cron cobra con `POST /api/transaction/web`. Rechazo: reintento a los 3 y 5 días; al tercero, `fallida`. Cobro sin respuesta clara: se consulta `Sale/client` antes de volver a cobrar.

**Antes de encender:** RUC, cuenta Payphone Business, permiso de tokenización (`webcardtoken`) en la app de producción, `PAYPHONE_AES_KEY` real (no ceros), dominio autorizado en el panel y una prueba de $1 en producción que se reversa el mismo día antes de las 20:00.

## SEO y AEO incluidos

- Metadatos por página, canonical, `hreflang` es-EC / en-US / x-default, Open Graph.
- JSON-LD: `NGO` con `DonateAction`, `WebSite`, `BreadcrumbList`, `FAQPage`.
- `sitemap.xml` con alternates de idioma y fichas de animales; `robots.txt` que permite rastreadores de IA cuando el sitio se abre; `/llms.txt`.
- HTML semántico, respuestas directas al inicio de cada sección, fecha de actualización en FAQ, NAP idéntico en footer, contacto y JSON-LD.
- Páginas estáticas o con ISR (5 min), imágenes con `next/image`, sin JS en navegación.
- Inglés: sin afirmar deducibilidad en EE. UU.
- FAQs visibles con su `FAQPage` en inicio, adopta, dona, hogar temporal y voluntariado (se reutilizan desde `es.faqs.grupos` con `faqsDe(id)`).
- Pautas de redacción al inicio de `src/content/es.ts`: frase de entrada que se entiende sola, palabra clave en título, H1 y primera frase, botones que dicen lo que pasa.

## Formularios y conversión

- Las páginas con formulario usan `FormLayout` (`components/ui.tsx`): en móvil, encabezado corto y el formulario enseguida; en escritorio, el formulario a la derecha desde arriba.
- La columna del formulario es fija al hacer scroll solo si la pantalla mide al menos 720 px de alto (`.fijo-si-cabe` en `globals.css`); si no, se cortaría el botón de enviar.
- Donación en dos pasos: monto y frecuencia → datos. Cada paso cabe entero en 375×812 y en 1366×768. Evento `donation_amount` al pasar al paso 2.
- Todo `[id]` tiene `scroll-margin-top` para que las anclas (`#formulario`, `#solicitud`) no queden bajo el encabezado fijo.
- Ficha del animal: botón de solicitud junto a los datos y barra fija en móvil (`BarraCta`) que se oculta cuando el formulario está a la vista.

## Pendiente de contenido (para aprobar)

- Nombre, logo, colores definitivos.
- Primera pasada de copy SEO/AEO hecha (dic. 2026). Falta aprobar las afirmaciones listadas al inicio de `src/content/es.ts`, la historia, misión y equipo en nosotros, y los legales (revisar con abogado: LOPDP Ecuador).
- Cifras reales, fotos reales, cuentas bancarias, WhatsApp, correo, redes, sector.
- Montos sugeridos y su impacto ($5, $10, $25, $50).
