# LOTE 10 · ARREGLOS (PAR-2.L10B) · seguridad y puertas

Rama `par2/lote-10-arreglos`, desde `par2/lote-10-puertas`. Base de pruebas: `par2_l10b`. Cubre H-032 y H-033 y los hallazgos E-1 a E-5, E-7, H3, H5 y H7 de las dos revisiones del lote 10.

`git merge paridad-2` resultó «ya al día»: `par2/lote-10-puertas` ya la contenía (avance rápido), así que no hay commit de unión `PAR-2.L10B.1`; la rama arranca en `5c3d1b78`.

## 1 · H-032 · la plataforma se niega en el servidor desde un espejo o una sesión delegada (E-1)

**Dato de la sesión.** Una sesión delegada llega al comando como `ambito.presentador` (lo arma `sesion/resolver.ts` desde la cookie firmada). El espejo de presentación es el negocio cuya configuración trae `presentacion_espejo_de` (lo mismo que lee el resolver para `enPresentacion`); `exigirPlataforma` ya lee esa fila de configuración, así que lo ve en la misma consulta. No cambió la forma de ningún ámbito ni de ninguna ruta, y nada sale de lo que manda el cliente.

**Un solo sitio.** `packages/app/src/mantenimiento/plataforma.ts`: `exigirPlataforma` rechaza con `SIN_PERMISO` si hay `presentador`, y `esDePlataformaVigente` es falso en un negocio espejo (también para el rótulo `es_plataforma`). `marcar_plataforma` (que no puede exigir la marca porque la pone) exige sesión directa.

**Lista de comandos de plataforma (todos pasan por `exigirPlataforma`)**: `vaciar_mesas`, `purgar_seccion`, `purgar_ventas`, `reiniciar_pruebas`, `reiniciar_todo` (con ruta HTTP, `/api/mantenimiento/*`), `reiniciar_folios`, `activar_operacion`, `renombrar_aparatos`, `quitar_plataforma` (sin ruta, sólo guion). `marcar_plataforma` (sin ruta) exige sesión directa. `quitar_bloqueo_de_operacion` NO exige plataforma (E-8, decisión de Miguel; no se tocó).

**Pruebas (integración, `plataforma.integracion.test.ts`, base `par2_l10b`)**, escritas primero:

| prueba                                                                                            | antes (rojo)            | después |
| ------------------------------------------------------------------------------------------------- | ----------------------- | ------- |
| (a) espejo con el empleo gemelo marcado: `SIN_PERMISO` en los 9 comandos y el documento no cambia | `vaciar_mesas ok: true` | verde   |
| (b) delegada con el empleo marcado: `SIN_PERMISO` en los 9 y en `marcar_plataforma`               | `vaciar_mesas ok: true` | verde   |
| (c) plataforma en su sesión directa sigue pudiendo, los 9                                         | verde                   | verde   |
| (d) dueño de cliente sin marca: `SIN_PERMISO` en los 9                                            | verde                   | verde   |
| M10: empleo marcado y desactivado, otro dueño activo                                              | (ver mutante)           | verde   |

Comando: `DATABASE_URL=<U> DATABASE_URL_PRUEBAS=<U> pnpm exec vitest run --config vitest.integracion.config.ts packages/app/src/mantenimiento/plataforma.integracion.test.ts` → rojo 2 de 7 antes; verde 8 de 8 después.

**Mutantes** (cambio a mano, rojo, restaurado, `git status` limpio):

- quitar `exigirSesionDirecta(ambito)` de `exigirPlataforma` → rojo (b).
- quitar `!esDeUnEspejo(fila.valores)` → rojo (a).
- quitar `exigirSesionDirecta` de `marcar_plataforma` → rojo (b).
- M10 (E-7): quitar `.where('e.id', '=', empleoId)` → rojo «un empleo marcado y desactivado…» (antes sobrevivía).

**No pude cumplir tal cual:** «los guiones de producción (`actuarComoPlataforma`)» y `scripts/lib/guiones-de-produccion.integracion.test.ts` no existen en esta rama (es el trabajo del otro ingeniero). El único guion que ejecuta estos comandos aquí es `scripts/marcar-plataforma.mjs`; arma un ámbito sin `presentador`, sobre un negocio que no es espejo, así que sigue pasando por el camino directo (cubierto por (c) y por `marcar_plataforma` en `plataforma.integracion.test.ts`). Hay que correr esa integración al unir las dos ramas.

