# Lote 8, tercera vuelta: datos y seguridad de producción

Rama `par2/lote-8-tercera` (sale de `paridad-2`). Mensajes `PAR-2.L8C.<n>`. Base propia de pruebas: `par2_l8c` y `par2_l8d`
(Postgres desechable local, puerto 55433). Todo local y sin red: ninguna prueba toca una credencial ni un proyecto reales.

Origen: la revisión escéptica de la segunda vuelta (L8C-1 a L8C-11 y los mutantes que sobrevivían).

## Qué se hizo

| punto | hallazgo             | qué cambió                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L8C.1 | L8C-1, L8C-10, L8C-9 | `db:alta-negocio` y `db:bootstrap` pasan por `exigirBaseQueSePuedeTocar` ANTES de conectar e imprimen `Base: host:puerto/base`. El inventario de conexiones ya no pregunta «¿menciona la guarda?»: `scripts/lib/inventario-de-conexiones.mjs` exige, sobre el código sin comentarios, que la guarda se llame antes de la primera conexión de cada tipo y con la misma cadena. Cubre `scripts`, `qa`, `pruebas`, `packages/<paquete>/bin` y `apps/web/scripts` (si existe) y ve `spawn`/`execFile` de `psql`, `pg_dump` y `supabase`. `ensayar-restauracion.mjs` usa la guarda común del proyecto vinculado y deja su constante. |
| L8C.2 | L8C-2, L8C-8         | `exigirBaseDesechable` (arnés de pruebas) deja la lista negra: una base de pruebas es local (misma guarda, origen `local`; incluye la base de servicio de la CI en `localhost`). Un host inventado, el 6543, `?host=`, `?port=` y un proyecto de Supabase que nadie listó se niegan antes de conectar. `sqlLocal` de las e2e usa la misma guarda en vez de su regex.                                                                                                                                                                                                                                                            |
| L8C.3 | L8C-6, L8C-3, BP34   | `migrar.mjs --emitir` sin archivo (o seguido de otra bandera) falla con un mensaje; un argumento desconocido falla; el `--` de pnpm se tolera. Pruebas que corren `--emitir` y matan el mutante que quita `emitir === undefined &&`, y una que ata el candado a `PGDATABASE`.                                                                                                                                                                                                                                                                                                                                                   |
| L8C.4 | L8C-4                | `consultarViva` decide el proyecto por el destino resultante de la guarda (`origen === 'maestro'`) con `proyectoAlQueEntra`, no por el sufijo del usuario leído con `new URL()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| L8C.5 | L8C-5                | `migrarVinculado`: ref del maestro obligatorio, vínculo guardado (`supabase/.temp/project-ref`) comprobado, `SUPABASE_CLI_PATH` sólo si es un archivo que existe llamado `supabase` o `supabase.exe`, ref explícito en cada llamada y `informar(ref y CLI)` antes de aplicar. Pruebas con una CLI simulada (copia de node con un precargador).                                                                                                                                                                                                                                                                                  |
| L8C.6 | L8C-7, L8C-11        | Una contraseña ilegible (`%`, `#`, `?`, `/` sin codificar) dice «la cadena no se pudo leer: codifica la contraseña» (guarda, `interpretarDestino`, candado), sin repetir la cadena y sin hablar de «otro cliente». La costura `opciones.guardaDeBase` sale de `correrGuion`; la integración inyecta el origen por módulo (`vi.mock`).                                                                                                                                                                                                                                                                                           |

## Evidencia (comando, resultado)

Antes (revisión, base `paridad-2`): `pnpm exec vitest run scripts qa/simulador packages/data` daba 80 archivos, 924 de 924.

Después, `pnpm exec vitest run scripts qa/simulador packages/data packages/testing packages/app/src/arranque`: 90 archivos, 1038 de 1038 (`packages/app/bin` no tiene pruebas propias; las de sus guiones viven en `packages/app/src/arranque/bin-guarda-de-base.test.ts`).

- Integración: `DATABASE_URL=… DATABASE_URL_PRUEBAS=… pnpm exec vitest run --config vitest.integracion.config.ts scripts/lib/guiones-de-produccion.integracion.test.ts` → 44 de 44, con el origen de la base inyectado por módulo (`vi.mock`) en vez de la costura.
- Integración corta con el arnés nuevo: `… packages/app/src/mantenimiento` → 5 archivos, 33 de 33, contra `par2_l8c` (local, pasa la guarda).
- El mismo arnés con `DATABASE_URL_PRUEBAS=postgres://u:p@base.invalid:5432/x` (`packages/testing/src/humo.integracion.test.ts`) → «ALTO: DATABASE_URL_PRUEBAS no es una base local», sin llegar a resolver el nombre.
- Migración desde cero: `createdb par2_l8d` + `pnpm --filter @morphiqpos/data migrate` → `Base: 127.0.0.1:55433/par2_l8d`, «Aplicadas 130»; segunda corrida «Sin migraciones pendientes (130 ya aplicadas)»; `select count(*) from _migraciones` → 130. También con `-- --ensayo` (el separador de pnpm).
- `pnpm verify:fuga` verde (100 excepciones, topes sin cambio), `verify:lecturas`, `verify:pruebas`, `verify:residuos`, `verify:matriz` verdes; `pnpm typecheck` 7 de 7; ESLint y Prettier limpios sobre todo lo tocado.

