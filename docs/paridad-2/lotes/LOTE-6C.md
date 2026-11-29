# LOTE 6C · Todos los papeles por el camino único de impresión (PAR-2.L6C)

Rama `par2/lote-6b-giros` (desde `2f1cb241`).

## 1. Lo que se encontró (inventario)

El camino único ya existía: `printDocument` (`heredado/lib/print.js`) decide entre la app (`window.MorphiqApp`: directo, con las copias del negocio, 58/80 y papel a tu gusto) y el diálogo del navegador. Hallazgos:

- Los giros cafetería, abarrotes, ferretería y estética **no tenían ningún papel de venta**: ni `window.print()` ni `printDocument`. Su cobro no daba ticket (la matriz de 6B lo decía). No hay «camino viejo» que migrar: hubo que darles el ticket.
- Dos `window.print()` sueltos que el inventario de 6B no vio: `heredado/pages/Recetas.jsx:160` (hoja de la receta) y `heredado/pages/Registros.jsx:729` (botón «Imprimir» de la vista previa del reporte del periodo). Más `restaurante/cobro/page.tsx:30` (ya conocido).
- Papeles que usan `printDocument` hoy: ticket de venta (POS, `TicketViewerDialog`), pre-cuenta (Mesero), ticket/pre-cuenta (Caja:1783), corte (`CorteViewerDialog`, carta), reporte del periodo (Registros:333, carta), desglose de producto (Productos:553, carta).
- Corte / cierre de turno de los otros giros: `CorteEnPdf` descarga un PDF (no imprime). Cotización y estado de cuenta de ferretería, comprobante de cita de estética: no tienen papel hoy.

## 2. Lo que se hizo

- `src/impresion/imprimir-el-ticket.ts`: `imprimirElTicket(numero)` = `printDocument({mode:'thermal'})`. Un solo punto de entrada para el ticket de cualquier giro.
- `src/impresion/TicketDeLaVenta.tsx`: lee `venta.ticket` (importes congelados, endpoint existente), pinta el mismo `PreCuentaTicket` del restaurante y lo imprime por `imprimirElTicket`. `UltimoTicket` es el botón «Imprimir ticket» de la última venta cobrada.
- `src/impresion/ticket-del-servidor.ts`: el armado venta/detalles del POS (`ventaDelTicket`, `detallesDelTicket`) movido SIN cambiar un renglón; `POS.jsx` lo importa de ahí. Nuevo `cobroDelTicket` (propina y cambio salen del propio ticket). No se tocó el contenido de dinero ni el servidor.
- Montaje: cafetería `Cobrar.tsx` (encabezado), abarrotes `Cobrar.tsx` (bajo el total), ferretería `Caja.tsx` (acuse del cobro, con `ordenId: nota.id`), estética `Cobrar.tsx` (acuse; `cobrar-cita` ya devolvía `ordenId`, sólo faltaba tiparlo), restaurante `cobro/page.tsx` (el botón «Imprimir ticket» abre el ticket de ESA cuenta en lugar de `window.print()` sobre toda la página).
- `Recetas.jsx` y `Registros.jsx` pasan por `printDocument({mode:'letter'})`.

## 3. Matriz giro × papel (antes → después)

| Papel                                                                           | restaurante                                                       | cafetería                        | abarrotes               | ferretería              | estética                |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------- | ----------------------- | ----------------------- | ----------------------- |
| Ticket de venta                                                                 | camino único → **igual** (cobro: `window.print()` → camino único) | nada → **camino único**          | nada → **camino único** | nada → **camino único** | nada → **camino único** |
| Pre-cuenta                                                                      | camino único (Mesero/Caja)                                        | no aplica (sin cuentas abiertas) | no aplica               | no aplica               | no aplica               |
| Corte / cierre de turno                                                         | carta por navegador + PDF                                         | PDF (`CorteEnPdf`), no imprime   | PDF                     | PDF                     | PDF                     |
| Reporte del periodo                                                             | carta (Registros)                                                 | no existe                        | no existe               | no existe               | no existe               |
| Hoja de receta                                                                  | `window.print()` → carta por `printDocument`                      | no existe                        | no existe               | no existe               | no existe               |
| Comanda                                                                         | fuera de este lote (cocina)                                       | no hay papel                     | no aplica               | no aplica               | no aplica               |
| Cotización / estado de cuenta / etiqueta / recibo de abono / ticket de servicio | no aplica                                                         | no aplica                        | etiqueta: sin papel hoy | sin papel hoy           | sin papel hoy           |