## 2 · H-033 · las puertas que se podían burlar

### `verify:fuga` (`scripts/lib/fuga-del-cliente.mjs`, `scripts/verificar-fuga-del-cliente.mjs`)

- **E-2** cuenta coincidencias (`contarCoincidencias`), no líneas. Sembrar tres nombres en una línea ya exceptuada ahora dice «creció».
- **E-3** compara sobre texto normalizado (`normalizar`: escapes `\uXXXX`, acentos y marcas, espacios raros, ancho cero, minúsculas) y separadores `[\s._-]` y guiones tipográficos o nada entre las dos palabras. Borde izquierdo para el nombre con separador («abandon poncho» no cuenta; «Don Ponchos» sí). Mira el NOMBRE de archivo y de carpeta. Se suman `rgb(131,101,63)` y el segundo color de marca en rgb, `Atemoyac`, la plantilla `` `DP-${n}` `` y `'dp'`. `La   Tradicional` con espacios de más. La superficie de FUGA-03/04 ahora incluye `.github/`, `apps/web/public/`, el `.sql` que no es migración fijada y los `.json` de `apps/`, `packages/` e `infra/`. Lee también los archivos nuevos sin versionar (`git ls-files --cached --others --exclude-standard`).
- **E-4** la prueba fija como máximos escritos a mano el TOTAL (106) y la SUMA (154) de excepciones; para crecer hay que tocar la prueba. Un motivo pide 30 caracteres y cuatro palabras (`aaaa…` ya no vale).
- **Registro de la paridad.** `HISTORICOS` (8 entradas, cada una con su porqué): cinco exentas de todas las reglas (como antes: `docs/paridad-2/`, `docs/adr/0002-`, `ORIGEN-PAR2.md`, `scripts/paridad-2/` y la lista de excepciones) y tres exentas sólo de FUGA-01 y FUGA-02 (`DECISIONES.md`, `docs/paridad/`, `docs/reports/023-…`). Una URL o un proyecto de Supabase en esos documentos sí se detecta (hay prueba). Añadí `docs/reports/023-…` (informe de cierre de la PAR-1) a la lista pedida; si Miguel no lo quiere histórico, vuelve a su cuenta (20).
- **Excepciones del JSON que mi cambio obligó a tocar** (`scripts/fuga-del-cliente.excepciones.json`): se quitan las 3 de FUGA-01 de los históricos (107 → 104), se suben a coincidencias las cuentas de `CONTEXTO_MAESTRO.md` (7→9), `sin-datos-del-cliente.contrato.test.ts` (3→4, 1→4, 1→3, 1→3), `demostracion/datos.ts` (5→6), `categorias.test.ts` (1→2), y se añaden 2 por la superficie nueva: `apps/web/public/platillos/CREDITOS.md` y `manifiesto.json` (FUGA-03, biblioteca de fotos de platillos de ejemplo). Total 106 excepciones, suma 154 (antes 107 y 243 por líneas: no es comparable).
- **Límite conocido:** una cadena partida en dos literales (`'Don'+' Poncho'`, `join`), armada en ejecución, en base64 o con siglas letra a letra no se puede ver sin ejecutar el código. Tampoco `#a58` (corto, sin contexto). Un `.json` de `scripts/` no entra en la superficie de FUGA-03/04 (son datos de las puertas con prosa).
- **Antes / después:** `pnpm verify:fuga` → «4090 archivos, 6 reglas, 107 excepciones» antes; «4094 archivos, 6 reglas, 106 excepciones» después. La prueba nueva `scripts/lib/fuga-del-cliente.test.ts` pasó de 21 a 38 pruebas; contra el módulo viejo 16 de ellas salen rojas.
- **H5:** las pruebas de repo de juguete llevan `timeout` explícito (30 s; 60 s la de las trece formas).
- **Formas del escéptico sembradas en el repo de juguete** (todas ahora rojas, y limpias otra vez al quitarlas): dos espacios, punto, espacio duro, acento, JSON público, flujo de CI, plantilla de folio, `'dp'`, color rgb, platillo en JSON, platillo en SQL, nombre de archivo, nombre de carpeta; y un archivo nuevo sin versionar.
- **Mutantes** (rojo y restaurados): quitar el borde izquierdo del nombre (M7, antes sobrevivía) · contar líneas · no normalizar · `enNombre: false` · crecer la lista de excepciones · exentar los históricos de todas las reglas · no leer archivos sin versionar.