Cada prueba nueva se vio ROJA antes del cambio (ver los mensajes de commit): L8C.2, 7 de 12 rojas; L8C.1, 12 de 12 (salida 99 por «INTENTO DE RED»); L8C.3, 3 rojas; L8C.4, 7 rojas (`ECONNREFUSED` en vez de «Verificación cancelada»); L8C.5, 12 de 12; L8C.6, 15 rojas y la contractual de la costura.

## Mutantes (cambio a mano la línea que arregla, la prueba se pone roja, restauro desde una copia)

Mueren: quitar el chequeo de origen local del arnés · reemplazarlo por `'local'` · quitar la guarda en `sqlLocal` · quitar la guarda de `alta-negocio` y de `bootstrap` · quitar la del ensayo de restauración · `emitir === undefined &&` (MG03, ahora 2 pruebas) · aceptar `--flag` como archivo · ignorar el argumento desconocido · quitar la caída a `PGDATABASE` (BP34) · volver a `referenciaDeLaCadena` · comparar el origen con `'local'` · quitar el vínculo guardado, la validación de la CLI, la guarda del ref o `--project-ref` de la llamada · decir la CLI sin informar · quitar la comprobación de codificación, el `?` con `@`, o la lectura rota del driver · volver a la costura `guardaDeBase`. Del analizador del inventario: guarda tardía, otra cadena, herramienta sin guarda, ruta sin guarda previa para un tipo de conexión.

Pasan (inocuos): reformular el mensaje de rechazo del arnés; añadir una línea en blanco en el analizador.

## Lo que NO se cerró, y por qué

- El analizador es una comprobación estática: no sigue llamadas entre funciones ni alias complejos. `qa/simulador/copia.ts` (guarda en `main()`, ayudantes arriba), `scripts/verificar-rls.mjs` y `verificar-esquema-aplicado.mjs` (el CLI de lectura usa el ref configurable del proyecto verificado), `paridad-laptop.mjs`, `verificar-mutaciones-backend.mjs` y la prueba e2e del carrito caducado quedan declarados en `CONEXION_PROPIA` con su razón, no verificados por el analizador.
- `referenciaDeLaCadena` sigue existiendo (la usan `paridad-laptop` y `verificar-entorno`, que miran bases ajenas a propósito); sólo `consultarViva` cambió de criterio.
- El analizador no distingue una llamada a la guarda dentro de una cadena de texto: se apoya en que los comentarios se quitan, no los literales.
- La CLI real de Supabase no está instalada: L8C-5 se prueba con una CLI simulada; qué proyecto usa de verdad con un vínculo ajeno no se pudo comprobar sin red.
- `pnpm exec tsc --noEmit -p tsconfig.json` (raíz) ya fallaba en `paridad-2` por `scripts/lib/plan-del-menu.test.ts` (listado en `files` y sin archivo): no es de este lote.
- Las pruebas de `pnpm test` completas de la aplicación y las e2e de navegador no se corrieron en este lote.
- Honestidad de método: el analizador del inventario se escribió antes que sus pruebas de juguete; las pruebas se endurecieron después con los mutantes (dos sobrevivían y se cerraron).

## Lo que también le aplica a Don Poncho

- L8C-1: `db:alta-negocio` y `db:bootstrap` de `packages/app/bin`, si los conserva, escriben donde diga `DATABASE_URL` sin guarda. Su lista positiva sería SU proyecto, no la del maestro.
- L8C-2: el arnés de pruebas (`exigirBaseDesechable`) con lista negra; su arreglo es el mismo (base local o la de servicio de su CI).
- L8C-4: `proyectoEsperado` por usuario y L8C-11: la costura `guardaDeBase`, si las portó.
- L8C-5: `migrarVinculado` sin comprobar vínculo ni nombre de la CLI.
- `base-permitida.ts` no es portable tal cual: lleva el ref del maestro como constante.

# Cuarta vuelta (PAR-2.L8C.1 a L8C.5, revisión escéptica L8D-1 a L8D-10)

Rama `par2/lote-8-tercera`, primero `git merge paridad-2`. Base propia `par2_l8` (recreada y migrada desde cero). Cada punto: prueba en rojo, código mínimo, mutante, commit. Mutantes restaurados desde una copia con comprobación byte a byte.

