# LOTE 6 · Pantallas y diseño (PAR-2.L6)

Rama `par2/lote-6-pantallas`. Dos puntos cerrados (H-015, H-029); el tercero (accesibilidad del descuento) quedó como revisión.

## 1. H-015 · La paleta de las categorías en todos los estilos

**Causa.** La paleta se midió sobre la superficie del estilo base. Cada estilo tiene la suya y en relieve (claro y oscuro), noche (claro) y taller (oscuro) la franja de varios colores quedaba entre 1.55:1 y 2.98:1.

**Arreglo (tokens, no la prueba).** `packages/ui/src/estilos/categorias.css`: cuatro bloques por estilo y tema que sólo cambian la luminosidad de la franja (mismo matiz y saturación). Los de claro van antes del bloque oscuro y los de oscuro después (su selector es más específico). Lo que ya cumplía no cambió. Los componentes siguen leyendo variables CSS (`--categoria-franja`); no hay colores fijos. Fondo y texto no dependen de la superficie y no se tocaron.

**Evidencia.**
- ROJO antes: `pnpm exec vitest run packages/ui/src/tokens/categorias.test.ts` -> 4 failed | 31 passed (relieve claro, noche claro, relieve oscuro, taller oscuro).
- VERDE después: mismo comando -> 51 passed (35 originales + 16 nuevas "3:1 reales, sin redondear", una por estilo y tema; la prueba original redondeaba a un decimal y dejaba pasar 2.96).
- Texto sobre el fondo teñido (4.5:1): ya existía una prueba por estilo y tema; sigue verde en las 16 combinaciones. La palomita del selector es la superficie sobre la franja: misma razón simétrica, cubierta por la prueba nueva.
- Mutante: `--cat-12-franja` de noche claro de `245 65% 69%` a `245 65% 55%` (copia en scratchpad, restaurado de la copia) -> 2 rojas ("cat-12: 1.60:1" y la de sin redondeo); restaurado -> 51 verdes.

**Tabla antes/después** (razón de contraste de la franja sobre `--superficie`; sólo cambian las que no llegaban a 3:1; mínimo real después: 3.001):

| estilo | tema | color | franja antes | razón antes | franja después | razón después |
|---|---|---|---|---|---|---|
| relieve | claro | cat-2 | 24 85% 49% | 2.59 | 24 85% 45% | 3.02 |
| relieve | claro | cat-3 | 40 90% 39% | 2.61 | 40 90% 36% | 3.02 |
| relieve | claro | cat-4 | 52 85% 34% | 2.62 | 52 85% 31% | 3.09 |
| relieve | claro | cat-5 | 80 60% 37% | 2.68 | 80 60% 34% | 3.12 |
| relieve | claro | cat-6 | 125 45% 43% | 2.65 | 125 45% 40% | 3.02 |
| relieve | claro | cat-7 | 155 60% 39% | 2.63 | 155 60% 36% | 3.04 |
| relieve | claro | cat-8 | 175 75% 35% | 2.66 | 175 75% 32% | 3.12 |
| relieve | claro | cat-9 | 190 80% 39% | 2.66 | 190 80% 36% | 3.08 |
| relieve | claro | cat-10 | 205 80% 51% | 2.60 | 205 80% 46% | 3.10 |
| relieve | claro | cat-14 | 300 60% 55% | 2.98 | 300 60% 54% | 3.05 |
| relieve | claro | cat-16 | 25 40% 54% | 2.58 | 25 40% 49% | 3.03 |
| relieve | oscuro | cat-1 | 2 75% 47% | 2.86 | 2 75% 49% | 3.06 |
| relieve | oscuro | cat-11 | 222 75% 53% | 2.85 | 222 75% 55% | 3.08 |
| relieve | oscuro | cat-12 | 245 65% 60% | 2.78 | 245 65% 62% | 3.07 |
| relieve | oscuro | cat-13 | 272 60% 54% | 2.77 | 272 60% 57% | 3.12 |
| relieve | oscuro | cat-14 | 300 60% 45% | 2.93 | 300 60% 46% | 3.04 |
| relieve | oscuro | cat-15 | 335 70% 46% | 2.77 | 335 70% 49% | 3.08 |
| taller | oscuro | cat-1 | 2 75% 47% | 2.97 | 2 75% 48% | 3.07 |
| taller | oscuro | cat-11 | 222 75% 53% | 2.96 | 222 75% 54% | 3.08 |
| taller | oscuro | cat-12 | 245 65% 60% | 2.89 | 245 65% 61% | 3.03 |
| taller | oscuro | cat-13 | 272 60% 54% | 2.88 | 272 60% 56% | 3.11 |
| taller | oscuro | cat-15 | 335 70% 46% | 2.88 | 335 70% 48% | 3.09 |
| noche | claro | cat-1 | 2 75% 55% | 2.50 | 2 75% 62% | 3.03 |
| noche | claro | cat-11 | 222 75% 55% | 2.18 | 222 75% 64% | 3.11 |
| noche | claro | cat-12 | 245 65% 55% | 1.55 | 245 65% 69% | 3.04 |
| noche | claro | cat-13 | 272 60% 55% | 2.04 | 272 60% 65% | 3.06 |
| noche | claro | cat-14 | 300 60% 55% | 2.80 | 300 60% 58% | 3.04 |
| noche | claro | cat-15 | 335 70% 55% | 2.53 | 335 70% 61% | 3.00 |