### `verify:acople` (E-5, H3)

La lectura de comandos y rutas salió a `scripts/lib/comandos-conectados.mjs` (con `.d.mts` y prueba sobre un árbol de juguete). Un comando conectado por un ayudante de servidor tiene que estar IMPORTADO por el ayudante (`import { x }`, no `import type`) y USADO en su código. Se quitan comentarios y cadenas (con reconocimiento de plantillas y expresiones regulares) del ayudante y de la ruta; el `~/servidor/<x>` sólo cuenta dentro de un `import`/`from`. Prueba roja primero (11 de 16 rojas con la lógica vieja); el comentario del escéptico ya no esconde al huérfano. Sobre el árbol real: 251 comandos que escriben, 0 huérfanos, ningún comando «sólo por guion» con ruta (igual que antes: `vaciarOrden` sigue conectado porque `carrito-de-mostrador.ts` lo importa y lo usa). Mutantes: `|| true` en el uso, comentarios en la ruta, `import type` → rojos.

### H7 · permisos del flujo de CI

`.github/workflows/verificar.yml` declara `permissions: contents: read` en la raíz. Prueba nueva `scripts/lib/permisos-del-flujo.test.ts` (parsea con `yaml`: sigue parseando, 9 o más jobs, raíz exacta, ningún job con permisos propios). Ningún paso usa el token (no hay `gh`, ni comentarios, ni `github-script`; las subidas de artefactos no lo usan). Rojo antes de añadir la línea.

## 3 · Evidencia final

