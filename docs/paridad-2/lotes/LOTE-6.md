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

| estilo  | tema   | color  | franja antes | razón antes | franja después | razón después |
| ------- | ------ | ------ | ------------ | ----------- | -------------- | ------------- |
| relieve | claro  | cat-2  | 24 85% 49%   | 2.59        | 24 85% 45%     | 3.02          |
| relieve | claro  | cat-3  | 40 90% 39%   | 2.61        | 40 90% 36%     | 3.02          |
| relieve | claro  | cat-4  | 52 85% 34%   | 2.62        | 52 85% 31%     | 3.09          |
| relieve | claro  | cat-5  | 80 60% 37%   | 2.68        | 80 60% 34%     | 3.12          |
| relieve | claro  | cat-6  | 125 45% 43%  | 2.65        | 125 45% 40%    | 3.02          |
| relieve | claro  | cat-7  | 155 60% 39%  | 2.63        | 155 60% 36%    | 3.04          |
| relieve | claro  | cat-8  | 175 75% 35%  | 2.66        | 175 75% 32%    | 3.12          |
| relieve | claro  | cat-9  | 190 80% 39%  | 2.66        | 190 80% 36%    | 3.08          |
| relieve | claro  | cat-10 | 205 80% 51%  | 2.60        | 205 80% 46%    | 3.10          |
| relieve | claro  | cat-14 | 300 60% 55%  | 2.98        | 300 60% 54%    | 3.05          |
| relieve | claro  | cat-16 | 25 40% 54%   | 2.58        | 25 40% 49%     | 3.03          |
| relieve | oscuro | cat-1  | 2 75% 47%    | 2.86        | 2 75% 49%      | 3.06          |
| relieve | oscuro | cat-11 | 222 75% 53%  | 2.85        | 222 75% 55%    | 3.08          |
| relieve | oscuro | cat-12 | 245 65% 60%  | 2.78        | 245 65% 62%    | 3.07          |
| relieve | oscuro | cat-13 | 272 60% 54%  | 2.77        | 272 60% 57%    | 3.12          |
| relieve | oscuro | cat-14 | 300 60% 45%  | 2.93        | 300 60% 46%    | 3.04          |
| relieve | oscuro | cat-15 | 335 70% 46%  | 2.77        | 335 70% 49%    | 3.08          |
| taller  | oscuro | cat-1  | 2 75% 47%    | 2.97        | 2 75% 48%      | 3.07          |
| taller  | oscuro | cat-11 | 222 75% 53%  | 2.96        | 222 75% 54%    | 3.08          |
| taller  | oscuro | cat-12 | 245 65% 60%  | 2.89        | 245 65% 61%    | 3.03          |
| taller  | oscuro | cat-13 | 272 60% 54%  | 2.88        | 272 60% 56%    | 3.11          |
| taller  | oscuro | cat-15 | 335 70% 46%  | 2.88        | 335 70% 48%    | 3.09          |
| noche   | claro  | cat-1  | 2 75% 55%    | 2.50        | 2 75% 62%      | 3.03          |
| noche   | claro  | cat-11 | 222 75% 55%  | 2.18        | 222 75% 64%    | 3.11          |
| noche   | claro  | cat-12 | 245 65% 55%  | 1.55        | 245 65% 69%    | 3.04          |
| noche   | claro  | cat-13 | 272 60% 55%  | 2.04        | 272 60% 65%    | 3.06          |
| noche   | claro  | cat-14 | 300 60% 55%  | 2.80        | 300 60% 58%    | 3.04          |
| noche   | claro  | cat-15 | 335 70% 55%  | 2.53        | 335 70% 61%    | 3.00          |

Pasan por muy poco (3.01 a 3.05) y no se tocaron: taller claro cat-2, 3, 10, 16; taller oscuro cat-14; terminal claro cat-2, 16; papel oscuro cat-13, 15.

## 2. H-029 · Los avisos de «descuento quitado»

**Lista completa de llamadas a los comandos que pueden devolver `descuentoQuitado`** (búsqueda de cada ruta en `apps/web/src`, `apps/web/heredado`):

