# PAR-2 · LOTE 1 · Los nombres y la carpeta de demos

Rama `par2/lote-1-nombres` (sale de `paridad-2` en `40ceead2`). Base local `par2_l1`, migrada desde
cero hasta la 204. Skills cargadas: `using-git-worktrees`, `contratos-por-mutacion` y
`engineering:code-review` (las tres existían).

## Qué se hizo

1. **El codemod, repetible** (`scripts/paridad-2/nombres.mjs`, tabla en `renombres.json`, núcleo puro
   en `nombres-nucleo.mjs` con su prueba). Tres modos: `--aplicar` (reemplaza los «seguros» por
   palabra completa en lo que trajo la importación `a812dfe6..c21a7b67` y mueve las rutas que se
   puedan mover solas), `--verificar` (falla si queda un nombre de DP fuera de `docs/paridad-2/` y
   `scripts/paridad-2/`; las excepciones están en la tabla, con su porqué) y `--comprobar` (cada par
   contra el árbol de DP y el del maestro: 44 de 44).
   - La tabla se depuró del resumen de la fase 1: 61 filas → 28 «seguros», 15 «de contexto» (a mano),
     4 «sin par» permitidos (tipos de datos del simulador de DP-18: no son un renombre) y 6 «sin
     cambio». Se añadió `PROPINA_DE_PRUEBA` (nueva de DP-21).
   - Los «de contexto» se tradujeron uno por uno: el nombre visible de la dueña (`Dueña de prueba` →
     `Demo`), el negocio de la demo (`Restaurante de prueba` → `Restaurante MH`, salvo donde la prueba
     ESCRIBE un nombre nuevo para comprobar que se guardó: ahí se conservó distinto), el segundo negocio
     del aislamiento (`prueba-restaurante-dos` → `demo-acople-cafeteria`) y la guarda `negocioAjeno` de
     siete guiones de producción.
2. **La carpeta.** `negocio-de-prueba/` borrada. A `demostracion/` se llevó lo que DP cambió después de
   la PAR-1: `reponerConfiguracion` ahora toma el documento con candado (DP-13.3b) y se exporta; los
   topes de descuento salen de `venta/topes-del-sistema.ts`; la propina que elige la mesera
   (`PROPINA_DE_DEMO`, DP-21) se escribe **sólo en la demo de restaurante** (`propinaDeLaDemo(giro)`),
   no en las otras cuatro. Se conservaron los cinco giros, el dueño general y el espejo.
   `propina-de-prueba.test.ts` → `propina-de-demo.test.ts` (adaptada: una prueba por giro).
   `huella-ajena.mjs` borrada: su conexión directa (`exigirConexionDirecta`) y su lectura segura
   (`leerEnSoloLectura`) pasan a `huella-de-negocios.mjs` y `lib/huella.mjs`.
3. **`ferreteria/corte-mostrador.test.ts`**: se completaron `insumoBaseId` y `unidadBaseDelInsumoBase`
   (`null`: el cable se vende por metros de su propio insumo).
4. **Tipos en cero** (ver la tabla de abajo).
5. **Unitarias**: de 23 rojas a 8 (las 8 son de dinero/permisos o de diseño: abajo).
6. **Integración**: 1,343 pruebas en 217 archivos contra una base migrada desde cero; 1,342 verdes y
   **una roja por reloj** (abajo). La importación **no rompió ninguna prueba de integración de los
   otros giros**.

## Hallazgo real que salió de adaptar el contrato (arreglado)

`configuracion.fijar_contrasena_presentacion` (`puente/presentacion.ts`, sólo del maestro) leía el
documento de configuración y lo reescribía ENTERO sin candado: la misma carrera que DP-13.3b corrigió
en los demás escritores (una escritura confirmada entre la lectura y la nuestra —la marca de
plataforma, el teléfono de cocina— se perdía sin error). El contrato `documento.contrato.test.ts` de
DP no conocía esos escritores porque DP-2 podó el modo presentación. Se clasificaron los diez
lectores y los tres escritores nuevos (espejo e historial: sentencia atómica; contraseña: candado) y
la prueba se puso roja sobre `puente/presentacion.ts` hasta tomar el candado
(`leerDocumentoConCandado`). No se tocó la lógica de la contraseña ni del hash.

