# Lote 6D · El ticket es un papel de dinero

Rama `par2/lote-6b-giros`, partiendo de `334836ed`. Ingeniero de impresión. Cierra los hallazgos de la revisión de L6B y L6C (3 altos, 4 medios, 3 bajos): R1, R2, R3, R4, R5, R6, R7 y los datos que faltaban (R8 y R9).

Regla del lote: lo que el ticket imprime es exactamente lo que el servidor cobró; el papel no calcula nada por su cuenta. No se tocó ningún cálculo de dinero del servidor y no hay migraciones nuevas.

## Qué se hizo, punto por punto

| Punto | Hallazgo             | Commit        | Qué cambió                                                                                                                                                                                                                                                                       |
| ----- | -------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | R1 (alto)            | `PAR-2.L6D.1` | `ventaDelTicket` pasa subtotal, descuento e impuestos congelados del servidor. El papel suma: subtotal − descuento (+ IVA si no va incluido) + propina = TOTAL.                                                                                                                  |
| 2     | R2 (alto)            | `PAR-2.L6D.1` | Cada método imprime su monto más la propina de SU pago (`pagos[i].propinaCentavos`), no toda al primero.                                                                                                                                                                         |
| 3     | R8, R9               | `PAR-2.L6D.2` | `venta.ticket` sirve, como campos nuevos de sólo lectura, `cajeroNombre`, `propinaPorcentaje` y por línea `tipoVenta`, `cantidadVariable`, `unidadVariable`, `cantidadPorciones`, `nombrePorcion`. El papel los pinta (cajero, % de propina, para llevar, «500 g ×» y «½ kg ×»). |
| 4     | R4, R7               | `PAR-2.L6D.3` | El ticket lleva el id de la orden (`data-orden-id`): se registra su salida y la reimpresión sale marcada con una sola copia. «Imprimir ticket» dice su folio por `folioVisible` y desaparece cuando empieza otra venta.                                                          |
| 5     | R3 (alto)            | `PAR-2.L6D.4` | Recetas ya no imprime una hoja en blanco: «Imprimir ficha» abre la ficha de esa receta (`ProductoDesglose`, que es `.ticket-printable.letter-doc`) y se imprime por el camino único en modo carta.                                                                               |
| 5     | R5                   | `PAR-2.L6D.5` | El contrato de `window.print()` y de hoja carta se lee del árbol del código (compilador de TypeScript), no con expresiones regulares.                                                                                                                                            |
| 5     | R6                   | `PAR-2.L6D.6` | `scripts/modo-compatible/por-giro.contrato.test.ts` entra al tsconfig: `pnpm lint` en 0.                                                                                                                                                                                         |
| —     | (consecuencia de R3) | `PAR-2.L6D.7` | `verify:aspecto` pidió declarar el diálogo nuevo de Recetas: sólo suma, con quince testigos literales y su motivo.                                                                                                                                                               |

## Evidencia (comando → resultado)

### Rojo antes de cada arreglo

| Prueba                                                                   | Comando                                                                                                                                       | Antes del arreglo                                                                                                                        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| El papel suma por giro (5 giros × 5 casos), mixto y descuentos/impuestos | `pnpm exec vitest run apps/web/src/impresion/ticket-del-servidor.test.ts`                                                                     | 17 fallan de 33 (con descuento: «expected 30000 to be 25000»; IVA no incluido: «10000 vs 11600»)                                         |
| Campos de sólo lectura en `venta.ticket`                                 | `DATABASE_URL=… pnpm exec vitest run --config vitest.integracion.config.ts packages/app/src/venta/ticket-de-solo-lectura.integracion.test.ts` | 5 fallan de 6 (los campos no existían: `undefined`)                                                                                      |
| El papel pinta cajero, %, para llevar y medida                           | `…ticket-del-servidor.test.ts`                                                                                                                | 6 fallan de 44 («expected '' to be '500 g'», «a '½ kg'»)                                                                                 |
| R4 y R7 (contrato)                                                       | `pnpm exec vitest run apps/web/src/impresion/ticket-de-la-venta.contrato.test.ts`                                                             | 6 fallan de 6                                                                                                                            |
| R3 Recetas monta la hoja                                                 | `pnpm exec vitest run apps/web/src/impresion/camino-unico.contrato.test.ts`                                                                   | 1 falla: «heredado/pages/Recetas.jsx monta la hoja que imprime» (las otras tres hojas declaradas pasan, así que la vigilancia distingue) |
| R5 formas de esquivar                                                    | `pnpm exec vitest run apps/web/src/impresion/llamadas-de-impresion.test.ts`                                                                   | el módulo no existía; con él, 37 casos verdes (25 que deben contarse y 12 que no)                                                        |

