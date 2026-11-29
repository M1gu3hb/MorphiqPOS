# PAR-2 · LOTE 10 · Las puertas

Rama `par2/lote-10-puertas` (desde `paridad-2` en `d080a479`), base de pruebas `par2_l10`, commits `PAR-2.L10.1` a `PAR-2.L10.N`. Seguridad y puertas. No toqué dinero, permisos, PIN, sesión ni migraciones; los guiones de producción los dejé como estaban y sólo los listé como excepciones.

Skills: se cargaron `engineering:code-review`, `contratos-por-mutacion` y `verification-before-completion`. El comando `security-review` no se cargó: revisa un diff contra `main` y aquí el diff es el de toda la paridad; la revisión de seguridad de este lote se hizo a mano (H-009, el candado del simulador y la puerta de fuga).

## 1. Qué hice

### 1.1 Los tres choques (`PAR-2.L10.1`)

| Archivo                           | Cómo se resolvió                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Evidencia                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/verificar-acople.mjs`    | Gana la puerta completa del maestro (los huérfanos de TODOS los modelos). Se suma `COMANDOS_SOLO_POR_GUION` (6 comandos: `marcarPlataforma`, `quitarPlataforma`, `activarOperacion`, `quitarBloqueoDeOperacion`, `reiniciarFolios`, `renombrarAparatos`) con su comprobación: uno con ruta, o que ya no existe, hace fallar la puerta.                                                                                                                                                                                                   | `node --conditions=react-server scripts/verificar-acople.mjs` ya no dice «sobran filas» ni lista ningún comando de guion como huérfano.                                                                                                                                                                                                                 |
| `.github/workflows/verificar.yml` | Gana el flujo del maestro (cinco modelos, estética incluida). Lo nuevo de la paridad entra sin el modelo `caja` (no existe `demo-acople-caja`): la tarjeta de cobro y «La Caja manda» corren como tanda `caja` del trabajo `paridad`, y las mesas y la cocina como tanda `mesas-y-cocina`; las dos sobre el restaurante de demostración. La impresión con el puente simulado corre UNA vez (restaurante, estilo `reducido` en PR o `morphiq` en push), no una por modelo. El trabajo se llamaba «Lo de Don Poncho». Sin secretos nuevos. | El YAML parsea con `yaml` de node (9 trabajos) y con PyYAML. No hay `actionlint` en la máquina. La CI real no se corrió (nada remoto).                                                                                                                                                                                                                  |
| `scripts/aspecto-permitido.json`  | NO se fusionó a mano: se partió de la lista del maestro y se sumó sólo lo que `verify:aspecto` MIDE hoy (`ASPECTO_JSON=… node scripts/verificar-aspecto.mjs` vuelca lo que falta declarar).                                                                                                                                                                                                                                                                                                                                              | Maestro: 87 entradas y 939 testigos. DP: 213 y 2,247. Ahora: 283 y 2,722 = 939 del maestro + 1,775 de DP que la puerta sigue midiendo (190 entradas) + 8 testigos nuevos (6 entradas: los 6 ejemplos neutros del lote 1 y el contraste del acceso). Los 472 testigos de DP que ya no existen NO entraron. El testigo «Ej: Carne de borrego» ya no está. |

### 1.2 Lo generado, regenerado con su guion (`PAR-2.L10.2`)

| Generado                                                    | Guion                                | Antes → después                                                                                                                                      |
| ----------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pruebas/e2e/matriz-de-permisos.json`                       | `generar-matriz-de-permisos.mjs`     | rojo (`verify:matriz`) → 282 rutas de comando, 92 fuera con su razón; ya trae `/api/tablero/serie` y `/api/configuracion/descuento-siempre-pide-pin` |
| `pruebas/e2e/aislamiento.json`                              | `generar-rutas-de-aislamiento.mjs`   | 208 rutas con id, 69 tablas, 42 campos de id sin tabla                                                                                               |
| `docs/fase-1/F1-08-COMANDOS-Y-RUTAS.md`                     | `pnpm docs:comandos`                 | 649 → 3,470 líneas (el del maestro llevaba tiempo sin regenerarse)                                                                                   |
| `qa/qa-final/datos/matriz.json` + `docs/qa-final/MATRIZ.md` | `pnpm qa:matriz`                     | 8 huecos → 0 (ver abajo); `docs/qa-final/` no existía y el guion no creaba la carpeta                                                                |
| unidades del puente, limpieza de demo                       | `verify:unidades`, `verify:limpieza` | ya estaban al día: verdes sin regenerar                                                                                                              |

