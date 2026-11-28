# PAR-2 · LOTE 5 · Las pantallas (`apps/web`)

Rama `par2/lote-5-pantallas` (desde `paridad-2`). Sólo `apps/web`.

## Números

|                                                      | Antes                    | Después                                                                    |
| ---------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------- |
| `pnpm exec vitest run apps/web` (pruebas que fallan) | 30 de 3461 (19 archivos) | 5 de 3572 (5 archivos; tras las correcciones de la revisión)               |
| `tsc --noEmit -p apps/web/tsconfig.json`             | 12 según el encargo      | 3: los de `onAplicar` de `DescuentoDeVenta` (H-006, no se tocan)           |
| ESLint en lo tocado                                  | —                        | 0 errores (los `.jsx` de `heredado/` están ignorados por la configuración) |

## Qué se hizo

1. **H-010 · Sección «Presentación».** Nueva sección `presentacion` en `secciones.ts` (entre «Laboratorio» y «Mantenimiento»), tarjeta `modo-presentacion` con `PresentacionDelDueno`, visible sólo con `rolAdministrador` (nuevo `visiblePara: 'administrador'`, la misma condición de la pestaña de antes), icono Sparkles y alias permanente `?tab=presentacion`. Prueba nueva `presentacion-en-la-configuracion.contrato.test.ts` (6 pruebas, 5 en rojo antes). `mudanza.contrato` y `pantallas.contrato` se actualizaron (17 secciones, 14 alias, orden del final) sin aflojar nada. Mutantes: cambiar la visibilidad a `todos` rompe 3 pruebas; quitar el alias rompe 1.
2. **H-013.**
   - `mudanza.contrato`: el inventario «antes» vive junto a la prueba (`src/configuracion/inventario/configuracion-inventario-antes.json`), tomado de `donponcho/main`; lo único de DP que traía («instala la app de POS Don Poncho») ahora dice «Morphiq POS», igual que la pantalla.
   - `efectos-de-los-ajustes`: los colores por omisión son los neutros del maestro (`#1e40af` / `#38bdf8`).
   - `botones-segun-el-puesto` y `propinas-del-servidor`: la única causa es `pruebas/e2e/matriz-de-permisos.json` sin regenerar («La matriz no trae /api/tablero/serie»; `/api/propinas/…` sin roles). Otro lote.
   - `cierre-sin-cola`: pasa.
   - `destinos-de-los-textos`: queda 1 rojo, ver pendientes.
3. **H-007 · Costo exacto (dinero: lo revisa la dirección).** El puente sirve `costo_por_unidad_base` y `costo_unitario_base_snapshot` como `dinero_fino` (pesos con sub-centavos; `costo_exacto_dmc`, diezmilésimas de centavo, migración 195). Esos campos salieron de `UNIDADES_DEL_PUENTE`, así que `centavosDe` los leía como centavos crudos y truncaba (0.08 pesos daba 0). Se agregaron `diezmilesimasDelPuente` y `centavosDelCostoFino` en `cliente/dinero-del-puente.ts`.
   - `cafeteria/variantes-de-receta.ts`: la fórmula usa el costo en diezmilésimas y divide entre `10 000 × ESCALA × PUNTOS_BASE`. Con costos de centavos enteros da EXACTAMENTE lo de `0dabd47` (multiplicar numerador y divisor por 10 000 no cambia el cociente). Las pruebas de valores conocidos de `0dabd47` (latte: 18 g × $0.40 + 180 ml × $0.03 = 1260 ¢ aquí y 1560 ¢ con el vaso de $3 para llevar; avena 720+1440; 16 oz 1037+778) estaban en rojo antes y pasan sin cambiarlas.
   - Caso nuevo con sub-centavos, a mano: 259.2 ml × $0.024 = $6.2208, es decir 622 ¢ (redondeando el costo a 2 ¢ antes saldría 518 ¢, −16.7 %). Avena a $0.000825/ml × 180 ml × 1.05 = 15.5925 ¢, es decir 16 ¢.
   - `abarrotes/Entradas.tsx`: `costoAnteriorCentavos` = el exacto redondeado como lo hace la base, `(dmc + 5000) / 10000`. Para costos de centavos enteros coincide con `centavosDelPuente` (prueba que lo recorre de $0 a $20).
   - Con sub-centavos la cifra mostrada es la exacta, que es lo que ya calcula el servidor (195); no cambia el valor de ningún importe guardado.