### Verde al terminar

| Comando                                                                                        | Resultado                                                                              |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm exec vitest run apps/web/src packages/ui scripts/modo-compatible packages/app/src/venta` | 474 archivos, 4700 pruebas, todas verdes                                               |
| Integración de `packages/app/src/venta` contra `par2_l6`                                       | 23 archivos, 97 pruebas, todas verdes                                                  |
| `pnpm lint` (completo)                                                                         | salida 0                                                                               |
| `pnpm typecheck`                                                                               | 7 de 7 tareas, salida 0                                                                |
| `pnpm verify:aspecto`                                                                          | «La estructura NO cambió en los 145 archivos comparados», salida 0                     |
| `pnpm verify:estructura`                                                                       | «Estructura del monorepo correcta», salida 0                                           |
| `pnpm verify:fuga`                                                                             | «Sin fugas del cliente: 4164 archivos, 6 reglas, 100 excepciones declaradas», salida 0 |
| Prettier de lo tocado (`git diff --name-only 334836ed HEAD`)                                   | «All matched files use Prettier code style!»                                           |

## Mutantes (se cambia a mano la línea que arregla, se ve rojo, se restaura desde copia)

| Mutante                                                                                                                                                    | Resultado                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| R2: quitar la propina de cada pago al sumar por método                                                                                                     | 4 fallan                                                                               |
| R1: quitar `descuentos` del armado                                                                                                                         | 11 fallan                                                                              |
| R1: quitar `impuestos` del armado                                                                                                                          | 11 fallan                                                                              |
| Servidor: el cajero sale de `empleado_atiende_id` en vez de `empleado_cobra_id`                                                                            | falla «expected 'Rosa' to be 'Lupe Cobradora'» (la venta la arma Rosa y la cobra Lupe) |
| Servidor: el porcentaje con 1000 en vez de 10000                                                                                                           | falla («expected 1 to be 10»)                                                          |
| Servidor: `tipoVenta` fijo en `precio_fijo` · `cantidadVariable` nula                                                                                      | fallan, uno cada uno                                                                   |
| Cliente: sin cajero del servidor · sin % del servidor · sin medida del servidor · sin unidades a granel                                                    | falla 1, 1, 3 y 1                                                                      |
| R4: `ventaDelTicket` sin el id en `TicketDeLaVenta` · POS sin `cobro.ordenId`                                                                              | falla 1 en cada uno                                                                    |
| R7: sin `ventaNueva` en `UltimoTicket` · folio crudo en el rótulo · cafetería sin `ventaNueva`                                                             | falla 1 en cada uno                                                                    |
| R3: quitar el import de `ProductoDesglose` · quitar su JSX · `handlePrint` que imprime directo                                                             | falla 1 en cada uno                                                                    |
| R5: cinco archivos de ataque (`window['print']()`, `.bind`, cadena con `//` antes, plantilla con `${}` antes de `mode`, `mode: "letter"`) metidos al árbol | los cinco ponen el contrato en rojo; al quitarlos vuelve a 16 de 16                    |

