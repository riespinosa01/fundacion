# Modelo de datos

Esquema: `packages/db/src/schema.ts`. Migración: `supabase/migrations/0000_init.sql` (28 tablas, probada en PostgreSQL 16).

## Ejes

- **Animales:** `animales`, `animal_eventos` (historial), `estancias` (dónde estuvo), `medios`.
- **Personas:** `personas` (una sola tabla), `persona_roles`, `hogares_temporales`, `disponibilidades`.
- **Coordinación:** `pedidos_hogar`, `respuestas_pedido`, `traslados`, `solicitudes_adopcion`.
- **Dinero:** `campanas`, `rifas`, `boletos`, `pagos`, `suscripciones`, `tarjetas`, `gastos`.
- **Contenido:** `publicaciones`, `publicacion_medios`, `enlaces`.
- **WhatsApp:** `plantillas_whatsapp`, `conversaciones`, `mensajes`.
- **Sistema:** `fundacion`, `usuarios`, `auditoria`.

## Decisiones de diseño

1. **Una persona, un registro.** `personas.whatsapp` (E.164) es único. Un donante que luego es hogar temporal recibe otro rol, no otra fila.
2. **Estado actual + historial.** `animales.estado` y `animales.hogar_actual_id` son caché para filtrar rápido; cada cambio se registra en `animal_eventos` y `estancias`.
3. **Dinero en centavos, con los dos lados.** `pagos` y `gastos` llevan `campana_id` y `animal_id`: la transparencia por animal sale de una consulta.
4. **Pagos fuera de Payphone desde el día uno.** `pagos.metodo` admite transferencia y efectivo.
5. **Atribución en cada pago.** `publicacion_id` y UTM en `pagos` y `enlaces`: qué contenido recauda, y conversiones para Ad Grants.
6. **Datos personales.** Consentimientos en `personas` (LOPDP); el token de tarjeta se guarda cifrado.
7. **Idempotencia.** `pagos.client_transaction_id`, `mensajes.wa_message_id` y `boletos (rifa_id, numero)` son únicos.
