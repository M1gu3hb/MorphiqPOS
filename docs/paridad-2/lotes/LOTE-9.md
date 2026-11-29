# Lote 9 · políticas por negocio (dinero de caja y folio)

Rama `par2/lote-9-politicas`, base `par2_l9`. Cerrado: H-014 (A-64) y H-036. Sin cerrar: A-65 (folio por giro) y el punto 4 (costo exacto en `sugerir_pedido`).

## 1. A-64 / H-014 · quién paga del cajón

- Antes: `entrada.test.ts` con 2 rojas («DE CONTADO sale del cajón…», «de contado SIN caja abierta…»): `compras.ts` exigía `puedePagarDelCajon(rol)` con una lista fija (el almacén fuera).
- Ahora: política `almacen_paga_del_cajon` en `configuracion.valores` (`compras/politica-del-cajon.ts`), por omisión según plantilla (restaurante: no; el resto: sí; plantilla no reconocida: no). La lee `escribirCompra` dentro de la transacción (`exigirQuePuedaPagarDelCajon`); sin permiso responde `SIN_PERMISO`; pagar del cajón sigue exigiendo caja abierta y deja su movimiento de caja.
- Comando de escritura `configuracion.almacen_paga_del_cajon` (dueño y administrador, auditado antes/después); lectura `compras.politica_del_cajon` para la pantalla; tarjeta en Configuración → Caja; el diálogo de compra ofrece «Efectivo» según la política del servidor, no una lista fija (`puestos.js` recibe `almacenPaga`).
- Cambio de fixture: `entrada.test.ts` ahora siembra `organizaciones` (ferretería), como ya hizo H-006 en `nota-con-descuento.test.ts`. No se tocó ninguna aserción.
- Evidencia:
  - ROJO antes: `vitest run packages/app/src/ferreteria/entrada.test.ts` → 2 failed | 7 passed (COMPRA_INVALIDA en lugar de movimiento / CAJA_CERRADA); la prueba nueva `politica-del-cajon.test.ts` → «Cannot find module».
  - VERDE: `vitest run packages/app/src/compras packages/app/src/ferreteria/entrada.test.ts` → 123 passed.
  - Integración (base `par2_l9`) `politica-del-cajon.integracion.test.ts` → 10 passed: ferretería (almacén paga, movimiento −19,100 y existencia +2; sin caja abierta se niega y no escribe; mesero, cocina y cajero `SIN_PERMISO`; el dueño la apaga y el almacén recibe `SIN_PERMISO` mientras el gerente paga; a crédito sigue registrando) y restaurante (almacén `SIN_PERMISO` sin escribir, gerente sí, gerente no cambia la política, dueño la enciende y queda auditada).
  - Integración `ferreteria`, `caja`, `compras` → 40 archivos, 171 pruebas, todas verdes.
- Mutantes (restaurando desde copia): el almacén siempre paga → 2 rojas de integración; quitar la consulta de la política al guardar → 2 rojas; invertir el valor por omisión de la plantilla → 13 rojas. Las mutaciones inocuas (reformatear, renombrar) no se probaron.
- Se ajustaron `documento.contrato.test.ts` (clasificar el nuevo lector como interno) y `compras-del-almacen.contrato.test.ts` (el diálogo ahora lee `almacenPaga`; se añadió una prueba de la rama nueva). La matriz de permisos y `efectos.json` incluyen los dos comandos; `qa/qa-final/datos/matriz.json` (generado) no se regeneró.

## 2. A-65 · folio por giro — NO CERRADO

`folio.contrato.test.ts` sigue en rojo (la única roja de las pruebas que se pidieron). Son 90 accesos crudos a `.folio` / `folio:` en pantallas de otros giros: `abarrotes/Cortes.tsx`, `cafeteria/{CierreDeTurno,Turno}.tsx`, `corte/giros-{mostrador,salon}.ts`, `estetica-salon/{Cobrar,CobrosDelDia,FichaDelProfesional,MiDia,mi-dia}`, `ferreteria/{Caja,CorteDeMaterial,Cotizacion,Cuentas,Entradas,EstadoDeCuenta,Facturacion,Material,Mostrador,SurtirLista,TrabajosDeMostrador,cuenta-del-cliente}`. No se hizo por tamaño: varios no pintan sino que pasan el dato (tipos, cuerpos de petición, ordenamientos) y, sin excepciones nuevas, hay que reestructurarlos (p. ej. que el servidor sirva el folio ya vestido, como `caja/corte/folios-vestidos.ts`). Además `folioVisible` sólo antepone prefijo a las series `A` y `CC`; los folios de nota/cotización de ferretería son compuestos y no cambiarían con el prefijo: hace falta decidir de qué serie nacen. Quedan sin escribir las pruebas de ticket, nota y cotización de ferretería con y sin prefijo.