Inocuos que pasan: línea en blanco antes de una función o constante en cada archivo mutado (cinco veces), comentarios y cadenas que nombran `window.print()`, `printDocument` térmico con plantilla antes de `mode`.

## Lo que NO se cerró, y por qué

- **Vista previa de papel y diálogo en navegador real.** No se abrió la interfaz ni se imprimió en papel: la ficha de Recetas y la etiqueta «Imprimir ticket N-12» están probadas por contrato estático y por pruebas del armado, no por una impresión real. Hay que mirarlas en el navegador una vez.
- **El papel renderizado.** `react-dom/server` no corre en el entorno de pruebas (React Server Components). La suma del papel se prueba con las mismas funciones que usa `PreCuentaTicket` (`totalesDelPapel` y `propinaDerivada`), y un contrato existente (`papel-que-suma.contrato.test.ts`) fija que el papel las use.
- **Porcentaje de propina.** El servidor no guarda el porcentaje elegido al cobrar; `propinaPorcentaje` es el cociente propina cobrada entre total, a dos decimales. Una propina a mano de $13 sobre $100 sale «13 %», que es lo cierto pero no necesariamente lo que el cajero eligió. Cuando la pantalla conoce el porcentaje elegido (POS del restaurante), manda ése.
- **R10 (diálogo).** No se tocaron los dos botones «Cerrar» con el mismo nombre accesible ni se añadió «Reintentar» (bajo, fuera del encargo).
- **Estética y ferretería** no limpian su botón de ticket con `ventaNueva`: ya lo limpian por su propio estado (`cobrado` y `ultimoCobro` se ponen en `null` al empezar otra). No se comprobó en navegador.
- **El doble clic sin puente** (abre dos diálogos del navegador) sigue sin reproducirse en navegador; con puente, `MESA_DE_TRABAJOS` deduplica por clave.
- El POS del restaurante ahora también pasa el id de la orden: su ticket final registra la salida y marca la reimpresión. Es el comportamiento buscado (R4), pero cambia lo que ocurre al reimprimir ahí.
- Cambio de alcance en `venta.ticket`: se usa `subtotalCentavos` (si llega) como subtotal de respaldo en vez del total. Sólo afecta cuando no hay renglones leídos.

## Lo que también le aplica a Don Poncho

- **R1 y R2** viven en su POS, porque el armado nació ahí: al traer este arreglo se corrigen los dos lados. Un ticket con descuento o IVA no incluido imprimía «Subtotal ≠ TOTAL» sin renglón; un pago mixto con propina imprimía mal Efectivo/Tarjeta.
- **R4** aplica a su ticket final del POS: sin `id`, no registraba salida ni marcaba la reimpresión.
- **R3 y R5** aplican igual si tiene `window.print()` en Recetas o Registros, o llamadas a `printDocument` en carta sin hoja montada. Conviene traer `llamadas-de-impresion.ts` y el contrato nuevo.
- La ruta `restaurante/cobro` de su lado, si existe, hereda el mismo riesgo del pago mixto con propina.
- Los campos nuevos de `venta.ticket` son sólo lectura (aditivos): no rompen a un cliente que no los lea.

## Archivos principales

- `apps/web/src/impresion/ticket-del-servidor.ts` (armado del papel) y su prueba.
- `apps/web/src/impresion/TicketDeLaVenta.tsx` (rótulo con folio, `ventaNueva`, id de la orden).
- `apps/web/src/impresion/ticket-de-la-venta.contrato.test.ts`, `camino-unico.contrato.test.ts`, `llamadas-de-impresion.ts` y su prueba.
- `packages/data/src/repos/ordenes/ticket.ts` y `packages/app/src/venta/consultas.ts` (campos de sólo lectura) con `ticket-de-solo-lectura.integracion.test.ts`.
- `apps/web/heredado/pages/Recetas.jsx`, `scripts/aspecto-permitido.json`, `tsconfig.json`.