4. **H-006 no se tocó** (3 errores de `onAplicar`).
5. **Fuga del cliente en `apps/web`** (§2 y §3 de `f1-fuga-del-cliente.md`). Ya resueltos por PAR-2.4/2.5: layout, `nombre-visible`, colores, estilo. Quedaban y se arreglaron: fallback `'Don Poncho'` de `/api/auth/empleados` (ahora `NOMBRE_DEL_SISTEMA`), placeholders «POS Don Poncho», prefijo «DP» de folios (ahora «ABC»), «instala la app de POS Don Poncho» (×2), migas del Sistema, carpeta de cortes (texto neutro), guía de recetas (sin el cliente, sin anclas a `docs/cliente/` ni a `DECISIONES.md`, ejemplos genéricos), ejemplos de ticket y de comanda de voz, plantillas descargables («Proveedor de ejemplo»), placeholders de receta, de platillo y de proveedor. Prueba nueva `marca/sin-datos-del-cliente.contrato.test.ts` (lee el código sin comentarios de `src/`, `app/`, `heredado/`; sin nombre del cliente, razón social, colores, ids de infraestructura, prefijo, proveedor ni platillos de su carta). Mutante: reponer «POS Don Poncho» la pone en rojo.
6. **Contratos de DP contra los giros del maestro (pantallas):**
   - Cafetería: `AccesoPorPin` marca el PIN de esta ejecución (`marcarPin`, como la del restaurante; sin ella el candado lo pedía otra vez) y usa `veloDeColor` (sin `color-mix` en línea). Se tocó una pantalla de PIN sólo para llamar lo que ya llama su hermana: **que la revise la dirección**.
   - «Aquí» y no «En taza» (DP-16, `canales.test`): se adaptó `cifras-del-turno.test` y el texto de ayuda de `CierreDeTurno`.
   - Estética: el «mañana» de la regla de comisión salía de UTC (a las 21:00 de México la versión arrancaba un día tarde). `mananaDelNegocio` + `hoyDelNegocio`, con su prueba (mutante en rojo). `AgendaDelDia.diaSiguiente` (aritmética sobre un día ya en `AAAA-MM-DD`) se declara en `dia-del-negocio.test` con su razón.
   - 18 `autoFocus` de abarrotes, cafetería, estética y ferretería pasaron a `puedeEnfocarAlAbrir()` (con dedo no sacan el teclado solo). Ojo con abarrotes/Caja y los lectores de código: con ratón el foco queda igual; en tableta táctil ya no se enfoca solo.
   - `ferreteria/Cotizacion`: `inputMode="decimal"`.
   - Declarados con razón en pruebas de DP: `Producto.tsx` de abarrotes (el «IVA» es un ajuste del producto, no un renglón de cuenta) en `sin-iva`; los +/– de la tabla del mostrador de ferretería en `toque-seguro` (se pulsan en ráfaga; el reposo del toque seguro se los comería).

## Correcciones de la revisión (PAR-2.L5.7 a L5.10)

Cuenta final: `pnpm exec vitest run apps/web` = 5 fallan de 3572 (5 archivos: `folio.contrato`, `destinos-de-los-textos`, `categorias-de-gasto.contrato`, `botones-segun-el-puesto`, `propinas-del-servidor`, las mismas de arriba); `pnpm exec tsc --noEmit -p apps/web/tsconfig.json` = 3 errores (`onAplicar`, H-006); `pnpm verify:unidades` pasa.

### H-020 · aviso «subió X %» y precio sugerido contra el costo EXACTO (L5.7)

La cuenta salió de `Entradas.tsx` a `abarrotes/aviso-de-costo.ts`: `bigint`, el costo anterior en diezmilésimas (migración 195), la comparación sin dividir (fracción contra fracción) y un solo redondeo al enseñar. Con costos de centavos enteros da lo mismo que en `0dabd47` (prueba con 100 a 120 ¢: 20.0 %, sugerido 200; borde de 5 % exacto).