| Pantalla                                                          | Comando                                                                                | Antes                | Ahora                    |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------- | ------------------------ |
| Mostrador POS (`heredado/pages/POS.jsx`), 7 llamadas              | `venta.agregar_linea` x3, `cambiar_cantidad` x2, `quitar_linea` x2 (incluye «Limpiar») | respuesta descartada | avisa                    |
| Cafetería, bebida con opciones (`OpcionesDeLaBebida.tsx`)         | `cafeteria.agregar_bebida`                                                             | descartada           | avisa                    |
| Mesero, mesa activa (`MesaActiva.tsx`)                            | `restaurante.enviar_pedido`                                                            | descartada           | avisa                    |
| Mesero heredado (`Mesero.jsx`)                                    | `restaurante.enviar_pedido`                                                            | descartada           | avisa                    |
| Caja, agregar a la cuenta (`ParaLlevarDialog.jsx`)                | `restaurante.agregar_en_caja`                                                          | descartada           | avisa                    |
| Quitar platillo (`AnularLineaDialog.tsx`)                         | `restaurante.anular_linea`                                                             | toast de 3.5 s       | mismo ayudante, se queda |
| Mapa de mesas (`UnirMesasEnElMapa.tsx`, `AgregarMesasDialog.tsx`) | `unir_mesas`, `agregar_a_la_union`                                                     | toast de 3.5 s       | mismo ayudante, se queda |

Sin llamada de pantalla: mostrador de abarrotes/tienda, cafetería y ferretería arman la orden en el servidor (`servidor/carrito-de-mostrador.ts`) sobre un borrador recién vaciado, así que no hay descuento que quitar; `ferreteria.agregar_partida` no la llama ninguna pantalla.

**Cómo.** Un solo ayudante, `apps/web/src/venta/avisar-descuento-quitado.ts` (`avisarSiSeQuitoElDescuento`), sobre el `avisoDelDescuentoQuitado` que ya existía. Usa sonner con `duration: Infinity` y `closeButton`: el aviso se queda hasta cerrarse (antes se iba a los 3.5 s mientras el cajero mira el teclado). (CORREGIDO en la segunda vuelta: sonner NO pinta `role="status"`; su región es `aria-live="polite"` sin rol, y el aviso ya no es un toast: ver «Segunda vuelta».)

**Evidencia.**

- ROJO: `avisar-descuento-quitado.test.ts` -> "Cannot find module"; `descuento-quitado-en-pantallas.contrato.test.ts` -> 11 failed (respuesta descartada en cada pantalla).
- VERDE: `pnpm exec vitest run apps/web/src/venta` -> 225 passed, 1 failed (la de `folio`, ajena, ver abajo).
- Mutantes (copias restauradas): quitar el aviso en `MesaActiva.tsx` -> contrato rojo; descartar la respuesta (`const quitada2 =` fuera) en POS -> rojo; duración 3500 en el ayudante -> 3 rojas; restaurado -> verde.
- La prueba antigua de H-018 (`descuento-quitado.contrato.test.ts`) se adaptó al ayudante, con las mismas afirmaciones (variable de la respuesta, aviso antes de cerrar).

## 3. Accesibilidad del descuento (sin tiempo para corregir; sin prueba no se corrige)

Revisado `venta/DescuentoDeVenta.tsx` y el interruptor de `configuracion/CajaYDescuentos.tsx`:

- Bien: etiquetas con `htmlFor`, grupo con `aria-label`, `aria-pressed` en los modos, región `aria-live="polite"`, foco inicial controlado.
- DEFECTO (mal planteado aquí; corregido en la segunda vuelta): en táctil el interruptor YA llega a 44 px (`blancos-tactiles.css`); faltaba el blanco de 24 px con ratón (WCAG 2.5.8). `packages/ui/src/primitivas/switch.tsx` mide `1.15rem x 2rem` (18x32 px). Afecta a todos los interruptores, no sólo al del descuento; arreglarlo es tocar la primitiva y su prueba de áreas táctiles, fuera de este lote.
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

## Segunda vuelta (PAR-2.L6.4 a L6.7) · revisión L6A-01 a L6A-11

Rama `par2/lote-6-pantallas`. Cada punto: prueba en rojo, código mínimo, prueba en verde, mutante (restaurado desde copia).

### L6A-01 / L6A-02 / L6A-04 · la franja medida como la pinta el navegador (L6.4)