Pasan por muy poco (3.01 a 3.05) y no se tocaron: taller claro cat-2, 3, 10, 16; taller oscuro cat-14; terminal claro cat-2, 16; papel oscuro cat-13, 15.

## 2. H-029 · Los avisos de «descuento quitado»

**Lista completa de llamadas a los comandos que pueden devolver `descuentoQuitado`** (búsqueda de cada ruta en `apps/web/src`, `apps/web/heredado`):

| Pantalla | Comando | Antes | Ahora |
|---|---|---|---|
| Mostrador POS (`heredado/pages/POS.jsx`), 7 llamadas | `venta.agregar_linea` x3, `cambiar_cantidad` x2, `quitar_linea` x2 (incluye «Limpiar») | respuesta descartada | avisa |
| Cafetería, bebida con opciones (`OpcionesDeLaBebida.tsx`) | `cafeteria.agregar_bebida` | descartada | avisa |
| Mesero, mesa activa (`MesaActiva.tsx`) | `restaurante.enviar_pedido` | descartada | avisa |
| Mesero heredado (`Mesero.jsx`) | `restaurante.enviar_pedido` | descartada | avisa |
| Caja, agregar a la cuenta (`ParaLlevarDialog.jsx`) | `restaurante.agregar_en_caja` | descartada | avisa |
| Quitar platillo (`AnularLineaDialog.tsx`) | `restaurante.anular_linea` | toast de 3.5 s | mismo ayudante, se queda |
| Mapa de mesas (`UnirMesasEnElMapa.tsx`, `AgregarMesasDialog.tsx`) | `unir_mesas`, `agregar_a_la_union` | toast de 3.5 s | mismo ayudante, se queda |

Sin llamada de pantalla: mostrador de abarrotes/tienda, cafetería y ferretería arman la orden en el servidor (`servidor/carrito-de-mostrador.ts`) sobre un borrador recién vaciado, así que no hay descuento que quitar; `ferreteria.agregar_partida` no la llama ninguna pantalla.

**Cómo.** Un solo ayudante, `apps/web/src/venta/avisar-descuento-quitado.ts` (`avisarSiSeQuitoElDescuento`), sobre el `avisoDelDescuentoQuitado` que ya existía. Usa sonner con `duration: Infinity` y `closeButton`: el aviso se queda hasta cerrarse (antes se iba a los 3.5 s mientras el cajero mira el teclado). Accesibilidad: sonner lo pinta en una región viva (`role="status"`), no roba el foco (sin trampa), lleva icono y el texto del servidor (no depende del color), botón de cerrar. Sin CSS nuevo: el modo compatible no cambia.

**Evidencia.**
- ROJO: `avisar-descuento-quitado.test.ts` -> "Cannot find module"; `descuento-quitado-en-pantallas.contrato.test.ts` -> 11 failed (respuesta descartada en cada pantalla).
- VERDE: `pnpm exec vitest run apps/web/src/venta` -> 225 passed, 1 failed (la de `folio`, ajena, ver abajo).
- Mutantes (copias restauradas): quitar el aviso en `MesaActiva.tsx` -> contrato rojo; descartar la respuesta (`const quitada2 =` fuera) en POS -> rojo; duración 3500 en el ayudante -> 3 rojas; restaurado -> verde.
- La prueba antigua de H-018 (`descuento-quitado.contrato.test.ts`) se adaptó al ayudante, con las mismas afirmaciones (variable de la respuesta, aviso antes de cerrar).

## 3. Accesibilidad del descuento (sin tiempo para corregir; sin prueba no se corrige)

Revisado `venta/DescuentoDeVenta.tsx` y el interruptor de `configuracion/CajaYDescuentos.tsx`:
- Bien: etiquetas con `htmlFor`, grupo con `aria-label`, `aria-pressed` en los modos, región `aria-live="polite"`, foco inicial controlado.
- DEFECTO (no corregido): `packages/ui/src/primitivas/switch.tsx` mide `1.15rem x 2rem` (18x32 px) y no usa `--area-tactil-minima`: en modo táctil (2.75rem) queda por debajo de 44 px, y por debajo de 24 px de alto incluso con ratón. Afecta a todos los interruptores, no sólo al del descuento; arreglarlo es tocar la primitiva y su prueba de áreas táctiles, fuera de este lote.
- Por revisar: los botones `size="sm"` (modo En pesos / En porcentaje, «Que autorice otra persona») miden `altura-control x 0.85`; hay que medir si llegan a `--area-tactil-minima` en táctil.

## Verificación final

- `pnpm exec vitest run packages/ui apps/web/src/venta apps/web/src/restaurante apps/web/src/cafeteria` -> 163 archivos verdes, 1 roja: 1752 passed, 1 failed.
- La roja es `venta/folio.contrato.test.ts` (90 usos de `.folio` crudos), ajena a este lote y ya roja en `paridad-2` (no toco `.folio`).
- `pnpm verify:aspecto` exit 0 (145 archivos de `heredado` con la estructura intacta); `pnpm verify:estructura` exit 0; `pnpm verify:fuga` exit 0 (4112 archivos, 0 fugas); `pnpm typecheck` exit 0.
- ESLint y Prettier de lo tocado: sin hallazgos.
- Sin migraciones, sin `any`, `@ts-ignore` ni `eslint-disable` nuevos.

## Para Don Poncho

- H-015 no aplica (tiene un solo estilo).
- H-029: sí. Las llamadas sin aviso en su POS, mesero, caja y bebida son las mismas; basta llevarse `avisar-descuento-quitado.ts` y los 11 sitios (y el contrato).