Los 8 huecos de `efectos.json` (el lote 1 dejó 6; con el descuento y la presentación eran 8) se cerraron leyendo qué hace cada ajuste: `descuento_siempre_pide_pin` (comprobado: sus pruebas de servidor y de Configuración), `mh_avisos_quitados_` y las cuatro memorias del mostrador de la ferretería (`a-cotizar`, `nota-del-mostrador`, `notas-en-espera`, `por-agregar`; «memoria del aparato», con su prueba) y las tarjetas `modo-presentacion` (comprobada por contrato) y `portal-orden-del-menu` (**por comprobar**: su prueba es de navegador y no se corrió aquí).

Después de regenerar: `botones-segun-el-puesto.contrato`, `propinas-del-servidor` (5 archivos, 44 pruebas) y los contratos de `packages/app/src/validacion` (`cuerpo-inerte`, `entrada-mal-escrita`, …) verdes. `frontera-del-esquema` y `frontera-de-comandos` son de integración: corren en la tabla de integración.

### 1.3 Las cuentas

- `verify:lecturas`: la cuenta de `descripcion` pasa de **51 a 48**. Se compararon una por una (archivo y texto) las 51 del maestro en `0dabd47` contra las 48 de hoy: **ninguna lectura es nueva**; se fueron tres: la del marcador de platillo sin foto (`portalqr/ProductoPlaceholder.jsx` ya no existe) y las dos de la tarjeta del producto del portal (`pages/PortalCliente.jsx`; la descripción la pinta `src/portal/menu-digital/MenuALaCarta.tsx`, TypeScript con los tipos del puente). La razón escrita en la puerta lo dice.
- `verify:cobertura`: «103/105» → completa. Una ruta declarada que no existe, listada por dos modelos (abarrotes y restaurante): `api/venta/autorizar-descuento` (retirada en la PAR-2.4: comando muerto; lo sustituye `descuento-autorizado`); se declara en `EXCEPCIONES-COBERTURA.md` con su motivo. Además `PANTALLA-HEREDADA-SIN-MENU presentacion` (su casa es Configuración → Presentación; el mismo componente) y `PANTALLA-SIN-VOCABULARIO estetica-salon/caja-y-corte` (se leyó cada texto visible: no nombra ninguna entidad del diccionario). Excepciones que cuenta la puerta: 13 → 14 (las dos de pantalla se declaran con sus propias claves, que la puerta lee aparte).
- `verify:adopcion`, `verify:primitivas`, `verify:pruebas`, `verify:entradas`, `verify:escrituras`: sin números fijos que mover; verdes.

### 1.4 Las puertas nuevas de DP en la cadena

`verify:heredado` y `verify:modo-compatible` ya estaban en la cadena `verify` y en la CI (`calidad`), corren y pasan con todos los giros: leen el heredado y el CSS compilado, no asumen un giro (la palabra «restaurante» sólo aparece en un comentario). `scripts/verificar-clave-del-proveedor.mjs` **no entra a la cadena** (tampoco en DP): exige la contraseña del proveedor en la variable `MORPHIQ_PROVEEDOR_CLAVE` y un build, y esa contraseña no puede vivir en la CI ni en un archivo. Se le agregó `pnpm verify:clave-del-proveedor` para correrlo a mano antes de publicar (`buscar-secreto.test.ts` prueba su analizador en la cadena `test:unit`).

### 1.5 La puerta contra la fuga del cliente (`PAR-2.L10.4`)

