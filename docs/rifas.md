# Rifas

Sección **Rifas** del panel (`/rifas`). Reemplaza la hoja de cálculo con la que se llevaba la "Rifa Kira".

## Flujo

1. **Crear** la rifa: premios en orden (y quién donó cada uno), precio, cuántos números, animal al que ayuda. Queda en borrador.
2. **Abrir la venta.** Desde ahí funciona el tablero público, `/r/<slug>`: números libres y tomados, y compradores abreviados ("Myriam O.", "@kar***"). Nunca muestra contactos. No pide cuenta.
3. **Vender.** Números elegidos (`7, 23, 100-104`), al azar o los siguientes libres. Si falta el pago quedan **apartados**; al confirmarlo pasan a pagados.
4. **Avisar.** Cada venta trae el mensaje listo y, si hay WhatsApp, un botón que abre el chat. Lo envía una persona.
5. **Sortear.** Se escribe cuántos números ganan (por defecto, uno por premio) y el panel los elige al azar. El primero que sale gana el premio 1, y así. La rifa se cierra. Si se sorteó por otro medio, en "Ya sorteamos de otra forma" se escriben los números en el orden de los premios.
6. **Avisar a los ganadores.** Cada uno sale con su premio, su contacto y un botón que abre WhatsApp con el mensaje escrito. Lo envía una persona, que luego marca "Ya le avisé". El envío sin intervención necesita la WhatsApp Cloud API (fase 3) y una plantilla aprobada por Meta.
7. **Agregar el video**, si hay, después de cerrar.

## Reglas

- Un número no se vende dos veces: índice único `boletos (rifa_id, numero)` y las ventas de una rifa se procesan de a una.
- Una venta pagada crea un ingreso en `pagos` (con la campaña y el animal), así que suma sola en Finanzas. No registrarla también a mano.
- Se puede cobrar de más (donación). Cobrar de menos exige una nota.
- Anular libera los números y anula el ingreso. El dinero se devuelve aparte.
- Con ventas, el precio y la cantidad de números ya no cambian.
- Los premios se pueden cambiar hasta el sorteo. Están en `premios_rifa`; `rifas.premio` y `rifas.numero_ganador` quedaron en desuso.
- No se puede sortear con ventas sin pagar, ni ganar con un número que no se vendió.
- Cada número gana como máximo un premio. Quien compró varios números sí puede ganar más de uno.
- Si ganan más números que premios escritos, los que sobran quedan como "Premio N". No pueden ser menos.
- El sorteo no se repite ni se deshace. La auditoría guarda los números en orden, cuántos participaban y si los eligió el panel.
- Los números apartados no vencen solos: alguien los anula.
- El nombre va en la venta (`ventas_rifa`) y no solo en `personas`, porque desde un mismo WhatsApp se compra para varias personas. Si ese WhatsApp ya es de alguien registrado, se enlaza; no se crean personas nuevas.

## Permisos

`rifas:ver` (administración, coordinación, finanzas, contenido) y `rifas:editar` (administración, coordinación, finanzas). Sin `personas:contacto`, los compradores salen abreviados.

## Traer ventas de la hoja

En la rifa abierta: **Traer ventas de la hoja**. Copiar de la pestaña Ventas las columnas ID a Estado y pegar. Entra todo o nada, y si hay errores dice en qué venta. Las ya importadas (mismo ID) se saltan, así que se puede volver a pegar completa el día del cambio. Se guardan como pagadas por transferencia, con su fecha original.

## Agentes de IA

`listar_rifas`, `ficha_rifa` y `apartar_numeros_rifa`. Un agente solo aparta: confirmar pagos, anular, importar y sortear lo hace una persona, y el servidor lo exige.