## 4. Hoja carta declarada (sale por el navegador, por decisión)

En `camino-unico.contrato.test.ts`, una por una: `CorteViewerDialog.jsx` (corte carta; el PDF lo guarda `CorteEnPdf`), `Productos.jsx` (desglose), `Registros.jsx` (reporte del periodo), `Recetas.jsx` (hoja de la receta). Pasan por `printDocument` en modo carta: el navegador es su camino. Una llamada en carta nueva sin declarar hace fallar el contrato.

## 5. Evidencia

- ROJO antes: `vitest run camino-unico.contrato ticket-de-cada-giro ticket-del-servidor` -> contrato 7 de 10 rojos (`window.print()` fuera de `print.js` en `Recetas.jsx`, `Registros.jsx`, `restaurante/cobro/page.tsx`; los 5 giros sin `TicketDeLaVenta`), las otras dos suites no cargan (módulos inexistentes).
- VERDE después: las tres suites -> 24 pruebas verdes (contrato 10, giros 10 con puente simulado, mapeo 4). Con el puente simulado: por giro (rollo 58/80, 1/2/3 copias) el ticket sale por `imprimirEnLaApp` con el rollo del perfil y el número de copias configurado, sin tocar el diálogo; sin puente cae al diálogo (`window.print` 1 vez).
- Suite: `pnpm exec vitest run apps/web/src packages/ui` -> 448 archivos, 4362 pruebas verdes (antes de este lote 4416 en 6B incluía `scripts/modo-compatible`; aquí se corre sólo lo pedido). `pnpm verify:aspecto`, `verify:estructura`, `verify:fuga` -> exit 0. `pnpm typecheck` -> 7 de 7. ESLint de `src/impresion` y las pantallas tocadas limpio; Prettier limpio.
- Mutantes (desde copia, restaurados): `mode: 'thermal'` -> `'letter'` en `imprimir-el-ticket.ts` -> 7 pruebas rojas; quitar `<UltimoTicket>` de `ferreteria/Caja.tsx` -> contrato rojo en «ferretería»; `window.print()` añadido a `cafeteria/Cobrar.tsx` -> contrato rojo «sólo print.js llama a window.print()». Restaurados -> todo verde.
- `folio.contrato.test.ts`: dos excepciones declaradas actualizadas porque el código cambió (estética `const { folio, ordenId } = salida;` y `folio: numeroVestido,` del armado movido del POS), cada una con su razón.

## 6. Lo que NO se cerró

1. Prueba con la app real o Chromium: el puente es simulado; no se imprimió en papel. El ticket se monta dentro de un diálogo (como `TicketViewerDialog`), que es el camino ya probado del restaurante.
2. Los ítems dentro de `TicketDeLaVenta` no llevan nombre del cajero ni propina por porcentaje: salen de `venta.ticket`, que no los trae (el POS los completa desde su estado local). El ticket de los otros giros dice lo mismo en dinero (total, pagos, propina, cambio) pero sin «Cajero» ni «(10%)». Cerrarlo pide ampliar `venta.ticket` (servidor, fuera de alcance).
3. Líneas variables (peso/porción) de abarrotes: `venta.ticket` no trae `tipo_venta`, el rótulo dice «500×» en lugar de «500 g ×» (el POS lo completaba con su carrito). Mismo origen: servidor.
4. Corte y cierre de turno de los otros giros siguen como PDF (`CorteEnPdf`); no hay corte térmico por la app para ellos. Cotización/estado de cuenta/etiqueta/recibo de abono/ticket de servicio: no existen como papel; crearlos es trabajo de producto, no de camino.
5. Sin prueba de pantalla de cada montaje (el contrato lee el código; las pantallas no tienen pruebas de render en este repositorio).

## 7. Para Don Poncho

- `Recetas.jsx` y el botón de la vista previa de `Registros.jsx` usan `window.print()` en Don Poncho si no se ha movido: pasarlos por `printDocument` (carta).
- Lo demás (ticket por giro) sólo aplica si Don Poncho adopta giros; su restaurante ya imprime por el camino único. Útil el contrato `camino-unico.contrato.test.ts` (sin `window.print()` fuera de `print.js`; carta declarada una por una).
