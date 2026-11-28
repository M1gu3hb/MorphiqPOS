# PAR-2 · LOTE 5 · Las pantallas (`apps/web`)

Rama `par2/lote-5-pantallas` (desde `paridad-2`). Sólo `apps/web`.

## Números

| | Antes | Después |
|---|---|---|
| `pnpm exec vitest run apps/web` (pruebas que fallan) | 30 de 3461 (19 archivos) | 5 de 3537 (5 archivos) |
| `tsc --noEmit -p apps/web/tsconfig.json` | 12 según el encargo | 3: los de `onAplicar` de `DescuentoDeVenta` (H-006, no se tocan) |
| ESLint en lo tocado | — | 0 errores (los `.jsx` de `heredado/` están ignorados por la configuración) |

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

## Lo que NO se cerró (5 pruebas)

| Prueba | Por qué |
|---|---|
| `folio.contrato` (87 accesos) | Trabajo de pantallas de 5 giros: la regla de DP (`folioVisible`, prefijo del negocio en cuentas y cortes) no está cableada en ferretería, estética, abarrotes ni cafetería. Unos 15 son folios de venta o de corte reales (abarrotes/Cortes, cafetería Turno y CierreDeTurno, `corte/giros-mostrador` y `giros-salon`, estética/Cobrar, ferretería/Caja) y deben pasar por `folioVisible`; el resto (~70, sobre todo ferretería) son folios de otros documentos (notas, cotizaciones, piezas de material, listas) que hay que declarar en `NO_PINTA` con su razón. Hoy un negocio de otro giro que ponga prefijo en «Folios» no lo ve en su papel. Propuesta: lote propio. |
| `destinos-de-los-textos` | Un único texto: `packages/app/src/arranque/primer-acceso.ts:66` dice «Configuración → Accesos». Cambiarlo por «Configuración → Personas y seguridad → Usuarios POS» (como ya dice la línea 122 en DP). Es de `packages/app`: no se tocó. |
| `categorias-de-gasto.contrato` | `packages/app/src/presentacion/historial-abasto.ts` trae su propia lista de categorías de gasto. De `packages/app`. |
| `botones-segun-el-puesto`, `propinas-del-servidor` | `matriz-de-permisos.json` sin regenerar (otro lote). |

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