- Nuevo `contrasteEn8Bits` (`tokens/color.ts`): cada canal a 0..255 antes de medir. La prueba exige **3.05:1 a 8 bits** de la franja sobre `--superficie` Y sobre `--fondo`, por estilo y tema (16 pruebas, sustituyen a las de «sin redondear»).
- L6A-04, dónde se pinta la franja: sobre tarjeta `bg-superficie` en el mesero y el catálogo del pedido; sobre `--fondo` en la fila de `OrdenDelMenu` (sin fondo propio, dentro de un `div` de Configuración sin tarjeta; por lectura del código, sin captura). Por eso se mide contra las dos.
- L6A-02: prueba de tabla por estilo y tema: para cada par de vecinos (cat-N, cat-N+1), distancia OKLab después del ajuste >= min(distancia en la paleta base, 0.08). La paleta base (`:root` y modo oscuro, sin los ajustes por estilo) es «antes del lote». Se movió además el matiz o la saturación (1 a 8 puntos) donde bajar la luminosidad acercaba a dos vecinos. Ahora hay ajustes también en cristal claro, taller claro, bloque (claro y oscuro), terminal claro y papel oscuro (por `--fondo` y por el margen).
- ROJO antes: `pnpm exec vitest run packages/ui/src/tokens/categorias.test.ts` -> 13 failed | 54 passed (10 de 8 bits/fondo, 3 de vecinos: relieve claro, noche claro, relieve oscuro). VERDE después: 67 passed.
- Mutantes: noche claro cat-15 de `335 70% 62%` a `335 70% 61%` (el valor que daba 2.988:1) -> rojo con «cat-15 sobre superficie: 2.9881:1»; noche claro cat-12 puesto a un azul vecino de cat-11 -> rojo (vecinos).
- Tabla a 8 bits (mínimo de todas las franjas sobre superficie y fondo, y el par de vecinos más justo frente a su «antes»):

| estilo   | tema   | mínimo a 8 bits             | par de vecinos más justo (ahora / antes) |
| -------- | ------ | --------------------------- | ---------------------------------------- |
| morphiq  | claro  | 3.1365 (cat-16, fondo)      | 3-4: 0.054 / 0.054                       |
| morphiq  | oscuro | 3.3510 (cat-13, superficie) | 6-7: 0.069 / 0.069                       |
| cristal  | claro  | 3.0513 (cat-4, fondo)       | 3-4: 0.054 / 0.054                       |
| cristal  | oscuro | 3.1468 (cat-13, superficie) | 6-7: 0.069 / 0.069                       |
| relieve  | claro  | 3.0556 (cat-14, superficie) | 9-10: 0.081 / 0.085                      |
| relieve  | oscuro | 3.0578 (cat-15, superficie) | 6-7: 0.069 / 0.069                       |
| taller   | claro  | 3.0578 (cat-2, fondo)       | 4-5: 0.068 / 0.068                       |
| taller   | oscuro | 3.0516 (cat-14, superficie) | 6-7: 0.069 / 0.069                       |
| bloque   | claro  | 3.0518 (cat-2, fondo)       | 4-5: 0.069 / 0.068                       |
| bloque   | oscuro | 3.0654 (cat-12, superficie) | 6-7: 0.069 / 0.069                       |
| terminal | claro  | 3.0518 (cat-6, fondo)       | 1-2: 0.080 / 0.089                       |
| terminal | oscuro | 3.2535 (cat-13, superficie) | 6-7: 0.069 / 0.069                       |
| papel    | claro  | 3.1421 (cat-16, fondo)      | 3-4: 0.054 / 0.054                       |
| papel    | oscuro | 3.0516 (cat-12, superficie) | 6-7: 0.069 / 0.069                       |
| noche    | claro  | 3.0570 (cat-13, superficie) | 3-4: 0.054 / 0.054                       |
| noche    | oscuro | 3.4768 (cat-13, superficie) | 6-7: 0.069 / 0.069                       |

- L6A-03 (NO se toca; para el lote siguiente): la paleta base ya tenía pares de vecinos por debajo de 0.10 OKLab (p. ej. cat-6/7 0.049, cat-3/4 0.054). Sin el nombre de la categoría son casi el mismo color; hace falta repartir el matiz de nuevo (o bajar el número de colores). Son 16 colores, no 12.

### L6A-05 · el contrato recorre todas las pantallas (L6.5)

- `descuento-quitado-en-pantallas.contrato.test.ts` ya no tiene lista de pantallas: recorre `apps/web/src` y `apps/web/heredado` buscando las diez rutas (literal o en una constante del mismo archivo) y exige que la respuesta llegue a `avisarSiSeQuitoElDescuento`. Una prueba verifica que ve las 11 llamadas conocidas; otra obliga a dar de alta la ruta si un comando nuevo de `packages/app` devuelve `descuentoQuitado`.
- Mutantes: el archivo de ataque del revisor en una carpeta de juguete (2 respuestas descartadas) y copiado a `apps/web/src/zz_ataque/` (rojo: «la respuesta se descarta» x2 y «no importa el ayudante»; borrado); quitar el aviso de `MesaActiva.tsx` -> rojo «la respuesta enviado1 no llega a avisarSiSeQuitoElDescuento».
- Límite: una ruta que viniera de OTRO archivo (constante importada) no se ve; las rutas se escriben donde se llaman.

### L6A-06 / 07 / 08 / 09 · el aviso se anuncia y se quita cuando ya no aplica (L6.6)

