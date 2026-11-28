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