## 3. H-036 · total guardado de un borrador

Lectores de `ordenes.total_centavos` revisados: reportes (`piezas`, `tablero-cafeteria`, `tablero-estetica`, `tablero-ferreteria`: filtran `pagada`/`cobrada`), corte (`caja/corte/*`: ventas confirmadas, no borradores; `extras-mostrador` lee notas `confirmada`/`en_preparacion`/`lista` con total anotado), `devolucion-de-venta` (ventas cobradas), `portal/anticipado` (pedido del portal) y `venta/suspender.ts` (apartar, listar, retomar). El único que sirve el total de una venta de mostrador que nació borrador es `suspender.ts`, que cotiza desde las líneas y lo anota en el mismo UPDATE que la aparta. No se revisó línea por línea cada consulta de `caja/corte/*` ni `cancelaciones.ts`/`extras.ts`/`ventas-del-dia.ts:87` (sin filtro de estado a la vista en el recorte revisado): queda como revisión pendiente. Se dejó `venta/total-del-borrador.contrato.test.ts` (2 pruebas); mutante: quitar `total_centavos` del UPDATE → 1 roja. Este contrato se escribió después del código (no hay código de producción nuevo).

## 4. `sugerir_pedido` con costo exacto — no hecho (sin tiempo).

## Verificación final

`vitest run packages/app/src/ferreteria apps/web/src/venta packages/app/src/configuracion packages/app/src/compras apps/web/src/inventario apps/web/src/configuracion` → 901 passed, 1 failed (folio). `pnpm typecheck` → 7 tareas verdes. `verify:fuga`, `verify:matriz`, `verify:cobertura`, `verify:pruebas` en verde. ESLint de lo nuevo en compras/ y pantallas sin salida (exit 0); Prettier aplicado.

## También le aplica a Don Poncho

H-036 es anterior a la PAR-2 y vale igual. La política del cajón no cambia nada para su restaurante (valor por omisión: el almacén no paga).

## Segunda vuelta (PAR-2.L9.5 en adelante) · el cajero, las pruebas que faltaban y lo que queda

Origen: revisión escéptica del lote (L9E-1 a L9E-5) y la enmienda de A-64 en `DECISIONES.md`.

### L9E-2 · el cajero es la misma política, con su interruptor

- `cajero_paga_del_cajon`: clave en `configuracion.valores` (sin migración), sólo por su comando `configuracion.cajero_paga_del_cajon` (dueño o administrador), auditada con `antes` y `despues`, valor por omisión por plantilla (restaurante NO; ferretería, tienda, abarrotes, cafetería y estética SÍ; giro o paquete no reconocido, NO). Mismo patrón exacto que el del almacén (`interruptorEn` es la regla única de los dos).
- No abre nada nuevo: no se tocó ningún `roles` de comando. El cajero sólo llega a pagar del cajón donde su puesto ya ejecutaba el comando: `compras.recibir_nota` (los roles de `compras.registrar`, `compras.usar_plantilla` y `compras.recibir_entrada` no incluyen cajero). Mesero y cocina, nunca.
- `compras.politica_del_cajon` devuelve `{ almacenPaga, cajeroPaga }`. Su lectura sigue siendo de los puestos que registran compras (el cajero no la lee: ver L9E-4).
- Pantalla: Configuración → Caja muestra los dos interruptores juntos (`QuienPagaDelCajon.tsx`, antes `AlmacenPagaDelCajon.tsx`); la ruta `/api/configuracion/cajero-paga-del-cajon`; el diálogo de compra decide «Efectivo» con `puedePagarComprasDelCajon(puesto, politica)` (almacén y cajero según su interruptor).
- También: `grupos.ts` (Movimientos de efectivo), `describir-accion.ts`, `pruebas/e2e/matriz-de-permisos.json`, `qa/qa-final/datos/efectos.json`.

### L9E-1, L9E-3 y L9E-4 · las pruebas que faltaban

