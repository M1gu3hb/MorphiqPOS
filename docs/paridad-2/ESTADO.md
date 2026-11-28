# PAR-2 · ESTADO

**Si te compactaste o te retoman: lee esto primero y sigue desde «Qué sigue».**
Se actualiza después de cada paso. Horas de CDMX.

- Encargo: PAR-2 (el maestro al nivel de POS Don Poncho en restaurante, y luego la pasada completa).
- Última actualización: **27-11-2026, 21:45**.
- Fase en curso: **Fase 2** (la paridad por lotes). Lote 0 hecho; lotes 1 y 5 con agentes; lote 2 y H-006 con la dirección.
- Modo: **TRABAJO** (5 h: 51 %, reinicia 28-11 00:50; 7 d: 38 %; 7 d Fable: 55 %).

## Dónde está cada cosa (laptop)

| Qué                                           | Dónde                                                                      | Nota                                                                                             |
| --------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Este archivo y la rama de integración         | `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\m` · rama `paridad-2` (en GitHub) | worktree del director; aquí se integra todo                                                      |
| Lote 1 (agente)                               | `.work\par2\l1` · rama local `par2/lote-1-nombres`                         | bases `par2_l1*`                                                                                 |
| Lote 5 (agente)                               | `.work\par2\l5` · rama local `par2/lote-5-pantallas`                       |                                                                                                  |
| Maestro en `main` sin cambios (línea base)    | `.work\par2\base`                                                          | bases `par2_m`, `par2_m_integ`, `par2_m_204`                                                     |
| Maestro, checkout de Miguel                   | `D:\MIS PROYECTOS\MORPHIQ POS\MorphiqPOS` · `main`                         | no se trabaja aquí (7 worktrees viejos en `.claude/worktrees`)                                   |
| Don Poncho, sólo lectura                      | `.work\par2\dp` (clon en `a6c2649`) y el remoto `donponcho` del maestro    | push deshabilitado en los dos; bases `par2_dp*`                                                  |
| Ensayos (desechables)                         | `.work\par2\ensayo-a`, `ensayo-b` · ramas `ensayo/ruta-a`, `ensayo/ruta-b` | se pueden borrar                                                                                 |
| Entregables de los agentes                    | `.work\par2\resumenes\`                                                    | resúmenes, `funciones.json`, `renombres.json`, `politicas.json`, `f1-*.md`, `f0-linea-base.md`   |
| Herramientas de la dirección (fuera del repo) | `.work\par2\herramientas\`                                                 | `resolver.mjs` (choques por trozo), `estado-de-choques.mjs`, la copia de trabajo de este archivo |
| Mediciones                                    | `D:\mpos-tmp\par2\`                                                        | `ensayos\`, `tc0..tc2\` (tipos por paquete)                                                      |
| Postgres desechable                           | `127.0.0.1:55433` (clúster en `.work\pg\data`)                             | arrancar: `pg_ctl -D ".work/pg/data" start` (sin tubería: se cuelga)                             |
| Monitor de uso                                | `C:\Users\mighu\.claude\morphiq-uso.json`                                  | se llena con `get_usage` (PAR2-D1)                                                               |

Entorno de cada shell Bash: `source "/d/MIS PROYECTOS/MORPHIQ POS/.work/env.sh"`.

## Decisiones de la dirección (las grandes van además en `DECISIONES.md`)

- **PAR2-D1 · El uso se lee con `get_usage`** (la app de escritorio no ejecuta el «status line»).
  La semanal de Fable por encima de 85 % también manda a modo DIRECTOR.
- **PAR2-D2 · Ruta A en bloque** (A-60, ADR 0002): fusión de tres vías con base `6ade1d9`, el
  maestro como tronco, rama `paridad-2`; a `main` entra un solo PR después de migrar.
- **PAR2-D3 · Skills.** La dirección carga sólo las que rigen su trabajo; cada agente, las de su papel.
- **PAR2-D4 · Los documentos de Don Poncho no se copian**; su código de QA (`qa/`) sí entra.
- **PAR2-D5 · Política → configuración, con el valor por omisión según el giro.** En el giro
  restaurante, el valor de Don Poncho; en los giros de mostrador y salón, el que ya tenían en el
  maestro. Nadie cambia de comportamiento sin pedirlo. (Pendiente de escribir en `DECISIONES.md`
  junto con la primera política: los descuentos, H-006.)
- **PAR2-D6 · La 188 de Don Poncho no entra** (apaga los demos de la 042 en una base nueva; en el
  maestro los demos son el producto). El número queda vacío a propósito. (Pendiente: A-61 en
  `DECISIONES.md` y su prueba de contrato, lote 2.)
- **PAR2-D7 · Lo que Don Poncho borró y nadie importa, se borra**; lo que es de lo multigiro, se queda.

## Hecho

- **Fase 0.** Monitor de uso. Repos al día. Instalaciones en verde. `docs/paridad-2/` abierto.
- **Fase 1.** Mediciones, ADR 0002 y A-60, `MAPA.md` generado (con su §9: 90 funciones), `PLAN.md`,
  16 resúmenes de documentos, catálogo de funciones, 61 renombres de DP-2, 32 políticas (5 por
  volver configuración) y la lista de la fuga del cliente.
- **Fase 2 · lote 0.** `PAR-2.2` (`c21a7b6`): la importación mecánica, 1,938 archivos, 48 con marcas.
  `PAR-2.3`: el lockfile. `ORIGEN-PAR2.md` y `CHOQUES.md`.
- **Fase 2 · choques.** `PAR-2.4` (`25ff812`): 45 de 48 resueltos. `PAR-2.5` (`40ceead`): H-012
  arreglado con prueba y 4 mutantes (la raíz del dueño general se renueva al usar su contexto).
- **Medido:** tras los choques, `contracts`, `domain`, `data` y `ui` compilan en cero; `app` 16
  errores (13 de nombres) y `web` 12. Unitarias de corte, marca, sesión, carrito y configuración:
  420 de 423 (las 3 rojas son H-013).

## En curso (agentes)

- `linea-base` (flujo `wf_dc2e9dcd-96b`, Sonnet): `pnpm verify` del maestro en `main`, unitarias e
  integración de Don Poncho y la convivencia del código viejo con la base en la 204 →
  `resumenes\f0-linea-base.md`. Sus otros dos compañeros ya entregaron.
- `lote-1-nombres` y `lote-5-pantallas` (flujo `wf_0eddafdd-7a4`, Sonnet, lanzados 21:40): ver
  `PLAN.md`. Entregan commits en su rama y `docs/paridad-2/lotes/LOTE-<n>.md`. **No publican.**
  Al terminar: la dirección revisa el diff (lo de dinero y permisos, línea por línea), lanza
  revisor y escéptico, y une a `paridad-2` con `git merge --no-ff`.
- Si se cortan: `Workflow({scriptPath, resumeFromRunId})` con esos run id, o relanzar el lote
  sobre su misma rama (el brief está en el guion del flujo, en la carpeta de la sesión).

## Qué sigue (en orden)

1. **Lote 2 (dirección):** migraciones. Comprobar byte por byte 189–197, 201 y 204 contra Don
   Poncho, prueba de contrato de la 188 ausente, `verify:esquema` y `verify:rls` contra una base
   desde cero en la 204, A-61, y el resultado de la convivencia que traiga `linea-base`.
2. **H-006 (dirección):** la política de descuentos (`siempre` / `sobre el tope`) en
   `descontarLaOrden`, con el valor por omisión según el giro, y el diálogo `DescuentoDeVenta` en
   dos modos. Prueba primero. Detalle en `HALLAZGOS.md`.
3. Unir los lotes 1 y 5 cuando entreguen. Luego: lote 4 (integración de todos los giros en verde,
   con la tabla de rojas que traiga el lote 1), lote 7 (e2e traducidas), lote 8 (guiones con
   `--org`), lote 9 (las otras 4 políticas), lote 10 (puertas: quedan con marcas
   `.github/workflows/verificar.yml`, `scripts/verificar-acople.mjs`, `scripts/aspecto-permitido.json`;
   regenerar `matriz-de-permisos.json` y `aislamiento.json`; la puerta contra la fuga del cliente).
4. F0.4 pendiente: instalar en el usuario las skills que faltan (`systematic-debugging`,
   `verification-before-completion`, `test-driven-development`, `webapp-testing`), leyendo antes su
   `SKILL.md` completo.
5. Fases 3 (apps), 4 (producción) y 5 (la pasada completa): ver `PLAN.md`.

## Cola para Fable (`cola-fable`)

Nada todavía (se trabaja en modo TRABAJO).

## Cambios de modo

| Cuándo      | De → a      | Fase | Por qué    |
| ----------- | ----------- | ---- | ---------- |
| 27-11 20:10 | — → TRABAJO | 0    | 5 h en 6 % |

## Para Miguel (no detiene nada)

- La barra de estado no corre en la app de escritorio; el encargo no depende de eso.
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí, sin tocar.
- H-008: ¿la sesión de la presentación debe seguir la política de mando (30 minutos sin uso) o
  conservar sus 8 horas? Hoy conserva las 8 horas, como antes.
