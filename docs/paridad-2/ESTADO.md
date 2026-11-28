# PAR-2 · ESTADO

**Si te compactaste o te retoman: lee esto primero y sigue desde «Qué sigue».**
Se actualiza después de cada paso. Horas de CDMX.

- Encargo: PAR-2 (el maestro al nivel de POS Don Poncho en restaurante, y luego la pasada completa).
- Última actualización: **27-11-2026, 22:20**.
- Fase en curso: **Fase 2** (la paridad por lotes). Lotes 0 y 2 hechos; lotes 1 y 5 y H-006 con
  agentes (3 a la vez: no cabe otro).
- Modo: **TRABAJO**, a punto de pasar a DIRECTOR (5 h: 58 %, reinicia 28-11 00:50; 7 d: 39 %;
  7 d Fable: 56 %).

## Dónde está cada cosa (laptop)

| Qué                                           | Dónde                                                                      | Nota                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Este archivo y la rama de integración         | `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\m` · rama `paridad-2` (en GitHub) | worktree del director; aquí se integra todo                                                    |
| Lote 1 (agente)                               | `.work\par2\l1` · rama local `par2/lote-1-nombres`                         | bases `par2_l1*`                                                                               |
| Lote 5 (agente)                               | `.work\par2\l5` · rama local `par2/lote-5-pantallas`                       |                                                                                                |
| H-006 (agente)                                | `.work\par2\h006` · rama local `par2/h006-descuentos`                      | base `par2_h006`; **cola-fable**                                                               |
| Lote 2 (dirección)                            | base `par2_l2` (el maestro desde cero en la 204)                           | informe en `docs/paridad-2/lotes/LOTE-2.md`                                                    |
| Maestro en `main` sin cambios (línea base)    | `.work\par2\base`                                                          | bases `par2_m`, `par2_m_integ`, `par2_m_204`                                                   |
| Maestro, checkout de Miguel                   | `D:\MIS PROYECTOS\MORPHIQ POS\MorphiqPOS` · `main`                         | no se trabaja aquí (7 worktrees viejos en `.claude/worktrees`)                                 |
| Don Poncho, sólo lectura                      | `.work\par2\dp` (clon en `a6c2649`) y el remoto `donponcho` del maestro    | push deshabilitado en los dos; bases `par2_dp*`                                                |
| Ensayos (desechables)                         | `.work\par2\ensayo-a`, `ensayo-b` · ramas `ensayo/ruta-a`, `ensayo/ruta-b` | se pueden borrar                                                                               |
| Entregables de los agentes                    | `.work\par2\resumenes\`                                                    | resúmenes, `funciones.json`, `renombres.json`, `politicas.json`, `f1-*.md`, `f0-linea-base.md` |
| Herramientas de la dirección (fuera del repo) | `.work\par2\herramientas\`                                                 | `resolver.mjs` (choques por trozo), `estado-de-choques.mjs`                                    |
| Mediciones                                    | `D:\mpos-tmp\par2\`                                                        | `ensayos\`, `tc0..tc2\` (tipos por paquete), esquemas volcados                                 |
| Postgres desechable                           | `127.0.0.1:55433` (clúster en `.work\pg\data`)                             | arrancar: `pg_ctl -D ".work/pg/data" start` (sin tubería: se cuelga)                           |
| Monitor de uso                                | `C:\Users\mighu\.claude\morphiq-uso.json`                                  | se llena con `get_usage` (PAR2-D1)                                                             |

Entorno de cada shell Bash: `source "/d/MIS PROYECTOS/MORPHIQ POS/.work/env.sh"`.

**Regla de la casa para quien escribe comandos:** nunca texto con comillas invertidas dentro de un
comando de shell (el shell lo ejecuta). Los archivos se escriben con la herramienta de archivos y
los mensajes de commit van en un archivo (`git commit -F`).

## Decisiones de la dirección (las grandes van además en `DECISIONES.md`)

- **PAR2-D1 · El uso se lee con `get_usage`** (la app de escritorio no ejecuta el «status line»).
  La semanal de Fable por encima de 85 % también manda a modo DIRECTOR.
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
  en verde; 37 de 41 puertas (las 4 rojas piden el proyecto de producción o son hallazgos viejos de
  `verify:acople`). Don Poncho: 7,646 unitarias en verde; integración 1,264 de 1,265 (la roja es
  suya: DP-P1 en `PARA-DON-PONCHO.md`).
- **Fase 2 · lote 0.** `PAR-2.2` (`c21a7b6`): la importación mecánica, 1,938 archivos, 48 con marcas.
  `PAR-2.3`: el lockfile. `ORIGEN-PAR2.md` y `CHOQUES.md`.
- **Fase 2 · choques.** `PAR-2.4` (`25ff812`): 45 de 48 resueltos. `PAR-2.5` (`40ceead`): H-012
  arreglado con prueba y 4 mutantes (la raíz del dueño general se renueva al usar su contexto).
- **Fase 2 · lote 2.** `PAR-2.7` (`e9339d0`): las 11 migraciones fijadas byte por byte, la 188 fuera
  (A-61), base desde cero en la 204 con el esquema idéntico al de Don Poncho, y la convivencia del
  código de `main` con la base en la 204. Informe: `lotes/LOTE-2.md`.
- **Medido:** tras los choques, `contracts`, `domain`, `data` y `ui` compilan en cero; `app` 16
  errores (13 de nombres) y `web` 12. Unitarias de corte, marca, sesión, carrito y configuración:
  420 de 423 (las 3 rojas son H-013).

## En curso (agentes) — 3 a la vez, el máximo

- `lote-1-nombres` y `lote-5-pantallas` (flujo `wf_0eddafdd-7a4`, Sonnet, lanzados 21:40).
- `h006-descuentos` (flujo `wf_e57f9162-2dc`, Sonnet, lanzado 22:10): la política de descuentos por
  negocio. Es dinero y permisos: **no se une**; queda en `cola-fable`.
- Los tres entregan commits en su rama y `docs/paridad-2/lotes/<lote>.md`. **No publican.** Al
  terminar cada uno: la dirección mira su resumen y su diff, lanza revisor y escéptico (Sonnet,
  sólo lectura) y une a `paridad-2` con una fusión sin avance rápido, salvo lo de `cola-fable`.
- Si se cortan: relanzar el flujo con su guion y su run id (están en la carpeta de la sesión), o
  relanzar el lote sobre su misma rama.

## Qué sigue (en orden)

1. Cuando entregue un agente: revisar, revisor + escéptico, unir (o `cola-fable`), y ocupar su
   lugar con el siguiente de esta lista:
   - **Fase 3 · apps** (`morphiq-pos-apps`, repo PÚBLICO: cero secretos): `clientes/morphiq.json`
     (marca Morphiq, dominio de producción del proyecto `morphiqpos`, `canal-morphiq`), descargas
     por cliente, pruebas con el puente simulado. La firma del `.apk` (keystore en `_PRIVADO`) y
     publicar los releases `morphiq-vX.Y.Z` los hace la dirección.
   - **Lote 10 · puertas:** quedan con marcas `.github/workflows/verificar.yml`,
     `scripts/verificar-acople.mjs` y `scripts/aspecto-permitido.json`; regenerar
     `matriz-de-permisos.json` y `aislamiento.json`; la cuenta de `verificar-lecturas.mjs`; la puerta
     nueva contra la fuga del cliente (`resumenes\f1-fuga-del-cliente.md` §5); el trabajo de CI
     `modelo: caja`, que apunta a un demo que no existe.
   - **Lote 8 · guiones de producción con `--org`:** hoy 12 guiones aceptan sólo «Don Poncho o un
     restaurante de prueba» y traen `don-poncho` por omisión; **borran datos**: sin `--org`
     explícito se niegan. También `scripts/lib/plan-del-menu` y `leer-el-menu`: genéricos o fuera.
   - **Lote 4 · integración de todos los giros** con la tabla de rojas que traiga el lote 1.
   - **Lote 9 · las otras políticas:** PO-01 (PIN del cajero al cancelar), PO-25 (el mesero mueve
     sólo sus cuentas: hoy la regla vive en la pantalla y el servidor deja pasar, contra R11),
     PO-23 (zona horaria fija en 15 archivos) y PO-32 (marca por omisión). Y generalizar los 18
     comandos que declaran `PAQUETES_RESTAURANTE` y sirven a otros giros (`propinas.*`,
     `catalogo.marcar_agotado`).
   - **Lote 7 · e2e** traducidas y las de los otros giros; **lote 6** impresión, tacto y modo
     compatible en cada giro.
2. Al volver a modo TRABAJO: revisar y unir la `cola-fable`.
3. F0.4 pendiente: instalar en el usuario las skills que faltan (`systematic-debugging`,
   `verification-before-completion`, `test-driven-development`, `webapp-testing`), leyendo antes su
   `SKILL.md` completo (tarea para un Haiku).
4. Fases 4 (producción: `lotes/LOTE-2.md` dice cómo migrar) y 5 (la pasada completa).

## Cola para Fable (`cola-fable`)

| Rama                   | Qué                                                                                       | Estado                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `par2/h006-descuentos` | H-006: la política de descuentos (`descuento_siempre_pide_pin`) y el diálogo en dos modos | el agente trabajando; al entregar: revisor + escéptico, y espera la revisión de la dirección |

## Cambios de modo

| Cuándo      | De → a      | Fase | Por qué    |
| ----------- | ----------- | ---- | ---------- |
| 27-11 20:10 | — → TRABAJO | 0    | 5 h en 6 % |

## Para Miguel (no detiene nada)

- La barra de estado no corre en la app de escritorio; el encargo no depende de eso.
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí, sin tocar.
- H-008: ¿la sesión de la presentación debe seguir la política de mando (30 minutos sin uso) o
  conservar sus 8 horas? Hoy conserva las 8 horas, como antes.
- La firma del `.apk` de Morphiq necesita el keystore de `_PRIVADO\apps`: lo usa la dirección al
  compilar, sin imprimirlo.
