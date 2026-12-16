# Modelo de datos

Esquema: `packages/db/src/schema.ts`. Migraciones: `supabase/migrations/` (32 tablas, probadas en PostgreSQL 16).

## Ejes

- **Animales:** `animales`, `animal_eventos` (historial), `estancias` (dónde estuvo), `medios`.
- **Personas:** `personas` (una sola tabla), `persona_roles`, `hogares_temporales`, `disponibilidades`.
- **Coordinación:** `pedidos_hogar`, `respuestas_pedido`, `traslados`, `solicitudes_adopcion`.
- **Dinero:** `campanas`, `rifas`, `boletos`, `pagos`, `suscripciones`, `tarjetas`, `gastos`, `reembolsos`.
- **Contenido y difusión:** `publicaciones`, `publicacion_medios`, `enlaces`, `aliados`, `redes_persona`, `solicitudes_apoyo`.
- **WhatsApp:** `plantillas_whatsapp`, `conversaciones`, `mensajes`.
- **Sistema:** `fundacion`, `usuarios`, `auditoria`.

## Decisiones de diseño

1. **Una persona, un registro.** `personas.whatsapp` (E.164) es único. Un donante que luego es hogar temporal recibe otro rol, no otra fila.
2. **Estado actual + historial.** `animales.estado` y `animales.hogar_actual_id` son caché para filtrar rápido; cada cambio se registra en `animal_eventos` y `estancias`.
3. **Dinero en centavos, con los dos lados.** `pagos` y `gastos` llevan `campana_id` y `animal_id`: la transparencia por animal sale de una consulta.
4. **Pagos fuera de Payphone desde el día uno.** `pagos.metodo` admite transferencia y efectivo.
5. **Atribución en cada pago.** `publicacion_id` y UTM en `pagos` y `enlaces`: qué contenido recauda, y conversiones para Ad Grants.
6. **Datos personales.** Consentimientos en `personas` (LOPDP); el token de tarjeta se guarda cifrado.
7. **Gastos de bolsillo y reembolsos.** Un gasto puede ser de cualquier tipo (comida, arena, platos, veterinario, transporte) y opcionalmente se liga a un animal, una estancia o un traslado. Si lo pagó una persona (`gastos.pagado_por`), queda `pendiente` de reembolso; al devolverle el dinero se crea un `reembolso` que agrupa esos gastos. El costo de un traslado también es un gasto.
8. **Aliados de difusión.** Influencers, otras fundaciones, medios y marcas son `personas` (con `tipo = organizacion` cuando aplica) con rol `aliado_difusion` y perfil en `aliados`. `solicitudes_apoyo` registra lo que pedimos (repostear algo) y lo que nos piden, con estado y evidencia. Cada aliado puede tener su propio `enlace`: los clics y los `pagos` que llegan por él quedan atribuidos (`pagos.referido_por`). Los mensajes automáticos van por WhatsApp; por Instagram la API solo permite escribir a quien nos escribió primero, así que ahí se prepara el mensaje para enviarlo a mano.
9. **Usuarios del panel.** `usuarios` tiene su propio id; `auth_user_id` se liga en el primer ingreso con Supabase Auth. `roles` es un arreglo de `rol_usuario`; los permisos de cada rol viven en `apps/panel/src/lib/permisos.ts`. `activo = false` quita el acceso sin borrar la auditoría.
10. **RLS en todas las tablas, sin políticas.** Nada es accesible con la clave pública de Supabase; las apps entran por `DATABASE_URL`.
11. **Idempotencia.** `pagos.client_transaction_id`, `mensajes.wa_message_id` y `boletos (rifa_id, numero)` son únicos.
