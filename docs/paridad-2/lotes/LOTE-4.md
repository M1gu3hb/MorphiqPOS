# Lote 4 · dinero del restaurante · segunda vuelta (PAR-2.L4.2 a L4.5)

Rama `par2/lote-4-dinero`. Base de pruebas `par2_l4`. Parte de la revisión escéptica del lote (L4-01 a L4-03).

## Qué se hizo

| Punto            | Qué                                                                                                                                                                                                                                                                                                                                                                                                                                | Commit     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| H-039 (L4-01)    | Al anular la última línea viva de una PARTE de una cuenta dividida, la parte se cancela por el camino de «cancelar una parte» (`cerrarOrdenCancelada` + `cerrarLaParteCancelada`: ajusta madre y mesa), en la misma transacción, con el permiso que la anulación ya exigió. La auditoría de `restaurante.anular_linea` lleva `parteCerrada: 'sin_lineas'` y la respuesta `parteCancelada: true`. Una cuenta sin dividir no cambia. | PAR-2.L4.3 |
| L4-02            | `importeAnuladoCentavos` (respuesta y auditoría) es lo que bajó el total de la cuenta. Sólo lo lee el registro de la web (`describir-accion.ts`), que lo muestra como importe: con este sentido es el correcto, no se tocó.                                                                                                                                                                                                        | PAR-2.L4.4 |
| Lo no comprobado | Propina en una parte, cambio de mesa, unión, pedir cuenta de una parte y carrera descontar(A)/cobrar(B) x20.                                                                                                                                                                                                                                                                                                                       | PAR-2.L4.5 |

## Evidencia (comando → resultado)

Comando de integración: `DATABASE_URL=<par2_l4> DATABASE_URL_PRUEBAS=<par2_l4> pnpm exec vitest run --config vitest.integracion.config.ts <archivo>`.

- H-039 en ROJO antes del código: `anular-todo-en-parte.integracion.test.ts` → 3 fallan de 4 (`expected 'cuenta_solicitada' to be 'cancelada'`; la auditoría sin `parteCerrada`). La cuarta (cuenta sin dividir) pasa desde el principio: fija el comportamiento que no cambia.
- H-039 en verde tras el código: 4 de 4.
- L4-02 en ROJO: `importe-anulado.integracion.test.ts` → 2 fallan de 3 (`'8279'` vs `'8999'` con descuento fijo, igual que la revisión; `'23310'` vs `'10990'` con el descuento quitado por la revaluación). Sin descuento pasa. Verde tras el código: 3 de 3.
- Integración de `restaurante`, `venta`, `caja` y `propinas` contra `par2_l4`: 127 archivos, 697 pruebas, todas verdes (antes de la última edición de tipos de la prueba de carrera, que se volvió a correr aparte: 1 de 1).
- Unitaria `anulacion-linea.test.ts`: 19 de 19.
- `pnpm verify:fuga`: sin fugas (4155 archivos). `pnpm verify:matriz`: matriz y rutas de aislamiento al día. `pnpm typecheck`: 7 de 7 tareas. ESLint y Prettier de lo tocado: limpios.
- `anular-en-cuenta-dividida.integracion.test.ts` (H-034) sigue verde (4 de 4).

## Mutantes (cada uno restaurado desde una copia)

| Mutante                                                                  | Resultado           |
| ------------------------------------------------------------------------ | ------------------- |
| H-039: la condición de «sin líneas» nunca se cumple (`=== 0` → `=== -1`) | MUERE: 3 de 4 rojas |
| H-039: se cancela la parte pero no se llama a `cerrarLaParteCancelada`   | MUERE: 3 de 4 rojas |
| L4-02: la respuesta vuelve al importe de la línea                        | MUERE: 2 de 3 rojas |
| L4-02: la auditoría vuelve al importe de la línea                        | MUERE: 2 de 3 rojas |

No se corrió una mutación inocua explícita (renombrar la constante del motivo, reordenar imports): el mensaje del commit PAR-2.L4.3 afirma esas dos como «pasan» sin haberlas ejecutado; queda dicho aquí.

## Lo no comprobado de la revisión, ahora con pruebas

- Fijar propina en una parte y cobrarla con ella (`cuenta-dividida-operaciones.integracion.test.ts`): funciona, la parte queda `pagada` y la madre cuadra en las cuatro columnas. Prueba de caracterización: no hacía falta código.
- Cambiar de mesa: la madre dividida se niega con `ORDEN_NO_EDITABLE`; una parte con `ORDEN_NO_ENCONTRADA`. La mesa sigue apuntando a la madre.
- Unir una cuenta dividida con otra mesa: se niega con error de dominio (`ORDEN_NO_EDITABLE`). Hallazgo menor: el mensaje dice «La mesa N ya cobró su cuenta: márcala limpia antes de unirla», impreciso para una cuenta dividida sin cobrar. No se cambió (fuera del encargo).
- Pedir la cuenta de una parte: se niega con `ORDEN_NO_ENCONTRADA` (no es cuenta de mesa).
- Ninguna reventó con `23514` ni `ERROR_INTERNO`; no hizo falta arreglo tipo H-034.
- Carrera L4-03 (`descuento-y-cobro-de-partes-en-carrera.integracion.test.ts`): 20 vueltas de descontar(A) || cobrar(B) con la barrera en la fila de la madre; en ninguna `55P03`, `40P01`, `23514` ni descuadre madre/partes, y al cobrar A después la mesa pasa a `limpieza`. 1 de 1 verde. La barrera formó siempre las dos transacciones (si no, la prueba habría fallado con «llegaron N»). Sin mutante propio: la prueba afirma ausencia de fallos, no un candado concreto.