`scripts/verificar-fuga-del-cliente.mjs` + `scripts/lib/fuga-del-cliente.mjs` (+ `.d.mts` y su prueba), `pnpm verify:fuga`, en la cadena (tras `verify:historico`) y en el trabajo `calidad` de la CI. Seis reglas (las de `f1-fuga-del-cliente.md` §5, con sus falsos positivos resueltos en la regla): FUGA-01 el nombre; FUGA-02 razón social y lugar; FUGA-03 platillos de su carta como literal (sólo producción); FUGA-04 su prefijo de folio como literal (sólo producción, sólo en código: un ejemplo de formato dentro de un comentario no cuenta; `DP-12.1` y `DP-D44` tampoco); FUGA-05 organización, proyecto de Supabase y URLs; FUGA-06 colores y slug entre comillas. Exentos por definición: `docs/paridad-2/`, `docs/adr/0002*`, `ORIGEN-PAR2.md` y `scripts/paridad-2/`, y la propia lista de excepciones (nombra rutas que llevan el nombre).

**Excepciones: una por archivo y regla, con su número EXACTO de líneas y su motivo** (`scripts/fuga-del-cliente.excepciones.json`). Si el archivo crece, la puerta falla; si se limpia, la excepción «sobra» y también falla: la lista sólo puede encogerse. Antes de limpiar: **230** pares archivo·regla (170 archivos con el nombre). Después: **107 excepciones, 236 líneas**:

| Qué                                                                                                                                                   | Excepciones |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Comentario de procedencia («DP-nn», «el cliente lo pidió»): sin efecto, no se ejecuta                                                                 | 84          |
| Migración ya aplicada en la base del cliente (comentario del encabezado; su hash está fijado por `paridad-2.contrato.test.ts`)                        | 6           |
| Documento histórico (`DECISIONES.md`, `CONTEXTO_MAESTRO.md`, docs de la PAR-1)                                                                        | 5           |
| Guiones de producción del lote 8 (`dia-cero`, `configurar-produccion`, `lib/estado-de-arranque`): su cambio es de ese lote; la excepción se va con él | 5           |
| La prueba que afirma que no hay datos del cliente (nombra lo que busca)                                                                               | 4           |
| Texto de ayuda o insumos de demo que el maestro ya traía antes de la PAR-2 (`0dabd47`)                                                                | 3           |

Limpiado (valores, no comentarios): la marca del corte por omisión era «POS Don Poncho» (`caja/corte/documento.ts`) y vuelve a «MorphiqPOS» (prueba en rojo primero: `negocio.test.ts` pedía `MorphiqPOS` y recibía «POS Don Poncho»; luego verde); el candado del simulador (`qa/simulador/candado.ts`) copiaba el dominio y tres ids de Supabase reales: ahora lee `PROYECTOS_INTOCABLES` del producto y toma los del cliente de `MORPHIQ_QA_PROYECTOS_REALES` y `MORPHIQ_QA_DOMINIOS_REALES` (nada copiado al repositorio); el slug, el dueño y el bucket de los guiones de QA, del simulador y de las pruebas son los del maestro (`demo-acople-restaurante`, «Demo», `morphiqpos`); los colores y URLs de las pruebas, neutros; `scripts/lib/menu-de-la-hoja.mjs` (la carta del cliente, sin importador) se borró; el título de una prueba que la guía citaba con un platillo ya no lo lleva; los «porque» de `aspecto-permitido.json` hablan del «restaurante de producción».

### 1.6 H-009 (`PAR-2.L10.3`)

`/api/auth/entrar` calculaba `es_plataforma` con la organización y el empleo REALES aunque la sesión naciera en el espejo; `/api/catalogo/sesion` lo hacía con los de la sesión. Con un presentador de plataforma los botones de mantenimiento aparecían al entrar y desaparecían al recargar. Ahora las dos pasan por `esDePlataformaEnLaSesion` (`packages/app/src/mantenimiento/plataforma-de-la-sesion.ts`): en el espejo o en una sesión delegada es `false` y no pregunta a la base. **El servidor no depende del rótulo (R11):** los cinco comandos que borran en masa llaman `exigirPlataforma(ctx.tx, ctx.ambito)` con el ámbito de la sesión, y la prueba afirma que lo hacen los cinco y que ni `comandos.ts` ni `plataforma-cambios.ts` leen `es_plataforma`. (En el espejo el empleo es el gemelo, que nunca está en la lista de plataforma: aunque el rótulo mintiera, el comando daría `SIN_PERMISO`.)