- L9E-1: la prueba de integración «encender el interruptor del almacén no le da el cajón al cajero» y su gemelo «sólo el del cajero encendido no se lo da al almacén» (`politica-del-cajero.integracion.test.ts`).
- L9E-3: un paquete no reconocido cae en lo estricto (almacén y cajero); un paquete heredado vale por su plantilla efectiva, la misma del gate. Decisión: `restaurante_pro` en un giro que no es de alimentos baja a `tienda` y por tanto paga (idéntico al resto del sistema; la base ya no admite ese par).
- L9E-4: la auditoría de sí a no y de no a sí (`antes` correcto); quién lee la política (dueño, administrador, gerente y almacén sí; cajero, mesero y cocina `SIN_PERMISO`); las dos claves sólo por su comando y sólo como sí/no.
- Matriz puesto × plantilla × política (7 puestos × 7 negocios × 3 estados = 147 casos de tabla, expectativas escritas a mano, con el interruptor ajeno puesto al revés).

### L9E-5 · NO se arregla aquí (lo anterior a la paridad pide su propio diseño, H-043)

- Pago a proveedor en efectivo sin movimiento de caja: `packages/app/src/compras/por-pagar.ts:87` (método `efectivo` admitido) y el comando de pago que sigue (`:202-275`): guarda el pago con `sesion_caja_id` pero no escribe en `movimientos_caja`, así que el efectivo esperado del corte no baja aunque el dinero salió (faltante falso). Mismo comportamiento en `0dabd47`.
- Retiro con motivo libre: `packages/app/src/caja/sesion.ts:225` (`puedeRegistrarMovimiento`) y `:235-300`: cualquier puesto de caja registra un `retiro` con motivo libre (p. ej. «pago proveedor»), sin PIN bajo el umbral de DP-16. El almacén queda fuera por rol; el cajero no.

### Rojo antes del código (evidencia)

`vitest run packages/app/src/compras/politica-del-cajon.test.ts` con las pruebas nuevas y SIN el código: 28 rojas de 177 (`cajeroPagaDelCajonEn`/`CLAVE_CAJERO_PAGA_DEL_CAJON` no existían y `politicaDelCajon` devolvía sólo `almacenPaga`). Con el código: 181 verdes (177 + 4 de las claves por comando).

### Mutantes (cada uno aplicado a mano sobre el archivo real, restaurado desde una copia, `cmp` limpio)

Destructivas que FALLAN (pruebas rojas): quitar `rol === 'almacen'` en `exigirQuePuedaPagarDelCajon` (L9E-1, sólo la integración) · quitar `rol === 'cajero'` en la misma función (su gemelo, sólo la integración) · el cajero lee la clave del almacén · quitar la rama del cajero de `puedePagarDelCajonEn` · `antes` fijo en `false` en la auditoría del cajero (L9E-4) · paquete no reconocido tomado por reconocido (L9E-3) · abrir `compras.politica_del_cajon` al cajero · abrir `configuracion.cajero_paga_del_cajon` al gerente · sacar `cajero_paga_del_cajon` de `SOLO_POR_COMANDO`.
Inocua que PASA: añadir una línea en blanco y un comentario.
No se repitieron los mutantes del lote anterior que ya mataban (M1, M3 a M6, M8 a M10, M13 a M17); sí se cierran con estas pruebas los que sobrevivían: M2 (L9E-1), M11 y M12 (L9E-3), M18 y M19 (L9E-4).

### También le aplica a Don Poncho

El valor por omisión del restaurante para el cajero es NO, igual que para el almacén: no cambia nada para su restaurante mientras su paquete sea `restaurante` (con paquete `cafeteria` el valor por omisión sería SÍ). L9E-5 (pago a proveedor en efectivo sin movimiento de caja; retiro con motivo libre) existe igual allí.

### Verificación de la segunda vuelta (comando → resultado)

- `vitest run packages/app/src/compras packages/app/src/ferreteria packages/app/src/configuracion apps/web/src/configuracion` → 63 archivos, 765 pruebas verdes; `apps/web/src/inventario` y `apps/web/src/configuracion` en verde tras el cambio.
- Integración contra `par2_l9` (`vitest.integracion.config.ts`): `packages/app/src/compras` 5 archivos / 43 verdes; `ferreteria` 7 / 28; `abarrotes` 2 / 4. `packages/app/src/caja` NO terminó: la corrida se colgó dos veces en esta máquina (sin conexión abierta a la base) y se cortó; no se pudo confirmar. No se tocó nada de `caja/`.
- `pnpm verify:fuga`, `verify:matriz`, `verify:cobertura`, `verify:pruebas` → exit 0 (866 unitarias en la puerta correcta, 233 de integración cubiertas). `pnpm typecheck` → 7 de 7 tareas verdes.
- Prettier de lo tocado: sin diferencias. ESLint: la corrida se cortó por tiempo (exit 124) sin imprimir hallazgos; no se confirmó, queda pendiente.
- `qa/qa-final/datos/matriz.json`: `verify:matriz` no pidió regenerarlo.