## Evidencia (comando → resultado; antes → después)

| Qué                                                  | Comando                                                                                                                | Antes                          | Después                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------- |
| Nombres de DP sin traducir                           | `node scripts/paridad-2/nombres.mjs --verificar`                                                                       | 224 nombres + 3 rutas (sale 1) | 0 (sale 0)                                |
| Pares comprobados                                    | `node scripts/paridad-2/nombres.mjs --comprobar`                                                                       | —                              | 44 de 44                                  |
| Tipos `packages/app`                                 | `pnpm exec tsc --noEmit -p packages/app/tsconfig.json`                                                                 | 16                             | **0**                                     |
| Tipos `contracts`, `domain`, `data`, `ui`, `testing` | ídem, uno por paquete                                                                                                  | 0                              | **0**                                     |
| Tipos `pruebas`, `qa/simulador`, `qa/qa-final`, raíz | `tsc --noEmit -p <x>/tsconfig.json`                                                                                    | sin medir                      | **0, 0, 0, 0**                            |
| Unitarias `packages scripts qa`                      | `pnpm exec vitest run packages scripts qa`                                                                             | 23 rojas de 5,207 (4 archivos) | 8 rojas de 5,234 (3 archivos)             |
| Núcleo del codemod                                   | `vitest run scripts/paridad-2/nombres-nucleo.test.ts`                                                                  | no existía                     | 14 verdes                                 |
| Contrato del documento                               | `vitest run …/configuracion/documento.contrato.test.ts`                                                                | 2 rojas                        | 15 verdes                                 |
| Propina por giro (unidad / integración)              | `…/propina-de-demo.test.ts`, `…/propina-del-reseteo.integracion.test.ts`                                               | no existían                    | 3 / 6 verdes                              |
| Integración completa, base nueva hasta la 204        | `vitest run --config vitest.integracion.config.ts`                                                                     | —                              | 1,342 de 1,343                            |
| Puertas baratas                                      | `verify:limpieza`, `estructura`, `tsconfig`, `pruebas`, `paquetes`, `identidad`, `historico`, `arranque`, `pendientes` | —                              | todas en verde                            |
| ESLint de lo que toqué                               | `eslint <101 archivos>`                                                                                                | —                              | sin errores (1 aviso: un `.jsx` ignorado) |

### Los mutantes (destructivas que fallan · inocuas que pasan)

- Núcleo del codemod: quitar el guion del límite derecho → falla «no parte `prueba-restaurante-dos`»;
  quitar el del izquierdo → falla «`mi-prueba-restaurante`»; quitar la cobertura de nombres anidados →
  falla «una ruta larga y el nombre corto cuentan una vez»; quitar el «permitido» de los sin par →
  falla. Inocuas que pasan: una línea en blanco; quitar el orden por largo (los límites ya lo hacen
  innecesario, se deja como segundo cerrojo).
- `--verificar`: reintroducir `prueba-restaurante` en un archivo → sale 1; reintroducir la carpeta
  `negocio-de-prueba/` → sale 1.
- Propina: `giro === 'restaurante'` → `true`: falla 1 unitaria y 5 de integración; quitar
  `...propinaDeLaDemo(giro)` del reseteo: falla la de integración del restaurante; poner la casilla en
  `false`: falla la unitaria.
- Candado de la contraseña de la presentación: antes del arreglo, la prueba falló sobre el archivo real.
- Huella: cambiar `leerEnSoloLectura(` por un envoltorio sin él → falla `lectura-segura.test`.
- Costo exacto: sin `costo_exacto_dmc` en el insumo sembrado, 15 pruebas rojas (el estado de partida).

## Integración completa (base `par2_l1`, migrada desde cero, 204)