### 1.7 Las que ya estaban rojas en `main`

| Puerta                         | Estado                                                            | Qué                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `verify:esquema`, `verify:rls` | **siguen rojas, a propósito**                                     | Se niegan solas: la cadena debe apuntar al proyecto de producción del maestro. No se corrieron contra nada remoto; corren en la Fase 4 (y con la 204 ya aplicada allí).                                                                                                                                                                                                                                                                                                                                                                       |
| `verify:acople`                | 3 hallazgos de `main` cerrados; quedan lo remoto y el vocabulario | `vaciarOrden` «sin ruta»: no está desconectado, lo corre `~/servidor/carrito-de-mostrador` (compensación del cobro de mostrador) y lo importan 3 rutas; la puerta ahora lee también los ayudantes de servidor que una ruta importa. `/presentacion` sin menú: declarada con su motivo. `/api/archivos/` «llamada que no existe» era un `startsWith`: la puerta ya no cuenta como llamada una cadena que sólo se compara.                                                                                                                      |
| `verify:acople`: vocabulario   | **diagnóstico, no corregido**                                     | 6 textos usan la palabra de otro giro (p. ej. «cuenta» en `estetica-salon/PagoDelCobro.tsx:151,154`, «Nota» en `CitaEnCurso.tsx:907` y `NotaDeLaCita.tsx:43`, «Material» en `CostoDelServicio.tsx:85`, «Productos» en `ferreteria/SurtirLista.tsx:90`) y 17 escriben a mano una palabra que el diccionario ya dice (en `main`: 15). Son 23 textos de pantallas de tres giros; es trabajo de diccionario por pantalla (y alguno es un falso positivo de la heurística: «Nota de la cita» es una nota, no una orden). Va al lote 6 (pantallas). |

## 2. El cuadro: `pnpm verify`, puerta por puerta

Corrida del 28-11-2026 en la laptop (Windows, Node 24.16, Postgres local `par2_l10` desde cero en la 204: 130 migraciones). Cada puerta con su propio comando (`pnpm <puerta>`), una tras otra, como las encadena `verify`. Para la integración: `DATABASE_URL` y `DATABASE_URL_PRUEBAS` = `par2_l10`. «ANTES» es `paridad-2` en `d080a479`, medida con el mismo guion; no se re-midieron `build`, `verify:modo-compatible`, `verify:cabeceras` ni `verify:mutaciones-backend` (llevan más de 5 min o dependen del build y su resultado no cambia por lo de este lote) y la integración ANTES es la de la dirección (1,362 de 1,363). «DESPUÉS» marca «tras arreglar» las puertas que fallaron en la primera corrida completa, se arreglaron en `PAR-2.L10.6` y se volvieron a correr solas. El `typecheck` de ANTES salió con la caché de turbo (65 s); el de DESPUÉS compiló de verdad el paquete `web` (236 s en frío).