- Dejó de ser un toast de sonner (su región es `aria-live="polite"` y sin rol; el `role="status"` que decían el comentario y este informe no existía). Ahora es `AvisoDeDescuentoQuitado.tsx`: un contenedor `role="alert"`, `aria-live="assertive"`, `aria-atomic`, nombre «Avisos», SIEMPRE montado en `Proveedores.tsx`, con el texto del servidor, icono y botón «Cerrar aviso» (24 px, 44 con el dedo). Sin `autoFocus` ni `focus()`.
- Con un diálogo modal abierto: no hay entorno de DOM (jsdom/happy-dom) ni navegador en esta máquina, así que NO hubo prueba de DOM real. Lo comprobado: `aria-hidden` 1.2.6 (lo que usa Radix) deja fuera del ocultamiento todo `[aria-live]` ya presente (`querySelectorAll('[aria-live], script')`) y la región está siempre montada con `aria-live`; una prueba lee esa línea de la dependencia instalada. **Sin comprobar con lector de pantalla ni con un diálogo de Radix abierto en un navegador.**
- Se queda mientras aplique (ningún temporizador: prueba con reloj falso a 10 minutos). Se quita: al terminar bien cobrar, cobrar-mostrador, cobrar-cita, crear-orden, suspender(-mostrador), en-espera, retomar, devolver-venta, descuento-autorizado, descontar-cuenta, carrito-vaciar, cancelar-orden, liberar-mesa, abrir-mesa, cambiar-mesa y separar-mesas; al pasar a otra cuenta (`ordenId`) u otra mesa (`mesaId`) en cualquier comando (gancho `alTerminarUnComando` en `invocarComando`); al cambiar de usuario o cerrar sesión (el componente mira el usuario); y con su botón. Un aviso nuevo reemplaza al anterior (no se apila).
- Etiquetas: el avisador de sonner de los demás avisos lleva ahora `containerAriaLabel="Avisos"` y `closeButtonAriaLabel: 'Cerrar aviso'`.
- Mutantes (todos rojos y restaurados): región `polite` (1 roja), no quitar al cobrar (17), no quitar al cambiar de cuenta (1), sin el gancho en `api.ts` (1), sin soltar al cambiar de usuario (1).
- Límites: elegir otra mesa SIN llamar a ningún comando no quita el aviso hasta el siguiente comando de otra mesa o cuenta; no medí a 320 px dónde queda la alerta frente a «Cobrar» (L6A-10, sin navegador).

### L6A-11 · área de toque de 24 px con ratón (L6.7)

- En táctil el interruptor ya tenía 44 px; faltaba el blanco mínimo de 24 x 24 px con ratón (WCAG 2.5.8). `switch`, `checkbox` (misma falla, 16 px), `radio-group` y el cierre de `dialog` llevan un `::after` transparente centrado de `max(100%, var(--area-minima-de-toque, 1.5rem))`, sin cambiar lo que se ve. Con el dedo, `blancos-tactiles.css` pone la variable en 44 px para interruptor y casilla (una medida fija en la utilidad habría BAJADO esos 44 a 24: las utilidades de Tailwind ganan a la capa base).
- ROJO: `areas-de-toque.test.tsx` -> 4 failed | 4 passed; VERDE: 8 passed. Mutantes: sin el área del radio -> rojo; área de 1rem en el interruptor -> rojo.
- No comprobado con navegador: que Tailwind genere la clase `after:size-[max(100%,var(...))]` tal cual (la prueba lee las clases, no el CSS generado).

### Verificación final

- `pnpm exec vitest run packages/ui apps/web/src/venta apps/web/src/restaurante apps/web/src/cafeteria` -> 166 archivos verdes, 1 roja: 1807 passed, 1 failed (`folio.contrato.test.ts`, la del folio crudo que arregla otra rama).
- `pnpm verify:aspecto` exit 0; `verify:estructura` exit 0 (15 carpetas, 6 manifiestos); `verify:fuga` exit 0 (4118 archivos, 0 fugas); `pnpm typecheck` exit 0 (7 de 7 tareas); ESLint y Prettier de lo tocado sin hallazgos.
- Sin migraciones, sin `any`, `@ts-ignore` ni `eslint-disable` nuevos.

### Para Don Poncho

- H-029 completo (almacén de avisos, componente, gancho de `invocarComando`, ayudante y contrato que recorre todas las pantallas), con la alerta siempre montada en sus proveedores.
- L6A-11 (áreas de 24 px) si usa los mismos `packages/ui`. H-015 y L6A-01 a 04 no (un solo estilo), salvo que su paleta se mida a 8 bits también.
