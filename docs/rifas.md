# Rifas

Sección **Rifas** del panel (`/rifas`). Reemplaza la hoja de cálculo con la que se llevaba la "Rifa Kira".

## Flujo

1. **Crear** la rifa: premio, precio, cuántos números, animal al que ayuda. Queda en borrador.
2. **Abrir la venta.** Desde ahí funciona el tablero público, `/r/<slug>`: números libres y tomados, y compradores abreviados ("Myriam O.", "@kar***"). Nunca muestra contactos. No pide cuenta.
3. **Vender.** Números elegidos (`7, 23, 100-104`), al azar o los siguientes libres. Si falta el pago quedan **apartados**; al confirmarlo pasan a pagados.
4. **Avisar.** Cada venta trae el mensaje listo y, si hay WhatsApp, un botón que abre el chat. Lo envía una persona.
5. **Sortear.** Se registra el número ganador, cómo se eligió y el enlace al video. La rifa se cierra y ya no admite cambios.

## Reglas

- Un número no se vende dos veces: índice único `boletos (rifa_id, numero)` y las ventas de una rifa se procesan de a una.
- Una venta pagada crea un ingreso en `pagos` (con la campaña y el animal), así que suma sola en Finanzas. No registrarla también a mano.
- Se puede cobrar de más (donación). Cobrar de menos exige una nota.
- Anular libera los números y anula el ingreso. El dinero se devuelve aparte.
- Con ventas, el precio y la cantidad de números ya no cambian.
- No se puede sortear con ventas sin pagar, ni ganar con un número que no se vendió.
- Los números apartados no vencen solos: alguien los anula.
- El nombre va en la venta (`ventas_rifa`) y no solo en `personas`, porque desde un mismo WhatsApp se compra para varias personas. Si ese WhatsApp ya es de alguien registrado, se enlaza; no se crean personas nuevas.

## Permisos

`rifas:ver` (administración, coordinación, finanzas, contenido) y `rifas:editar` (administración, coordinación, finanzas). Sin `personas:contacto`, los compradores salen abreviados.

## Traer ventas de la hoja

En la rifa abierta: **Traer ventas de la hoja**. Copiar de la pestaña Ventas las columnas ID a Estado y pegar. Entra todo o nada, y si hay errores dice en qué venta. Las ya importadas (mismo ID) se saltan, así que se puede volver a pegar completa el día del cambio. Se guardan como pagadas por transferencia, con su fecha original.

## Agentes de IA

`listar_rifas`, `ficha_rifa` y `apartar_numeros_rifa`. Un agente solo aparta: confirmar pagos, anular, importar y sortear lo hace una persona, y el servidor lo exige.