| Puerta                     | ANTES (paridad-2 al empezar)             | DESPUÉS                       |
| -------------------------- | ---------------------------------------- | ----------------------------- |
| verify:arranque            | verde · 1 s                              | verde · 1 s                   |
| verify:estructura          | verde · 1 s                              | verde · 1 s                   |
| verify:historico           | verde · 3 s                              | verde · 2 s                   |
| verify:fuga                | no existía                               | verde · 5 s (tras arreglar)   |
| verify:tsconfig            | verde · 1 s                              | verde · 1 s                   |
| verify:entorno             | verde · 3 s                              | verde · 3 s                   |
| verify:certificado         | verde · 0 s                              | verde · 1 s                   |
| verify:esquema             | ROJA · 1 s                               | ROJA · 1 s                    |
| verify:rls                 | ROJA · 1 s                               | ROJA · 1 s                    |
| verify:residuos            | verde · 3 s                              | verde · 2 s                   |
| verify:aspecto             | ROJA · 0 s                               | verde · 22 s (tras arreglar)  |
| verify:escrituras          | verde · 2 s                              | verde · 1 s (tras arreglar)   |
| verify:lecturas            | ROJA · 2 s                               | verde · 1 s (tras arreglar)   |
| verify:tipos-de-pantalla   | verde · 2 s                              | verde · 1 s (tras arreglar)   |
| verify:enlaces             | verde · 1 s                              | verde · 1 s                   |
| verify:entradas            | verde · 2 s                              | verde · 2 s                   |
| verify:matriz              | ROJA · 4 s                               | verde · 7 s (tras arreglar)   |
| verify:primitivas          | verde · 1 s                              | verde · 2 s (tras arreglar)   |
| verify:estilos             | verde · 1 s                              | verde · 1 s                   |
| verify:adopcion            | verde · 3 s                              | verde · 2 s (tras arreglar)   |
| verify:unidades            | verde · 18 s                             | verde · 18 s (tras arreglar)  |
| verify:pendientes          | verde · 1 s                              | verde · 1 s                   |
| verify:limpieza            | verde · 1 s                              | verde · 1 s                   |
| verify:rastro              | verde · 1 s                              | verde · 1 s                   |
| format:check               | ROJA · 48 s                              | verde · 65 s (tras arreglar)  |
| lint                       | ROJA · 226 s                             | verde · 308 s (tras arreglar) |
| typecheck                  | verde · 65 s                             | verde · 21 s (tras arreglar)  |
| verify:heredado            | verde · 18 s                             | verde · 18 s (tras arreglar)  |
| verify:pruebas             | verde · 4 s                              | verde · 4 s (tras arreglar)   |
| test:unit                  | ROJA · 150 s                             | ROJA · 152 s (tras arreglar)  |
| verify:mutaciones-backend  | no re-medida                             | verde · 364 s                 |
| verify:catalogo            | verde · 41 s                             | verde · 46 s                  |
| verify:inventario          | verde · 37 s                             | verde · 41 s                  |
| verify:comandos-catalogo   | verde · 40 s                             | verde · 45 s                  |
| verify:comandos-inventario | verde · 46 s                             | verde · 52 s                  |
| verify:venta               | verde · 23 s                             | verde · 25 s                  |
| verify:identidad           | verde · 16 s                             | verde · 18 s                  |
| verify:paquetes            | verde · 20 s                             | verde · 20 s                  |
| build                      | no re-medida                             | verde · 315 s                 |
| verify:modo-compatible     | no re-medida                             | verde · 1 s                   |
| verify:cabeceras           | no re-medida                             | verde · 6 s                   |
| verify:cobertura           | ROJA · 3 s                               | verde · 3 s (tras arreglar)   |
| verify:acople              | ROJA · 1 s                               | ROJA · 3 s (tras arreglar)    |
| test:integracion           | 1,362 de 1,363 (informe de la dirección) | ROJA · 625 s (1 de 1,363)     |

**Resultado: 39 de 44 verdes** (la cadena `verify` del maestro tiene ahora 44: las 41 de antes más `verify:fuga`, `verify:heredado` y `verify:modo-compatible`). En las 41 de antes: 36 verdes contra 37 de `main`.

**Las cinco rojas que quedan, de quién son y qué falta:**