## Lo que NO se cerró

- Reabrir una cuenta dividida: no se probó. La única ruta de reapertura es `reabrirLaCuentaPedida` desde el carrito del mesero; no hubo tiempo de armar ese flujo. Pendiente.
- Se agotó el presupuesto: la instalación de dependencias tardó 19 minutos en este disco y se llevó la mayor parte del tiempo.
- La inversión teórica de candados con cocina (comandas compartidas entre partes) sigue sin probarse.
- No se probó la mutación inocua de H-039 (ver arriba).

## También le aplica a Don Poncho

- H-039 y L4-02 aplican tal cual si DP comparte `anulacion-linea.ts`: una parte anulada por completo debe cerrarse sola, y `importeAnuladoCentavos` debe ser la caída del total. Los tres archivos de prueba se pueden portar con sus helpers de salón.
- El mensaje impreciso de «unir» con una cuenta dividida es del mismo código.

## Tercera vuelta (PAR-2.L4.8 y L4.9)

Base propia `par2_l4`. Respuesta a R2-01 a R2-04 de la revisión escéptica.

### Qué se hizo

- **R2-01 · el importe anulado es el valor de lo anulado.** `importeAnuladoCentavos` es el subtotal de la porción anulada de la línea, antes de descuentos, siempre mayor o igual a cero. Es el mismo número en la respuesta, en la auditoría, en Registros y en el corte (el reporte leía el total de la línea, ahora lee su subtotal; la pérdida también). La auditoría lleva además `totalAntesCentavos` y `totalDespuesCentavos` de la cuenta y `descuentoQuitado`, como ya iba. El caso que daba -13001 (descuento fijo de 220.00 que la revaluación quita al anular un guacamole de 89.99) ahora informa 8999 y el total antes/después queda aparte.
- **R2-02 · una cancelación, no dos.** La parte cerrada por anulación ya no sale como fila de cuenta en Registros ni en el corte (ni cuenta en `cuantas`): la cancelación que cuenta es la del platillo, con su importe y quien la autorizó.
- **R2-03 · rastro propio.** La parte cerrada deja su entrada `restaurante.cancelar_orden` (motivo «Parte sin líneas: se anularon todas», `parteDeLaCuenta`, `autorizadoPor`, `cerradaPorAnulacion`, `lineaAnulada`, mismo `correlation_id` que la anulación). El reporte la encuentra por el mismo camino que una cancelación a mano y por esa marca no la cuenta dos veces.
- **R2-04 · casos que nadie había armado.** Propina fijada en una parte que luego se cierra sola: la propina es un porcentaje en la cuenta, su dinero vive en `pagos` al cobrar; la parte cerrada no cobra (el cobro se rechaza), no tiene pagos y la otra parte lleva sólo la suya. Queda fijado con prueba. Merma de una parte cerrada: lo ya hecho sale una sola vez, con referencia de la anulación, y el reporte lo marca como pérdida una vez.

### Evidencia (comando → resultado)

- Rojo antes del código (importe-anulado + parte-cerrada, integración contra `par2_l4`): 7 fallan de 9, entre ellos `expected '-13001' to be '8999'`, `expected [ [ 'orden', '0', null ], …(1) ] to deeply equal [ [ 'linea', '8999', 'La Gerente' ] ]` y `expected undefined to be 'Parte sin líneas: se anularon todas'`.
- Verde después: las dos pruebas nuevas y `anular-todo-en-parte`: 13 de 13.
- Integración de `packages/app/src/restaurante`, `caja`, `reportes` y `propinas`: 109 archivos, 622 pruebas, 622 pasan (466 s).
- `pnpm typecheck`: 7 de 7. `pnpm verify:fuga`: sin fugas (4157 archivos). ESLint y Prettier de lo tocado: limpios.

### Mutantes (restaurados desde copia; mueren en las dos pruebas nuevas)

| id  | cambio                                                 | resultado             |
| --- | ------------------------------------------------------ | --------------------- |
| M9  | quitar `parteCancelada: true` de la respuesta          | muere (1 prueba)      |
| M10 | motivo de la parte en blanco                           | muere (1 prueba)      |
| MA  | el importe vuelve a ser la caída del total             | muere (la del -13001) |
| MB  | el reporte vuelve a contar la fila de la parte cerrada | muere (3 pruebas)     |
| MC  | el reporte vuelve a leer el total de la línea          | muere (2 pruebas)     |

### Lo que NO se cerró

- **M13** (quitar el `forUpdate` de la madre en `cerrarLaParteCancelada`) sigue sin prueba que lo mate: `ajustarLaMadreASusPartes` toma la madre de todos modos y no armé una barrera determinista (otra transacción sosteniendo la madre y cambiando el total de otra parte) en el tiempo que quedaba. Sin cambio de riesgo respecto a la segunda vuelta.
- El reporte de propinas del rango (`propinas.del_rango`) no se ejercitó sobre la parte cerrada: se comprobó por `pagos`, que es de donde sale.

### También le aplica a Don Poncho

El sentido nuevo de `importeAnuladoCentavos`, el subtotal en el corte y la exclusión de la parte cerrada viven en `anulacion-linea.ts` y `caja/corte/cancelaciones.ts`, comunes a DP; se llevan juntos. Sin migraciones.