| id | qué se hizo | commit |
|---|---|---|
| L8D-1 (ALTO) | `paridad-laptop` decide por el destino de la guarda: `exigirQueEsLaBaseDelMaestro(url)` (CLI) o `exigirQueEsLaBaseLocal(url)` (ensayo) ANTES de `pendientes()`; `verificar-entorno` usa `proyectoAlQueEntra`. Contrato: nada fuera de su definición usa `referenciaDeLaCadena`. Razón de `CONEXION_PROPIA` corregida | L8C.1 |
| L8D-2, L8D-6 | `proyectoVerificado()` niega ajenos y todo ref que no sea el del maestro. `resolverCli` vive en `verificacion/cli-supabase.ts` y la usan `verificar-rls`, `verificar-esquema-aplicado`, `generar-tipos`, `ensayar-restauracion` y `paridad-laptop`; corre `--version` y exige una versión (NO es frontera de seguridad, dicho en el comentario) | L8C.2 |
| L8D-3, L8D-9 | la guarda niega más de un `@` en la autoridad; `sqlLocal` pasa `PGHOST/PGPORT/PGUSER/PGDATABASE/PGPASSWORD` (`entornoDeLibpq`) y no la URL; `jugo-mixto.spec.ts` y `reiniciar.spec.ts` usan `exigirBaseDesechable` | L8C.3 |
| L8D-4, L8D-5, L8D-8, L8D-10 | el ref canónico es el que se dice y el que recibe la CLI; `--emitir` vacío o repetido falla; `emitirTanda` no pisa un archivo (y escribe con `wx`); pruebas para A4, E5b, E11, G3, G4, I10, I12 | L8C.4 |
| L8D-7 | `etiquetaDeBase` (`host:puerto/base`) en lugar de la máscara con regex, con contrato | L8C.5 |

## Mutantes de esta vuelta

Mueren: quitar `exigirQueEsLaBaseDelMaestro` de `paridad-laptop` · `verificar-entorno` vuelve a `referenciaDeLaCadena` · quitar la comprobación de origen · `verificar-rls` y `ensayar-restauracion` leen `SUPABASE_CLI_PATH` por su cuenta · no negar ajenos / no exigir el maestro en `proyectoVerificado` · no comprobar la versión · ignorar el estado de `--version` · aceptar una carpeta (E5b) · cadena vacía sin caer al PATH (E11) · no negar dos `@` · puerto fijo / sin contraseña en `entornoDeLibpq` · `sqlLocal` sin PG* o con la URL · la regex vieja en `jugo-mixto` · `reiniciar` sin guarda · A4 · ref crudo a la CLI · pisar archivo · `--emitir` vacío (G3) · `--emitir` repetido · sin el `--` de pnpm (G4) · I10 · I12 · etiqueta con máscara · `setup` y `postgres.ts` vuelven a la regex.

Pasan (inocuos): línea en blanco en `paridad-laptop`, `cli-supabase.ts` y `base-permitida.ts`.

Vivos y por qué: ignorar `resolverCli.error` es equivalente (`status` ya es `null`); quitar el regex de `ejecutarConsultaVinculada` (E12) queda como SEGUNDO cerrojo —tras normalizar una vez nunca se alcanza—, y se prueba la propiedad real (la CLI recibe el ref canónico, mutante «ref crudo» muerto); el bin que pasa el ref crudo a `migrarVinculado` es equivalente (lo vuelve a normalizar); G6 de la vuelta anterior sigue siendo equivalente.

## Lo que NO se cerró

- `resolverCli` NO distingue una CLI real de otro binario con ese nombre que imprima una versión: es un tropiezo evitado, no una frontera. La única señal fuerte sería la huella del binario o una carpeta conocida.
- Con la CLI simulada (copia de `node`) la versión es `v<semver>`: por eso la forma acepta una `v` delante. La CLI real no se pudo probar (no está instalada, sin red).
- L8D-0: `db:alta-negocio` y `bootstrap` contra el maestro siguen siendo diseño declarado («local o maestro», sin confirmación): decisión de la dirección.
- H-046 (`tsconfig.json` lista `plan-del-menu.test.ts` que no existe): es de la dirección; no se tocó.
- `paridad-laptop` de punta a punta no se corrió (exige HEAD = PR B); L8D-1 queda probado por la función de la guarda, por el contrato (la guarda va antes de `pendientes()`) y por los mutantes.
- No se corrieron e2e de navegador; `sqlLocal` sí se probó contra `psql` 18 real con las variables PG* (salida 0, `morphiqpos|par2_l8`).

## Lo que también le aplica a Don Poncho

L8D-1 y L8D-2 (si trae `paridad-laptop`, `verificar-rls`, `verificar-esquema-aplicado`, `proyectoVerificado`; su lista sería SU proyecto), L8D-3 y L8D-9 (`sqlLocal` y los e2e), L8D-6 (`resolverCli` compartido), L8D-7 y L8D-8 (`--emitir`, la máscara). `base-permitida.ts` y `cli-supabase.ts` llevan el ref del maestro como constante: no son portables tal cual.