| Puerta                         | Causa                                                                                                                    | De quién                                  | Qué falta                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------- |
| `verify:esquema`, `verify:rls` | exigen el proyecto de producción del maestro; se niegan solas                                                            | Fase 4 (ya rojas en `main`)               | correrlas contra producción tras migrar a la 204                          |
| `verify:acople`                | 8 pendientes: 5 remotos (MIGRACIONES, SEGURIDAD, PLANTILLAS, DESPLIEGUE, RUTAS por HTTP) + CI + 23 líneas de vocabulario | remoto: Fase 4; vocabulario: lote 6       | servidor local y `gh` para lo primero; pasar las pantallas al diccionario |
| `test:unit`                    | 7 de 8,921: 4 `ui/tokens/categorias` (H-015), 2 `ferreteria/entrada` (H-014), 1 `folio.contrato` (H-023)                 | Diseño; dirección                         | las decisiones de §6                                                      |
| `test:integracion`             | 1 de 1,363: `merma-en-negativo.integracion` (H-016, reloj de la valuación)                                               | dirección (dinero); también de DP (DP-P1) | tolerar un desfase acotado en `diasSinMoverse`                            |

`pnpm typecheck` (7 paquetes) y `pnpm lint` (todo el árbol) enteros: **verdes**.

## 3. Mutantes (contratos que se ven fallar)

Todo se validó mutando el código real y restaurando (`git status` limpio después de cada uno).

| Qué                           | Mutante                                                                                                                                                                                  | Resultado                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| H-009, ayudante               | quitar `if (!contextoQueMuestraMantenimiento…) return false`                                                                                                                             | 2 pruebas rojas (espejo y delegada)            |
| H-009, entrada                | `enPresentacion: enPresentacion !== null` → `false`                                                                                                                                      | 1 roja (contrato de la ruta)                   |
| H-009, sesión                 | `delegada: sesion.presentador !== undefined` → `false`                                                                                                                                   | 1 roja                                         |
| R11                           | quitar un `exigirPlataforma` de `comandos.ts`                                                                                                                                            | 1 roja («los cinco comandos…»)                 |
| marca del corte               | `?? 'MorphiqPOS'` → `?? 'POS Don Poncho'`                                                                                                                                                | `negocio.test.ts` rojo (esperaba `MorphiqPOS`) |
| verify:fuga, excepción        | la excepción deja pasar un archivo que CRECIÓ                                                                                                                                            | 1 roja                                         |
| verify:fuga, sobrantes        | una excepción que ya no hace falta deja de fallar                                                                                                                                        | 1 roja                                         |
| verify:fuga, comentarios      | los comentarios cuentan siempre (FUGA-04)                                                                                                                                                | 1 roja                                         |
| verify:fuga, exención         | `docs/paridad-2/` → `docs/` entero                                                                                                                                                       | 1 roja                                         |
| verify:fuga, FUGA-05          | quitar la organización de la regla                                                                                                                                                       | 1 roja                                         |
| verify:fuga, FUGA-04          | quitar el literal `'DP'`                                                                                                                                                                 | 1 roja                                         |
| verify:fuga, FUGA-06          | quitar el slug entre comillas                                                                                                                                                            | 1 roja                                         |
| verify:fuga, producción       | contar las pruebas como producción                                                                                                                                                       | 2 rojas                                        |
| verify:fuga, de punta a punta | sobre un repositorio de juguete: un archivo de producción con el nombre del cliente → la puerta sale 1 y nombra archivo y regla; con el nombre sólo en un comentario también; limpio → 0 | verde/rojo/verde en `fuga-del-cliente.test.ts` |
| verify:acople, ayudantes      | no leer los ayudantes de servidor                                                                                                                                                        | vuelve a denunciar `vaciarOrden`               |
| verify:acople, `startsWith`   | quitar el lookbehind                                                                                                                                                                     | vuelve a denunciar `/api/archivos/`            |
| contrato de categorías        | una lista propia de tres categorías en otro archivo                                                                                                                                      | sigue rojo                                     |
| Inocuas                       | línea en blanco y reformateo con prettier de la puerta, de H-009 y del contrato                                                                                                          | pasan                                          |

Un hueco que declaro: el contrato de la CI (`verificar.yml`) no se ejecutó (nada remoto) y no hay `actionlint`; sólo se validó que parsea. Y `portal-orden-del-menu` queda «por comprobar» (e2e).

## 4. Lo que NO cerré, y por qué

