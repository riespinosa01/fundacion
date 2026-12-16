# Evaluación: qué tomar de Varys

Fecha: 2026-12-16. Repositorio revisado: `Documents/varys` (LannisAI).

## Qué es Varys

Un reemplazo de respond.io construido para Lannis (contabilidad en Argentina). Tiene tres capas:

| Capa | Qué hace | Stack |
| --- | --- | --- |
| **WhatsApp** (`varys/whatsapp`, `server/chat/meta`) | Webhook de Meta Cloud API, espejo de plantillas, envío por clave, difusiones, salud del número, bajas | Python, FastAPI |
| **Bandeja y CRM** (`citadel`, `littlefinger`) | Contactos, conversaciones, asignación, notas, etiquetas, posponer, categorías de cierre, respuestas rápidas, segmentos, horario y feriados | PostgreSQL (SQLModel) + Next.js con Clerk |
| **Agente de IA** (`varys/engine`) | Bot con skills, capa de modelos, revisiones, conocimiento, benchmarks, trazas, costos | Python |

Lo que no tiene: un motor genérico de "cuando pase X, manda Y en N días". Los mensajes programados de Lannis son barridos a medida (seguimiento de leads, recordatorio de clave, bienvenida tras el pago, facturas recurrentes) más Activepieces, un servicio externo.

## La regla general

**Tomar los patrones y el modelo de datos, no el código.** Varys es Python con un servidor que corre siempre (bucles de fondo, colas). La fundación es Next.js en Vercel con Supabase, sin servidor propio. Copiar el código obligaría a mantener un segundo backend para un volumen de mensajes que es una fracción del de Lannis. Los patrones se reescriben en TypeScript en pocas líneas y los barridos pasan a ser crons de Vercel.

## Tomar ahora (fase 3, WhatsApp)

| Patrón de Varys | Para qué sirve en la fundación | Cambio en nuestro modelo |
| --- | --- | --- |
| **Envío por clave** (`whatsapp_send_key`). El código dice `pautas_hogar_temporal`, no el nombre de la plantilla en Meta. | Cambiar o re-aprobar una plantilla sin tocar código. Cada evento (adopción concretada, recordatorio de padrinazgo, recibo) se escribe una vez. | Tabla nueva `claves_envio` (clave, plantilla, variables esperadas, activa, cuenta como marketing, espera si una persona atiende). |
| **Espejo de plantillas** (`whatsapp_template`). Meta manda; se guarda `components` tal cual, con estado, calidad y baja lógica. | Validar variables antes de enviar y armar el payload sin escribirlo a mano. | Ampliar `plantillas_whatsapp`: `meta_id`, `componentes` (jsonb), `calidad`, `motivo_rechazo`, `sincronizada_at`, `eliminada_at`. Hoy solo guarda `cuerpo`. |
| **Registro de cada intento** (`whatsapp_send`: enviado, fallido, omitido, retenido). Separado de los mensajes. | Responder "¿le llegó el recordatorio a esta madrina?" aunque Meta lo haya rechazado. | Tabla nueva `envios_whatsapp`. |
| **Ventana de 24 h** (`whatsapp_window.py`). | Saber si se puede escribir texto libre o hace falta plantilla (que cuesta). | Ya existe `conversaciones.ventana_abierta_hasta`. Solo falta usarla. |
| **Bajas por categoría** (`suppression.py`). Una baja de marketing no frena los mensajes de servicio. | LOPDP: quien pide no recibir campañas sigue recibiendo la coordinación de su hogar temporal. | Agregar `personas.baja_marketing_at` junto a los consentimientos. |
| **No interrumpir a una persona** (`waits_while_held`). Un automático no sale si alguien del equipo está conversando con ese contacto. | Que el recordatorio automático no le caiga a un adoptante en plena conversación con tu esposa. | Columna en `claves_envio` + chequeo en el cron. |
| **Difusiones con segmento** (`broadcast`, `broadcast_recipient`, `contact_segment`). Variables por destinatario, envío de prueba, cancelar, estado por persona. | "Necesitamos hogar para Luna" a todos los hogares temporales activos que aceptan perros medianos. Novedades a padrinos. | Tablas `difusiones` y `difusion_destinatarios`. Los segmentos salen de `persona_roles` y `hogares_temporales`, sin tabla aparte al inicio. |
| **Bandeja**: asignación, notas internas, respuestas rápidas, plantilla desde la bandeja, posponer. | Toda la coordinación pasa por un número compartido en lugar del celular personal. | `conversaciones.asignada_a` ya existe. Faltan `notas_conversacion` y `respuestas_rapidas`. |