| Zona                            | Archivos | Pruebas | Verdes | Rojas |
| ------------------------------- | -------: | ------: | -----: | ----: |
| app/abarrotes                   |        2 |       4 |      4 |     0 |
| app/caja                        |       29 |     112 |    112 |     0 |
| app/cartera                     |        1 |       4 |      4 |     0 |
| app/catalogo                    |        6 |      43 |     43 |     0 |
| app/comando.integracion.test.ts |        1 |       6 |      6 |     0 |
| app/compras                     |        3 |      21 |     21 |     0 |
| app/configuracion               |        5 |      40 |     40 |     0 |
| app/demostracion                |        3 |      11 |     11 |     0 |
| app/ferreteria                  |        5 |      12 |     12 |     0 |
| app/http                        |        1 |       7 |      7 |     0 |
| app/identidad                   |        7 |      29 |     29 |     0 |
| app/inventario                  |        7 |      37 |     36 |     1 |
| app/mantenimiento               |        5 |      28 |     28 |     0 |
| app/portal                      |       23 |     152 |    152 |     0 |
| app/presentacion                |        2 |      38 |     38 |     0 |
| app/propinas                    |        5 |      36 |     36 |     0 |
| app/puente                      |       10 |      37 |     37 |     0 |
| app/qa-final                    |        5 |     157 |    157 |     0 |
| app/registros                   |        2 |      29 |     29 |     0 |
| app/reportes                    |        3 |      10 |     10 |     0 |
| app/restaurante                 |       63 |     429 |    429 |     0 |
| app/salon                       |        2 |       6 |      6 |     0 |
| app/sesion                      |        1 |       9 |      9 |     0 |
| app/sucursal                    |        1 |       8 |      8 |     0 |
| app/tablero                     |        1 |       6 |      6 |     0 |
| app/telefono-de-cocina          |        3 |      16 |     16 |     0 |
| app/venta                       |       16 |      45 |     45 |     0 |
| data                            |        4 |      10 |     10 |     0 |
| testing                         |        1 |       1 |      1 |     0 |
| **Total**                       |      217 |    1343 |   1342 |     1 |

### Las rojas, con su clase

Clases: (a) nombres, (b) lo multigiro contra un cambio de DP, (c) datos de DP fijos en la prueba,
(d) del entorno de esta máquina.

**Integración: 1 roja de 1,343 — clase (d).** `inventario/costo-exacto.integracion.test.ts` («una existencia
en negativo vale cero») o `inventario/merma-en-negativo.integracion.test.ts`: UNA de las dos falla por
corrida, alternando (primera corrida, la de costo exacto; segunda y tercera, la de merma), con «El último
movimiento está en el futuro: la valuación no se puede fechar» (`packages/domain/src/inventario/valuacion.ts`,
`diasSinMoverse`). Causa medida: el reloj de este Postgres de Windows va 4.1–4.9 ms **adelante** del de
Node (200 muestras de `clock_timestamp()`); `existencias.actualizado_en` lo escribe la base y `ctx.ahora`
lo pone Node, y una prueba que valúa a los pocos milisegundos de insertar ve el movimiento «en el futuro».
Comprobado: con 50 ms de espera antes de valuar, 8 de 8 verdes (se restauró). En CI (Linux) no pasa.
No se arregló: tocar `diasSinMoverse` (tolerar unos ms de diferencia entre relojes) es lógica de valuación
de inventario y vale también para producción (la app en Vercel y la base en Supabase no comparten
reloj); propuesta para la dirección: tolerar hasta 1 s hacia el futuro.

**Unitarias: 8 rojas de 5,234 (antes 23).**

