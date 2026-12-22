# Plan de infraestructura

Documento vivo (fuente de verdad): https://claude.ai/artifact/GZ8sMxYg2XqkEkTeZvsQkS

## Decisiones (2026-12-15)

- La personería jurídica no se ha iniciado. Se trabaja con placeholders (tabla `fundacion`).
- Opera en Quito.
- No hay cuentas de Instagram, Facebook ni número de WhatsApp: se crean nuevas, directamente para la API.
- Base de datos desde el día uno.
- Payphone se activa después de sacar el RUC. Antes, las donaciones por transferencia o efectivo se registran en `pagos`.
- Stack: Next.js, Supabase (PostgreSQL) con Drizzle, Payphone. Mismo patrón de cobro recurrente que deley (tokenización + cron mensual).

## Decisiones (2026-12-16)

- Intranet en un subdominio propio (`apps/panel`), separada de la web pública. Varias personas con roles y permisos; login sin contraseña con Supabase Auth. Ver `docs/intranet.md`.
- De Varys (reemplazo de respond.io hecho para Lannis) se toman patrones y modelo de datos para WhatsApp, no el código. Ver `docs/evaluacion-varys.md`.
- RLS activado en todas las tablas: la clave pública de Supabase no da acceso a datos.

## Requisitos externos verificados

- **Google Ad Grants:** organización benéfica registrada y validada por Goodstack. Para mantener la cuenta: CTR de 5 % mensual, al menos 1 conversión al mes, puja inteligente por conversiones, geosegmentación y 2 sitelinks.
- **Instagram API:** cuenta profesional ligada a una página, permiso de publicación, JPEG en URL pública, máximo 100 publicaciones por API cada 24 horas.
- **WhatsApp Cloud API:** cobro por plantilla entregada; respuestas dentro de la ventana de 24 horas gratis. Desde el 15 de enero de 2026 solo se permiten bots ligados al servicio, no chatbots de IA de uso general.
- **Payphone:** cuenta Business, revisión del caso de uso, HTTPS; tokenización de tarjetas Visa y Mastercard activada a pedido.

## Fase 5: donantes en EE. UU.

- Una donación directa a una fundación ecuatoriana no es deducible en EE. UU. (IRS Publicación 526: solo Canadá, México e Israel, con condiciones).
- Vía: patrocinador fiscal 501(c)(3) o plataforma intermediaria (p. ej. GlobalGiving), después de tener personería e historial.
- Se construye: página de donación en inglés, campañas de Ad Grants segmentadas a EE. UU. ("sponsor a rescue dog"), `personas.pais` y método de pago `intermediario_eeuu`.
- No anunciar deducibilidad hasta tener el acuerdo firmado; validar con un contador de EE. UU.

## Pendiente

- Nombre de la fundación.
- Qué ministerio recibe el trámite y si va por SUIOS.

## Resuelto

- Rifas: no necesitan permiso en Ecuador, según la consulta de la fundación a su abogado (confirmado el 2026-12-21).
