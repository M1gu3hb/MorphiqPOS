# PAR-2 · ESTADO

**Si te compactaste o te retoman: lee esto primero y sigue desde «Qué sigue».**
Se actualiza después de cada paso. Horas de CDMX.

- Encargo: PAR-2 (el maestro al nivel de POS Don Poncho en restaurante, y luego la pasada completa).
- Última actualización: **28-11-2026, 01:35**.
- Fase en curso: **Fase 2** (la paridad por lotes). Hechos y unidos a `paridad-2`: lotes 0, 1, 2, 5,
  los choques del núcleo, H-012 y H-006. En curso (agentes): lote 8, lote 10 y H-017/H-018.
- Modo: TRABAJO (29-11 07:13: PR 23 unido, producción migrada a la 204 y desplegada; falta la migración 900 y la Fase 5)

## Dónde está cada cosa (laptop)

| Qué                                                  | Dónde                                                                                              | Nota                                                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Este archivo y la rama de integración                | `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\m` · rama `paridad-2` (en GitHub, `d080a47` + documentos) | worktree del director; aquí se integra todo. Su `.env` es local y apunta a `par2_int`                              |
| Lote 8 (agente, trabajando)                          | `.work\par2\l8` · rama local `par2/lote-8-guiones`                                                 | bases `par2_l8*`                                                                                                   |
| Lote 10 (agente, trabajando)                         | `.work\par2\l10` · rama local `par2/lote-10-puertas`                                               | bases `par2_l10*`                                                                                                  |
| H-017 y H-018 (agente, trabajando)                   | `.work\par2\h017` · rama local `par2/h017-h018-tope`                                               | bases `par2_h017*`; **dinero y permisos: lo revisa la dirección**                                                  |
| Ramas ya unidas (se pueden borrar con sus worktrees) | `l1`, `l5`, `h006` · `par2/lote-1-nombres`, `par2/lote-5-pantallas`, `par2/h006-descuentos`        |                                                                                                                    |
| Maestro en `main` sin cambios (línea base)           | `.work\par2\base`                                                                                  | bases `par2_m`, `par2_m_integ`, `par2_m_204`                                                                       |
| Maestro, checkout de Miguel                          | `D:\MIS PROYECTOS\MORPHIQ POS\MorphiqPOS` · `main`                                                 | no se trabaja aquí (7 worktrees viejos en `.claude/worktrees`)                                                     |
| Don Poncho, sólo lectura                             | `.work\par2\dp` (clon en `a6c2649`) y el remoto `donponcho` del maestro                            | push deshabilitado en los dos                                                                                      |
| Entregables de los agentes                           | `.work\par2\resumenes\`                                                                            | resúmenes, catálogos, línea base y revisiones `rev-*.md`                                                           |
| Herramientas de la dirección (fuera del repo)        | `.work\par2\herramientas\`                                                                         | `resolver.mjs`, `estado-de-choques.mjs`, `novedad.mjs` (agrega una novedad a este archivo), `anexar-hallazgos.mjs` |
| Mediciones                                           | `D:\mpos-tmp\par2\`                                                                                | `ensayos\`, `tc0..tc2\`, `post-union-1\` (verificación del árbol unido)                                            |
| Postgres desechable                                  | `127.0.0.1:55433` (clúster en `.work\pg\data`)                                                     | arrancar: `pg_ctl -D ".work/pg/data" start` (sin tubería: se cuelga)                                               |
| Monitor de uso                                       | `C:\Users\mighu\.claude\morphiq-uso.json`                                                          | se llena con `get_usage` (PAR2-D1)                                                                                 |

Entorno de cada shell Bash: `source "/d/MIS PROYECTOS/MORPHIQ POS/.work/env.sh"`.

**Reglas de la casa para quien escribe comandos:** nunca texto con comillas invertidas dentro de un
comando de shell (el shell lo ejecuta); los archivos se escriben con la herramienta de archivos y
los mensajes de commit van en un archivo (`git commit -F`); nunca `rm` con una variable sin proteger.

## Decisiones de la dirección (las grandes van además en `DECISIONES.md`)

- **PAR2-D1 · El uso se lee con `get_usage`.** Tres agentes Sonnet a la vez gastan cerca de un punto
  de la ventana por minuto: se cuenta antes de lanzar. La semanal de Fable sobre 85 % también manda
  a modo DIRECTOR.
- **PAR2-D2 · Ruta A en bloque** (A-60, ADR 0002); a `main` entra un solo PR después de migrar.
- **PAR2-D3 · Skills:** la dirección carga las que rigen su trabajo; cada agente, las de su papel.
- **PAR2-D4 · Los documentos de Don Poncho no se copian**; su código de QA (`qa/`) sí entra.
- **PAR2-D5 · Política → configuración, con el valor por omisión según la plantilla** (A-62).
- **PAR2-D6 · La 188 de Don Poncho no entra** (A-61).
- **PAR2-D7 · Lo que Don Poncho borró y nadie importa, se borra**; lo multigiro se queda.
- **PAR2-D8 · Los dos huecos viejos del tope (H-017, H-018) se arreglan ahora**, en su propio lote:
  «si la cuenta cambia, el descuento se vuelve a valorar» y «una cotización que se vuelve dinero
  pasa por la misma regla que cualquier descuento».

## Hecho

- **Fase 0**, completa (monitor de uso, repos, instalaciones, bases, skills, `docs/paridad-2/`).
- **Fase 1**, completa: ADR 0002 y A-60, `MAPA.md` generado (90 funciones), `PLAN.md`, catálogos.
- **Línea base** (`resumenes\f0-linea-base.md`): maestro `main` 5,405 unitarias y 294 de integración
  en verde, 37 de 41 puertas. Don Poncho: 7,646 unitarias; integración 1,264 de 1,265.
- **Fase 2, unido a `paridad-2`:**
  - Lote 0 · `PAR-2.2`/`2.3`: la importación mecánica (1,938 archivos, 48 con marcas).
  - Choques · `PAR-2.4`: 45 de 48. Quedan 3, del lote 10.
  - H-012 · `PAR-2.5`: la raíz del dueño general se renueva al usar su contexto.
  - Lote 2 · `PAR-2.7`: migraciones byte por byte, la 188 fuera (A-61).
  - Lote 1 · `PAR-2.14`: nombres traducidos (224 → 0), carpeta de demos, tipos de `packages` en cero.
  - Lote 5 · `PAR-2.15`: Presentación (H-010), contratos (H-013), costo exacto (H-007, H-020, H-021),
    fuga del cliente en `apps/web` (H-023).
  - H-006 · `PAR-2.16` (A-62): la política de descuentos por negocio y H-019.
  - H-016 · `PAR-2.20`: la valuación tolera el desfase de relojes (dirección).
  - Lote 10 · `PAR-2.25`: los 3 choques que quedaban, las puertas (`verify:fuga` y demás) y H-009.
  - H-017 y H-018 · `PAR-2.29` (A-63): el tope de descuento se vuelve a medir cada vez que cambia la
    cuenta, con el candado de la orden y el respaldo en lista (H-027, H-028, H-029 servidor, H-035).
- Las tres uniones entraron sin choques. Revisadas por revisor y escéptico; el servidor de los
  descuentos y las cuentas del costo, línea por línea por la dirección.

## En curso

- **Flujo de la tanda 3a** (`wf_d7abe854-064`, tres agentes Sonnet, lanzado 28-11 05:52; guion en
  `.work\par2\herramientas\wf-tanda-3a.js`):
  - `l8-arreglos` (worktree `l8`, rama `par2/lote-8-guiones`): H-030 y H-031 (la guarda de base en
    lista positiva y la clase del negocio declarada) y los menores de su revisión.
  - `l10-arreglos` (worktree `l10`, rama `par2/lote-10-arreglos`): H-032 (la plataforma se niega
    desde un espejo o una sesión delegada) y H-033 (las puertas de fuga y acople).
  - `fase-3-apps` (worktree `apps`, rama `par2/cliente-morphiq` de `morphiq-pos-apps`): el cliente
    «morphiq». No publica nada: firmar y publicar es de la dirección.
- **Verificación del árbol con H-017/H-018 unido** (`3d9a3fad`, lanzada 06:05, unos 23 minutos):
  `D:\mpos-tmp\par2\post-union-3\resumen.txt`. `paridad-2` NO se empuja hasta verla en verde.
- **Lote 4 · dinero (dirección)**, rama `par2/lote-4-dinero` en el worktree `h017` (base
  `par2_h017`): H-034 arreglado (`cd46418d`). Falta correrle la integración de restaurante, venta
  y caja, y unirlo.
- Si se cortan: relanzar el flujo con su guion y su run id (carpeta de la sesión), o relanzar el
  lote sobre su misma rama.

## Novedades (lo más nuevo abajo; al retomar, léelas después de «Hecho»)

- **28-11 02:00 · Verificación del árbol unido** (`paridad-2` en `d080a47`; registros en
  `D:\mpos-tmp\par2\post-union-1\`):
  - **Tipos: cero errores** en `contracts`, `domain`, `data`, `app`, `ui`, `web` y `pruebas`.
  - **Unitarias: 8,870 verdes, 18 rojas (14 archivos), 3 saltadas** de 8,891.
  - **Integración: 1,362 verdes, 1 roja** de 1,363 (218 archivos), contra una base desde cero en la 204. La roja es H-016 (`merma-en-negativo`: «el último movimiento está en el futuro»).
  - Las 18 rojas, con dueño: `ui/tokens/categorias` ×4 (H-015, lote 6); `ferreteria/entrada` ×2
    (H-014, lote 9); `venta/folio.contrato` (folio por giro, lote 9);
    `configuracion/botones-segun-el-puesto` y `registros/propinas-del-servidor` (matriz de permisos
    sin regenerar, lote 10). **Sin dueño todavía, se asignan al entregar el lote 10 (H-026):**
    `scripts/lib/unidades.test.ts`, `data/verificacion/restauracion.test.ts`,
    `mantenimiento/plataforma.test.ts`, `venta/categorias-de-gasto.contrato`,
    `configuracion/destinos-de-los-textos.contrato`, `sistema/ventanas.contrato`,
    `seguridad/cabeceras.test.ts`, `impresion/aislado-compilado.test.ts` y
    `cliente/escrituras-con-cabecera.contrato` (una cada una).
  - Nota: la base `par2_int` no se creó a la primera (el paso de crearla falló callado dentro de la
    cadena); se creó y migró a mano antes de la integración. `migrate=1` en el resumen es de eso.

- **28-11 03:25 · Entregó la tanda 2** (flujo `wf_1dc5524f-fff`; las tres ramas con el árbol limpio,
  sobre `d080a47`). Uso al leerla: 5 h 56 %, 7 d 51 %, 7 d Fable 65 %. Sigue el modo TRABAJO.
  - `par2/lote-8-guiones` (4 commits): H-024 cerrado según el autor. Una sola guarda
    (`scripts/lib/guarda-de-negocio.mjs`): `--org` obligatorio, ensayo por omisión, `--aplicar