| comando                                                                                                   | resultado                                                                                               |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run scripts packages/app/src/mantenimiento packages/app/src/sesion apps/web/src/sesion` | 29 archivos, 363 pruebas, todas verdes (antes de mi trabajo, el revisor midió 27 archivos y 327)        |
| integración de `packages/app/src/mantenimiento` y `presentacion` contra `par2_l10b`                       | 7 archivos, 71 pruebas verdes                                                                           |
| `pnpm verify:fuga` / `verify:matriz` / `verify:cobertura` / `verify:pruebas` / `verify:tsconfig`          | verdes (106 excepciones; 282 rutas de comando; cobertura completa; 845 unitarias en la puerta correcta) |
| `tsc --noEmit` en `packages/app`, `apps/web` y la raíz                                                    | sin errores                                                                                             |
| ESLint y Prettier de lo tocado                                                                            | sin errores                                                                                             |

## 4 · Lo que NO cerré

- La integración de los guiones de producción (no existe en esta rama; ver arriba).
- `pnpm verify` completo, `verify:acople` entero (necesita producción/servidor) y la integración total: no corrí lo ajeno a mi papel.
- E-8 (`quitar_bloqueo_de_operacion` sin plataforma) y E-6 (candado del simulador) no se tocaron por encargo.
- Los tres guiones con `'DP'`/`don-poncho` por omisión (E-4 del escéptico, H2 del revisor) siguen exceptuados: los arregla el otro ingeniero.

## 5 · También le aplica a Don Poncho

- H-032: `exigirPlataforma` de `donponcho/main` no mira `presentador` ni el espejo; si DP adopta modo presentación o dueño general, debe traer este cambio y sus cuatro pruebas.
- H-033: la puerta de fuga es del maestro. De `verify:acople` DP puede tomar `comandos-conectados.mjs` tal cual (una ruta o un ayudante que sólo nombra un comando en un comentario no lo conecta) y el `permissions: contents: read` del flujo de CI.

---

## 6 · Segunda vuelta (PAR-2.L10B.8 a .10)

Rama `par2/lote-10-arreglos`, base `par2_l10b` (recreada desde cero y migrada: 130 migraciones). La rama ya estaba al día con `paridad-2` (el `git merge paridad-2` fue un avance directo: no hay commit de unión). Atiende los hallazgos del escéptico (E1 a E11) y del revisor (R-1 a R-8) y las decisiones de la dirección.

### 6.1 · `verify:acople` (E1, E2, R-2, R-4) · commit PAR-2.L10B.8

| Hallazgo | Qué se hizo                                                                                                                                                                                                                      | Prueba (`scripts/lib/comandos-conectados.test.ts`)                                                                                                 |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1, R-4  | Las RUTAS pasan por `nombresImportadosYUsados` (import Y uso), igual que los ayudantes. `void x`, `typeof x` (sin llamarlo), `export { x }` y una variable local homónima no conectan; `import * as m` con `m.comando` usado sí. | 7 pruebas rojas antes (import sin usar, `void`, `typeof`, reexportación con `from`, reexportación de lo importado, variable local, import de tipo) |
| E2       | `DECLARACION_DE_COMANDO` es la MISMA expresión para `verify:acople` y para `generar-catalogo-comandos.mjs` (una sola fuente): ve `definirComandoPublico<`, `definirComando(` sin genérico y `definirComando <`.                  | 3 formas + una prueba que exige que el catálogo use la constante                                                                                   |
| R-2      | `IMPORTACION` lineal: la clase se come los espacios (ya no hay `\s+` pegado a una clase que también casa espacios).                                                                                                              | 5,000 espacios, `import {` + 5,000 espacios y 5,000 `import ` seguidos, cada uno en menos de 1 s. Antes: la prueba no terminaba (agotó los 100 s)  |

Evidencia: `pnpm exec vitest run scripts/lib/comandos-conectados.test.ts` pasó de 7 rojas más una colgada (salida 124 a los 100 s) a `30 passed (30)` en 10 s. Sobre el árbol real, la lectura reporta los 6 comandos «sólo por guion» que `COMANDOS_SOLO_POR_GUION` ya declara y ningún huérfano más.

Mutantes (contra el archivo real, restaurado desde copia): rutas por identificador suelto, 7 rojas · sin `sinUsosFalsos`, 3 rojas · declaración sólo con `<`, 1 roja · sin namespace, 1 roja · `IMPORTACION` vieja, 1 roja. Inocuo (línea en blanco y renombrar `escapar`): 30 verdes.

### 6.2 · `verify:fuga` (E3, E4, E6, R-3, R-7, R-8) · commit PAR-2.L10B.9

- FUGA-01 se busca sobre el TEXTO COMPLETO (el nombre partido por un salto de línea o por varias líneas con sangría se detecta) y la normalización decodifica además `\u{…}`, `\xNN`, entidades HTML numéricas y con nombre (`&#111;`, `&#x6f;`, `&nbsp;`), `%XX`; entre las dos palabras valen también una barra y una etiqueta HTML (`<b>`, `<br/>`). Se busca también en la RUTA completa (`carpeta/archivo`).
- Los comentarios se QUITAN con un limpiador (el de `comandos-conectados` para JS/TS/CSS, que respeta cadenas; expresiones simples para md, json, svg, yml): un `/* */` al inicio de la línea ya no esconde el código que le sigue. FUGA-03 no distingue mayúsculas, ve un platillo como texto de un nodo JSX y dentro de una plantilla de varias líneas (sólo si la plantilla abre tras `=`, `(`, `,`, `:`, `[`, `?`, `+` o `>`: sin eso, dos comillas invertidas de una nota de Markdown o de un YAML se leían como una plantilla).
- Los HISTÓRICOS se declaran por RUTA EXACTA; sólo `docs/paridad-2/` y `scripts/paridad-2/` van por prefijo. `docs/paridad-2/` y `DECISIONES.md` siguen exentos de FUGA-01 y FUGA-02 (en `docs/paridad-2/` la prosa y los datos quedan exentos de todo, y el CÓDIGO sólo de 01 y 02); `scripts/paridad-2/` sólo de 01, 02 y 06. La prueba fija la lista completa: crecer exige tocarla.
- R-7: los mensajes dicen «coincidencia(s)».
- Estado de la lista de excepciones: de 100 entradas y suma 150 a 99 entradas y suma 149 (máximos de la prueba bajados a 99 y 149). La regla nueva encontró fugas REALES, que se ARREGLARON, no se exceptuaron: los ejemplos de estaciones del heredado (`EstacionesAyuda.jsx` y los dos de `EstacionesPreparacionSection.jsx`, que cambian «barbacoa» por «parrilla»; se fue su excepción) y, en `scripts/paridad-2/`, la clave `dp` de los puntos (ahora `cliente`) y las tres URL del repositorio del cliente (ahora «la URL del repositorio del cliente»).

LÍMITES DECLARADOS (también en el comentario del módulo): homóglifos (una «о» cirílica o griega por una «o»), base64 o cifrado, cadenas partidas en dos literales o armadas en ejecución, siglas letra a letra, archivos binarios y de más de 4 MiB. Tampoco hay regla para RFC, dirección o teléfono del cliente (E5): no se pudieron leer sus datos reales.

Evidencia: `pnpm exec vitest run scripts/lib/fuga-del-cliente.test.ts` pasó de 21 rojas de 60 a `60 passed (60)`. Antes de arreglar las fugas reales, `verify:fuga --listar` daba 105 pares archivo·regla contra 100 antes; ahora `✓ Sin fugas del cliente: 4152 archivos, 6 reglas, 99 excepciones`. Tiempo: el listado en frío tardó 1 m 22 s antes del cambio; la puerta completa tardó 6,6 s en caliente y 17,6 s en la corrida de cierre (la lentitud en frío es de disco, no del algoritmo).

Mutantes (restaurados desde copia): sin etiqueta en el separador, 2 rojas · sin barra, 2 · sin entidades numéricas, 2 · comentarios sin quitar, 2 · FUGA-03 sin mayúsculas, 1 · sin `%XX`, 1 · sin `\xNN`, 1 · conteo por líneas, 3 · un histórico por prefijo ancho, 2 · `sinCodigo` ignorado, 1. Inocuo (renombrar `ENTIDADES` y línea en blanco): 60 verdes.

### 6.3 · H-032 (E7, E8, E9, R-5, R-6) · commit PAR-2.L10B.10

- `marcar_plataforma` también se niega en un espejo (E9, R-6) y no escribe la marca.
- Una sola lectura de «es espejo» (R-5): `presentacion/espejo-de.ts` (una hoja, sin ciclos) exporta `espejoDe`, y la usan `presentacion/espejo.ts` (que la reexporta) y `mantenimiento/plataforma.ts`.
- Mensaje propio (E8) para una sesión delegada o un espejo: «El mantenimiento de plataforma no se hace desde una sesión delegada ni desde el espejo de la presentación.» Sin marca, sigue el genérico.
- La prueba (c) ya no lleva la aserción de relleno: comprueba que la marca sigue puesta tras los nueve comandos.
- Pruebas nuevas: (e) marcar en un espejo, (f) un espejo con clave vacía NO es espejo, (g) el empleo se busca en la organización que se pregunta.

Mutantes (restaurados desde copia; integración de `plataforma.integracion.test.ts`, 11 pruebas): quitar el `where` por organización del empleo, 1 roja (vivo en la primera vuelta) · espejo con clave vacía, 1 roja (vivo) · `marcar` sin negar espejo, 1 · `exigirPlataforma` sin negar espejo, 1 · mensaje genérico en sesión ajena, 1. Inocuo (línea en blanco): 11 verdes.

### 6.4 · H-046

`pnpm exec tsc --noEmit -p tsconfig.json` en la raíz: antes `error TS6053: File '…/scripts/lib/plan-del-menu.test.ts' not found` (el archivo lo quitó PAR-2.L8.1, a propósito). Se quitó la entrada de `files`. Al quitarla apareció un segundo error que ocultaba el primero (`TS7016` en `guiones-de-produccion.integracion.test.ts` por importar `guarda-de-negocio.mjs` sin tipos): se resolvió con la misma convención que ya usa `guarda-de-negocio.test.ts` (`// @ts-expect-error` sobre el import de un `.mjs` sin tipos). Ahora el `tsc` de la raíz sale en 0.

### 6.5 · Cierre

| Comando                                                                                      | Resultado                                                                                                                                         |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run scripts packages/app/src/mantenimiento packages/app/src/presentacion`  | 686 de 687 con una prueba de `unidades.test.ts` que agotó 5 s por carga de la máquina; aislada, `11 passed (11)` (la misma que ya vio el revisor) |
| integración de `packages/app/src/mantenimiento` y `presentacion` contra `par2_l10b` recreada | `74 passed (74)`                                                                                                                                  |
| `pnpm verify:fuga`                                                                           | `✓ Sin fugas del cliente: 4152 archivos, 6 reglas, 99 excepciones` (17,6 s)                                                                       |
| `pnpm verify:matriz`                                                                         | al día: 284 rutas de comando, 208 de aislamiento                                                                                                  |
| `pnpm verify:cobertura`                                                                      | `✓ Cobertura completa`                                                                                                                            |
| `pnpm verify:pruebas`                                                                        | `866 unitarias en la puerta correcta, 232 de integración cubiertas`                                                                               |
| `pnpm typecheck`                                                                             | 7 de 7 tareas, salida 0                                                                                                                           |
| `pnpm exec tsc --noEmit -p tsconfig.json` (raíz)                                             | salida 0                                                                                                                                          |

### 6.6 · Lo que NO cerré

- E5 (RFC, dirección, teléfono del cliente) y los homóglifos, base64 y cadenas armadas: límite declarado, no regla.
- E10 (`quitar_bloqueo_de_operacion` sin exigir plataforma ni sesión directa): sigue como estaba, por decisión de la primera vuelta; no tiene ruta HTTP.
- `resetearDemo` y otros comandos masivos fuera de `mantenimiento/`: no se revisaron.
- E11: sólo informativo (tiempo de `verify:fuga`).
- Un `@ts-expect-error` nuevo (la convención de los `.mjs` sin tipos) en lugar de escribir el `.d.mts` completo de `guarda-de-negocio.mjs`, que obligaría a retocar `guarda-de-negocio.test.ts`.
- FUGA-03 en JSX sólo ve el texto que sigue a una etiqueta cerrada con `>` sin `>` dentro de sus atributos (una flecha `=>` en un atributo lo despista).

### 6.7 · También le aplica a Don Poncho

- Si adopta `verify:acople`, que traiga `DECLARACION_DE_COMANDO` y la lectura de rutas por import y uso.
- Si adopta modo presentación o dueño general: `espejo-de.ts`, la negativa de `marcar_plataforma` en un espejo y las pruebas (e), (f) y (g).
- Las reglas de fuga son del maestro; DP puede ver en esta sección los formatos que ya no se burlan.

## 7. Tercera vuelta (PAR-2.L10B.12 a .16)

Entrada: `rev-l10br2-revisor.md` (R2-1 a R2-7), sobre `c0818469`.

### 7.1 · Qué se hizo, con su evidencia

| Punto | Qué                                                                                                                                                                                                                       | Prueba en rojo antes                                                       | Después                                                                                                          | Mutante                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| R2-1  | `scripts/lib/guarda-de-negocio.d.mts` con las 11 exportaciones; fuera los dos `@ts-expect-error` (el de `guiones-de-produccion.integracion.test.ts` y el de `guarda-de-negocio.test.ts`); fuera tres `as` que ya sobraban | no aplica (es de tipos): `tsc` es la prueba                                | `pnpm exec tsc --noEmit -p tsconfig.json` salida 0; `pnpm typecheck` salida 0; ESLint de los dos archivos limpio | `tsc` falla sin el `.d.mts` (la directiva ya no se tapa)                   |
| R2-2  | `IMPORTACION` acota la clase a `{0,2000}`                                                                                                                                                                                 | `22,000 líneas «import x»`: 9 975 ms contra tope 1 000                     | 380 a 460 ms (medido tres veces con `node`); tope de la prueba 3 000 ms por la carga de la máquina               | volver a `*?`: la prueba se pone roja (9.5 s)                              |
| R2-3  | `export type { x }` ya no conecta; un `const/let/var/function/class` local con el nombre importado tampoco                                                                                                                | 6 pruebas rojas (`expected [] to deeply equal ['tmpHuerfano']`)            | 42 de 42 verdes en `comandos-conectados.test.ts`                                                                 | sin `(?:type\s*)?`: 1 roja; sin `!hayLocal`: 5 rojas                       |
| R2-4  | medición de `verify:fuga` (abajo)                                                                                                                                                                                         |                                                                            |                                                                                                                  |                                                                            |
| R2-5  | límites de FUGA-03 declarados en el comentario del módulo y fijados con una prueba                                                                                                                                        |                                                                            | 61 de 61 verdes en `fuga-del-cliente.test.ts`                                                                    |                                                                            |
| R2-6  | `historial.ts`, `resetear.ts`, `dueno-general.ts` y `espejo.ts` usan `espejoDe` / `CLAVE_DEL_ESPEJO`; contrato `presentacion/espejo-de.test.ts` que falla si otro archivo de producción escribe la clave a mano           | contrato rojo: `expected [...] to deeply equal []` con los cuatro archivos | 155 de 155 en `presentacion`, `demostracion` y `mantenimiento`                                                   | añadir la clave literal a `resetear.ts`: roja (`demostracion/resetear.ts`) |

Los mutantes se restauraron desde una copia, sin git.

### 7.2 · R2-4: ¿la lentitud de `verify:fuga` es de la puerta o de la máquina?

Tres corridas seguidas de `pnpm verify:fuga` en el mismo árbol: 122 s, 10 s y 9 s. Fases, medidas con un guion aparte: `git ls-files` 207 ms, leer 4 153 archivos 860 ms, `analizar` 4.4 s (dos veces seguidas: 4 462 y 4 325 ms, sin lectura de disco de por medio). Conclusión: la puerta cuesta unos 10 s con la caché caliente; los 122 s de la primera corrida son disco frío y la máquina cargada por otros procesos, no una regresión algorítmica (en la revisión anterior ninguna entrada de 200 mil caracteres pasó de 212 ms). No se tocó la puerta por esto.

### 7.3 · LÍMITES DECLARADOS (cada uno con su prueba que lo fija)

- Lectura de comandos (`comandos-conectados.mjs`, comentario del módulo): nombre y `definirComando<` en líneas distintas; `m['cmd']`; `import()` dinámico (`m.cmd` y desestructurado); y un local con el mismo nombre en CUALQUIER parte del archivo (otro ámbito incluido) tapa lo importado. Todos caen del lado seguro: falso «huérfano», nunca falso «conectado».
- FUGA-03: texto JSX partido en varias líneas, nodo con `{expr}` antes del texto y plantilla multilínea tras `return` o tras una etiqueta de plantilla. Sí son falsos negativos (la puerta no los ve); quedan declarados, no cerrados.
- No fijado con prueba: el doble escape (`%2520`, `&amp;#111;`), que la revisión ya vio como no detectado.

### 7.4 · Cierre

| Comando                                                                                     | Resultado                                                                                                                                                             |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run scripts packages/app/src/mantenimiento packages/app/src/presentacion` | 33 de 34 archivos, 701 de 702; la roja era mi prueba de tiempo de R2-2 con tope 1 000 ms (1 179 ms bajo carga); subido a 3 000 y vuelta a correr el archivo: 42 de 42 |
| integración de `mantenimiento` y `presentacion` contra `par2_l10b` (recreada y migrada)     | 7 archivos, `74 passed (74)`                                                                                                                                          |
| `pnpm verify:fuga`                                                                          | `✓ Sin fugas del cliente: 4154 archivos, 6 reglas, 99 excepciones`                                                                                                    |
| `pnpm verify:matriz`                                                                        | `✓ Las rutas del aislamiento están al día: 208 rutas…`                                                                                                                |
| `pnpm typecheck` y `tsc` de la raíz                                                         | salida 0 las dos                                                                                                                                                      |
| ESLint y Prettier de lo tocado                                                              | limpios                                                                                                                                                               |

### 7.5 · Lo que NO cerré

- R2-7: sin acción (constancia de la revisión).
- Los mutantes M2 y M15 de H-032 que la revisión no ejecutó: no los repetí.
- `verify:acople` completo (necesita producción) y `verify:cobertura`/`verify:pruebas` tras esta vuelta: no corridos.
- Tras el último ajuste del tope de tiempo no se volvió a correr la suite completa de `scripts`, sólo el archivo tocado.

### 7.6 · También le aplica a Don Poncho

- Si adopta `verify:acople`: la clase acotada de `IMPORTACION`, `export type {` y el local homónimo, y los límites declarados de 7.3.
- Si adopta modo presentación o dueño general: `CLAVE_DEL_ESPEJO` en todas partes y el contrato `espejo-de.test.ts`; sus propias lecturas de la clave deben pasar por `espejoDe`.