### Lo que falta y Varys no resuelve: mensajes programados por evento

Es lo que más pediste y Varys lo resuelve caso por caso. Para la fundación conviene una sola tabla, `mensajes_programados` (una bandeja de salida), y un cron que la vacía cada 15 minutos con las protecciones de arriba:

```
evento en el panel                      → filas en mensajes_programados
adopción concretada                     → seguimiento a los 3, 15, 30 y 90 días
animal entra a un hogar temporal        → pautas al instante; chequeo a los 7 días
suscripción por transferencia           → recordatorio el día de cobro
gasto con pagado_por                    → aviso cuando se registra el reembolso
pedido de hogar abierto                 → pregunta a los hogares compatibles
```

Cada fila: persona, clave de envío, variables, `enviar_at`, estado (`pendiente`, `enviado`, `omitido`, `cancelado`, `fallido`), origen (tabla y fila que lo creó) y una condición de cancelación (p. ej. el seguimiento se cancela si la adopción pasa a `devuelta`). El cron decide en el momento: ventana abierta → texto libre; cerrada → plantilla; baja de marketing → omitir; persona atendiendo → reintentar luego.

## Tomar después

- **Salud del número** (`health.py`, `health_poll.py`): calidad y límite de mensajes de Meta, con freno automático de difusiones. Importa cuando las difusiones superen unos cientos de mensajes al día.
- **Horario y cierres** (`team_closure`, feriados): respuesta automática fuera de horario. Útil cuando haya más de una persona atendiendo.
- **Categorías de cierre**: medir por qué escribe la gente (adopción, donación, rescate). Barato, pero sin urgencia.
- **Un agente acotado** para el pedido de hogar: preguntar disponibilidad a los hogares compatibles y juntar respuestas en `respuestas_pedido`. Cabe dentro de la regla de Meta de 2026 (bots ligados al servicio). Se diseña con lo aprendido en el engine de Varys (turnos sin estado, confirmaciones antes de actuar, revisión humana), no con su código.

## No tomar

| Qué | Por qué |
| --- | --- |
| El engine de IA completo (skills, capa de modelos, benchmarks, conocimiento, trazas, costos) | Pensado para un bot contable de alto volumen. La fundación coordina, no asesora. Meta restringe los chatbots generales desde enero de 2026. |
| Todo lo de Lannis: planes, alcance, facturación, recurrentes, NPS, leads y su ciclo de vida, modo desarrollador, enrutamiento por plan | Lógica de negocio de otra empresa. |
| FastAPI y los bucles de fondo | Segundo backend. Los crons de Vercel bastan a este volumen. |
| Activepieces | Un servicio más que operar. La tabla `mensajes_programados` cubre el caso. |
| Clerk | Supabase Auth ya está en el stack y en el modelo (`usuarios`). Un proveedor menos. |
| Chat web público | La web ya tiene formularios; WhatsApp es el canal. |

## Qué cambia en el plan

1. **Fase 1 (ahora):** intranet en un subdominio con usuarios y permisos. Ver `docs/intranet.md`.
2. **Fase 3:** las tablas de arriba (`claves_envio`, `envios_whatsapp`, `mensajes_programados`, `difusiones`, notas y respuestas rápidas) se agregan en una migración cuando exista el número de WhatsApp. Antes no hay plantillas que espejar.
