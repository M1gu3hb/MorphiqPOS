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