| Prueba                                                                              | Antes                                                                   | Después |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------- |
| leche 2.4 ¢/ml al mismo precio: sin aviso                                           | rojo (el módulo no existía; con el costo redondeado salía «subió 20 %») | verde   |
| azúcar 2.2 ¢/g al mismo precio: sin aviso                                           | rojo                                                                    | verde   |
| 2.4 a 3.0 ¢: 25.0 %, sugerido 700 sobre un precio de 500                            | rojo                                                                    | verde   |
| bajada, costo anterior nulo o cero, renglón a medio teclear, cajas por equivalencia | rojo                                                                    | verde   |
| `costoAnteriorDelInsumo` / `costoAnteriorDelSugerido` (4 pruebas)                   | rojo                                                                    | verde   |

Limitación declarada: el renglón del sugerido (`compras.sugerir_pedido`, `packages/app/src/abarrotes/sugerencia.ts`) sirve el costo ya redondeado al centavo; esa ruta compara contra ese costo (como antes) hasta que el comando sirva el exacto. No se tocó `packages/`.

### H-021 · el costo de la receta se suma exacto y se redondea una vez (L5.8)

`centavosDe` gana una escala sin redondear (`EN_CIENMILLONESIMAS`: `bigint`, cienmillonésimas de peso, la precisión con la que el puente sirve `costo_linea_calculado`) y `redondearACentavos` (medio centavo hacia arriba, como la base). La usan `costoEnCanal` (cafetería) y `materialDe` (estética). La tabla de variantes (`variantes-de-receta.ts`) también redondeaba POR LÍNEA, contra lo que decía el encargo («ya suma bien»): ahora suma el numerador y redondea al final.

| Prueba                                                                                            | Antes               | Después |
| ------------------------------------------------------------------------------------------------- | ------------------- | ------- |
| cuatro líneas de 2.4 ¢ = 10 ¢ (cafetería)                                                         | rojo (8)            | verde   |
| dos de 2.5 ¢ = 5 ¢; una de 4.5 ¢ = 5 ¢                                                            | rojo (6 y 4)        | verde   |
| línea sin costo se cuenta aparte                                                                  | rojo                | verde   |
| receta base y tabla de variantes dicen lo mismo (cuatro de 2.4, dos de 2.5, una de 4.5, el latte) | rojo en la de 4.5 ¢ | verde   |
| estética: cuatro de 2.4 ¢ = 10 ¢; diez de 0.4 ¢ = 4 ¢ (no 0); tres de 1.49 ¢ = 4 ¢ (no 3)         | rojo                | verde   |

**Un valor esperado cambió y la dirección debe verlo:** `variantes-de-receta.test.ts`, el 16 oz del latte, pasa de 1037 + 778 = 1815 ¢ a 1814 ¢ (la suma exacta es 10.368 + 7.776 = 18.144). Es el mismo defecto (redondear por línea), no una prueba aflojada; con costos de centavos enteros nada cambia. Márgenes iguales (77 y 74).

### H-022 · los dos mutantes que sobrevivían, muertos (L5.7 y L5.9)

- `Entradas` con el costo ×100: `abarrotes/entradas-costo-exacto.contrato.test.ts` lee `Entradas.tsx` sin comentarios y exige las líneas exactas que entregan el costo anterior (`costoAnteriorDelInsumo`, `costoAnteriorDelSugerido`) y el aviso (`avisoDeCosto(linea)`). Mutante `(costoAnteriorDelInsumo(...) ?? 0n) * 100n`: rojo (1 prueba). Además, comparar contra el costo redondeado (mutante en `aviso-de-costo.ts`): rojo (3 pruebas).
- Visibilidad de «Presentación»: dos pruebas nuevas en `presentacion-en-la-configuracion.contrato.test.ts` exigen en `Configuracion.jsx` la línea `rolAdministrador: posUser?.rol === 'administrador',` y `seccionesVisibles(quien)`. Mutantes `rolAdministrador: true` y `!== 'administrador'`: rojo (1 prueba cada uno).
- Mutantes de H-021: sumar redondeando por línea en `costoEnCanal` (5 rojas), en la tabla (3 rojas) y en `materialDe` (2 rojas).

### H-023 (L5.10)

