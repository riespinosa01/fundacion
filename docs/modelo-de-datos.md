# Modelo de datos

Esquema: `packages/db/src/schema.ts`. Migraciones: `supabase/migrations/` (43 tablas, probadas en PostgreSQL 16).

## Ejes

- **Animales:** `animales`, `animal_eventos` (historial), `estancias` (dónde estuvo), `medios`.
- **Ficha médica:** `fichas_medicas` (datos clínicos), `tratamientos`, `pesos`, `enlaces_ficha_medica`.
- **Personas:** `personas` (una sola tabla), `persona_roles`, `hogares_temporales`, `disponibilidades`.
- **Coordinación:** `pedidos_hogar`, `respuestas_pedido`, `traslados`, `solicitudes_adopcion`.
- **Dinero:** `campanas`, `rifas`, `premios_rifa`, `ventas_rifa`, `boletos`, `pagos`, `suscripciones`, `tarjetas`, `gastos`, `reembolsos`.
- **Contenido y difusión:** `guiones`, `aprendizajes_contenido` (lo que le funciona a quien graba), `publicaciones`, `publicacion_medios`, `enlaces`, `aliados`, `redes_persona`, `solicitudes_apoyo`.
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
11. **Costos previstos y metas.** `costos_previstos` guarda lo que se sabe que va a costar, mensual (comida, arena, medicación, hosting) o único (cirugía, esterilización), con prioridad y, si aplica, el animal. Es la base del costo mensual comprometido, del punto de equilibrio y del orden de prioridad; un gasto que lo paga apunta a él (`gastos.costo_previsto_id`) y lo marca cubierto. `metas` fija objetivos medibles (animales a cargo, adopciones, ingreso recurrente, recaudación, cobertura, meses de reserva) que se calculan solos. Definiciones en `docs/finanzas.md`.
12. **Trazabilidad.** Cada ingreso manual y cada gasto guarda quién lo registró (`registrado_por`); cada cambio queda en `auditoria` con el actor, sea persona o agente de IA.
13. **Agentes de IA.** `usuarios.tipo` distingue `humano` de `agente`. Un agente entra por MCP con una clave de `claves_api` (solo se guarda el SHA-256; se puede revocar) y actúa con los roles de su usuario.
14. **Ficha médica.** Es interna: nada de ella va a la web (`necesidades_especiales` sí es pública). `fichas_medicas` guarda lo que cambia poco: alergias, condiciones crónicas, alimentación, veterinario de referencia y cómo manipular al animal sin riesgo. Las vacunas, desparasitaciones y consultas siguen en `animal_eventos`; las dos primeras llevan `producto` y `proxima_fecha`, y el aviso de refuerzo sale de la última aplicación de cada producto. Un tratamiento está activo mientras no tenga `terminado_at` y su `hasta` no haya pasado. `enlaces_ficha_medica` da acceso de solo lectura sin cuenta: se guarda solo el SHA-256 del token, vence en `expira_at` y se puede revocar; el contacto del hogar solo aparece si quien lo crea tiene `personas:contacto` y lo marca.
15. **Idempotencia.** `pagos.client_transaction_id`, `mensajes.wa_message_id` y `boletos (rifa_id, numero)` son únicos.
16. **Archivar en vez de borrar.** `animales`, `personas` y `usuarios` tienen `archivado_at`. Lo que tiene dinero, adopciones o historial no se borra: se archiva, y toda lista o formulario filtra `archivado_at is null`. Si una persona archivada vuelve a escribir o donar por la web, se restaura sola. Reglas en `docs/intranet.md`.
