# Finanzas

Para fijar los objetivos de la fundación hace falta saber, con trazabilidad, cuánto cuesta cada animal, cuánto entra de forma segura y cuánto margen hay para recoger más animales o planear campañas. Esta sección del panel (y las herramientas MCP equivalentes) responde eso.

## Piezas

| Pieza | Tabla | Qué es |
| --- | --- | --- |
| Ingresos | `pagos` | Donaciones de la web (Payphone), padrinazgos, transferencias y efectivo registrados a mano. `animal_id` = donación dirigida a ese animal. |
| Padrinazgos | `suscripciones` | Ingreso recurrente mensual; puede ir a un animal. |
| Gastos | `gastos` | Cada egreso, con categoría, animal o campaña, quién lo pagó y el costo previsto que cubre. |
| Reembolsos | `reembolsos` | Devoluciones a quien pagó de su bolsillo. |
| Costos previstos | `costos_previstos` | Lo que se sabe que va a costar: mensual (comida, arena, medicación, hosting) o único (cirugía, esterilización), con prioridad. |
| Metas | `metas` | Objetivos medibles con plazo. |

Todo el dinero se guarda en centavos de dólar (enteros). Cada registro manual guarda quién lo hizo y cada cambio queda en `auditoria`. Un gasto registrado por error se borra desde Movimientos (la copia queda en auditoría), salvo que ya se haya reembolsado.

## Definiciones

Las mismas en el panel y para los agentes (`apps/panel/src/lib/dominio/finanzas.ts`):

- **Caja:** ingresos aprobados − gastos pagados por la fundación − reembolsos hechos.
- **Por reembolsar:** gastos que alguien pagó de su bolsillo y aún no se le devuelven.
- **Disponible:** caja − por reembolsar.
- **Costo mensual comprometido:** suma de los costos previstos mensuales vigentes.
- **Gasto real mensual:** promedio de los gastos de los últimos 3 meses.
- **Costo mensual (de referencia):** el mayor de los dos, para no subestimar.
- **Ingreso recurrente:** padrinazgos activos al mes.
- **Ingreso puntual mensual:** promedio de las donaciones no recurrentes de los últimos 3 meses.
- **Equilibrio estructural:** ingreso recurrente − costo mensual. Si es positivo, el costo fijo no depende de donaciones puntuales.
- **Resultado mensual esperado:** (recurrente + puntual) − costo mensual.
- **Reserva:** disponible / costo mensual, en meses.
- **Costo por animal al mes:** gastos ligados a animales de los últimos 3 meses / 3 / animales a cargo.
- **Capacidad:** resultado mensual esperado / costo por animal al mes = cuántos animales más se pueden sostener.
- **Animales a cargo:** estados rescatado, en tratamiento, en hogar temporal, en adopción y reservado.

## Prioridad de financiamiento

Para cada animal a cargo: costo mensual previsto, padrinazgo mensual, déficit del mes, costos únicos pendientes, lo gastado y lo donado para él. Orden:

1. el costo pendiente de mayor prioridad (urgente > alta > normal > baja);
2. a igual prioridad, lo que más falta cubrir (déficit del mes + únicos pendientes).

Sirve para decidir a quién buscarle padrino, qué campaña armar y si se puede recibir un rescate nuevo.

## Flujo de uso

1. Al llegar un animal, prever sus costos (en su ficha): comida y arena mensuales, esterilización, tratamientos.
2. Registrar cada gasto y elegir el costo previsto que cubre: los únicos se marcan cubiertos solos.
3. Registrar transferencias y efectivo; los pagos de la web entran solos.
4. Al concretar una adopción, los costos mensuales del animal se cancelan solos.
5. Fijar metas (cobertura con padrinazgos, meses de reserva, adopciones del año) y revisar el resumen cada semana.

## Pendiente

- Reembolsos desde el panel (agrupar gastos pendientes de una persona y registrar la transferencia).
- Campañas con meta y avance, ligadas a los costos únicos que financian.
- Proyección de capacidad con varios escenarios (más padrinos, campaña, nuevo rescate).
