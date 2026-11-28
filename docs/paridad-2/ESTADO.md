# PAR-2 · ESTADO

**Si te compactaste o te retoman: lee esto primero y sigue desde «Qué sigue».**
Se actualiza después de cada paso. Horas de CDMX.

- Encargo: PAR-2 (el maestro al nivel de POS Don Poncho en restaurante, y luego la pasada completa).
- Última actualización: **27-11-2026, 22:45**.
- Fase en curso: **Fase 2** (la paridad por lotes). Lotes 0 y 2 hechos. Lote 5 y H-006 entregados
  en su rama y en revisión (`cola-fable`). Lote 1 todavía trabajando.
- Modo: **TRABAJO** desde las 00:52 del 28-11 (5 h: 0 %, la ventana nueva reinicia hacia las 05:50; 7 d: 43 %; 7 d Fable: 59 %).

## Dónde está cada cosa (laptop)

| Qué                                           | Dónde                                                                              | Nota                                                                                                                        |
| --------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Este archivo y la rama de integración         | `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\m` · rama `paridad-2` (en GitHub)         | worktree del director; aquí se integra todo                                                                                 |
| Lote 1 (agente, trabajando)                   | `.work\par2\l1` · rama local `par2/lote-1-nombres`                                 | bases `par2_l1*`                                                                                                            |
| Lote 5 (entregado)                            | `.work\par2\l5` · rama local `par2/lote-5-pantallas` (6 commits, hasta `2bb68da`)  | **cola-fable** (lleva el costo exacto, H-007)                                                                               |
| H-006 (entregado)                             | `.work\par2\h006` · rama local `par2/h006-descuentos` (5 commits, hasta `7a2a00c`) | base `par2_h006`; **cola-fable**                                                                                            |
| Lote 2 (dirección)                            | base `par2_l2` (el maestro desde cero en la 204)                                   | informe en `docs/paridad-2/lotes/LOTE-2.md`                                                                                 |
| Maestro en `main` sin cambios (línea base)    | `.work\par2\base`                                                                  | bases `par2_m`, `par2_m_integ`, `par2_m_204`                                                                                |
| Maestro, checkout de Miguel                   | `D:\MIS PROYECTOS\MORPHIQ POS\MorphiqPOS` · `main`                                 | no se trabaja aquí (7 worktrees viejos en `.claude/worktrees`)                                                              |
| Don Poncho, sólo lectura                      | `.work\par2\dp` (clon en `a6c2649`) y el remoto `donponcho` del maestro            | push deshabilitado en los dos; bases `par2_dp*`                                                                             |
| Ensayos (desechables)                         | `.work\par2\ensayo-a`, `ensayo-b` · ramas `ensayo/ruta-a`, `ensayo/ruta-b`         | se pueden borrar                                                                                                            |
| Entregables de los agentes                    | `.work\par2\resumenes\`                                                            | resúmenes, `funciones.json`, `renombres.json`, `politicas.json`, `f1-*.md`, `f0-linea-base.md`, y las revisiones `rev-*.md` |
| Herramientas de la dirección (fuera del repo) | `.work\par2\herramientas\`                                                         | `resolver.mjs` (choques por trozo), `estado-de-choques.mjs`                                                                 |
| Mediciones                                    | `D:\mpos-tmp\par2\`                                                                | `ensayos\`, `tc0..tc2\` (tipos por paquete), esquemas volcados                                                              |
| Postgres desechable                           | `127.0.0.1:55433` (clúster en `.work\pg\data`)                                     | arrancar: `pg_ctl -D ".work/pg/data" start` (sin tubería: se cuelga)                                                        |
| Monitor de uso                                | `C:\Users\mighu\.claude\morphiq-uso.json`                                          | se llena con `get_usage` (PAR2-D1)                                                                                          |

Entorno de cada shell Bash: `source "/d/MIS PROYECTOS/MORPHIQ POS/.work/env.sh"`.

**Regla de la casa para quien escribe comandos:** nunca texto con comillas invertidas dentro de un
comando de shell (el shell lo ejecuta). Los archivos se escriben con la herramienta de archivos y
los mensajes de commit van en un archivo (`git commit -F`).

## Decisiones de la dirección (las grandes van además en `DECISIONES.md`)

- **PAR2-D1 · El uso se lee con `get_usage`** (la app de escritorio no ejecuta el «status line»).
  La semanal de Fable por encima de 85 % también manda a modo DIRECTOR. Tres agentes Sonnet a la
  vez gastan cerca de un punto de la ventana por minuto: se cuenta antes de lanzar.
- **PAR2-D2 · Ruta A en bloque** (A-60, ADR 0002): fusión de tres vías con base `6ade1d9`, el
  maestro como tronco, rama `paridad-2`; a `main` entra un solo PR después de migrar.
- **PAR2-D3 · Skills.** La dirección carga sólo las que rigen su trabajo; cada agente, las de su papel.
- **PAR2-D4 · Los documentos de Don Poncho no se copian**; su código de QA (`qa/`) sí entra.
- **PAR2-D5 · Política → configuración, con el valor por omisión según el giro.** En el giro
  restaurante, el valor de Don Poncho; en los giros de mostrador y salón, el que ya tenían en el
  maestro. Nadie cambia de comportamiento sin pedirlo. (Se escribe en `DECISIONES.md` al unir la
  primera política: los descuentos, H-006.)
- **PAR2-D6 · La 188 de Don Poncho no entra** (A-61, `PAR-2.7`).
- **PAR2-D7 · Lo que Don Poncho borró y nadie importa, se borra**; lo que es de lo multigiro, se queda.

## Hecho

- **Fase 0.** Monitor de uso. Repos al día. Instalaciones en verde. `docs/paridad-2/` abierto.
- **Fase 1.** Mediciones, ADR 0002 y A-60, `MAPA.md` generado (con su §9: 90 funciones), `PLAN.md`,
  16 resúmenes de documentos, catálogo de funciones, 61 renombres de DP-2, 32 políticas (5 por
  volver configuración) y la lista de la fuga del cliente.
- **Línea base** (`resumenes\f0-linea-base.md`): maestro `main` 5,405 unitarias y 294 de integración
  en verde; 37 de 41 puertas. Don Poncho: 7,646 unitarias en verde; integración 1,264 de 1,265 (la
  roja es suya: DP-P1 en `PARA-DON-PONCHO.md`).
- **Fase 2 · lote 0.** `PAR-2.2` (`c21a7b6`): la importación mecánica, 1,938 archivos, 48 con marcas.
  `PAR-2.3`: el lockfile. `ORIGEN-PAR2.md` y `CHOQUES.md`.
- **Fase 2 · choques.** `PAR-2.4` (`25ff812`): 45 de 48 resueltos. `PAR-2.5` (`40ceead`): H-012
  arreglado con prueba y 4 mutantes.
- **Fase 2 · lote 2.** `PAR-2.7` (`e9339d0`): migraciones byte por byte, la 188 fuera (A-61), base
  desde cero en la 204 con el esquema de Don Poncho, convivencia comprobada. `lotes/LOTE-2.md`.
- **Entregado por agentes, sin unir** (ver «Cola para Fable»):
  - H-006: la política `descuento_siempre_pide_pin`, dos ramas en `descontarLaOrden`, el diálogo
    en dos modos, el interruptor en Configuración; cerró además que la nota de la ferretería no
    gastaba la firma. Dice: 29 mutantes del servidor y 13 de la pantalla, muertos.
  - Lote 5: la sección «Presentación» (H-010), los contratos adaptados (H-013), el costo exacto en
    cafetería y abarrotes (H-007), la fuga del cliente en `apps/web`.

## En curso (agentes)

- `lote-1-nombres` (flujo `wf_0eddafdd-7a4`, Sonnet): lleva 5 commits (`PAR-2.L1.1` a `L1.5`); le
  falta la tabla de la integración de todos los giros y su informe.
- Revisión (flujo `wf_521cf236-f92`, Sonnet, sólo lectura, de dos en dos): revisor y escéptico de
  H-006, y luego revisor y escéptico del lote 5. Escriben `resumenes\rev-h006-revisor.md`,
  `rev-h006-esceptico.md`, `rev-l5-revisor.md` y `rev-l5-esceptico.md`.
- Si se cortan: relanzar el flujo con su guion y su run id (carpeta de la sesión); los que ya
  escribieron su archivo no hace falta repetirlos.

## Novedades (lo más nuevo abajo; al retomar, léelas después de «Hecho»)

- **22:55 · El lote 1 entregó** (`par2/lote-1-nombres`, 6 commits hasta `9cefc98`, 110 archivos,
  árbol limpio; informe en `lotes/LOTE-1.md` de su rama). Sin unir: le falta su revisor.
  - Nombres de Don Poncho sin traducir: de 224 a 0 (`node scripts/paridad-2/nombres.mjs --verificar`).
    `negocio-de-prueba/` y `huella-ajena.mjs` ya no existen.
  - Tipos en cero en `packages/*`, `pruebas`, `qa/simulador`, `qa/qa-final` y la raíz.
  - **Integración completa contra una base desde cero en la 204: 217 archivos, 1,343 pruebas,
    1,342 verdes.** La roja es de reloj (ver abajo). La importación no rompió ninguna prueba de
    integración de los otros giros.
  - Unitarias de `packages`, `scripts` y `qa`: 8 rojas de 5,234. Cuatro son de la ferretería y son
    de la dirección: 2 por H-006 (las arregla `par2/h006-descuentos`) y 2 por DP-D115 (el almacén
    ya no puede registrar compras en efectivo: en la ferretería del maestro sí podía → otra política
    por giro, H-014). Cuatro son de contraste de la paleta de categorías en estilos del maestro
    (relieve, noche, taller: no llega a 3:1) → Diseño, H-015.
  - Arregló de paso que `configuracion.fijar_contrasena_presentacion` reescribía el documento de
    configuración sin candado.
  - **H-016 (para la dirección, dinero):** `costo-exacto.integracion` y `merma-en-negativo.integracion`
    fallan por turnos porque el Postgres local va unos 4.5 ms adelante de Node y la valuación
    (`packages/domain/src/inventario/valuacion.ts`, `diasSinMoverse`) no tolera un movimiento «en
    el futuro». En producción la app y la base tampoco comparten reloj. Propuesta: tolerar hasta
    1 s. Es la misma falla que Don Poncho trae en su árbol (DP-P1).
- **22:55 · El revisor de H-006: APROBAR CON CAMBIOS** (`resumenes\rev-h006-revisor.md`).
  - **A-1 (alto):** si un negocio de mostrador ENCIENDE «todo descuento pide PIN», ningún descuento
    se puede aplicar: la rama «siempre» ata la firma a la cuenta y el mostrador firma sin cuenta.
    Arreglo que decidirá la dirección: «pide PIN siempre» y «la firma va atada a la cuenta» son dos
    cosas distintas; lo segundo depende de si el flujo tiene cuenta previa (la cuenta del
    restaurante sí; la nota de ferretería y el cobro de tienda y cafetería no).
  - M-3: el valor por omisión sale de la plantilla (una cafetería con servicio de sala queda en
    «siempre»): se queda así, la plantilla es la forma de operar; se escribe en A-62.
  - M-4: la estética descuenta por su propio camino, que no pasa por `descontarLaOrden`: el
    interruptor no la gobierna. No se rompió nada; queda anotado para el lote 9.
  - M-1 y M-2: las pruebas de pantalla son contratos de texto (falta una de componente) y la matriz
    de permisos sin regenerar (lote 10).
- **Modo:** 84 % a las 22:52. Con dos revisores en vuelo no se lanza nada más hasta el reinicio.

- **23:05 · Las cuatro revisiones, entregadas** (`resumenes\rev-h006-revisor.md`,
  `rev-h006-esceptico.md`, `rev-l5-revisor.md`, `rev-l5-esceptico.md`). Las cuatro dicen APROBAR
  CON CAMBIOS; ninguna trae críticos. Lo alto quedó en `HALLAZGOS.md` como H-017 a H-021.
  - **H-006, escéptico:** 40 de 42 ataques repelidos (firmas malas, reúso, firma cruzada, política
    por negocio, montos raros). Los dos que rompieron son huecos VIEJOS del maestro: H-017 (la
    cajera de ferretería salta el tope por cotización → nota) y H-018 (cambiar la cantidad después
    de descontar). Dos mutantes suyos sobreviven (H-022).
  - **Lote 5, revisor:** la sección «Presentación» la ve sólo el administrador, igual que antes, y
    el servidor es la barrera (pide el PIN del dueño general en cada petición). El costo exacto no
    cambia ningún importe con costos de centavos enteros. Ninguna prueba se debilitó (3,461 →
    3,537; 5 rojas, las que declara el autor). Pide H-023.
  - **Lote 5, escéptico:** el commit del costo no cambia importes ni unidad (rejilla contra la
    fórmula de `0dabd47`: 0 diferencias). Quedan lecturas sin adaptar que redondean por línea:
    H-020 (Entradas de abarrotes) y H-021 (receta de cafetería y material de estética).
- **Lo que hay que hacer al volver a modo TRABAJO, en este orden:**
  1. Rama `par2/h006-descuentos`: arreglar H-019 (separar «pide PIN siempre» de «firma atada a la
     cuenta»), H-017 y H-018 (prueba primero), y las dos pruebas que faltan de H-022 (carrera de la
     firma y volver a aplicar). Lo hace o lo revisa línea por línea la dirección. Luego A-62.
  2. Rama `par2/lote-5-pantallas`: H-020, H-021, las dos pruebas de H-022 que le tocan y los tres
     primeros puntos de H-023. Agente de pantallas; la dirección revisa lo del costo.
  3. Rama `par2/lote-1-nombres`: un revisor (no lo ha tenido) y unir.
  4. Orden de unión a `paridad-2`: lote 1 → lote 5 → H-006 (H-006 toca `Configuracion.jsx`,
     `secciones.ts` y `puente/configuracion.ts`, que también tocaron los otros dos: habrá choques
     chicos; se resuelven al unir).

- **23:20 · F0.4 hecha:** las cuatro skills que faltaban quedaron instaladas en el usuario
  (`C:\Users\mighu\.claude\skills\`): `systematic-debugging`, `verification-before-completion` y
  `test-driven-development` (obra/superpowers `22f0b46`) y `webapp-testing` (anthropics/skills
  `e4bb5d9`). Un agente Haiku las leyó completas, con sus guiones, antes de copiarlas: sin texto
  sospechoso. Informe: `resumenes\f0-skills.md`. Con esto la Fase 0 queda completa.
- **Aviso programado:** una tarea en segundo plano despierta a la dirección a las 00:52, cuando la
  ventana de 5 horas ya se reinició.

- **28-11 00:52 · La ventana se reinició (5 h en 0 %): modo TRABAJO otra vez.** Lo primero, la cola.
- **28-11 00:55 · Lanzado el flujo `par2-cola-arreglos`** (`wf_701a989f-a9a`, tres agentes Sonnet):
  - `h006-arreglos`, en `par2/h006-descuentos`: H-019 con el diseño de la dirección (la política
    dice dos cosas: `siemprePidePin`, configurable, y `firmaAtadaALaCuenta`, que no es
    configurable y vale sólo en la plantilla restaurante), las dos pruebas que faltan de H-022
    (carrera de la firma y volver a aplicar) y el texto desfasado del cobro. **No** toca H-017 ni
    H-018: van en un lote aparte, después de unir H-006.
  - `l5-arreglos`, en `par2/lote-5-pantallas`: H-020, H-021, lo suyo de H-022 y H-023 (a, b, c).
  - `l1-revisor`, sólo lectura: escribe `resumenes\rev-l1-revisor.md`.
- **Al terminar:** la dirección lee línea por línea el núcleo de H-006
  (`venta/politica-de-descuento.ts`, `venta/descuento-de-mostrador.ts`, `autorizacion-de-un-uso.ts`,
  `ferreteria/nota-de-mostrador.ts`) y el commit del costo del lote 5, y une a `paridad-2` en el
  orden lote 1 → lote 5 → H-006. Luego A-62 en `DECISIONES.md` y el lote de H-017 y H-018.

## Qué sigue (en orden)

1. **Al reiniciarse la ventana (00:50) o al bajar de 65 %: modo TRABAJO, y lo primero es la cola.**
   Leer las cuatro revisiones; revisar yo el diff de `par2/h006-descuentos` (servidor: línea por
   línea) y el commit `PAR-2.L5.2` del costo exacto; pedir los arreglos que salgan; unir a
   `paridad-2` con fusión sin avance rápido; escribir A-62 (PAR2-D5) en `DECISIONES.md`.
2. Unir el lote 1 cuando entregue (revisor antes). Su tabla de integración decide el lote 4.
3. Con los lugares libres y la ventana fresca, lanzar (máximo 3 a la vez):
   - **Lote 10 · puertas:** quedan con marcas `.github/workflows/verificar.yml`,
     `scripts/verificar-acople.mjs` y `scripts/aspecto-permitido.json`; regenerar
     `matriz-de-permisos.json` y `aislamiento.json` (H-006 agregó una ruta); la cuenta de
     `verificar-lecturas.mjs`; la puerta nueva contra la fuga del cliente; el trabajo de CI
     `modelo: caja`, que apunta a un demo que no existe; H-009 (`es_plataforma` en presentación).
   - **Fase 3 · apps** (`morphiq-pos-apps`, repo PÚBLICO: cero secretos): `clientes/morphiq.json`,
     `canal-morphiq`, descargas por cliente, pruebas con el puente simulado. La firma del `.apk` y
     publicar los releases `morphiq-vX.Y.Z` los hace la dirección.
   - **Lote 8 · guiones de producción con `--org`:** 12 guiones aceptan sólo «Don Poncho o un
     restaurante de prueba» y traen `don-poncho` por omisión; **borran datos**: sin `--org`
     explícito se niegan. También `scripts/lib/plan-del-menu` y `leer-el-menu`: genéricos o fuera.
   - **Lote 4 · integración de todos los giros**; **lote 9 · las otras políticas** (PO-01, PO-25,
     PO-23, PO-32, y los 18 comandos con `PAQUETES_RESTAURANTE` que sirven a otros giros);
     **lote 7 · e2e**; **lote 6 · impresión, tacto y modo compatible en cada giro**.
4. F0.4 pendiente: instalar en el usuario las skills que faltan (`systematic-debugging`,
   `verification-before-completion`, `test-driven-development`, `webapp-testing`), leyendo antes su
   `SKILL.md` completo.
5. Fases 4 (producción: `lotes/LOTE-2.md` dice cómo migrar) y 5 (la pasada completa).

## Cola para Fable (`cola-fable`)

| Rama                                | Qué                                                                           | Estado                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `par2/h006-descuentos` (`7a2a00c`)  | H-006: la política de descuentos y el diálogo en dos modos. Dinero y permisos | entregado; revisor y escéptico corriendo; falta la revisión de la dirección         |
| `par2/lote-5-pantallas` (`2bb68da`) | Lote 5; lleva el costo exacto (H-007, dinero) en `PAR-2.L5.2`                 | entregado; revisor y escéptico en cola; falta la revisión de la dirección del costo |

## Cambios de modo

| Cuándo      | De → a                              | Fase | Por qué                                                                 |
| ----------- | ----------------------------------- | ---- | ----------------------------------------------------------------------- |
| 27-11 20:10 | — → TRABAJO                         | 0    | 5 h en 6 %                                                              |
| 27-11 22:38 | TRABAJO → DIRECTOR                  | 2    | 5 h en 77 % (tres agentes a la vez la subieron 19 puntos en 20 minutos) |
| 27-11 23:05 | DIRECTOR → DIRECTOR + cierre seguro | 2    | 5 h en 88 %: sin agentes que cambien código hasta el reinicio           |
| 28-11 00:52 | DIRECTOR → TRABAJO                  | 2    | la ventana se reinició (0 %)                                            |

## Para Miguel (no detiene nada)

- La barra de estado no corre en la app de escritorio; el encargo no depende de eso.
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí, sin tocar.
- H-008: ¿la sesión de la presentación debe seguir la política de mando (30 minutos sin uso) o
  conservar sus 8 horas? Hoy conserva las 8 horas, como antes.
- La firma del `.apk` de Morphiq necesita el keystore de `_PRIVADO\apps`: lo usa la dirección al
  compilar, sin imprimirlo.