| Archivo                                 | Rojas | Clase                      | Diagnóstico                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------- | ----: | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ferreteria/entrada.test.ts`            |     2 | (b), **permisos**          | DP-D115 (`compras/quien-paga-del-cajon.ts`): una compra en efectivo sale del cajón y sólo la registran dueño, administrador o gerente; el almacén ya no. La prueba arma la entrada «de contado» con rol `almacen` y espera movimiento de caja (y `CAJA_CERRADA` sin caja abierta); recibe `COMPRA_INVALIDA` con el mensaje de la regla. En tienda y ferretería quien recibe y paga en efectivo suele ser el almacenista: la regla de DP rompe ese flujo. Propuesta: que los roles que pagan del cajón sean política por giro (lote 9), con el valor de DP sólo para restaurante. No se tocó. |
| `ferreteria/nota-con-descuento.test.ts` |     2 | (b), **dinero y permisos** | DP-D61 / H-006: todo descuento pide el PIN de un supervisor firmado para esa cuenta y ese monto (`venta/descuento-de-mostrador.ts:181`). La ferretería descuenta dentro de la nota «sin cuenta previa y, según su regla, solo hasta su tope»: recibe «Todo descuento lo autoriza un gerente…» y «La autorización venció o es de otra cuenta u otro monto». Ya estaba anotado como H-006 (política `siempre` / `sobre el tope` por giro). No se tocó.                                                                                                                                         |
| `ui/tokens/categorias.test.ts`          |     4 | (b), diseño                | La prueba de DP-24 comprobaba la paleta de categorías sólo en su estilo; ahora corre en CADA estilo del maestro. La franja no llega a 3:1 sobre la superficie en `relieve` (claro y oscuro: 10 y 6 colores, mínimo 2.6:1 y 2.9:1), `noche` en claro (6 colores, mínimo 1.6:1) y `taller` en oscuro. Es de la paleta (`packages/ui/src/estilos/categorias.css`), de Pantallas y Diseño.                                                                                                                                                                                                       |

Las 19 que se cerraron: 15 por el costo exacto (clase (c): los insumos de la prueba no traían
`costo_exacto_dmc`, que la migración 195 exige coherente con los centavos; se sembró con ×10 000 y no
cambió ninguna expectativa de costo), 1 de ferretería (tipos) y las de `categorias` que eran del estilo
`don-poncho` (que no entra).

## Lo que NO pude cerrar

- Las 8 unitarias y la integración de arriba: dinero/permisos (4), diseño (4) y reloj (1).
- `qa:matriz --verificar` tiene 6 huecos tras regenerar `qa/qa-final/datos/matriz.json`: cinco ajustes de
  aparato de ferretería (`morphiqpos.ferreteria.*`), uno de `mh_avisos_quitados_` y la tarjeta
  `portal-orden-del-menu` no tienen renglón en `efectos.json`. Cada uno pide leer qué efecto tiene el
  ajuste; no se inventaron. El documento `docs/qa-final/MATRIZ.md` que el guion escribe no existe aquí
  (los documentos de DP no se copian): el guion falla al final, ya con el JSON escrito.
- Quedan marcas de choque en tres archivos de la importación, que NO son de este lote:
  `.github/workflows/verificar.yml`, `scripts/aspecto-permitido.json` y `scripts/verificar-acople.mjs`.
- El rediseño genérico de los guiones de producción (`--org` obligatorio, sin «Don Poncho» por omisión) es
  del lote 8. Aquí sólo se quitó su guarda `negocioAjeno` (no existe en el maestro) y quedó
  `permitido = NEGOCIOS_REALES + DEMOS`, con el mismo efecto que tenía para Don Poncho; ojo: con cuatro
  negocios reales en el maestro la guarda deja operar sobre cualquiera de ellos, y `dia-cero.mjs` aún
  trae `don-poncho` como `--org` por omisión (se pelea con el lote 8: tomar su versión).
- Lo que dice «Don Poncho» fuera de la tabla de este lote (156 archivos de producción y pruebas, 71
  apariciones del slug `don-poncho`, sobre todo en `qa/simulador/`): es la puerta contra la fuga del cliente
  (lote 10), no un renombre de DP-2.
- `apps/web` (12 errores de tipos) no es de este lote.

## Lo que también le aplica a Don Poncho

- El hueco del candado: no, DP no tiene modo presentación. Pero el contrato `documento.contrato` es
  bueno y les sirve igual: cualquier escritor nuevo del documento rompe la prueba hasta clasificarse.
- Las dos pruebas de valuación en negativo dependen de que el reloj de la base no vaya adelante del de Node.
  Si Miguel las corre en la laptop con Postgres local de Windows, fallan por turnos; en producción, la
  app y la base tampoco comparten reloj. Vale la tolerancia propuesta arriba.
- Las pruebas de `recibir-nota` y de entrada de ferretería nacieron sin `costo_exacto_dmc` en el insumo:
  si DP las conserva, también se rompen donde el costo no se siembra (aquí sólo se vio en el maestro).

## Commits

`17e30cc5` PAR-2.L1.1 · `74d89557` PAR-2.L1.2 · `d5b94146` PAR-2.L1.3 · `597498a6` PAR-2.L1.4 ·
`d70d66fa` PAR-2.L1.5 · y el de la tsconfig raíz y este informe (PAR-2.L1.6).