- `public/licencias/react-bits-sound-lab-MIT-Commons-Clause.txt` dice «Usado dentro de Morphiq POS». `sin-datos-del-cliente.contrato.test.ts` lee ahora los archivos de texto de `public/` enteros; los binarios (png, webp, webm…) se declaran por extensión y un archivo de `public/` que no sea ni texto ni binario declarado lo pone en rojo. Mutante (volver a «POS Don Poncho»): rojo. `public/platillos/CREDITOS.md` y `manifiesto.json` nombran platillos de fotos libres que el maestro ya traía en `0dabd47`: declarados en la lista de permitidos con su razón.
- «Carne de borrego»: los dos placeholders dicen «Ej: Harina de trigo» y la plantilla descargable usa «Carne de res» (coherente con su receta «Carne asada»; la nota pasa a «Corte para asar»). El contrato vigila `borrego|carnero` en cualquier texto, no sólo entre comillas. Mutante: rojo.
- Exención de `toque-seguro`: de archivo entero a la acción `cambiarCantidad` en `src/ferreteria/Mostrador.tsx`, con su porqué. Mutante (un `<Button onClick={() => agregarAlCarrito(p)}>` nuevo en ese archivo): rojo.

### Pendientes nuevos para la dirección

- `scripts/aspecto-permitido.json` trae marcas de conflicto de merge (`<<<<<<<` en la línea 30) y `pnpm verify:aspecto` se cae antes y después de este lote; además lista «Ej: Carne de borrego» como testigo de aspecto permitido. Es de `scripts/`: no se tocó.
- Los e2e fuera de `apps/web` que esperan «Barbacoa de borrego ½ kg» y «La Barranca» (ver arriba) siguen sin ajustar.

## Lo que NO se cerró (5 pruebas)

| Prueba                                             | Por qué                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `folio.contrato` (87 accesos)                      | Trabajo de pantallas de 5 giros: la regla de DP (`folioVisible`, prefijo del negocio en cuentas y cortes) no está cableada en ferretería, estética, abarrotes ni cafetería. Unos 15 son folios de venta o de corte reales (abarrotes/Cortes, cafetería Turno y CierreDeTurno, `corte/giros-mostrador` y `giros-salon`, estética/Cobrar, ferretería/Caja) y deben pasar por `folioVisible`; el resto (~70, sobre todo ferretería) son folios de otros documentos (notas, cotizaciones, piezas de material, listas) que hay que declarar en `NO_PINTA` con su razón. Hoy un negocio de otro giro que ponga prefijo en «Folios» no lo ve en su papel. Propuesta: lote propio. |
| `destinos-de-los-textos`                           | Un único texto: `packages/app/src/arranque/primer-acceso.ts:66` dice «Configuración → Accesos». Cambiarlo por «Configuración → Personas y seguridad → Usuarios POS» (como ya dice la línea 122 en DP). Es de `packages/app`: no se tocó.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `categorias-de-gasto.contrato`                     | `packages/app/src/presentacion/historial-abasto.ts` trae su propia lista de categorías de gasto. De `packages/app`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `botones-segun-el-puesto`, `propinas-del-servidor` | `matriz-de-permisos.json` sin regenerar (otro lote).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Para la dirección

- Zona horaria fija `America/Mexico_City` (FUGA-07, política PO-23) sigue literal en `cliente/dia-del-negocio.ts`, `impresion/termico/estilo.ts`, `acceso-al-laboratorio.ts`, `AuditoriaReciente.tsx` y `cajas-en-otros-aparatos.ts`: leerla del negocio mueve el «día del negocio» (cortes, reportes); no lo toqué.
- Carpeta de cortes: el texto ya no dice «POS Don Poncho»; la app de escritorio (fuera del repo) debe nombrar su carpeta con el sistema.
- Fuera de `apps/web` (§2 de la fuga, no tocado): `scripts/*.mjs`, `qa/simulador/*`, `pruebas/e2e/qa-final/ajustes-finales/tarjetas-datos.spec.ts` y `qa/simulador/parte5/pasos-compras.ts` (esperan «La Barranca» y «Barbacoa de borrego ½ kg» de las plantillas descargables, que ya cambiaron), `.github/workflows`.
- `pin-al-entrar.contrato` ahora espera cuatro pantallas de PIN, y la regla de «Aquí» rige también el cierre de turno de la cafetería.

## Le aplica también a Don Poncho

- El «mañana» en UTC era del maestro (estética); en DP su contrato ya lo vigila.
- El costo exacto: nada, DP ya lo hace.

## Lo que no hice

- No traje por red las guías de Vercel que pide la skill de diseño: revisé contra las reglas que ya viven en el repo. No lancé subagentes ni toqué dinero, permisos, sesión ni migraciones.