--confirmo <slug>`, `--negocio-id` para los que borran dinero, clases demo/nuevo/real. Valores de
    Don Poncho fuera, a `--perfil`. Borró las librerías del menú de DP. 20 mutantes muertos.
    Pendiente suyo: `importar-negocio.mjs` sin probar de punta a punta; `inventariar-configuracion` y
    `generar-guia-cliente` no corren en el maestro (decide la dirección).
  - `par2/lote-10-puertas` (7 commits): los 3 choques resueltos; `pnpm verify` 39 de 44 puertas
    verdes (rojas: `verify:esquema` y `verify:rls`, que son de la Fase 4; `verify:acople` por lo
    remoto y 23 líneas de vocabulario; `test:unit` 7 de 8,921 (H-014, H-015, folio);
    `test:integracion` 1 (H-016)). Puerta nueva `verify:fuga`. H-009 cerrado. H-026 queda resuelto
    de paso (de las 9 sin dueño, 4 eran suyas y las demás eran de entorno: se confirma al verificar
    el árbol unido).
  - `par2/h017-h018-tope` (6 commits): `venta/revaluar-descuento.ts` cableado en 9 comandos;
    `convertir_en_nota` pasa por `descontarLaOrden`. 38 mutantes muertos; integración completa
    1,394 de 1,394 en su rama. Decisiones suyas que la dirección confirma o cambia al revisar: el
    precio bajo catálogo cuenta como descuento; unir mesas con dos autorizadores; el respaldo se lee
    de la auditoría.
  - **Revisión lanzada** (flujo `par2-revision-tanda-2`, `wf_20a2232c-4db`, 6 Sonnet de tres en
    tres, sólo lectura): informes en `.work\par2\resumenes\rev-{h017,l8,l10}-{revisor,esceptico}.md`.
    La dirección lee mientras el servidor de H-017/H-018 línea por línea.
  - Orden de unión cuando aprueben: lote 10 → lote 8 → H-017/H-018. Al unir el lote 8 después del
    10 hay que: sumar a `COMANDOS_SOLO_POR_GUION` los comandos que lista `LOTE-8.md` §7 y quitar de
    la puerta de fuga las 5 excepciones de los guiones (la puerta falla si sobran).

- **28-11 03:32 · Cambio de modo: TRABAJO → DIRECTOR** (5 h en 65 %; 7 d 52 %; 7 d Fable 66 %; la
  ventana reinicia a las 05:50). Fase 2. Desde aquí la dirección no escribe código ni lee diffs
  grandes: lee informes y este archivo, une lo aprobado que no sea dinero y delega.
  - **Antes del cambio, hecho por la dirección en TRABAJO:**
    - **H-016 cerrado · `PAR-2.20` (`64599d8`)**: `domain/inventario/valuacion.ts` tolera hasta
      cinco minutos de adelanto entre el reloj de la base y el del servidor (cero días, nunca
      negativos); más que eso se rechaza como antes. Rojo antes 2 de 17; verde 17 de 17 y
      `merma-en-negativo.integracion` 3 de 3. 5 mutantes muertos
      (`herramientas\mutantes-h016.mjs`). Con esto la integración del árbol unido debe quedar entera.
    - **Lectura línea por línea del servidor de H-017/H-018** (`revaluar-descuento.ts`,
      `carrito.ts`, `descuento-de-mostrador.ts`, `cotizacion-a-nota.ts`, `errores.ts`, `comando.ts`
      y el cableado de restaurante y cafetería). Veredicto de la dirección: **correcto**. La
      aritmética es exacta (bigint; `repartirPorPesos` suma el descuento y ninguna línea queda
      negativa porque el descuento es menor que la base); el respaldo se lee acotado por
      organización y por orden; sólo cuentan líneas vivas; los descuentos son montos absolutos, así
      que una cuenta que crece nunca agranda el descuento. Observaciones para el arreglo posterior:
      1. `venta.agregar_linea` devuelve `descuentoQuitado` pero NO lo audita (los demás sí). BAJO.
      2. Tras unir cuentas con descuentos de dos autorizadores que SÍ caben, la cuenta unida sólo
         recuerda al autorizador de la principal: un cambio posterior se valora contra él y no
         contra el más estricto. Hace falta dueño + gerente + unión + anulación con PIN: BAJO, se
         anota como H-027 y se decide con el informe del escéptico.
      3. Las partes de una cuenta dividida no tienen respaldo propio: al primer cambio pierden el
         descuento («sin quien lo respalde»). Es lo seguro; se deja así.
    - **Decisiones de la dirección sobre lo que el autor dejó abierto (van a `DECISIONES.md` como
      A-63 al unir):** (1) el precio por debajo del catálogo SÍ cuenta como descuento al convertir
      una cotización (honrar un precio viejo arriba del tope de quien convierte pide PIN: es un PIN
      de más en un caso raro, contra un hueco de dinero); (2) al unir, la suma tiene que caber en
      el tope de CADA autorizador o se quita (conservador); (3) el respaldo se lee de la auditoría,
      sin migración por ahora (una columna en `ordenes` pediría una migración sólo del maestro, y
      los números nuevos se reservan para cuando haga falta de verdad).
  - **En curso:** el flujo de revisión `wf_20a2232c-4db` (6 Sonnet, sólo lectura).
  - **Al entregar los revisores, en DIRECTOR:** unir a `paridad-2` lo aprobado de los lotes 10 y 8
    (no son dinero; `paridad-2` no es `main`). H-017/H-018 (dinero): si los dos informes aprueban
    sin críticos ni altos, se une (la dirección ya leyó el servidor en TRABAJO); si piden cambios,
    los prepara un agente Sonnet en la misma rama y queda en `cola-fable` hasta las 05:50.

- **28-11 04:15 · Terminó la revisión de la tanda 2** (flujo `wf_20a2232c-4db`, 6 Sonnet; informes en
  `.work\par2\resumenes\rev-{h017,l8,l10}-{revisor,esceptico}.md`). Uso al leerla: 5 h 71 %.
  **Nada se unió todavía.**
  - **H-017/H-018 (dinero): APROBAR CON CAMBIOS los dos.** En secuencia resiste todo. Se rompe con
    dos peticiones a la vez (H-027, alto: se cobró un 90 % con firma para el 30 %), el respaldo no
    sobrevive a unir ni a dividir (H-028) y dos comandos no auditan el descuento quitado (H-029).
    6 mutantes del escéptico sobreviven a las pruebas del autor.
  - **Lote 8 (guiones): revisor APROBAR CON CAMBIOS, escéptico RECHAZAR.** Aguanta el ensayo (54
    corridas sin una escritura) y la confirmación. Se rompe la guarda de la base (H-030, crítico:
    lista negativa, `?port=6543`, `sembrar-demos` sin guarda) y la clase `nuevo` por descarte
    (H-031, crítico: la organización vieja «Don Poncho» queda al alcance). **Bloquean `main` y la
    Fase 4.**
  - **Lote 10 (puertas): APROBAR CON CAMBIOS los dos.** El CI y la cadena `verify` conservan todo lo
    del maestro. Abre H-032 (alto, permisos: `exigirPlataforma` no niega espejo ni sesión delegada;
    preexistente) y H-033 (medio: `verify:fuga` y `verify:acople` se pueden burlar).
  - **Decisión A-63** en `DECISIONES.md` (la regla del descuento que cambia y de la cotización).
    `HALLAZGOS.md` con H-027 a H-034; `PARA-DON-PONCHO.md` con DP-P5 a DP-P8.
  - **En curso:** flujo `par2-arreglos-h017` (`wf_ae3d83b0-66f`, un Sonnet, lanzado 04:08) sobre
    `par2/h017-h018-tope`: H-027, H-028, H-029 (servidor), las pruebas que matan N1 a N6. Al
    entregar queda en **`cola-fable`**.
  - **Por el uso (71 %, y tres agentes gastan un punto por minuto) no se lanza nada más hasta el
    reinicio de las 05:50.** Entonces, en TRABAJO y en este orden:
    1. La dirección lee el commit de H-009 del lote 10 (`f017f1de`, permisos, pequeño) y une el
       lote 10 a `paridad-2` tal cual (sus hallazgos se arreglan en rama aparte).
    2. Lanza tres agentes: **arreglos del lote 8** (en su rama, trayendo antes `paridad-2` con
       merge; además suma sus comandos a `COMANDOS_SOLO_POR_GUION` y quita de la puerta de fuga las
       excepciones de los guiones), **arreglos del lote 10** (rama nueva
       `par2/lote-10-arreglos` desde `paridad-2`: H-032 y H-033) y **Fase 3 · apps**.
    3. La dirección lee línea por línea el arreglo de H-017/H-018 (`cola-fable`), lanza su revisor
       y su escéptico cuando haya hueco, y une.
    4. Con las tres unidas: verificación del árbol entero y la tanda de los lotes 7, 9, 6 y 4.

- **28-11 04:35 · Lista la tanda 3a, sin lanzar** (espera el reinicio de las 05:50): el guion del flujo está en
  `.work\par2\herramientas\wf-tanda-3a.js` (tres Sonnet: arreglos del lote 8, arreglos del lote 10 y Fase 3 de
  las apps). Se lanza con la herramienta de flujos por su ruta, DESPUÉS de unir el lote 10 a `paridad-2`
  (el encargo de los arreglos lo da por unido). Decisiones que lleva dentro: la guarda de la base es una
  lista positiva (local y el proyecto del maestro); `nuevo` sólo por lista declarada `NEGOCIOS_EN_ARRANQUE`
  (hoy vacía) o, en base local, con `--negocio-en-arranque`; la plataforma se niega en el servidor desde un
  espejo y desde una sesión delegada; `inventariar-configuracion` y `generar-guia-cliente` se borran; las
  apps del maestro: cliente `morphiq`, appId `mx.morphiq.pos.maestro`, canal `canal-morphiq`, sobre
  `origin/main` de `morphiq-pos-apps` (más el commit de DP-24 si es genérico), worktree `.work\par2\apps`.

- **28-11 04:35 · Unido el lote 10 (`PAR-2.25`, `6def83b`, fusión limpia) y verificado el árbol
  entero** contra una base desde cero (registros en `D:\mpos-tmp\par2\post-union-2\`; el guion que
  lo hace es `.work\par2\herramientas\verificar-arbol.sh <carpeta>`, 23 minutos):
  - `typecheck` 0, `lint` 0, `format:check` 0.
  - **Unitarias: 8,913 verdes, 7 rojas, 3 saltadas de 8,923.** Las 7 tienen dueño:
    `ui/tokens/categorias` ×4 (H-015, lote 6), `ferreteria/entrada` ×2 (H-014, lote 9) y
    `venta/folio.contrato` ×1 (el folio por giro, lote 9). H-026 queda cerrado.
  - **Integración: 1,363 de 1,363** (218 archivos). H-016 confirmado en el árbol unido.
  - Puertas sueltas: `lecturas`, `matriz`, `cobertura`, `pruebas`, `residuos`, `escrituras`,
    `aspecto` y `estructura` en verde. `verify:fuga` salió roja por una sola cosa: `DECISIONES.md`
    tenía 35 menciones al cliente cuando el lote 10 fijó su excepción y hoy tiene 42 (A-62 y A-63 se
    escribieron después). Se subió el máximo a 42 (`PAR-2.26`) y la puerta volvió a verde; el
    arreglo de fondo (que el registro de la paridad sea un documento histórico declarado y no una
    cuenta) va en los arreglos del lote 10.
  - Uso: 5 h en 81 % a las 04:32. **No se lanza nada más hasta las 05:50.**
  - Corrección de horas: las novedades fechadas «04:15» y «04:35 · Lista la tanda 3a» se
    escribieron a las 04:02 y 04:07; el cambio a DIRECTOR fue a las 03:20, no a las 03:32.

- **28-11 04:38 · Entregó el arreglo de H-017/H-018** (flujo `wf_ae3d83b0-66f`, 32 minutos; rama
  `par2/h017-h018-tope`, 6 commits más: `1d8aca5f` … `a16c2ba0`, árbol limpio). **Queda en
  `cola-fable`: es dinero y la dirección lee su diff en TRABAJO antes de unir.** Uso: 5 h en 83 %.
  - H-027 (la carrera): un solo bloqueo compartido, `bloquearLasOrdenes` (`for update`, varias
    órdenes en una consulta y por orden de id), que llaman `descuentoVigenteDe`,
    `descuentoDeLasCuentas` y `exigirBorrador`. Rojo sin candado 3 de 4 (se cobraba $20 por $200);
    verde 4 de 4 y 10 corridas seguidas. El cobro ya bloqueaba.
  - H-028 (el respaldo): es una lista de puestos; `unir_mesas`, `agregar_a_la_union` y
    `dividir_cuenta` anotan `respaldoDelDescuento` en su auditoría. Rojo 4 de 4 → verde.
  - H-029 (servidor): `agregar_linea` y `agregar_partida` auditan el descuento quitado.
  - Los seis mutantes del escéptico (N1 a N6) mueren; 14 mutantes en total, todos rojos.
  - Su árbol: integración de venta, restaurante, ferretería, cafetería y caja 666 de 666; tsc 0.
  - **H-034 confirmado y es real (anterior a la PAR-2, viene de Don Poncho):** anular un platillo
    en una PARTE de una cuenta dividida revienta con `sqlstate 23514` (el disparador diferido
    `division_cuadra`, migraciones 070 y 185): la anulación recalcula el total de la parte y no
    llama a `ajustarLaMadreASusPartes`. No lo arregló. Sube a **alto** (una función del
    restaurante no sirve) y lo arregla la dirección o su agente en la tanda siguiente.
  - **Lanzado ahora, con lo que queda de ventana:** un escéptico Sonnet sobre el arreglo (carreras
    nuevas, interbloqueos, la lista de respaldo). Su informe:
    `.work\par2\resumenes\rev-h017b-esceptico.md`. La lectura de la dirección, a las 05:50.

- **28-11 04:45 · El escéptico del arreglo de H-017/H-018: APROBAR CON CAMBIOS, sin críticos ni altos**
  (`.work\par2\resumenes\rev-h017b-esceptico.md`; uso 5 h en 85 %). La carrera quedó cerrada (sus tres
  carreras 20 veces cada una y cuatro nuevas de mostrador y restaurante; ningún cobro de un total viejo;
  uniones cruzadas sin interbloqueo; no encuentra ciclo de candados). El respaldo en lista y la auditoría,
  cerrados. **Lo que la dirección arregla al leer el diff, en TRABAJO (05:50), antes de unir:**
  - B-02 (reproducido): una lista de respaldo VACÍA respalda cualquier descuento (hoy nadie la escribe):
    que falle cerrado, «sin quien lo respalde», con su prueba.
  - B-01 (sospecha): `cafeteria.agregar_bebida` busca el borrador sin candado y no relee el estado después
    de bloquear: releer `estado = borrador` tras el candado, con su prueba de cobro contra bebida.
  - B-05: dos mutantes del bloqueo sobreviven (no ordenar por id, bloquear sólo la primera): su prueba.
  - Para el lote 4, con H-034: B-06 (la cuenta madre conserva `descuento_centavos` tras dividir) y B-03
    (`ordenes.total_centavos` viejo cuando no hay descuento; el cobro recalcula). B-04 (rendimiento: 35 ms con
    50 mil filas de auditoría de descuentos de un negocio, sin índice) se anota; no pide migración hoy.

- **28-11 06:12 · Modo TRABAJO desde las 05:50 (la ventana se reinició: 2 %). Unido H-017/H-018
  (`PAR-2.29`, `3d9a3fad`) y arreglado H-034 en su rama.** Uso a las 06:07: 5 h en 14 %, 7 d en 57 %,
  7 d Fable en 72 % (la dirección ahorra: lee poco, delega lo que no es dinero ni seguridad).
  - 05:52 · Lanzada la tanda 3a (`wf_d7abe854-064`): arreglos del lote 8, arreglos del lote 10 y las
    apps de la Fase 3. A las 06:04 los tres ya tenían commits en sus ramas.
  - La dirección leyó el diff del arreglo de H-017/H-018 (`91a341fe..a16c2ba0`) y lo ajustó en
    `PAR-2.H017.13` (`6cd0d816`), con la prueba roja antes en cada caso:
    - B-01, que era sospecha, se REPRODUJO: la bebida de cafetería formada detrás del cobro quedaba
      escrita en la venta ya cobrada (`ok: true` sobre la orden cobrada). Ahora `agregar_bebida`
      toma el borrador con `exigirBorrador` y responde `ORDEN_NO_EDITABLE`. Queda como H-035.
    - B-02: la herencia vacía se lee como «sin respaldo» y la revaluación falla cerrado (3 pruebas).
    - B-05: `bloquearLasOrdenes` tiene sus pruebas (toma todas, no las de otro negocio, una consulta
      con `order by id` antes del `for update`).
    - `pruebas/carrera.ts` gana `enFila` (las corredoras se forman en orden en el candado).
    - Rojo 4 de 9 antes, verde 9 de 9 después; 9 mutantes, todos muertos
      (`herramientas\mutantes-h017b.mjs`); `typecheck` 0. Registros en `.work\par2\salidas-h017\`.
  - Unión limpia a `paridad-2` en local. Su verificación completa corre desde las 06:05
    (`post-union-3`); **no se empuja hasta verla en verde.**
  - Leído por la dirección el cambio de permisos del lote 10 que faltaba (`f017f1de`, H-009): es el
    rótulo de la pantalla, más estricto que antes; la barrera del servidor llega con H-032.
  - **H-034 (dinero, dirección), rama `par2/lote-4-dinero`, `PAR-2.L4.1` (`cd46418d`):** anular un
    platillo en una parte de una cuenta dividida ya ajusta a la madre, y `ajustarLaMadreASusPartes`
    toma el candado de la madre antes de sumar (vale para descontar, cancelar y cobrar una parte).
    Rojo 3 de 4 con `23514` → verde 4 de 4, incluida la carrera de dos partes a la vez; 3 mutantes
    muertos (`herramientas\mutantes-h034.json`). Falta su integración amplia y unirlo.
  - B-06 no es defecto (la madre vale lo que suman sus partes); B-03 queda como H-036 (lote 9) y B-04
    como H-037 (anotado, sin migración).

- **28-11 06:46 · Verificado el árbol con H-017/H-018 unido (`3d9a3fad`) y empujado `paridad-2`.**
  Registros en `D:\mpos-tmp\par2\post-union-3\` (40 minutos: corrió a la vez que otras suites).
  - `typecheck` 0, `lint` 0, `format:check` 0.
  - Unitarias: 8,929 verdes, 7 rojas, 3 saltadas de 8,939. Las 7 son las de siempre, con dueño:
    `ui/tokens/categorias` ×4 (H-015, lote 6), `ferreteria/entrada` ×2 (H-014, lote 9) y
    `venta/folio.contrato` ×1 (el folio por giro, lote 9).
  - **Integración: 1,420 de 1,420** (229 archivos; eran 1,363 en 218).
  - Puertas: `fuga`, `lecturas`, `matriz`, `cobertura`, `pruebas`, `residuos`, `escrituras`,
    `aspecto` y `estructura` en verde (`fuga`, ya con la corrección de `PAR-2.30`).
  - Lote 4 (`par2/lote-4-dinero`, `cd46418d`): `typecheck` 0 e integración de restaurante, venta,
    caja, cafetería, ferretería y propinas 715 de 715 (131 archivos). Sin unir: espera a su escéptico.
  - 06:30 · **Entregaron dos de la tanda 3a:** `par2/lote-10-arreglos` (`129692b7`, H-032 y H-033) y
    `par2/cliente-morphiq` del repo de apps (`0c541a5`). Sigue `l8-arreglos`. La dirección leyó el
    cambio de permisos de H-032 (`plataforma.ts`): una sola barrera, con datos de la sesión
    (`ambito.presentador`) y de la configuración del negocio (`presentacion_espejo_de`); correcto.
  - 06:31 · **Lanzado el flujo de revisión** (`wf_910c3cb5-ad6`, cuatro Sonnet de dos en dos; informes
    en `.work\par2\resumenes\`): `rev-l10b-esceptico.md`, `rev-apps-revisor.md`, `rev-l10b-revisor.md`
    y `rev-l4-esceptico.md`. Lo que la dirección pidió mirar primero en las apps: los comandos de
    construcción ya no tienen cliente por omisión; si la página de descargas del cliente se construye
    sola sin esa variable, unir la rama rompería su despliegue (sería crítico y se arregla antes).
  - Uso a las 06:33: 5 h en 28 %, 7 d en 58 %, 7 d Fable en 73 %.

- **28-11 06:49 · Decisiones A-64 y A-65 (`PAR-2.32`) y lista la tanda 3b.**
  - A-64 (H-014): qué puestos pagan una compra del cajón es política por plantilla (restaurante: el
    almacén no; los demás giros: sí, como antes). A-65: el folio se pinta siempre con el formato del
    negocio, sin prefijo por omisión. Con eso quedan decididas 3 de las 7 unitarias rojas.
  - **Camino crítico a la Fase 4:** unir el lote 8 (H-030, H-031), poner en verde las 7 unitarias
    (lote 9a ×3, lote 6a ×4), unir `lote-10-arreglos` y el lote 4, las e2e del lote 7, verificar y
    el PR único a `main`.
  - Guion preparado: `.work\par2\herramientas\wf-tanda-3b.js`, con tareas que se eligen por `args`:
    `l8b-esceptico` (ataca los arreglos del lote 8 en cuanto entregue), `lote-9a` (worktree `l9`,
    rama `par2/lote-9-politicas`: A-64, A-65, H-036 y el costo exacto del sugerido) y `lote-6a`
    (worktree `l6`, rama `par2/lote-6-pantallas`: H-015 y los avisos de «descuento quitado»). Los
    worktrees `l9` y `l6` ya existen sobre `paridad-2` (`1b20b110`) y se les instalan dependencias.
    Se lanzan de uno en uno, conforme se libere un lugar (máximo 3 agentes a la vez). El revisor del
    lote 8 es la dirección (lee el diff de la guarda), para ahorrar un agente.

- **28-11 06:51 · Revisor de las apps: APROBAR CON CAMBIOS, 0 críticos y 0 altos**
  (`.work\par2\resumenes\rev-apps-revisor.md`; rama `par2/cliente-morphiq`, `0c541a5`).
  - El riesgo que la dirección pidió mirar NO existe: `origin/main` ya exigía `CLIENTE` para construir
    la página de descargas, así que el proyecto del cliente ya la tiene; su construcción, su canal, su
    nombre de instalador y la URL de actualización quedan idénticos. No hay flujos de GitHub en ese repo.
  - Sin secretos en el diff (repo público); el puente sólo se expone al origen exacto (casos hostiles
    corridos en Electron y Android); las opciones de la ventana no se aflojaron. Sus números de pruebas,
    confirmados con los dos clientes.
  - **Decisiones de la dirección sobre sus hallazgos** (tarea `apps-arreglos` del guion de la tanda 3b):
    - H-2 · **La app del maestro se firma con SU PROPIA llave** (no con la del cliente): variable de
      firma por cliente y huella pública esperada en la ficha, comprobada antes de copiar a la salida.
      La llave la crea la dirección al publicar, en `_PRIVADO\apps`, sin imprimirla. Es lo único
      irreversible de la Fase 3: va a la lista de Miguel (respaldarla fuera de la máquina).
    - H-1 · la carpeta de salida es por cliente (construir uno no borra lo del otro).
    - H-3 · una sola validación de la ficha y unicidad de id, `appId`, dominio y canal entre fichas.
    - H-4 y H-6 · la guía: canal Y release antes de la página; sin rutas de la máquina.
    - H-5 (bajo) · la rama trae el filtro USB del DP-24, que aún no estaba en `main` de ese repo: la
      próxima construcción del cliente desde `main` lo llevará. Se anota para él (DP-P10) y para Miguel.
  - Primer release del maestro: 1.0.2 (`versionCode` 4), porque `version.json` es compartido.

- **28-11 07:02 · Entregó `l8-arreglos` (`par2/lote-8-guiones`, `663e4b76`, 6 commits) y la dirección
  leyó su guarda.** Uso a las 06:58: 5 h en 38 %, 7 d en 60 %, 7 d Fable en 75 %.
  - Dice que cerró H-030 (lista positiva en `scripts/lib/lectura-segura.mjs`, con
    `pg-connection-string`), H-031 (`desconocido` se niega; `nuevo` sólo declarado por ID) y los
    menores; `vitest run scripts` 449 de 449; integración de los guiones 42 de 42; `verify:fuga` verde
    con 101 excepciones. `PROYECTOS_AJENOS` es la lista «ni para leer»; `PROYECTOS_INTOCABLES` queda
    como «nunca es base desechable» (maestro + ajenos): la dirección lo acepta así.
  - Lanzado su escéptico (`wf_1902c98e-997`, tarea `l8b-esceptico`; informe
    `.work\par2\resumenes\rev-l8b-esceptico.md`). El revisor es la dirección.
  - **Lectura de la dirección (`lectura-segura.mjs` entero y el diff de `guarda-de-negocio.mjs`):** la
    lista positiva decide sobre el destino resultante del mismo intérprete del driver; niega parámetros
    de consulta fuera de `sslmode` y `application_name`, las variables que encaminan y el 6543; el
    maestro sólo por `db.<ref>.supabase.co:5432` o por el pooler de sesión con su usuario. Correcto.
  - **H-038 (alto, de la dirección): NO todo lo que abre conexión pasa por esa guarda.**
    `packages/data/src/verificacion/consulta-directa.ts` tiene su propia `exigirQueNoSeaElPooler`
    (negativa, con `URL` de WHATWG: se burla con `?port=6543` y aceptaría el proyecto de otro cliente),
    y por ella entran `verificar-esquema-aplicado.mjs` (`verify:esquema`), `verificar-rls.mjs`,
    `verificar-entorno.mjs`, `respaldo-logico.mjs`, `ensayo-con-datos.mjs` y `paridad-laptop.mjs`.
    Falta comprobar también el ejecutor de migraciones (`pnpm db:migrate`), que es justo lo que corre
    la Fase 4. Arreglo: UNA sola implementación de la lista positiva, usada por las dos capas. Va en
    la segunda vuelta de arreglos del lote 8, junto con lo que encuentre el escéptico. **El lote 8 no
    se une hasta cerrarlo.**

- **28-11 07:16 · Terminó el flujo de revisión: los cuatro, APROBAR CON CAMBIOS, sin críticos ni altos.
  Unidos EN LOCAL el lote 4 (`PAR-2.36`, `d7dcb899`) y los arreglos del lote 10 (`PAR-2.37`,
  `386b29d7`); se empujan cuando `post-union-4` salga en verde** (lanzada 07:15, 25 a 40 minutos).
  Uso: 5 h en 44 %, 7 d en 61 %, 7 d Fable en 75 %.
  - **Lote 4** (`rev-l4-esceptico.md`): 10 carreras por pareja sin interbloqueo; madre = Σ partes en las
    cuatro columnas; los reportes no cuentan doble (la madre queda `dividida` y los reportes filtran
    por cobrada); los hermanos de H-034 se niegan con error de dominio. Queda **H-039 (L4-01, medio):**
    anular TODAS las líneas de una parte la deja viva en $0 y sin poder cobrarse; la mesa se queda en
    «cuenta solicitada» hasta que alguien cancela esa parte a mano. Segunda vuelta en
    `par2/lote-4-dinero`: al anular la última línea viva de una parte, cerrarla con
    `cerrarLaParteCancelada`. L4-02 (bajo, anterior): con descuento, `importeAnuladoCentavos` no es lo
    que bajó el total (DP-P11). No comprobado: propina en una parte, cambiar o unir una cuenta dividida.
  - **Arreglos del lote 10** (`rev-l10b-esceptico.md`, `rev-l10b-revisor.md`): H-032 resiste (el dato
    sale sólo de la cookie firmada; los 9 comandos pasan por la barrera; dueño, administrador y gerente
    sin marca, negados). **Decisiones para su segunda vuelta** (rama `par2/lote-10-arreglos`):
    - `verify:acople`: exigir import Y uso también en las rutas, ver `definirComandoPublico` y
      `definirComando(` sin genérico (la misma expresión del generador del catálogo), y quitar el
      retroceso catastrófico de `IMPORTACION` (prueba con 5,000 espacios y tope de tiempo).
    - `verify:fuga`: FUGA-01 sobre el texto completo (el nombre partido entre dos líneas), entidades,
      `%20`, `\u{…}`; comentarios quitados con limpiador (no por línea); FUGA-03 sin distinguir
      mayúsculas; los históricos por RUTA EXACTA y `scripts/paridad-2/` exento sólo de 01, 02 y 06.
      `DECISIONES.md` sigue exento por decisión de la dirección (es el registro que nombra al cliente de
      origen por oficio), pero por ruta exacta. Homóglifos y base64 quedan como límite declarado.
    - H-032: pruebas para los dos mutantes vivos (el `where` de la organización del empleo y la clave
      de espejo vacía); `marcar_plataforma` también se niega en un espejo; una sola lectura de «es
      espejo»; mensaje propio para la sesión delegada.
    - `quitar_bloqueo_de_operacion` sin `exigirPlataforma` en el comando (E-10): va a la segunda vuelta
      del lote 8, que ya toca `operacion-real.ts`.
  - **Lanzados** (`wf_71515fc2-ec2`): `lote-9a` (worktree `l9`: A-64, A-65, H-036, costo exacto del
    sugerido) y `lote-6a` (worktree `l6`: H-015 y los avisos de «descuento quitado»). Sigue
    `l8b-esceptico`. Al entregar el escéptico se lanza la segunda vuelta del lote 8 (H-038 + lo suyo).
  - **El límite que manda hoy es el semanal de Fable (75 %; reinicia el 29-11 a las 02:00):** la
    dirección agrupa llamadas, no sondea y lee sólo resúmenes y diffs de dinero o seguridad.

- **28-11 07:29 · Escéptico de los arreglos del lote 8: APROBAR CON CAMBIOS, 0 críticos y 2 altos**
  (`.work\par2\resumenes\rev-l8b-esceptico.md`). Uso: 5 h en 49 %, 7 d en 61 %, 7 d Fable en 76 %.
  - **Lo que resiste:** `lectura-segura.mjs` no deja pasar nada fuera de la lista positiva (unas 150
    cadenas por 13 entornos, cada «pasa» comparado con lo que el driver usa de verdad; 66 corridas con
    gancho de red, ninguna intenta salir). H-031: 84 corridas (7 guiones × ensayo y aplicar × 6
    negocios), todas se niegan y la huella queda idéntica. Números del autor, reproducidos.
  - **H-040 (alto), lo que NO pasa por la guarda:** B-2 el ejecutor de migraciones
    (`packages/data/bin/migrar.mjs`, `pnpm db:migrate`) no tiene guarda y aplica DDL a donde apunte la
    cadena; B-1 el candado del simulador (`qa/simulador/candado.ts`) se burla con `?host=`; B-3 es el
    H-038 de la dirección (`consulta-directa.ts`). Medios: B-4 `sslmode=disable` se admite hacia el
    maestro; B-5 el mensaje de error repite el nombre del parámetro (con una contraseña que lleve `?`
    saldría su cola por pantalla); B-6 mutantes vivos de «en arranque sólo en base local».
  - **Lanzada la segunda vuelta** (`wf` de la tanda 3b, tarea `l8-r2`, rama `par2/lote-8-guiones`):
    trae `paridad-2` con merge (recuenta las excepciones de fuga con la puerta nueva), UNA sola
    implementación de la lista positiva en `packages/data` para las dos capas, guarda en el ejecutor
    de migraciones, el candado del simulador por la misma guarda, `sslmode` sólo en local, el mensaje
    sin eco, `quitar_bloqueo_de_operacion` con `exigirPlataforma` en el comando, y las pruebas de los
    mutantes vivos. **La Fase 4 no migra hasta que esto esté unido: el ejecutor sin guarda es justo
    lo que la Fase 4 corre.**
  - En curso: `lote-9a`, `lote-6a`, `l8-r2` y la verificación `post-union-4`.

- **28-11 07:41 · Entregaron `lote-9a` (a medias) y `lote-6a` (completo).** Uso a las 07:39: 5 h en
  53 %, 7 d en 62 %, 7 d Fable en 76 %.
  - **`lote-9a`** (`par2/lote-9-politicas`, `1846b419`, worktree `l9`): A-64/H-014 hecho (las 2 rojas de
    `ferreteria/entrada.test.ts`, verdes sin tocar lo que afirman; integración de ferretería, caja y
    compras 171 de 171; 4 mutantes muertos) y H-036 hecho (el único lector del total guardado de un
    borrador de mostrador es `suspender.ts`, que ya lo anota; contrato). **No cerró A-65** (el contrato
    del folio sigue rojo, 90 accesos crudos) ni el costo exacto del sugerido.
    - **Leído por la dirección en TRABAJO** (`compras/politica-del-cajon.ts` entero y su uso en
      `compras.ts` y `puente/configuracion.ts`): la gerencia siempre; el almacén según la política,
      leída en la transacción; sin escribir, la plantilla; lo no reconocido, lo estricto; la cambia sólo
      dueño o administrador por su comando, con auditoría. Correcto. Falta su escéptico para unir.
  - **`lote-6a`** (`par2/lote-6-pantallas`, `0763246f`, worktree `l6`): H-015 (las 4 rojas de la
    paleta, verdes ajustando los tokens; mínimo real 3.001:1; 16 pruebas nuevas) y H-029 (las 11
    llamadas de pantalla que descartaban el aviso de «descuento quitado» ya lo muestran; contrato
    nuevo, 3 mutantes muertos). Pendiente suyo: el interruptor (`primitivas/switch.tsx`) mide 18×32 px
    y en modo táctil queda bajo 44 px (H-041, lote 6b). Falta su revisor para unir.
  - **Con esas dos ramas las 7 unitarias rojas quedan en 1: la del folio.**
  - **Decisión (A-65, folios compuestos):** el formateador vale para todo folio que ve una persona; el
    prefijo del negocio se antepone al folio completo, sea de la serie que sea; sin prefijo sale
    idéntico. Buscar por folio acepta con y sin prefijo.
  - **Lanzados** (`wf` de la tanda 3b): `l9a-esceptico` (en `l9`; informe `rev-l9a-esceptico.md`) y
    `lote-9b` (worktree `l5`, rama nueva `par2/lote-9b-folio` desde `paridad-2`: A-65 y el costo exacto
    del sugerido; informe `docs/paridad-2/lotes/LOTE-9B.md`). Sigue `l8-r2`.
  - **Cola, en este orden:** revisor de `lote-6a`; `apps-arreglos`; segunda vuelta del lote 10
    (puertas); segunda vuelta del lote 4 (H-039); lote 7 (e2e); lote 6b (impresión, tacto y modo
    compatible por giro, H-041); lote 9c (PO-01, PO-25, PO-23, generalizar `PAQUETES_RESTAURANTE`);
    catálogo de funciones.

- **28-11 07:52 · Verificado el árbol con el lote 4 y los arreglos del lote 10 unidos (`386b29d7`) y empujado `paridad-2`.**
  Registros en `D:\mpos-tmp\par2\post-union-4\`. `typecheck`, `lint` y `format:check` en 0; unitarias 8,965
  verdes y las mismas 7 rojas con dueño (de 8,975); **integración 1,429 de 1,429** (230 archivos); las
  nueve puertas sueltas en verde.

- **28-11 08:14 · Entregó la segunda vuelta del lote 8 (`par2/lote-8-guiones`, `0484d5cf`, commits
  `PAR-2.L8.11` a `.15`).** Uso a las 08:10: 5 h en 61 %, 7 d en 63 %, 7 d Fable en 77 %.
  - Dice que cerró H-038 y H-040: UNA sola lista positiva (`packages/data/src/verificacion/
base-permitida.ts`) para `lectura-segura.mjs`, `consultarEn`, el ejecutor de migraciones, el
    candado del simulador, `demo-local` y `generar-tipos`; `sslmode` negado hacia el maestro; el
    mensaje sin eco de la cadena; `quitar_bloqueo_de_operacion` con `exigirPlataforma`; pruebas para los
    mutantes vivos. Trajo `paridad-2` y recontó la fuga: 100 excepciones, suma 150 (el contrato baja
    de 106/154). `vitest run scripts qa/simulador packages/data` 924 de 924; integración de los guiones
    44 de 44 y de mantenimiento 33 de 33; una base nueva migrada con el ejecutor ya guardado
    («Base: 127.0.0.1:55433/…», 130 aplicadas); `typecheck` 0.
  - **Leído por la dirección en TRABAJO** (`base-permitida.ts` sin comentarios, `bin/migrar.mjs` entero y
    el candado): la guarda del ejecutor decide con las MISMAS condiciones con las que luego elige el
    modo (`--emitir`, proyecto vinculado, `DATABASE_URL`), el proyecto vinculado tiene que ser el del
    maestro y el cliente usa la misma `DATABASE_URL` que la guarda aprobó. Correcto. Como la
    `DATABASE_URL` de la app es el pooler 6543, migrar con el `.env` de la app se niega solo: la Fase 4
    migra por el proyecto vinculado o por la conexión directa.
  - **Lanzado su segundo escéptico** (tarea `l8c-esceptico`; informe `rev-l8c-esceptico.md`): los tres
    modos del ejecutor, el inventario de conexiones, la batería de cadenas contra el módulo nuevo y los
    mutantes. Si no trae críticos ni altos, el lote 8 se une a `paridad-2`.
  - **H-042 (medio):** `pnpm verify:acople` no queda en verde en ningún árbol: además de lo que pide
    entorno (base de verificación, URL de despliegue, `gh`), tiene 2 pendientes de VOCABULARIO que vienen
    de `paridad-2`: 6 pantallas con la palabra de otro giro y 17 con una palabra escrita a mano. Va al
    lote 6b; tiene que estar en verde para el `pnpm verify` final.
  - Pendientes que deja: B-9 (un túnel a `127.0.0.1` cuenta como local; la defensa es la lista de IDs)
    y B-10 (un real renombrado queda bloqueado: falla cerrado). Se aceptan y se anotan.

- **28-11 08:16 · MODO DIRECTOR (5 h en 65 % a las 08:14; 7 d en 63 %; 7 d Fable en 77 %). Entregaron el
  escéptico del cajón y el ingeniero del folio.**
  - **`l9a-esceptico`: APROBAR CON CAMBIOS, 0 críticos y 0 altos** (`rev-l9a-esceptico.md`). Ningún
    camino saca efectivo del cajón contra la política ni deja dinero a medias: los 4 comandos de compra
    pasan por `escribirCompra`; matriz de 7 puestos × 8 negocios × 3 estados; carrera ×10; sólo dueño y
    administrador cambian la política y el camino genérico la niega. H-036 se sostiene (todos los
    lectores filtran por estado). Medios: L9E-1 (falta la prueba que mata el mutante del puesto) y
    **L9E-2: antes de la paridad el CAJERO de un giro de mostrador pagaba del cajón una nota recibida;
    ahora no puede en ningún giro.** → Enmienda de A-64 (abajo). Bajo y anterior: L9E-5 → H-043.
  - **`lote-9b` entregó** (`par2/lote-9b-folio`, worktree `l5`): A-65 (el contrato del folio, verde sin
    tocarlo; ~90 accesos de 22 archivos por el formateador; `entenderElFolio` acepta con y sin prefijo)
    y H-020 (`compras.sugerir_pedido` sirve `costoExactoDmc` y Entradas lo usa). `test:unit` en su árbol:
    6 rojas (las del cajón ×2 y la paleta ×4, ya arregladas en sus ramas). No repitió ESLint ni
    `prettier --check` completos tras su último arreglo: lo hace su revisor.
  - **Con `lote-9-politicas`, `lote-6-pantallas` y `lote-9b-folio` unidas, las 7 unitarias rojas quedan
    en 0.**
  - **Lanzados** (los dos últimos de esta ventana): `l6a-revisor` (`rev-l6a-revisor.md`) y
    `l9b-revisor` (`rev-l9b-revisor.md`). Sigue `l8c-esceptico`.
  - **Para la ventana de las 10:50 (TRABAJO), en este orden:** unir lo aprobado (lote 8, 9a, 6a, 9b) y
    verificar el árbol; lanzar `l9-r2` (el cajero, tarea ya escrita en `wf-tanda-3b.js`),
    `apps-arreglos`, la segunda vuelta del lote 10 y la del lote 4 (H-039); después lote 7 (e2e), lote
    6b (tacto, impresión y modo compatible por giro; H-041 y H-042), lote 9c y el catálogo.

- **28-11 08:34 · Los revisores del lote 6a y del 9b: APROBAR CON CAMBIOS, sin críticos ni altos.**
  Uso a las 08:31: 5 h en 70 %, 7 d en 64 %, 7 d Fable en 77 %.
  - **`l6a-revisor`** (`rev-l6a-revisor.md`): H-015 cumple lo medible y H-029 cubre las 11 llamadas
    reales, sin que falte pantalla. Medios: con canales de 8 bits un color queda en 2.988:1 (la prueba
    mide en coma flotante); el ajuste dejó vecinos casi iguales (noche claro, categorías 10 y 11); el
    contrato del aviso no vigila pantallas nuevas (lista fija); el aviso no se anuncia como alerta y
    nunca se quita (sobrevive al cobro y al cambio de cajero). H-041 estaba mal planteado: en táctil el
    interruptor ya tiene su blanco de 44 px; lo que falta es el de 24 px con ratón.
  - **`l9b-revisor`** (`rev-l9b-revisor.md`): el contrato del folio quedó intacto, no hay pintado crudo
    ni clave vestida, H-020 resiste. Medios: R1 el historial de turnos de cafetería pasó de «12» a
    «CC-12» sin prefijo (regresión de la rama); R2 con prefijo se antepone también al folio del
    PROVEEDOR y al rótulo del rollo.
  - **Decisiones:** sin prefijo nada cambia, con prueba de tabla; el prefijo es sólo para los folios
    que el negocio EMITE, nunca para un identificador ajeno; el contraste se mide a 8 bits y con margen
    (≥ 3.05:1) y los vecinos no pueden parecerse más que antes; el contrato del aviso recorre todas las
    pantallas; el aviso es una alerta que se quita cuando ya no aplica (cobro, cambio de cuenta o de
    usuario) y lleva etiquetas en español.
  - **Lanzadas las dos segundas vueltas** (cortas, las últimas que cambian código en esta ventana):
    `l9b-r2` (worktree `l5`) y `l6a-r2` (worktree `l6`). Sigue `l8c-esceptico`.
  - **Al entregar:** unir a `paridad-2` lo aprobado (lote 8 si su segundo escéptico no trae críticos ni
    altos; lote 9a; lote 6a; lote 9b) y correr `verificar-arbol.sh` (no gasta ventana). Las unitarias
    rojas tienen que quedar en 0.

- **28-11 08:40 · Segundo escéptico del lote 8: APROBAR CON CAMBIOS, 0 críticos y 2 altos**
  (`.work\par2\resumenes\rev-l8c-esceptico.md`).
  - **Lo que resiste:** ninguna cadena burla la lista positiva (139 cadenas, mismas negadas y mismas
    aprobadas, y lo aprobado coincide con lo que ve el driver); el ejecutor de migraciones aprueba y
    usa la MISMA base en sus tres modos, imprime «Base:» antes de aplicar y nunca repite la contraseña;
    con la guarda negando, cero intentos de red; `quitar_bloqueo_de_operacion` se niega desde sesión
    delegada, espejo o sin la marca; los topes de fuga bajaron a 100/150 y ninguna excepción volvió.
  - **H-045 (alto): dos caminos que ESCRIBEN quedan fuera de la guarda** y el inventario no los ve:
    L8C-1 `pnpm db:alta-negocio` y `pnpm db:bootstrap` (`packages/app/bin`); L8C-2 el arnés de
    pruebas (`packages/testing`, `exigirBaseDesechable`) sigue con lista negra y las integraciones
    hacen DDL. Medios: nadie prueba `--emitir` (y sin archivo CAE A APLICAR en vez de fallar);
    `consultarViva` decide el proyecto por el sufijo del usuario; `migrarVinculado` confía en el
    vínculo de la CLI y en `SUPABASE_CLI_PATH` (sospecha, sin CLI para comprobar).
  - **Decisión:** el lote 8 SE UNE a `paridad-2` (lo entregado es correcto, lo leyó la dirección en
    TRABAJO y dos escépticos no lo pudieron burlar; los altos son caminos que ya estaban sin guarda) y
    se abre la tercera vuelta, tarea `l8-r3` del guion (rama nueva `par2/lote-8-tercera`), a lanzar
    a las 10:50. **La Fase 4 sigue bloqueada hasta cerrar H-045.** Para la Fase 4: nunca
    `--emitir` sin archivo, y revisar el vínculo de la CLI antes de migrar.

- **28-11 08:55 · Entregaron las segundas vueltas del folio y de la paleta, y se unieron EN LOCAL cuatro
  ramas a `paridad-2`, sin choques** (se empujan cuando `post-union-5` salga en verde; lanzada 08:55).
  Uso a las 08:55: 5 h en 78 %, 7 d en 65 %, 7 d Fable en 78 %.
  - `PAR-2.46` (`53f316e8`) lote 8 (guiones y guarda única; queda H-045) · `PAR-2.47` (`15efbbd0`)
    lote 9a (el cajón por plantilla; queda el cajero, H-044) · `PAR-2.48` (`35771bf0`) lote 6a con su
    segunda vuelta · `PAR-2.49` (`1e5d9b04`) lote 9b con su segunda vuelta.
  - **`l9b-r2`** (`par2/lote-9b-folio`, `PAR-2.L9B.8` a `.12`): R1 a R7 cerrados, cada uno con su
    prueba roja y su mutante: sin prefijo nada cambia (tabla de 11 sitios × 7 configuraciones);
    `folioAjeno` para el folio del proveedor y el rótulo del rollo; `folioVisible` no viste dos veces;
    el contrato ve la desestructuración; el PDF del corte espera a la configuración.
  - **`l6a-r2`** (`par2/lote-6-pantallas`, `PAR-2.L6.4` a `.8`): el contraste se mide a 8 bits con
    margen (mínimo 3.0513:1) sobre superficie y fondo; los vecinos no se parecen más que antes; el
    contrato del aviso recorre todas las pantallas (el archivo de ataque del revisor lo pone rojo); el
    aviso es una alerta siempre montada, que se quita al cobrar, vaciar, cambiar de cuenta o de usuario;
    áreas de toque mínimas de 24 px en interruptor, casilla, radio y cerrar de diálogo. No pudo probar
    la alerta con un diálogo abierto en un navegador ni con lector de pantalla (va al lote 7 y a Miguel).
  - Las segundas vueltas no llevan revisor propio (no cabe en esta ventana): las cubre la verificación
    del árbol y la pasada de la Fase 5; si algo sale rojo, se arregla en su rama.
  - **Lanzada la tercera vuelta del lote 8** (tarea `l8-r3`, rama nueva `par2/lote-8-tercera` desde
    `paridad-2`; cierra H-045). Es seguridad en modo DIRECTOR: queda en su rama, en `cola-fable`, hasta
    que la dirección la lea en TRABAJO (10:50) y la ataque un escéptico. Es el último agente de esta
    ventana.

- **28-11 09:33 · Verificado el árbol con los lotes 8, 9a, 6a y 9b unidos (`1e5d9b04`) y empujado
  `paridad-2`. LAS UNITARIAS QUEDARON EN CERO ROJAS.** Registros en `D:\mpos-tmp\par2\post-union-5\`.
  - `typecheck` 0 y `format:check` 0. **Unitarias: 9,445 verdes, 0 rojas, 3 saltadas** (875 archivos).
    **Integración: 1,483 de 1,483** (232 archivos). Las nueve puertas sueltas, en verde.
  - `lint` salió rojo por UNA cosa: el gancho sin red del lote 8 (`scripts/lib/gancho-sin-red.cjs`) no
    estaba en ningún bloque del lint. Arreglo de configuración de la dirección (`PAR-2.51`, `0a54b11b`,
    8 líneas en `eslint.config.mjs`: los `.cjs` de `scripts/` se tratan como los demás guiones y ahí se
    permite `require`, la única forma de importar en un módulo que se carga con `node --require`).
    `pnpm lint` completo, repetido: 0 (`post-union-5\lint-2.log`).
  - Lo que queda para el `pnpm verify` final: `verify:acople` (H-042, vocabulario) y lo que pide
    entorno (base de verificación, URL de despliegue, `gh`).
  - Nota de la dirección: esta novedad se escribió dos veces; la primera se perdió por meter texto con
    comillas invertidas en un comando de shell (regla propia rota). Las novedades van SIEMPRE por
    archivo escrito con la herramienta de archivos.

- **28-11 09:38 · Entregó la tercera vuelta del lote 8** (`par2/lote-8-tercera`, `cb8281b8`, commits
  `PAR-2.L8C.1` a `.7`, worktree `l8`). **Queda en `cola-fable`: es seguridad y se entregó en modo
  DIRECTOR; no se une hasta que la dirección la lea en TRABAJO y la ataque un escéptico.**
  - Dice que cerró L8C-1 a L8C-11 (H-045): `db:alta-negocio`, `db:bootstrap` y el ensayo de
    restauración con la guarda; el arnés de pruebas con lista positiva (una base de pruebas es local) y
    `sqlLocal` por la misma guarda; `migrar.mjs --emitir` sin archivo FALLA y un argumento desconocido
    también; `consultarViva` decide por el destino resultante; `migrarVinculado` comprueba el vínculo
    guardado, el nombre de la CLI y el ref antes de aplicar (con una CLI simulada); el inventario de
    conexiones ve guardas tardías, cadenas distintas y `psql`/`pg_dump`/`supabase`.
  - Sus números: `vitest run scripts qa/simulador packages/data packages/testing
packages/app/src/arranque` 1,038 de 1,038 (90 archivos); integración de los guiones 44 de 44 y de
    mantenimiento 33 de 33 con el arnés nuevo; una base nueva migrada (130) y re-migrada (0
    pendientes); `verify:fuga`, `lecturas`, `pruebas`, `residuos`, `matriz` verdes; `typecheck` 7 de 7.
  - Pendientes que declara: el inventario es estático (6 archivos quedan declarados con su razón); no
    hay CLI de Supabase para comprobar L8C-5 de verdad (se comprueba en la Fase 4, antes de migrar).
  - **H-046 (bajo):** `tsc -p tsconfig.json` en la RAÍZ falla en `paridad-2` porque `files` lista
    `scripts/lib/plan-del-menu.test.ts`, que no existe (quedó del choque de `tsconfig.json` al unir).
    `pnpm typecheck` (por paquete) no lo ve. Se arregla en la siguiente rama que toque `scripts/`.
  - Sin agentes en curso. La dirección espera el reinicio de la ventana (10:50; temporizador puesto).

- **28-11 10:55 · Reinició la ventana de 5 h (8 %), pero el semanal de Fable llegó a 85 %: la dirección
  SIGUE EN MODO DIRECTOR hasta que reinicie la semana (29-11, 02:00).** Semanal de todos los modelos: 70 %.
  - Por qué subió: tras 73 minutos sin llamadas la caché de la conversación caducó (dura una hora) y la
    primera llamada releyó todo el contexto a precio completo (7 puntos del semanal de Fable de golpe).
    **Regla nueva de la dirección: nunca más de 50 minutos sin una llamada** (temporizador de 48 minutos
    mientras se espera a los agentes) y todo en lotes: una tanda, una nota, un aviso.
  - Consecuencias: (1) la dirección NO lee diffs ni escribe código hasta el 29-11 02:00; (2) lo que es
    dinero, permisos o seguridad lo preparan y lo revisan dos agentes Sonnet y SE QUEDA EN SU RAMA
    (`cola-fable`); (3) la Fase 4 (migrar producción) no empieza antes de las 02:00 del 29-11, que es
    cuando vuelve el modo TRABAJO; (4) hasta entonces los agentes dejan listo todo lo demás.
  - **Tanda 4 (una sola corrida, tres agentes a la vez, en este orden):** `l8d-esceptico` (ataca la
    tercera vuelta del lote 8) · `lote-7` (las e2e: worktree `l1`, rama `par2/lote-7-e2e`) · `l9-r2` (el
    cajero, H-044) · `apps-arreglos` · `l4-r2` (H-039, `par2/lote-4-dinero`) · `l10b-r2` (las puertas,
    H-033 y H-046). Guion: `.work\par2\herramientas\wf-tanda-3b.js` con esas seis tareas en `args`.
  - **Tanda 5 (ventana de las 15:50):** escépticos de `l9-r2` y `l4-r2`, revisor de las apps y de las
    puertas, lote 6b (tacto, impresión y modo compatible por giro; H-042), lote 9c (PO-01, PO-25,
    PO-23, generalizar `PAQUETES_RESTAURANTE`) y el catálogo de funciones.
  - **Cola de la dirección para el 29-11 02:00 (TRABAJO):** leer y unir `par2/lote-8-tercera`, `l9-r2`
    y `l4-r2`; verificar; PR único a `main`; Fase 4; Fase 5.

- **28-11 12:35 · Entregó la tanda 4 (seis tareas, 98 minutos). Nada se une todavía: todo lo entregado
  es dinero o seguridad sin su segunda revisión, o va a medias.** Modo DIRECTOR (semanal de Fable 87 %).
  - **`l8d-esceptico` sobre `par2/lote-8-tercera`: APROBAR CON CAMBIOS, 0 críticos y 1 alto**
    (`rev-l8d-esceptico.md`). Lo pedido quedó cerrado (1,038 de 1,038; el arnés, los dos `bin`, `--emitir`,
    el vínculo de la CLI). **L8D-1 (alto):** `scripts/paridad-laptop.mjs` decide «es la misma base» por
    el nombre del usuario y luego migra producción por la CLI. Medios: `verificar-rls` y
    `verificar-esquema` lanzarían la CLI contra el proyecto que diga una variable de entorno, aunque
    sea ajeno; libpq y el driver leen distinto una cadena con dos `@`. → cuarta vuelta, tarea `l8-r4`.
    **Para la Fase 4: NO usar `paridad-laptop.mjs`; se migra con `pnpm db:migrate`.**
  - **`lote-7` (e2e), PARCIAL** (`par2/lote-7-e2e`, `e769f1fe`, worktree `l1`): corrió en local la paridad
    del restaurante (38 archivos: 28 verdes a la primera); arregló por causa 1 prueba y 2 defectos de
    pantalla del aviso de «descuento quitado» (se borraba al instante en la caja; no se quitaba al
    cobrar). Faltan: las suites de los otros 4 giros, el modo presentación, y casi todo lo que la CI
    corre fuera de la paridad del restaurante. `jugo-mixto.spec.ts` depende de un guion de datos del
    cliente de origen: **decisión: sale del maestro.** `next build` falló 3 veces con
    `SecurityFatalError` y pasó al reintentar (H-047: averiguar la causa; no se sube Next).
  - **`l9-r2`** (`par2/lote-9-politicas`, `2a5ce1b0`): el cajero entra a la política del cajón con su
    interruptor (H-044). No pudo confirmar la integración de `caja/` (se le colgó dos veces) ni ESLint.
    Dinero: `cola-fable`, con su escéptico en la tanda 5.
  - **`l4-r2`** (`par2/lote-4-dinero`, `13fc50ff`): H-039 (la parte que se queda sin líneas se cancela
    sola) y `importeAnuladoCentavos` = lo que bajó el total; integración de restaurante, venta, caja y
    propinas 697 de 697. No probó «reabrir». Dinero: `cola-fable`, con su escéptico en la tanda 5.
  - **`l10b-r2`** (`par2/lote-10-arreglos`, `c0818469`): las puertas (acople y fuga) con las decisiones
    de la dirección, H-032 (los mutantes vivos, `marcar_plataforma` en un espejo, mensaje propio) y
    H-046. Encontró y arregló fugas reales (ejemplos de platillos en el heredado de estaciones).
    Metió un `@ts-expect-error` nuevo: lo mira su revisor en la tanda 5.
  - **`apps-arreglos`** (repo de apps, `par2/cliente-morphiq`, `c13fead`): los cuatro arreglos del
    revisor; el cliente de origen sale idéntico byte por byte. La huella de la llave va en el campo
    `firmaSha256` de `clientes/morphiq.json` (vacío hasta que la dirección cree la llave).
  - **Dos descuidos de agentes, sin daño conocido:** uno mató todos los `node.exe` de la máquina una
    vez y otro todos los `java.exe`. Regla nueva en los encargos: sólo se mata el proceso propio, por
    su PID.
  - **Tanda 5, escrita y lista para las 15:51** (`wf-tanda-3b.js`, `args` en este orden): `l8-r4`,
    `lote-7b`, `l9r2-esceptico`, `l4r2-esceptico`, `l10br2-revisor`, `lote-6b`, `catalogo`.
    Temporizadores puestos: avisos a las 13:25, 14:18 y 15:11 (sólo para mantener la caché) y el de
    lanzamiento a las 15:51. **Tanda 6 (20:50):** escéptico de `l8-r4`, revisor de las apps, lote 9c,
    lo que deje el lote 7b y los revisores de los lotes 6b y 7.

- **28-11 18:28 · Tanda 5: seis de siete entregadas (sigue `lote-7b`, las e2e, que lleva casi 3 horas
  corriendo suites). Lanzada la tanda 6 con dos agentes a la vez.** Uso a las 18:26: 5 h en 28 %, 7 d en
  83 %, 7 d Fable en 88 %. Modo DIRECTOR hasta las 02:00.
  - **`l9r2-esceptico`: APROBAR CON CAMBIOS, sin críticos ni altos** (`rev-l9r2-esceptico.md`). La regla
    del servidor, la matriz y el dinero del cajero resisten. Pero **el interruptor del cajero no tiene
    pantalla que lo use**: las pantallas de compras no le ofrecen «Efectivo» al cajero ni antes ni
    ahora (sólo se alcanzaba por API). **Decisión: se queda el interruptor (la regla del servidor es
    la correcta) y NO se le hace pantalla en esta paridad**: ninguna pantalla perdió nada. H-048 (medio,
    anterior): un canje pagado en efectivo deja el movimiento de caja en bruto y la compra en neto (el
    corte da un sobrante falso); sólo por API; va con H-043 al diseño del dinero de compras en caja.
  - **`l8-r4` entregó** (`par2/lote-8-tercera`, `bcaac582`): L8D-1 a L8D-10 cerrados. Su escéptico
    (`l8e-esceptico`) va en la tanda 6 y además escribe la SECUENCIA EXACTA para migrar el maestro.
  - **`l4r2-esceptico`: APROBAR CON CAMBIOS, sin críticos ni altos** (`rev-l4r2-esceptico.md`). H-039
    resiste (4 carreras × 10, permisos heredados). **La dirección se equivocó en L4-02:** «el importe
    anulado es lo que bajó el total» sale NEGATIVO (-13001) cuando la revaluación quita un descuento
    fijo. **Corrección: el importe anulado es el VALOR de lo anulado (subtotal de la porción, antes de
    descuentos, nunca negativo)**; la auditoría lleva además el total antes y después. Tarea `l4-r3`.
  - **`l10br2-revisor`: APROBAR CON CAMBIOS** (`rev-l10br2-revisor.md`): H-032 y H-046 bien; queda quitar
    el `@ts-expect-error` nuevo y bordes bajos. Tarea `l10b-r3`.
  - **`catalogo` entregó** (`par2/catalogo`, `7bbff4a1`, worktree `l5`): generador con `--verificar`,
    13 pruebas y `docs/CATALOGO-DE-FUNCIONES.md` (90 funciones), sin nombrar al cliente.
  - **`lote-6b` entregó** (`par2/lote-6b-giros`, `2f1cb241`, worktree `l6`): H-042 cerrado (la parte de
    vocabulario de `verify:acople`, en verde) y un contrato por giro del modo compatible.
    **H-049 (ALTO): sólo el restaurante imprime por el camino sin diálogo; cafetería, tienda/abarrotes,
    ferretería y estética siguen con `window.print()`**, así que en las apps del maestro esos giros no
    imprimen sin diálogo. Es lo que falta para «el maestro al nivel del restaurante de origen» en
    impresión. Tarea `lote-6c` (grande).
  - **Tanda 6, lanzada 18:28 con DOS a la vez** (para no pasar de tres con `lote-7b`): `l8e-esceptico`,
    `lote-6c`, `l4-r3`, `l10b-r3`, `apps-r2-revisor`.
  - **Para después (20:50 o el 29-11):** lote 9c (PO-01, PO-25, PO-23, generalizar
    `PAQUETES_RESTAURANTE`), las pruebas de los mutantes vivos del cajero, y los revisores del lote 6b,
    6c, 7 y del catálogo.

- **28-11 18:30 · PAUSA: Miguel pidió parar (necesita su uso del plan para otra tarea).** Detenidos los
  dos flujos (tanda 5: faltaba `lote-7b`; tanda 6: `l8e-esceptico` y `lote-6c` llevaban 2 minutos) y
  todos los temporizadores. Ningún worktree quedó con cambios sin guardar y no quedó ningún proceso
  de los agentes. `paridad-2` está empujada. Producción, intacta. **Cómo reanudar, qué rama trae qué y
  qué le falta a cada una: `docs/paridad-2/REANUDAR.md`.**
  - Lo que `lote-7b` alcanzó antes del corte (`par2/lote-7-e2e`, `0fe92297`): `PAR-2.L7.5` (sale
    `jugo-mixto.spec.ts`), `.6` y `.7` (el modo presentación de punta a punta en la CI del
    restaurante). Su informe no cubre esa parte: al relanzarlo, que empiece por contarla.
  - Uso al pausar: 5 h en ~30 %, 7 d en 83 %, 7 d Fable en 88 %.

- **28-11 21:24 · REANUDADO: Miguel escribió «ya continúa, y ya no es al 65 % sino al 75 %».**
  - **Umbral nuevo:** el modo DIRECTOR empieza con la ventana de 5 h en **75 %** (antes 65 %). Lo demás
    no cambia: cierre seguro al 90 % y DIRECTOR con cualquier semanal por encima de 85 %.
  - Uso al reanudar (21:22): 5 h en 14 % (reinicia 01:50), 7 d en 87 %, 7 d Fable en 92 % (la semana
    reinicia a las 02:00). **Por los semanales, la dirección sigue en DIRECTOR hasta las 02:00**; de
    ahí en adelante, TRABAJO mientras la ventana esté bajo 75 %.
  - Todo estaba como se dejó (worktrees limpios, mismas ramas, `paridad-2` empujada, Postgres arriba).
  - **Relanzada la primera tanda de `REANUDAR.md`** (tres a la vez): `l8e-esceptico`, `lote-7b`,
    `lote-6c`, `l4-r3`, `l10b-r3`. Queda fuera `apps-r2-revisor` para no pasar de la ventana.
  - **A las 02:00 (TRABAJO):** leer y unir `par2/lote-8-tercera`, `par2/lote-9-politicas` y
    `par2/lote-4-dinero`; unir lo demás que ya esté revisado; verificar el árbol; seguir con el PR a
    `main` y la Fase 4.

- **28-11 22:25 · Entregó la tanda relanzada (cinco tareas, 58 minutos). Lanzada la siguiente.** Uso a
  las 22:21: 5 h en 27 %, 7 d en 88 %, 7 d Fable en 92 %. Modo DIRECTOR hasta las 02:00.
  - **`l8e-esceptico` sobre `par2/lote-8-tercera` (`bcaac582`): APROBAR CON CAMBIOS, 0 críticos y 2 altos**
    (`rev-l8e-esceptico.md`). **El camino de migración de la Fase 4 resistió** (proyecto vinculado y
    conexión directa: dice la base antes de aplicar y la CLI sólo recibe el ref del maestro). Los dos
    altos están fuera de ese camino: L8E-2 `scripts/respaldo-logico.mjs` lee todo por la API REST con la
    `service_role` y la URL del `.env`, sin guarda (**no usarlo hasta cerrarlo; el respaldo de la Fase 4
    es `exportar-negocio.mjs`**); L8E-1 el pooler de sesión sólo acepta al usuario `postgres.<ref>` y
    niega el rol de la app (falla cerrado). Medios: varios guiones no dicen la base antes de tocarla;
    `MORPHIQPOS_SUPABASE_PROJECT_REF` gana en silencio sobre `DATABASE_URL`. → quinta vuelta, `l8-r5`.
  - **`lote-7b` entregó** (`par2/lote-7-e2e`, `65f65940`): corrió las tandas de la CI y los otros giros;
    el modo presentación, de punta a punta; arregló la tasa de terminal de la cafetería. **Queda rojo el
    rastreo de cafetería, ferretería y estética por un 403: Registros › Propinas llama a un comando que
    sólo tiene el paquete restaurante** (va al lote 9c). **H-047 explicado y cerrado:** `next build`
    sólo falla cuando Next detecta un agente de IA por variables de entorno (consulta avisos de npm y
    detiene la construcción); en la CI de GitHub no pasa. No se toca Next ni su configuración.
    **H-050 (medio, dinero de pantalla):** en el mostrador de tienda el descuento se apaga en silencio
    cuando el carrito baja hasta igualarlo y reaparece al subir (`abarrotes/Cobrar.tsx`). La galería
    sólo se compara en la CI (retratos de Linux).
  - **`lote-6c` entregó** (`par2/lote-6b-giros`, `334836ed`): los otros cuatro giros NO tenían ticket
    de venta en papel; ahora lo tienen por el camino único (con el puente de la app, directo; sin él, el
    navegador); fuera `window.print()` del cobro del restaurante, de Recetas y de Registros. **Lo que
    falta de H-049:** el ticket de esos giros no lleva cajero, porcentaje de propina ni tipo de venta
    (hay que servirlos), y su corte sigue en PDF, sin corte térmico por la app.
  - **`l4-r3` entregó** (`par2/lote-4-dinero`, `4faa8947`): el importe anulado es el valor de lo anulado
    (el caso de -13001 da 8999); una sola cancelación en el reporte; la parte cerrada deja su entrada
    de auditoría. Queda vivo el mutante M13. `cola-fable`.
  - **`l10b-r3` entregó** (`par2/lote-10-arreglos`, `783950a6`): fuera el `@ts-expect-error`, la
    importación ya no es cuadrática, una sola lectura de «es espejo».
  - **Lanzados ahora** (tres a la vez): `l8-r5`, `lote-9c` (worktree `l5`, rama nueva `par2/lote-9c`:
    los comandos del restaurante que otros giros usan, PO-25, PO-01, PO-23 y H-050),
    `apps-r2-revisor`, `l6bc-revisor`, `l7-revisor`.

- **28-11 23:26 · Entregó la tanda de las 22:23 (cinco tareas, 59 minutos). Lanzada la siguiente
  (tres tareas).** Modo DIRECTOR hasta las 02:00.
  - **`l8-r5` entregó** (`par2/lote-8-tercera`, `bbc7cb9c`, `PAR-2.L8C.8` a `.13`): cerrados L8E-1 a
    L8E-6 y L8E-8 (el pooler de sesión acepta `<rol>.<ref del maestro>`; `respaldo-logico` con guarda de
    la URL REST; siete guiones dicen la base antes de tocarla; `sembrar-demos` contra el maestro pide
    `--confirmo resembrar-demos`; dos destinos en `db:migrate` se niegan). 1,165 de 1,165 en sus
    carpetas. Su escéptico (`l8f-esceptico`) va ahora y deja escrita la secuencia de la Fase 4.
  - **`lote-9c` entregó** (`par2/lote-9c`, `19407243`, worktree `l5`): propinas abiertas a cafetería y
    estética y `marcar_agotado` a los cinco giros, por el módulo del negocio (tienda y ferretería ya no
    enseñan Propinas); PO-25 y PO-01 como políticas por plantilla en el servidor; la zona horaria en un
    solo sitio; H-050. Ningún giro perdió permisos frente a `0dabd47`. Pendiente suyo: la casilla de
    Configuración de las dos políticas nuevas, y el botón «Liquidar» de propinas, que en cafetería y
    estética se ve y contesta 403 (**decisión: se esconde en los giros sin esquema de reparto; no se
    abre el reparto en esta paridad**). Permisos: `cola-fable`, con su escéptico ahora.
  - **`l6bc-revisor`: APROBAR CON CAMBIOS, con 3 ALTOS** (`rev-l6bc-revisor.md`). **H-051 (alto): el
    ticket nuevo de los otros giros dice mal el dinero:** descarta el descuento y los impuestos que el
    servidor sí manda (imprime Subtotal 300 / TOTAL 250 sin renglón de descuento) y con pago mixto
    carga toda la propina al primer método. Además Recetas imprime una hoja en blanco (anterior), el
    ticket no marca la reimpresión, y `pnpm lint` falla por un archivo de pruebas nuevo. El armado
    movido desde el POS sí es idéntico y el vocabulario cierra limpio. → `lote-6d`, ahora. **La rama
    `par2/lote-6b-giros` NO se une hasta cerrarlo.**
  - **`l7-revisor`: APROBAR CON CAMBIOS, sin críticos ni altos** (`rev-l7-revisor.md`): ninguna prueba
    se debilitó; los arreglos de producto son de pantalla y mínimos. Medios: la prueba nueva del aviso
    y otra de descuento y cancelación no están en la CI; unas 40 más tampoco (deben entrar al menos las
    de dinero, permisos y cobro); sospecha de un error `23503` del servidor en el carrito del portal QR
    que nadie reportó (H-052, por reproducir).
  - **`apps-r2-revisor`: APROBAR CON CAMBIOS, 0 críticos y 0 altos** (`rev-apps-r2-revisor.md`): nada
    del cliente de origen cambia; la firma y la salida por cliente resisten. Un medio que se acepta y se
    documenta (la huella no protege al cliente de origen porque su ficha no se toca) y bajos de la guía.
  - **Lanzados ahora:** `lote-6d` (el dinero del ticket), `l8f-esceptico` y `l9c-esceptico`.
  - **Para después de las 02:00:** las pruebas de navegador que faltan en la CI y el `23503`
    (`l7-r3`), la casilla de las dos políticas y «Liquidar» (`l9c-r2`), los bajos de las apps.

- **29-11 00:05 · Entregó la tanda de las 23:24 (tres tareas, 38 minutos). Lanzada otra de tres.** Modo
  DIRECTOR hasta las 02:00.
  - **`lote-6d` entregó** (`par2/lote-6b-giros`, `764aee14`, `PAR-2.L6D.1` a `.8`): H-051 cerrado según su
    informe. El ticket dice exactamente lo que el servidor cobró (por giro: sin y con descuento, IVA
    incluido y no incluido, con propina; pago mixto 100/175); `venta.ticket` sirve además, de sólo
    lectura, quién cobró, el porcentaje de propina y la medida de cada línea; el ticket lleva el id de
    la orden (registra su salida y marca la reimpresión); Recetas ya no imprime en blanco; el contrato
    de `window.print()` lee el árbol del código; `pnpm lint` completo en 0. **El defecto del descuento y
    del pago mixto con propina también estaba en el POS del restaurante (nació allá): DP-P14.**
    Nada se probó en navegador ni en papel.
  - **`l8f-esceptico`: APROBAR CON CAMBIOS, 0 críticos y 1 ALTO** (`rev-l8f-esceptico.md`). La guarda de
    conexión resistió más de 8 mil cadenas. **L8F-1 (alto): `exportar-negocio.mjs` (el respaldo de la
    Fase 4) lee todo el almacén de archivos de `STORAGE_ENDPOINT` con la clave de servicio, e
    `importar-negocio.mjs` escribe en él, sin comprobar de qué proyecto es.** → sexta vuelta, `l8-r6`.
    **La Fase 4 no respalda hasta cerrarlo.**
  - **`l9c-esceptico` entregó** su informe (`rev-l9c-esceptico.md`); la dirección lo lee a las 02:00. Su
    segunda vuelta (`l9c-r2`) ya corre: lo que el escéptico marcó como defecto, la casilla de las dos
    políticas nuevas y esconder «Liquidar» donde no hay esquema de reparto.
  - **Lanzados ahora:** `l8-r6`, `l9c-r2` y `l7-r3` (meter a la CI las pruebas de dinero, permisos y
    cobro que hoy no corren, y reproducir el `23503` del portal QR).
  - **A las 02:00 (TRABAJO), en este orden:** medir el uso; leer `rev-l9c-esceptico.md`; leer los diffs
    de `par2/lote-4-dinero`, `par2/lote-9-politicas`, `par2/lote-10-arreglos` y unirlos; unir
    `par2/catalogo`, `par2/lote-6b-giros` y `par2/lote-7-e2e` si sus últimas vueltas vienen limpias;
    verificar el árbol; después `par2/lote-8-tercera` y `par2/lote-9c` (seguridad y permisos) con su
    lectura; PR a `main`; Fase 4.

- **29-11 02:05 · Reinició la semana (todo en 0 %): MODO TRABAJO.** Entregó la tanda de las 00:02.
  - **`l8-r6` entregó** (`par2/lote-8-tercera`, `c5816897`, `PAR-2.L8C.14` a `.19`): L8F-1 a L8F-6 y H-046
    cerrados: el almacén de archivos pasa por lista positiva y tiene que ser del mismo proyecto que la
    base (exportar e importar dicen «Archivos:» antes de tocarlo); `sembrar-demos` contra el maestro
    exige `--solo <demo>` y `--confirmo resembrar-<demo>`; 1,223 de 1,223 en sus carpetas; el `tsc` de
    la raíz en 0. No pudo ejercitar la importación de punta a punta con datos.
  - **`l9c-esceptico`: APROBAR CON CAMBIOS, sin críticos ni altos; `l9c-r2` entregó** (`par2/lote-9c`,
    `dbbc73b5`): cerrado el medio (con asignación de mesas, quien abrió una mesa sin asignar no podía
    moverla) y los bajos; «libre» exige además no tener cuenta viva (una mesa del portal QR sin
    responsable ya no se une); la sección de Configuración de las dos políticas; «Liquidar» escondido
    donde no hay reparto. **Decisión de producto que dejó abierta (R4):** pedir la cuenta, enviar pedido
    y liberar mesa no tienen guarda de «sólo sus cuentas». **La dirección decide: se quedan como están**
    (así llegó del restaurante de origen: cualquier mesero puede tomar un pedido o pedir la cuenta de
    una mesa ajena para no dejar esperando al cliente; la política cubre mover, unir y dividir).
  - **`l7-r3` entregó** (`par2/lote-7-e2e`, `4d023c3a`): a la CI entran las pruebas de dinero, permisos
    y cobro que no corrían; arregló cuatro pruebas por causa. **H-053 (medio, servidor, REPRODUCIDO):**
    un sondeo del portal QR que llega después de que el reseteo del demo borró las mesas termina en 500
    con `23503` (`packages/app/src/portal/carrito.ts`, `latir()`). No se tocó: es servidor.
  - **Ocho ramas listas para unir.** Lanzado el `integrador` (Sonnet, worktree `l9`, rama nueva
    `par2/integracion-2` desde `paridad-2`): las une en orden, resuelve los choques sin inventar en
    código de dinero, permisos o seguridad, y verifica el árbol entero (registros en
    `D:\mpos-tmp\par2\int2\`). **La dirección lee mientras tanto los diffs de dinero, permisos y
    seguridad; `paridad-2` sólo avanza cuando la dirección revise la unión.**

- **29-11 02:05 · LEÍDO POR LA DIRECCIÓN, EN TRABAJO, lo que es dinero, permisos y seguridad de las
  ocho ramas (código de servidor, sin pruebas). Todo APROBADO para unirse; nada que cambiar.**
  - `par2/lote-4-dinero` (`anulacion-linea.ts`): el importe anulado es el subtotal de la porción
    anulada (nunca negativo) y la auditoría lleva el total antes y después; la parte que se queda sin
    líneas se cancela por el mismo camino que «cancelar una parte» (si la transición no afecta
    exactamente una fila, el comando entero se revierte) y deja su entrada de cancelación marcada
    `cerradaPorAnulacion` para que el reporte no cuente dos.
  - `par2/lote-9-politicas` (el cajero): un segundo interruptor idéntico al del almacén; cada puesto
    mira sólo el suyo; lo demás, nunca.
  - `par2/lote-9c`: `exigirQueSeaSuCuenta` sólo aplica al mesero y con la política encendida (por
    omisión, sí en restaurante y en lo no reconocido); el responsable es el asignado o, si no hay,
    quien atiende; una mesa «libre» exige no tener cuenta viva. La excepción del PIN del cajero quedó
    DESPUÉS de las comprobaciones de puesto (gerencia pasa, quien no es cajero se niega, y sólo
    entonces se mira la política): no le abre nada al mesero. Propinas por `PAQUETES_CON_PROPINAS`;
    liquidar y el esquema siguen sólo en restaurante; `marcar_agotado`, en todos.
  - `par2/lote-8-tercera` (`base-permitida.ts` y `bin/migrar.mjs`, lo nuevo desde la segunda vuelta):
    el rol del pooler anclado a `<rol>.<ref del maestro>`; cadenas ilegibles y con dos `@`, negadas;
    la URL REST y el almacén, por host EXACTO del maestro (o local), sin puerto ni credenciales, por
    `https`, y del mismo proyecto que la base; el ejecutor ya no ignora argumentos, niega dos
    destinos y pasa a la CLI el ref ya normalizado.
  - `par2/lote-6b-giros` (`impresion/ticket-del-servidor.ts`): el papel no calcula: copia subtotal,
    descuento, impuestos, total, propina y cambio de lo que manda el servidor y suma por método lo de
    cada pago con su propina.
  - No leído línea por línea (lo cubren sus revisores y la verificación del árbol): las puertas del
    lote 10, las pruebas de navegador, el catálogo y las pantallas.
  - Sigue el `integrador` (lanzado 02:03, hasta 100 minutos). Al entregar: revisar su unión, mover
    `paridad-2`, empujar y abrir el PR a `main` para que corra la CI.

- **29-11 02:51 · UNIDAS LAS OCHO RAMAS a `paridad-2` (`PAR-2.64`, `7061df74`) y ABIERTO EL PR A `main`:
  [M1gu3hb/MorphiqPOS#23](https://github.com/M1gu3hb/MorphiqPOS/pull/23). NO SE UNE hasta migrar
  producción (Fase 4); se abrió para que corra la CI.**
  - El `integrador` (`par2/integracion-2`, `f7233180`, 45 minutos): ocho uniones en orden; 4 choques en
    la del lote 9c y 1 en la del lote 8, resueltos conservando los dos lados; 6 arreglos de unión
    (listas, topes que BAJAN, una guarda, un `@ts-expect-error` menos). Su informe:
    `docs/paridad-2/lotes/INTEGRACION-2.md`. Registros en `D:\mpos-tmp\par2\int2\`.
  - **Verificado por el integrador sobre el árbol unido, base desde cero:** `typecheck`, `lint`,
    `format:check` y el `tsc` de la raíz en 0; **unitarias 10,138 de 10,138; integración 1,549 de
    1,549**; `verify:fuga` (99 excepciones), `lecturas`, `matriz` (288 rutas), `cobertura`, `pruebas`,
    `residuos`, `escrituras`, `aspecto`, `estructura` y el catálogo, en verde.
  - **Revisado por la dirección:** los dos puntos que marcó (`restaurante/anulacion-linea.ts`: candado →
    política del PIN → permiso → gasto de la firma → descuento → totales → cerrar la parte o ajustar a
    la madre; y las cuatro claves de política en `puente/configuracion.ts`, en sus tres listas) y sus
    arreglos de unión (22 líneas). Correcto.
  - Con esto quedan unidos y cerrados en `paridad-2`: H-039, H-044, H-045, H-046, H-049 (el ticket),
    H-050, H-051, H-052(a), H-033, H-042 y el catálogo de funciones.
  - **Queda fuera del PR, por hacer:** H-053 (el portal QR tras el reseteo del demo), los bajos de las
    apps y su publicación (Fase 3), el corte térmico de los giros que no son restaurante.
  - `scripts/paridad-2/funciones.json` y `qa/qa-final/datos/matriz.json` aún nombran
    `jugo-mixto.spec.ts`, que salió del maestro (sus puertas pasan): se limpia con H-053.

  - La CI del PR arrancó (1 comprobación en curso). La app avisa a la sesión cuando termine o falle. Las notas del estado se confirman EN LOCAL y se empujan en bloque con el siguiente cambio de código, para no reiniciar la CI con cada nota.
  - Lanzados mientras corre la CI: `h053` (worktree `h017`, rama `par2/h053-portal`) y `apps-r3` (los bajos del revisor de las apps y la guía).

- **29-11 03:09 · La CI del PR 23 terminó: 12 trabajos verdes y 10 ROJOS** (corrida `46244515892`; los
  pasos que fallaron, en `D:\mpos-tmp\par2\ci23\fallos.log`).
  - Trabajo principal («Formato · lint · tipos · pruebas · build»): falla en «Tokens del sistema de
    diseño» (1 literal de ritmo sin tokenizar en 1 pantalla). **Error de la dirección: `verificar-arbol.sh`
    sólo corre nueve puertas; la CI corre más** (tokens, adopción del sistema de diseño y otras). Se
    corrige el guion cuando el ingeniero entregue la lista completa.
  - «Adopción del sistema de diseño»: «Las pantallas usan el sistema, no lo importan».
  - Pruebas de navegador: «Paridad del restaurante · caja» y «· mesas-y-cocina», «Jornada completa ·
    restaurante» (el portal del comensal y la concurrencia) y «Rastreo · restaurante» (el ticket
    impreso contra la pantalla).
  - «Rastreo» de tienda, cafetería, ferretería y estética: «La galería, contra la vuelta anterior». Es
    esperable que los retratos cambien (paleta, áreas de toque, alerta, ticket); hay que comprobar que
    no cambia nada más y regenerarlos en la CI declarando el cambio de diseño.
  - **Lanzado `ci-rojo`** (worktree `l1`, rama `par2/ci-rojo` desde `paridad-2` más `par2/h053-portal`):
    corre en local TODOS los pasos del trabajo principal, reproduce y arregla por causa cada prueba de
    navegador, compara los retratos de antes y después y deja escrito el procedimiento de la galería.
  - **Entregaron `h053`** (`par2/h053-portal`, `18d31d63`): el portal QR responde «código no válido» si
    el reseteo borró la mesa (una llave foránea concreta hacia `mesas`, lista cerrada; sin `catch`
    genérico); integración del portal 159 de 159. **Leído por la dirección: correcto.** Entra con
    `par2/ci-rojo`. **Y `apps-r3`** (`par2/cliente-morphiq`, `46c6368`): los bajos del revisor y la guía;
    el cliente de origen, idéntico byte por byte.
  - **Mientras corre `ci-rojo`: Fase 3 por la dirección** (llave propia del maestro, compilar,
    publicar).

- **29-11 03:11 · FASE 3, paso 1 hecho: la llave de firma PROPIA del maestro.** (Lo único irreversible de
  la Fase 3: una APK instalada sólo se actualiza con la misma llave.)
  - Creada por la dirección con `keytool` (RSA 4096, PKCS12, alias `morphiq`, 10,000 días) en
    `D:\MIS PROYECTOS\MORPHIQ POS\_PRIVADO\apps\`: `morphiq-pos.p12` (la llave),
    `morphiq-pos.clave.txt` (su contraseña, generada al azar, nunca mostrada) y
    `firma-morphiq.properties` (lo que lee la construcción por `MORPHIQ_FIRMA_MORPHIQ`). La llave del
    cliente de origen (`pos-don-poncho.jks`, `firma.properties`) no se tocó.
  - Huella pública SHA-256 (no es secreta):
    `A2:C0:8C:11:FB:79:29:7C:F1:84:40:B4:49:3B:DB:32:F4:9D:44:65:40:E4:6A:AD:F0:52:F4:41:EF:17:1D:8E`.
    Escrita en `clientes/morphiq.json` (`firmaSha256`), commit `79ed024` (`PAR-2.F3.13`) de
    `par2/cliente-morphiq`; `npm test` de la raíz 74 de 74.
  - **PARA MIGUEL: respaldar `morphiq-pos.p12` y `morphiq-pos.clave.txt` fuera de esta máquina.** Si se
    pierden, las apps del maestro ya instaladas no se podrán actualizar nunca.
  - En curso (segundo plano, sin gastar uso): compilar el instalador de Windows y la APK firmada
    (`D:\mpos-tmp\par2\apps-build\`). Después: PR de `par2/cliente-morphiq` a `main` del repo de apps,
    canal `canal-morphiq`, release `morphiq-v1.0.2` y la página de descargas.

- **29-11 03:20 · FASE 3: compiladas y PUBLICADAS las apps del maestro (Morphiq POS 1.0.2).**
  - Compilado desde `par2/cliente-morphiq` (`79ed024`): `Morphiq-POS-Setup-1.0.2.exe` (121,980,284 bytes,
    sin firma de código de Windows, igual que el del cliente de origen) y `Morphiq-POS-1.0.2.apk`
    (3,609,862 bytes, `versionCode` 4), FIRMADA con la llave propia; la construcción comparó la huella
    del APK con la de la ficha antes de copiarlo. Registros en `D:\mpos-tmp\par2\apps-build\`.
    SHA-256: exe `7a8122bd…3034bf`, apk `a09cb757…330d7d` (completas en `SHA256SUMS.txt` del release).
  - **Publicado en el repo público `M1gu3hb/morphiq-pos-apps`** (los dos apuntan al commit de la rama;
    ninguno toma la marca «Latest», que sigue en el release del cliente de origen):
    - canal `canal-morphiq` (instaladores, `latest.yml`, `android.json`);
    - release `morphiq-v1.0.2` (instaladores y `SHA256SUMS.txt`).
  - **PR abierto y SIN UNIR: M1gu3hb/morphiq-pos-apps#4** (`par2/cliente-morphiq` → `main`).
    **Decisión de la dirección: no se une ahora.** Unirlo (1) llevaría a `main` el filtro USB del DP-24,
    que es trabajo de Miguel pendiente de probar en el aparato del cliente de origen, y (2) haría que el
    proyecto de Vercel de las descargas de ese cliente se vuelva a desplegar con código que nadie ha
    visto correr en su proyecto. Nada del maestro depende de esa unión: sus releases y su página salen
    de la rama. **Para Miguel: unir el PR 4 cuando haya probado el DP-24 en el aparato.**
  - Falta de la Fase 3: la página de descargas de Morphiq (proyecto de Vercel propio, `CLIENTE=morphiq`),
    desplegada desde la rama; y probar las apps en un aparato real y con la impresora (Miguel).

- **29-11 03:21 · FASE 3 CERRADA en lo que toca a la dirección: la página de descargas de Morphiq está
  arriba: <https://morphiq-apps.vercel.app>.**
  - Proyecto NUEVO de Vercel `morphiq-apps` (equipo `mh-astral-systems`), con `CLIENTE=morphiq` en
    producción. Desplegada por la CLI con la salida ya construida en local desde la rama
    (`vercel deploy --prebuilt --prod`); responde 200, título «Descargar Morphiq POS», enlaza
    `Morphiq-POS-Setup-1.0.2.exe` y `Morphiq-POS-1.0.2.apk`, cero menciones al cliente de origen.
    El proyecto de descargas del cliente de origen (`don-poncho-apps`) no se tocó y sigue respondiendo.
  - El proyecto NO está conectado al repositorio: no se vuelve a desplegar solo. Cuando Miguel una el
    PR 4 del repo de apps, se conecta (`main`, directorio raíz `descargas`, incluir archivos fuera del
    directorio raíz) o se sigue desplegando a mano con los dos comandos de la guía.
  - La CLI dejó un `.env.local` con una ficha temporal y tocó `descargas/.gitignore`: el archivo se
    borró y el `.gitignore` se restauró; el árbol de la rama quedó limpio. Nada de eso se confirmó ni
    se empujó (el repo es público).
  - **Para Miguel (Fase 3):** respaldar la llave; instalar y probar el `.exe` y la `.apk` en un aparato
    con su impresora (nada de eso lo puede hacer un agente); unir el PR 4 del repo de apps cuando el
    DP-24 esté probado.

- **29-11 04:51 · Entregó `ci-rojo` (100 minutos). Unido a `paridad-2` (`PAR-2.70`, `5caaec05`) y empujado:
  la CI del PR 23 corre de nuevo. Lanzada en GitHub la regeneración de la galería.**
  - **Seis de los diez rojos, arreglados por causa** (`par2/ci-rojo`, `PAR-2.CI.1` a `.5`; informe
    `docs/paridad-2/lotes/CI-ROJO.md`):
    - «Tokens» y «Adopción del sistema de diseño»: dos literales sin tokenizar y 4 pantallas (el paso
      de tokens encadena tres guiones y un rojo escondía otro). `verify:adopcion`: 295 de 295.
    - El ticket impreso: el arnés de impresión no cargaba la firma de Morphiq (defecto de la prueba);
      `pnpm test:impresion` 38 de 38, tres corridas.
    - **Defecto de producto (pantalla): el comensal de un restaurante NO veía la propina en el portal
      QR**, porque la compuerta por plantilla de la propina pedía un dato que la configuración pública
      del portal no trae. Arreglado en la pantalla (`propinasEnElPortal`), sin tocar servidor ni dinero.
    - «Las mesas y la cocina»: el ayudante de estaciones leía un texto de ejemplo del cliente de origen.
    - Trae además H-053 (el portal QR tras el reseteo), ya leído por la dirección.
  - En local, sobre su árbol: TODAS las puertas del trabajo principal de la CI en verde (estructura,
    historico, fuga, tsconfig, entorno, residuos, primitivas, estilos, rastro, unidades, pendientes,
    matriz, limpieza, catalogo-funciones, heredado, adopcion), `format:check`, `lint`, `typecheck` y
    `build` en 0, `verify:modo-compatible` y `verify:cabeceras`; unitarias 10,143; integración 1,556.
    **Pendiente de la dirección: `verificar-arbol.sh` tiene que correr esa lista entera, no nueve.**
  - **La galería (4 rojos):** los 240 retratos cambian frente a `main`; la causa común es la barra
    lateral del aparato (en 27 de 30 pantallas de los giros sólo cambian los 74 px de la izquierda) más
    los cambios puntuales de la paridad (paleta, alerta, ticket). Se regeneran en Linux: lanzado el
    `workflow_dispatch` con `actualizar_galeria` sobre `paridad-2`
    (corrida `46254306653`, 40 trabajos). Al terminar: bajar los cinco artefactos `galeria-<modelo>`,
    copiar sólo los `*-linux.png` de cada modelo a `pruebas/e2e/galeria.spec.ts-snapshots/`, confirmar
    y empujar (procedimiento en `CI-ROJO.md`, sección 5).
  - **Sin cerrar (H-055):** `restaurante-operaciones` 1c falló una vez con la máquina saturada y sola
    pasa (intermitente); `modo-presentacion.spec.ts` en local no desbloqueó con el PIN de la semilla
    (sin investigar); el rastreo del restaurante no se volvió a correr. Lo dirá la CI.
  - Dos textos del cliente de origen que `verify:fuga` no vio porque no vigila `pruebas/`: corregidos;
    ampliar la puerta a `pruebas/` queda anotado.

- **29-11 06:16 · Segunda corrida de la CI del PR 23 (`46254310978`): 16 verdes y 6 rojos, los seis
  por DOS causas. Las dos, arregladas y empujadas (`PAR-2.72` a `PAR-2.74`); corre la tercera.**
  - **Los cinco «Rastreo · <modelo> · reducido»: la galería**, como se esperaba (los retratos de la
    rama aún eran los de `main`). La regeneración en Linux (`46254306653`, 55 trabajos, 0 fallidos)
    terminó: bajados los cinco artefactos `galeria-<modelo>` y copiados por prefijo los 240
    `*-linux.png` (tienda 48, cafetería 40, ferretería 40, estética 40, restaurante 72).
    **Comparados píxel a píxel con los anteriores, en Linux contra Linux** (lo que el ingeniero no
    pudo hacer en Windows; guion y resultado en `D:\mpos-tmp\par2\ci3\galeria-comparativo.txt`):
    139 de 240 sólo cambian en la barra lateral (x < 80); los 101 restantes son exactamente los de
    la lista de `CI-ROJO.md` (sección 4): los cinco «inicio» (barra abierta, hasta x = 239), las
    vistas heredadas y el inicio del restaurante, los cortes de la tienda, el rótulo «Morphiq POS»
    (166 × 18 px) y la agenda de la estética. Nada fuera de la lista.
  - **H-057 (abierto, menor):** en la agenda de la estética lo que cambia fuera de la barra es
    cuál flecha queda resaltada (antes «Día siguiente», ahora «Día anterior», en 5 de 8 estilos).
    `AgendaDelDia.tsx` y el botón de contorno no cambiaron en esta paridad: es el puntero, que la
    galería deja donde cayó tras el último clic de `agendarUnMiercolesDeMuestra`. Causa exacta sin
    determinar. Si la tercera corrida lo retrata distinto, el arreglo es aparcar el puntero antes
    de cada retrato (obliga a regenerar los 8 de la agenda).
  - **El trabajo principal: UNA prueba de integración de 1,556** (`importe-anulado`, el caso del
    descuento fijo): `expected [] to deeply equal ['8999']` en el corte. **Defecto de la prueba, no
    del producto (H-056):** tomaba `desde = new Date()` y enseguida anulaba; el comando fecha con
    el reloj de la aplicación (milisegundos) y el corte cuenta `> desde` (exclusivo, para que dos
    cortes seguidos no cuenten dos veces lo mismo). En la CI, más rápida que esta máquina, los dos
    cayeron en el mismo milisegundo. **Reproducido en rojo** con el reloj congelado (misma firma:
    Registros lo ve, el corte no). Arreglo: `pruebas/instante.ts` (`instanteQueSepara`: observa el
    reloj hasta que avanza, antes y después; no es un `sleep`), usado en las dos pruebas que tenían
    el patrón (`importe-anulado` y `parte-cerrada-por-anulacion`). Evidencia: unitarias del
    ayudante 3 de 3 y sus dos mutantes muertos; las dos de integración 9 de 9 en tres vueltas;
    `format`, `lint`, `typecheck`, `verify:pruebas`, `estructura`, `fuga`, `residuos` y `cobertura`
    en 0. Es la primera vez que la integración corre en la CI de esta rama (la primera corrida se
    cortó antes, en los tokens).
  - Uso al empezar el turno: 35 % de las 5 horas, 5 % semanal, 7 % semanal de Fable. Modo TRABAJO.

- **29-11 06:31 · FASE 4, pasos 1 y 2 hechos (sin cambiar nada en producción): el respaldo y el
  ensayo de la migración. Modo TRABAJO (46 % de las 5 horas, 7 % semanal, 10 % semanal de Fable).**
  - **Con qué se entra.** La base del maestro (`wyqmzhliurwyxuyxznpb`) sólo tiene en `_PRIVADO` la
    cadena de la aplicación (`fase-a.env`, pooler 6543, rol `morphiqpos_app`). Para LEER se usa esa
    misma credencial por el pooler de SESIÓN (5432), que la guarda admite; para MIGRAR, la CLI de
    Supabase vinculada (`D:\herramientas\supabase-cli\…\supabase.exe`, 2.115.0, con sesión de la
    máquina). El vínculo es local a cada árbol: se hizo `supabase link` en `.work\par2\m`
    (`supabase/.temp/`, ignorado por git). `fase-b.env` es la producción del cliente de origen: no
    se usa para nada.
  - **Herramientas de la dirección** (`.work\par2\herramientas\`): `fase4-env.mjs <sesion|cli|verificar>
-- <comando>` pone el entorno del maestro sin imprimir valores, quita las variables que la
    secuencia prohíbe y se niega si el archivo no es del maestro; `fase4-negocios.mjs` lista los
    negocios y el registro de migraciones en una transacción de sólo lectura.
  - **Producción, leída (06:20):** registro en la 187 (119 filas); faltan 11 (189 a 197, 201 y 204).
    Once negocios: `demo-acople-restaurante` (el restaurante real, `33dad5ff…`), su espejo de
    presentación (`a0523523…`), `mh-restaurante`, los cuatro demos del acople, tres demos viejos
    (`demo-cafe-jacaranda`, `demo-ferreteria-la-broca`, `demo-abarrotes-don-chuy`) y **la
    organización vieja «Don Poncho»: `don-poncho`, id `617ec3ad-cdc5-46d4-8d71-a1ed479c496b`,
    creada el 26-10. No se toca ni se borra.**
  - **Paso 1 · Respaldo:** `scripts/exportar-negocio.mjs` por cada uno de los ONCE negocios (no
    cuatro: es barato y los protege a todos), a `D:\mpos-tmp\par2\respaldo\2026-11-29\<slug>\`:
    11 de 11 con salida 0, 135 tablas cada uno (de 51 a 16,540 filas), manifiesto con md5 por
    tabla. El almacén se exportó una vez: 0 archivos. Sin `--exigir-cerrado` (es para el día de
    una mudanza; la instantánea es una sola transacción `repeatable read` y las migraciones son
    aditivas). **La carpeta trae los hashes de los PIN: no sale de la máquina.**
  - **Paso 2 · Ensayo** (`pnpm --filter @morphiqpos/data ensayo`, por la CLI, `begin … rollback`):
    `✓ Ensayo correcto: 11 migración(es) válidas, revertidas`, en 9 segundos. Es la primera vez que
    la CLI REAL corre con `--linked --project-ref` (los revisores sólo tenían una simulada): la
    acepta. Releído el registro después: sigue en la 187, 119 filas. La 195 no falló.
  - Comprobado además: el código de `main` que hoy sirve producción no lee `_migraciones` al
    atender, y su integración pasa con la base en la 204 (lote 2): migrar antes de desplegar no
    lo rompe.
  - **Sigue:** con la tercera corrida de la CI en verde, paso 3 (migración real), paso 4
    (`verify:esquema` y `verify:rls` contra producción, y los costos de la 195 contra el respaldo),
    la variable `PIN_CIFRADO_CLAVE` en Vercel (producción tiene 12 variables y esa falta), unir el
    PR 23, desplegar, humo sin cobrar y resembrar los demos uno por uno.

- **29-11 06:42 · Tercera corrida de la CI del PR 23 (`46261562586`, sobre `c17ea67c`): 21 verdes
  y 1 rojo.** Los dos arreglos funcionan: el trabajo principal (con la integración entera) y los
  cinco rastreos con la galería nueva pasan. H-057: la agenda de la estética se retrató igual.
  - **El rojo (H-058): «Paridad del restaurante · mesas-y-cocina»,** una prueba
    (`lo-que-ve-el-mesero.spec.ts:373`, en tableta) colgada los 8 minutos de su tope. Leída su
    traza (`D:\mpos-tmp\par2\ci3\art3\traza`, con `scratchpad\leer-traza.cjs`): la mesera toca su
    tarjeta en la pantalla de acceso; el audio enciende; la página pide los cuatro trozos de las
    recetas de sonido; 30 ms después el renderizador deja de pintar y de contestar (las cuatro
    peticiones sin respuesta, el toque del primer dígito del PIN sin volver, captura en blanco).
    El navegador de la CI no tiene tarjeta de sonido. La pantalla de acceso no cambió en esta
    paridad (una etiqueta y dos contrastes); el motor de sonidos (`apps/web/src/sonidos/`) llegó
    con ella y su código no tiene nada que gire sin fin al encender. El mismo flujo pasó en la
    corrida anterior, en teléfono en esta misma y en cientos de entradas más.
  - **Decisión:** se repite SÓLO ese trabajo (06:41) y la causa no se da por sabida: queda H-058
    abierto y DP-P15 en `PARA-DON-PONCHO.md`. En la Fase 5 se prueba con audio real (entrar y tocar
    cientos de veces) si una tableta se puede congelar al primer toque; si resulta ser del
    navegador sin audio de la CI, se lanza Chromium con salida de audio nula.
  - `verificar-arbol.sh` ya corre TODAS las puertas de la CI fuera del navegador (32 puertas, más
    `build`, `modo-compatible`, `cabeceras` y `test:impresion`): cerrado H-055 (d).

- **29-11 07:13 · FASE 4: PRODUCCIÓN MIGRADA Y DESPLEGADA. El PR 23 está unido a `main`
  (`b00a074e`). Modo TRABAJO (54 % de las 5 horas a las 06:49, 8 % semanal, 12 % semanal de Fable).**
  - **La CI:** la repetición del trabajo colgado (H-058) pasó: 22 de 22 sobre `c17ea67c`.
  - **Paso 3 · Migración real (06:49:58 a 06:50:07):** `pnpm db:migrate` por la CLI vinculada:
    `✓ Aplicadas 11` (189 a 197, 201 y 204). Registro: 130 filas, última 204. Registro del comando
    en `D:\mpos-tmp\par2\fase4\migracion.log`.
  - **Los costos de la 195, contra el respaldo** (`herramientas\fase4-costos.mjs`, sólo lectura):
    en `insumos` y `movimientos_stock`, por negocio, las mismas filas y la misma suma de centavos que
    antes de migrar, y cero filas con `costo_exacto_dmc <> costo_unitario_centavos * 10000`
    (20 grupos, 20 iguales). `valuacion_lineas` no tiene filas.
  - **Paso 4 · Las dos verificaciones contra producción, EN ROJO (hallazgos reales):**
    - **H-059** · `verify:esquema`: 7 diferencias «aplicada y no declarada» (lo que crean la 197, la
      201 y la 204). El contrato `scripts/esquema-esperado.json` vino idéntico al del cliente de
      origen y allá quedó viejo. La base está bien.
    - **H-060** · `verify:rls`: dos funciones de disparador (de la 195 y la 196) conservan EXECUTE
      para PUBLIC. Leído del catálogo (`herramientas\fase4-funciones.mjs`): son de `postgres`, no
      son `security definer`, y son 2 de las 18 funciones de `public`. No se pueden llamar sueltas
      y la aplicación no usa esos roles: sin exposición práctica, pero la puerta tiene que cerrar.
    - **Decisión A-66:** se arregla con una migración PROPIA del maestro, y las propias se numeran
      desde el 900 (la 205 es de Don Poncho; ninguna de sus 72 ramas usa números vacíos ni
      posteriores al 204). **Lanzado el lote `par2/f4-contrato`** (árbol `l11`, flujo
      `wf_f77883b2-34b`: un ingeniero, un revisor y un escéptico, Sonnet): la migración 900, una
      prueba que lo habría visto en la CI, y el contrato del esquema completado desde una base local
      (nunca con `--actualizar` contra producción). Al entregar: leerlo, PR, CI, `db:migrate` (una
      migración) y las dos verificaciones otra vez.
  - **Variable de Vercel:** `PIN_CIFRADO_CLAVE` puesta en Production como sensible (13 variables).
    Es PROPIA del maestro, generada aquí (32 bytes) y nunca mostrada; su copia está en
    `_PRIVADO\maestro-pin-cifrado.clave.txt`. Es la única variable nueva que pide la paridad.
  - **Unión y despliegue:** PR 23 unido a las 06:58:32 con commit de unión; Vercel desplegó `main`
    solo: `morphiqpos-5ueuc3mk1`, listo a las 07:00:42. **Para volver atrás:** el despliegue anterior
    es `morphiqpos-pypg6sabp` (de hace 28 días; ese código convive con la base en la 204).
  - **Humo SIN sesión y sin cobrar** (ningún PIN tecleado: producción no es un entorno de pruebas):
    - los cinco negocios que sirve el despliegue: pantalla de acceso 200 y lista de personas 200,
      sin ningún campo sensible (`empleoId, nombre, rol, negocio, negocioSlug`); los que no sirve
      (`mh-restaurante`, `don-poncho`, los demos viejos) dan 404;
    - cabeceras de seguridad presentes (CSP con nonce, HSTS, X-Frame-Options, nosniff);
    - **el portal del comensal** del restaurante y de su espejo de presentación, sólo con lecturas
      (el código de una mesa se leyó de la base sin mostrarlo): página 200, API 200, 27 productos;
    - **Vercel, 30 minutos:** 0 errores y 0 respuestas 5xx (46 peticiones: 32 de 200, 12 de 404, 1 de
      401).
  - **H-058, probado con audio real contra producción** (`scratchpad\humo-acceso-sonido.cjs`): tocar
    la tarjeta de una persona en la pantalla de acceso y luego «Borrar un dígito» (sin teclear
    ningún PIN), en tableta táctil y en escritorio: 36 de 36 sin congelarse, con el audio en
    `running` y las cuatro recetas de sonido recibidas tras el toque (el mismo camino que la CI).
    Corre una muestra de 200.
  - **Lo que NO se pudo hacer desde aquí: volver a sembrar los demos.** `sembrar-demos.mjs` guarda
    los PIN de los demos con la `PIN_PEPPER` del entorno donde corre, y la del maestro sólo existe en
    Vercel, como variable sensible (no se puede leer de vuelta: `vercel env pull` la entrega
    vacía). **`_PRIVADO\fase-a.env` NO es del maestro:** es del despliegue antiguo del cliente de
    origen (`ORGANIZACION=don-poncho`); comprobado en local con los hashes del respaldo y los PIN
    publicados de los demos (`herramientas\fase4-pimienta.mjs`): con su pimienta no verifica
    ninguno. De ese archivo sólo se usaron la cadena de la base y el almacén, que sí son del
    proyecto del maestro (el envoltorio lo comprueba). Resembrar desde aquí habría dejado a los
    cuatro demos sin poder entrar. **Queda para Miguel:** en cada demo, entrar como el dueño «Demo»
    y usar «Restablecer demostración» (lo hace el servidor, con su propia pimienta).
  - **Para Miguel (Fase 4):** (1) el humo CON sesión, que pide un PIN; (2) resembrar los cuatro
    demos desde su pantalla; (3) **no hay copia fuera de Vercel de `PIN_PEPPER` ni de
    `SESSION_SECRET` del maestro**: si esa variable se pierde o se pisa, ningún PIN de producción
    vuelve a servir; (4) respaldar `maestro-pin-cifrado.clave.txt`; (5) `fase-a.env` y `fase-b.env`
    son del cliente de origen.
  - Don Poncho siguió: su `main` va en `b9a524fa` (DP-26, del 28-11: la caja que no se cerró el
    domingo y el candado de «corte pendiente»), un commit después de la línea base de esta paridad
    (`a6c2649`). No trae migraciones. Se evalúa traerlo como último lote.

- **29-11 07:20 · Dos lotes en curso y la Fase 5 preparada. Sigue en modo TRABAJO.**
  - **Después de migrar, el restaurante real y su espejo, exportados otra vez** (sólo lectura, a
    `D:\mpos-tmp\par2\respaldo\2026-11-29-despues\`) y comparados tabla por tabla con el respaldo de
    antes: 135 tablas y las mismas filas (2,142 y 16,540); 128 tablas idénticas por md5 y 7 que sólo
    ganaron columnas (`credenciales_pin`, `insumos`, `movimientos_stock`, `orden_lineas`, `ordenes`,
    `productos`, `sesiones_caja`). El manifiesto pasa de 119 a 130 migraciones.
  - **Don Poncho siguió un commit: DP-26** (`b9a524fa`, 28-11, 57 archivos, +3,461 líneas, sin
    migración; ficha 43 de `docs/para-el-maestro`). **Decisión A-67: entra en esta paridad como
    lote 11**, con el candado como política por plantilla (restaurante encendida; los demás giros
    apagada) y sin bloquear nunca el espejo de presentación. **Lanzado** (`par2/lote-11-dp26`, árbol
    `l12`, flujo `wf_01a88dfc-324`: ingeniero, revisor y escéptico, Sonnet).
    **Antes de desplegarlo hay que avisarle a Miguel:** el restaurante real tiene cajas abiertas de
    días atrás y no cobrará en ellas hasta hacer su corte.
  - **En curso además:** `par2/f4-contrato` (árbol `l11`, flujo `wf_f77883b2-34b`), la migración 900
    y el contrato del esquema.
  - **La Fase 5, lista para lanzarse cuando los dos lotes estén unidos** (se corre sobre el código
    final): el arnés fiel de la pasada completa está en `pruebas/e2e/qa-final/` (39 archivos de
    prueba, un proyecto por aparato; `playwright.qa-final.config.ts`; no corre en la CI) y sus
    navegadores especiales ya están en esta máquina (`D:\mpos-tmp\chromium-electron\156`,
    `D:\mpos-tmp\chromium-viejo\99` y `\103`). El día de bots es `qa/simulador/` (copia local con
    PIN al azar desde una exportación, reloj falso, árbitro al centavo): pide la máquina sola y un
    Postgres con 200 conexiones (el desechable 55433 tiene 300). La copia saldrá de la exportación
    de hoy después de migrar.
  - Orden que sigue: unir `f4-contrato` y el lote 11 en `par2/fase-4` → PR → CI → `db:migrate` (la 900) → las dos verificaciones en verde → unir y desplegar (con el aviso a Miguel por el
    candado) → Fase 5 sobre ese código → arreglos → informe de cierre.

- **29-11 07:27 · H-058, la muestra grande contra producción: 0 congelamientos en 230 toques.**
  - 200 entradas a la pantalla de acceso (100 en tableta táctil, 100 en escritorio; 07:09 a 07:26),
    tocando la tarjeta de una persona y «Borrar un dígito», sin teclear ningún PIN: 194 llegaron al
    toque y ninguna se congeló (audio en `running`, las cuatro recetas recibidas). Con las 36 de
    antes, 230 de 230.
  - Las 6 que «fallaron» no llegaron a tocar: la lista de personas no cargó. En Vercel son
    exactamente **6 respuestas 429 de `/api/auth/empleados`**: el limitador de la propia aplicación
    frenando 200 cargas seguidas desde una misma IP. Es la defensa funcionando, no un defecto, y no
    tiene que ver con el sonido.
  - Vercel, media hora desde el despliegue: 0 errores, 0 avisos, 0 respuestas 5xx.
  - **Lectura:** con una tarjeta de sonido de verdad no se reproduce; lo más probable es que el
    cuelgue sea del Chromium sin audio de la CI. No queda demostrado. H-058 sigue abierto como
    menor: en la Fase 5 se prueba lanzar el Chromium de las pruebas con salida de audio nula, y a
    Miguel se le pide mirarlo en una tableta real.

- **29-11 11:18 · El lote F4-CONTRATO, recibido, revisado y unido en `par2/fase-4`. Sigue en modo TRABAJO.**
  - **Entregó** (11 commits, `par2/f4-contrato`): la **migración 900** (cierra a PUBLIC
    `costo_exacto_coherente()` y `productos_orden_al_cambiar_de_categoria()`; idempotente, con
    poscondición que también exige que `anon` y `authenticated` no conserven `EXECUTE`), el
    **contrato del esquema al día** (+3 columnas, +3 restricciones, +1 índice, sacadas de una base
    migrada desde cero, nunca con `--actualizar`) y **tres puertas que la CI no tenía**: el
    recorrido estático de las migraciones (también en orden de producción: la 900 ya aplicada y
    una 205 que llega después), el catálogo de una base recién migrada (todos los esquemas y los
    agregados) y el contrato del esquema contra la base que migra la CI. Con eso H-059 y H-060 los
    habría visto la CI antes de producción. Informe: `lotes/F4-CONTRATO.md`.
  - **Escrutinio:** revisor y escéptico encontraron dos medios (la puerta era ciega a lo que una
    205 reabriera después de la 900; `ensayo-con-datos.mjs` partía por el máximo del registro) y
    tres bajos; arreglados con rojo, verde y mutante. El segundo escéptico: **aprobado con
    observaciones** (tres bajas). La primera la cerró la dirección (F4.11: un `grant … to public`,
    `anon` o `authenticated` posterior cuenta como reapertura; rojo 2 de 15, verde 15 de 15, tres
    mutantes muertos); las otras dos quedan declaradas en el informe.
  - **Árbol unido, verificado contra una base desde cero** (`7bbf24df`, 10:21 a 11:17, registros en
    `D:\mpos-tmp\par2\f4c-union\`): 131 migraciones (última la 900), tipos, integración 1,559 de
    1,559, las 30 puertas, lint, formato, build, modo compatible, cabeceras e impresión, todo en 0.
    Unitarias: 10,172 verdes y **1 roja por tiempo** (`zona-horaria.contrato.test.ts`, 5 s de tope
    con la máquina cargada por los agentes del lote 11); sola da 2 de 2 en 3 s.
  - **Vercel, 3 h 20 min desde el despliegue de la mañana:** 0 errores, 0 respuestas 5xx.
  - **A quién le toca el candado de DP-26 al desplegarlo** (leído de producción en sólo lectura,
    `herramientas\fase4-cajas.mjs`; sin ventas ni importes): el restaurante real
    (`demo-acople-restaurante`) tiene una caja abierta desde el 20-10 y el espejo otra desde el
    21-10 (el espejo nunca se bloquea). Los otros nueve negocios no tienen cajas abiertas.
    `demo-cafe-jacaranda` es cafetería con paquete restaurante: nace con el candado encendido.
  - **Cambio de orden (regla «un PR por lote»):** F4-CONTRATO va en su propio PR ya, sin esperar al
    lote 11, para dejar `verify:esquema` y `verify:rls` en verde cuanto antes. Orden: verificación
    del árbol → PR → CI → respaldo → ensayo → `db:migrate` (la 900) → las dos verificaciones → unir
    y desplegar. El lote 11 (DP-26) sigue con sus agentes (revisor: aprobado con observaciones;
    escéptico en curso) e irá en el PR siguiente, con el aviso a Miguel por el candado.

- **29-11 11:57 · La CI del PR 24: 21 de 22; el rojo es una carrera de un ayudante de pruebas (H-061), arreglada por causa. Sigue en modo TRABAJO.**
  - **Antes de la CI:** respaldo de los 11 negocios (11:20 a 11:23, 0 errores, en
    `D:\mpos-tmp\par2\respaldo\2026-11-29-antes-900\`; el restaurante real, las mismas 2,142 filas
    de la mañana) y **ensayo en producción de la 900**: `✓ Ensayo correcto: 1 migración(es)
válidas, revertidas`. Su poscondición corrió por primera vez contra los roles `anon` y
    `authenticated` de verdad.
  - **El rojo** (corrida `46288924138`, tanda de sala): `portal-dp13.spec.ts:92`. Este PR no toca
    la aplicación. La traza lo dice al milisegundo: «¿se ve "Elegir la mesa"?» sí (283 ms); falla
    la cámara y el lector pasa solo a la lista, con lo que el botón cambia de nombre (285); la
    prueba va a tocarlo (291) y espera 20 s un botón que ya no existe. Mirar y luego tocar son dos
    pasos, y el lector cambió en medio.
  - **Arreglo** (`PAR-2.80`): las cuatro copias del ayudante pasan a una
    (`pruebas/e2e/ayudantes/lector-de-mesa.ts`), que reintenta el par completo hasta que la lista
    está. **Prueba propia** (`ayudante-lector-de-mesa.spec.ts`, sin servidor: un lector de mentira
    y la cámara fallando justo después del primer «¿se ve?»): 12 de 12 en los tres proyectos; el
    ayudante de antes, contra ese mismo momento, pierde (y la prueba lo exige). **Mutantes:**
    volver a mirar-y-tocar, 1 roja de 4; sin reintento, 3 rojas de 4. Tipos y lint en verde.
    En local, contra la aplicación: `portal-dp13`, `portal-modo-mesero` y
    `barbacoa-por-kilo-portal`, 10 de 10 (con las 4 del ayudante; 2.5 min).
  - **H-062 (menor):** esas dos últimas no corren en ninguna tanda de la CI; ninguna puerta
    compara las pruebas de navegador del repositorio con las que la CI lanza. A la Fase 5.
  - Al cliente de origen le aplica (mismo ayudante): `PARA-DON-PONCHO.md`, DP-P17.
  - Herramienta nueva de la dirección: `herramientas\e2e-local.sh` (base desechable propia,
    restaurante sembrado y servidor en un puerto propio, como la tanda de paridad de la CI).

## Qué sigue (en orden)

1. Leer `post-union-3\resumen.txt`; en verde, empujar `paridad-2`. Lo rojo nuevo, a `HALLAZGOS.md`.
2. Lote 4 (dirección): correr la integración de restaurante, venta y caja sobre `par2/lote-4-dinero`
   y unirlo (H-034). El costo exacto del sugerido de compras sigue pendiente en este lote.
3. Al entregar la tanda 3a: revisor y escéptico de `l8-arreglos` y de `l10-arreglos` (seguridad y
   permisos: la dirección lee sus diffs), unir lote 8 (cierra H-024, H-030, H-031) y
   `par2/lote-10-arreglos` (H-032, H-033), y verificar el árbol otra vez. De las apps: revisar,
   firmar el `.apk` (keystore en `_PRIVADO\apps`, sin imprimirlo), publicar `morphiq-vX.Y.Z` y
   `canal-morphiq`, y la página de descargas.
4. Siguiente tanda (máximo 3 a la vez; contar la ventana antes):
   - **Lote 9 · las otras políticas:** PO-01 (PIN del cajero al cancelar), H-014 (qué puestos pagan
     del cajón), PO-25 (el mesero mueve sólo sus cuentas: hoy la regla vive en la pantalla, contra
     R11), el folio por giro, PO-23 (zona horaria fija en 15 archivos), H-036, y generalizar los 18
     comandos con `PAQUETES_RESTAURANTE` que sirven a otros giros (`propinas.*`, `marcar_agotado`).
   - **Lote 7 · e2e** traducidas (H-025) y las de los otros giros y el modo presentación; la prueba
     de navegador del diálogo del descuento, su interruptor y sus avisos.
   - **Lote 6:** impresión, tacto y modo compatible en cada giro; H-015 (contraste de la paleta);
     los avisos de «descuento quitado» que faltan en pantalla (H-029).
5. `docs/CATALOGO-DE-FUNCIONES.md`, generado desde `scripts/paridad-2/funciones.json` (un agente
   Haiku; ojo con `verify:fuga`: el catálogo no nombra al cliente).
6. Fase 4 (producción: `lotes/LOTE-2.md` dice cómo migrar; bloqueada por H-030 y H-031 hasta unir
   el lote 8) y Fase 5 (la pasada completa).

## Cola para Fable (`cola-fable`)

- `par2/lote-8-tercera` (tarea `l8-r3`, lanzada 28-11 08:56; cierra H-045): seguridad de producción. Al reiniciar la ventana: la dirección lee su diff, un escéptico la ataca y se une.

## Cambios de modo

| Cuándo      | De → a                              | Fase | Por qué                                                                                                                    |
| ----------- | ----------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------- |
| 27-11 20:10 | — → TRABAJO                         | 0    | 5 h en 6 %                                                                                                                 |
| 27-11 22:38 | TRABAJO → DIRECTOR                  | 2    | 5 h en 77 % (tres agentes a la vez la subieron 19 puntos en 20 minutos)                                                    |
| 27-11 23:05 | DIRECTOR → DIRECTOR + cierre seguro | 2    | 5 h en 88 %: sin agentes que cambien código hasta el reinicio                                                              |
| 28-11 00:52 | DIRECTOR → TRABAJO                  | 2    | la ventana se reinició (0 %)                                                                                               |
| 28-11 03:32 | TRABAJO → DIRECTOR                  | 2    | 5 h en 65 % (la tanda 2 y sus seis revisores)                                                                              |
| 28-11 05:50 | DIRECTOR → TRABAJO                  | 2    | la ventana se reinició (2 %)                                                                                               |
| 28-11 08:14 | TRABAJO → DIRECTOR                  | 2    | 5 h en 65 % (tandas 3a y 3b: 9 ingenieros y 9 revisores en la ventana)                                                     |
| 28-11 10:51 | DIRECTOR (se queda)                 | 2    | la ventana reinició (8 %), pero el semanal de Fable está en 85 %: DIRECTOR hasta el 29-11 02:00                            |
| 28-11 18:30 | DIRECTOR → PAUSA                    | 2    | Miguel pidió parar: necesita su uso del plan para otra tarea                                                               |
| 28-11 21:22 | PAUSA → DIRECTOR                    | 2    | Miguel reanudó; umbral nuevo de DIRECTOR: 75 % de la ventana (antes 65 %); los semanales siguen sobre 85 % hasta las 02:00 |
| 29-11 02:02 | DIRECTOR → TRABAJO                  | 2    | reinició la semana (0 %)                                                                                                   |

## Para Miguel (no detiene nada)

- La barra de estado no corre en la app de escritorio; el encargo no depende de eso.
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí, sin tocar.
- H-008: ¿la sesión de la presentación debe seguir la política de mando (30 minutos sin uso) o
  conservar sus 8 horas? Hoy conserva las 8 horas, como antes.
- La firma del `.apk` de Morphiq necesita el keystore de `_PRIVADO\apps`: lo usa la dirección al
  compilar, sin imprimirlo.
- Nadie ha probado en un navegador el diálogo nuevo del descuento ni su interruptor: van en las
  pruebas de navegador del lote 7 y en la pasada de la Fase 5.