1. **`verify:esquema` y `verify:rls`**: exigen el proyecto de producción (Fase 4). Documentadas, no corridas.
2. **`verify:acople`** (remoto): MIGRACIONES, SEGURIDAD y PLANTILLAS leen el ledger y la base de producción; DESPLIEGUE y RUTAS por HTTP piden un servidor en `localhost:3000`; CI pide `gh` autenticado y un push (no hay). Y las 23 líneas de **vocabulario** (§1.7): 6 de otro giro y 17 escritas a mano.
3. **`test:integracion`: 1 roja de 1,363 (H-016)**: `merma-en-negativo.integracion` («la valuación guardada lo cuenta como cero»): `valuacion.ts`, `diasSinMoverse`, rechaza un movimiento «en el futuro» por milisegundos (el Postgres local va ~4.5 ms adelante de Node). Es dinero (`packages/domain/src/inventario`): no la toqué. Es la misma que DP trae (DP-P1).
4. **`test:unit`: 7 rojas de 8,921** (ANTES: 11 de 8,891). Cerré cuatro de las once: `botones-segun-el-puesto` y `propinas-del-servidor` (la matriz sin regenerar), `destinos-de-los-textos` (el texto «Configuración → Accesos» de `db:bootstrap` y `primer-acceso`) y `categorias-de-gasto` (el generador del historial de la presentación, declarado). Quedan siete, ya en `HALLAZGOS.md` y con dueño: 4 de `ui/tokens/categorias` (contraste de la franja de la paleta de categorías en relieve, noche y taller: H-015, Diseño), 2 de `ferreteria/entrada.test.ts` (el almacén ya no paga del cajón: H-014, una política por giro, dirección) y `folio.contrato.test.ts` (el contrato de DP-21 que exige que todo `.folio` pase por el formateador: 90 accesos de pantallas del maestro —sobre todo abarrotes y cafetería— sin cablear; es la «regla de folio por giro» de H-023, lote 9, dirección).
5. **Vocabulario** del acople: ver arriba.
6. **`verify:clave-del-proveedor`**: manual, por diseño.

## 5. Para Don Poncho

- **H-009** no le aplica tal cual (DP no tiene modo presentación ni espejo), pero sí la regla: cualquier ruta que calcule `es_plataforma` debe pasar por un solo cálculo; el servidor ya lo exige aparte.
- `db:bootstrap` y `arranque/primer-acceso.ts` mandaban a «Configuración → Accesos», que ya no existe desde las 16 secciones: la corrección (a «Personas y seguridad → Usuarios POS») le aplica a su rama.
- `docs:comandos`: su `F1-08` también debe regenerarse; los demás generados (`matriz-de-permisos.json`, `aislamiento.json`) se regeneran con su guion.
- La puerta de fuga NO le aplica (es del maestro).
- El candado del simulador copiaba el dominio y tres ids: en su repo es correcto (es suyo); en el maestro lee `PROYECTOS_INTOCABLES`.
- `H-016` (reloj de la valuación) y `H-018` (descuento sobre cuenta que cambia) siguen siendo suyos también (DP-P1, DP-P2).

## 6. Lo que decide la dirección

1. **H-014, H-015 y la regla de folio por giro** dejan `test:unit` en 7 rojas: sin decidir no hay `pnpm verify` verde. H-014 y la regla de folio son de dinero/permisos; H-015, de Diseño.
2. **H-016**: tolerar un desfase acotado en `diasSinMoverse` (propuesta: 1 s); si no, `merma-en-negativo` falla por turnos en cualquier base local.
3. **Vocabulario del acople**: qué pantallas se pasan al diccionario (lote 6) y cuáles son falsos positivos de la heurística.
4. **`verify:fuga`**: las 84 excepciones de comentarios podrían bajar a cero reescribiendo los comentarios; se dejaron para no chocar con lo que otros lotes tocan en los mismos archivos. Conviene hacerlo al final, en una sola pasada, y que la puerta lo certifique.
5. La excepción de `portal-orden-del-menu` («por comprobar»): se cierra al correr los e2e (lote 7).
