# PAR-2 · ESTADO

**Si te compactaste o te retoman: lee esto primero y sigue desde «Qué sigue».**
Se actualiza después de cada paso. Horas de CDMX.

- Encargo: PAR-2 (el maestro al nivel de POS Don Poncho en restaurante, y luego la pasada completa).
- Última actualización: **27-11-2026, 20:57**.
- Fase en curso: **Fase 2, lote 0** (la importación). Fase 1 hecha; de la Fase 0 falta lo marcado.
- Modo: **TRABAJO** (5 h: 18 %, reinicia 28-11 00:50; 7 d: 34 %; 7 d Fable: 50 %).

## Dónde está cada cosa (laptop)

| Qué                                        | Dónde                                                                                     | Nota                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Este archivo y la rama de integración      | `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\m` · rama `paridad-2` (sale de `main` `0dabd47`) | worktree LIMPIO del maestro; aquí se integra todo                    |
| Maestro, checkout de Miguel                | `D:\MIS PROYECTOS\MORPHIQ POS\MorphiqPOS` · `main`                                        | no se trabaja aquí: tiene 7 worktrees viejos en `.claude/worktrees`  |
| Maestro en `main` sin cambios (línea base) | `.work\par2\base` (lo crea el agente `linea-base`)                                        | para comparar contra la paridad                                      |
| Don Poncho, sólo lectura                   | `.work\par2\dp` · clon de GitHub en `a6c2649`, push deshabilitado                         | el checkout de Miguel (`POS Don Poncho`) NO se toca                  |
| Don Poncho dentro del maestro              | remoto `donponcho` (sólo fetch; push = `NO-SE-EMPUJA-A-DON-PONCHO`)                       | `donponcho/main` = `a6c2649`                                         |
| Ensayos (desechables)                      | `.work\par2\ensayo-a` y `ensayo-b` · ramas locales `ensayo/ruta-a`, `ensayo/ruta-b`       | nunca se suben; se pueden borrar                                     |
| Entregables de los agentes                 | `.work\par2\resumenes\`                                                                   | 16 resúmenes (Haiku) + lo de «En curso»                              |
| Mediciones de los ensayos                  | `D:\mpos-tmp\par2\ensayos\`                                                               | salidas de `git merge-tree`, reversiones y cherry-picks              |
| Postgres desechable                        | `127.0.0.1:55433` (clúster en `.work\pg\data`)                                            | arrancar: `pg_ctl -D ".work/pg/data" start` (sin tubería: se cuelga) |
| Monitor de uso                             | `C:\Users\mighu\.claude\morphiq-uso.mjs` → `morphiq-uso.json`                             | ver PAR2-D1                                                          |

Entorno de cada shell Bash: `source "/d/MIS PROYECTOS/MORPHIQ POS/.work/env.sh"`.

## Decisiones de la dirección (las grandes van además en `DECISIONES.md`)

- **PAR2-D1 · El uso se lee con `get_usage`.** La app de escritorio no ejecuta el «status line»
  (guion y configuración quedaron puestos y probados a mano). La herramienta de la sesión da la
  ventana de 5 h, la semanal y la semanal de Fable; se copia a `morphiq-uso.json` en cada revisión.
  La semanal de Fable por encima de 85 % también manda a modo DIRECTOR.
- **PAR2-D2 · Ruta A en bloque** (A-60, ADR 0002): una fusión de tres vías con base `6ade1d9`, el
  maestro como tronco, en la rama `paridad-2`; a `main` entra un solo PR después de migrar.
- **PAR2-D3 · Skills.** La dirección carga sólo las que rigen su trabajo; cada agente carga las de
  su papel. Así no se gasta la ventana en skills que la dirección no usa.
- **PAR2-D4 · Los documentos de Don Poncho no se copian** (bitácora, decisiones, reportes, fichas,
  evidencia de QA): se citan, como en la PAR-1. Su código de QA (`qa/`: el simulador de bots y el
  oráculo de dinero) sí entra: lo necesita la Fase 5.

## Hecho

- **Fase 0.** Monitor de uso (PAR2-D1). Los tres repos al día. `pnpm install --frozen-lockfile` en
  verde en el maestro y en Don Poncho. `docs/paridad-2/` abierto.
- **Fase 1.**
  - Mediciones: Don Poncho `6ade1d9..a6c2649` = 101 commits (58 de primer padre), 2,155 archivos,
    +255,921 / −9,772; migraciones nuevas 189 a 197, 201 y 204.
  - Ruta A en bloque 137 choques; Ruta B 28 + 159; Ruta A commit por commit 107 en los primeros 11
    de 58. Elegida la A en bloque (ADR 0002, A-60).
  - `MAPA.md` generado: 3,458 archivos distintos; entran 1,259 genéricos y 587 de restaurante;
    1,242 multigiro se quedan; 203 del cliente no entran; 46 choques con marcas y 46 fusiones
    limpias por revisar; 11 borrados por decidir. Falta su §9 (funciones).
  - `PLAN.md` con 11 lotes (se afina al medir lo que rompe la importación).
  - 16 resúmenes de documentación en `.work\par2\resumenes\`.

## En curso

- Flujo `par2-f0f1-base-y-arquitectura` (run `wf_dc2e9dcd-96b`, lanzado 20:45): 3 agentes Sonnet que
  sólo escriben en `.work\par2\resumenes\`:
  - `linea-base`: worktree `.work\par2\base` (main limpio), bases `par2_m`, `par2_dp` y `par2_m_204`;
    `pnpm verify` del maestro, unitarias e integración de Don Poncho, y la convivencia del código
    viejo con la base en la 204 → `f0-linea-base.md`.
  - `funciones-y-renombres`: `funciones.json` (para el §9 del MAPA y el catálogo) y `renombres.json`
    (el codemod inverso de DP-2).
  - `politicas-y-cliente`: `f1-politicas.md`, `politicas.json` y `f1-fuga-del-cliente.md`.
  - Si se cortan: volver a lanzar sólo lo que falte en esa carpeta.

## Qué sigue (en orden)

1. **Lote 0**: `node scripts/paridad-2/importar.mjs` en este worktree (ensayado: entran 1,938
   archivos, 1,453 nuevos, 47 con marcas; 143 se quedan como están), `ORIGEN-PAR2.md`, `CHOQUES.md`,
   commit `PAR-2.2`. Luego medir lo que rompe (`typecheck` por paquete) y afinar `PLAN.md`.
2. Con los entregables de los agentes: copiar `funciones.json` a `scripts/paridad-2/`, regenerar el
   MAPA y lanzar el lote 1 (nombres).
3. Lotes 2 y 3 (la dirección): migraciones y choques de dinero, permisos, PIN y sesión.
4. F0.4 pendiente: instalar en el usuario las skills que faltan (`systematic-debugging`,
   `verification-before-completion`, `test-driven-development` de obra/superpowers y
   `webapp-testing` de anthropics/skills), leyendo antes su `SKILL.md` completo.

## Cola para Fable (`cola-fable`)

Nada todavía.

## Cambios de modo

| Cuándo      | De → a      | Fase | Por qué    |
| ----------- | ----------- | ---- | ---------- |
| 27-11 20:10 | — → TRABAJO | 0    | 5 h en 6 % |

## Para Miguel (no detiene nada)

- La barra de estado no corre en la app de escritorio; si quieres verla, abre la sesión con `claude`
  en una terminal. El encargo no depende de eso.
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí; uno guarda trabajo sin
  integrar («operación entre puestos»). No se tocaron.
