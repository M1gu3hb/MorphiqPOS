# ADR 0002 — PAR-2: cómo entra al maestro lo que POS Don Poncho hizo después de la PAR-1

- **Estado:** **ACEPTADO** — decidido por la dirección del encargo PAR-2 (el encargo delega la
  elección: «elige con la evidencia»). Registrado como **A-60** en `/DECISIONES.md`
- **Fecha:** 2026-11-27
- **Tarea:** PAR-2, Fase 1
- **Bloquea:** la Fase 2 (la paridad por lotes)

---

## 1. Contexto

El maestro (`main` = `0dabd47`) y POS Don Poncho (`main` = `a6c2649`) se separaron en `5f4534c`.
La PAR-1 trajo al maestro, adaptado al multigiro, lo de Don Poncho hasta `6ade1d9`. Desde ahí Don
Poncho sumó un mes de trabajo sobre el restaurante.

Medido el 27-11-2026 (comandos en el §5):

- Don Poncho no comparte historia de git con el maestro: su raíz `cf12dcd` importa el árbol de
  `5f4534c` (más tres archivos propios).
- `6ade1d9..a6c2649`: 101 commits, **58 de primer padre** (cada uno un PR entero, de hasta 262
  archivos), **2,155 archivos** (1,564 nuevos, 579 cambiados, 12 borrados), +255,921 / −9,772 líneas.
- Migraciones nuevas: 189 a 197, 201 y 204 (11 archivos).
- El maestro difiere de `6ade1d9` en 1,481 archivos: lo multigiro que Don Poncho quitó, lo que la
  PAR-1 adaptó y lo que el maestro agregó (la lista de espera).

## 2. Las rutas, medidas

| Ruta                                 | Qué es                                                                                | Choques medidos                                                                                                                                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A · commit por commit**            | `git cherry-pick` de cada commit de primer padre posterior a `6ade1d9`, como la PAR-1 | **107 en los primeros 11 de 58** (5, 40, 21, 0, 1, 0, 2, 37, 1, 0, 0), y eso tomando entero el archivo de Don Poncho en cada choque, lo que esconde los siguientes                                                                                          |
| **B · reconstruir sobre Don Poncho** | partir de `a6c2649`, revertir DP-2b a DP-2g y fusionar el maestro con base `5f4534c`  | **28** en las seis reversiones (0, 3, 4, 3, 14, 4) **+ 159** en la fusión (76 agregar/agregar, 82 de contenido, 1 modificar/borrar) = **187 en dos rondas**; 43 en `apps/web/src`, 36 en `packages/app`, 18 en `heredado`                                   |
| **A′ · en bloque**                   | **una** fusión de tres vías: base `6ade1d9`, nuestro = el maestro, suyo = `a6c2649`   | **137**: 114 de contenido (**74 en `pruebas/e2e`**, 11 en `packages/app`, 10 en `apps/web/src`, 8 en `heredado`, 3 en `apps/web/app`, 8 guiones y sueltos), 20 modificar/borrar (16 son documentos y retratos de Don Poncho), 2 agregar/agregar, 1 de lugar |

Lo que dicen los números:

- **A cuesta más cada commit que pasa.** Los commits de Don Poncho ya no son los cambios chicos de la
  PAR-1: son PR enteros, y los archivos calientes chocan una y otra vez. Con 11 de 58 ya va en 107.
- **B choca el doble en el núcleo** y en dos rondas. Los 76 agregar/agregar son los archivos que la
  PAR-1 ya trajo: con base `5f4534c` git no sabe que son el mismo archivo. Además deja como tronco el
  árbol podado de Don Poncho, y habría que reconciliar a mano sus puertas, su CI y sus documentos
  reducidos contra los del maestro.
- **A′ es A con la base correcta.** `6ade1d9` es exactamente lo que el maestro ya tiene de Don
  Poncho. Con esa base, de los 2,155 archivos sólo 137 chocan, y 74 de ésos son pruebas de navegador
  cuyo choque es el cambio de nombres que la PAR-1 ya documentó (`prueba-restaurante` →
  `demo-acople-restaurante`, etc.). En el núcleo quedan unos 40.
- La brecha de fondo (el código de los otros giros contra un mes de cambios del núcleo) es **la
  misma** en las tres rutas: no la decide la ruta, la cierran los tipos, las pruebas y las puertas.

## 3. Decisión

**Ruta A′: una sola fusión de tres vías con base `6ade1d9`, con el maestro como tronco.**

1. **El tronco es el maestro.** Se conservan su historia, sus puertas completas, su CI, sus giros, el
   modo presentación, el dueño general, el selector de modelos y los demos. Nada se «revierte»: lo
   que Don Poncho quitó nunca salió del maestro.
2. **Una rama de integración, `paridad-2`**, que sale de `main`. Lo de Don Poncho entra como **un
   commit de importación** (sin su historia de git: es de un cliente), producido por un guion
   (`scripts/paridad-2/importar.mjs`) y descrito en `ORIGEN-PAR2.md`: de qué commits sale cada cosa.
3. **El commit de importación es mecánico y reproducible.** Lleva la fusión tal como la calcula git,
   con las marcas de choque (estilo `zdiff3`, con la base a la vista) en los archivos que chocan, y
   **sin** lo que es del cliente (regla por ruta en `scripts/paridad-2/reglas.mjs`: su marca, su
   menú, sus documentos, sus guiones atados a su organización). Toda decisión humana va en commits
   posteriores, uno por choque o por grupo, para que el revisor y el escéptico vean exactamente qué
   se resolvió y cómo.
4. **Los lotes de la Fase 2 son por zona y en orden de dependencia** (migraciones y esquema →
   dominio y contratos → comandos → pantallas → pruebas → guiones → políticas → puertas y
   documentos), no por commit de Don Poncho. Cada lote es un PR hacia `paridad-2` con las pruebas que
   lo cierran escritas en `PLAN.md`.
5. **La puerta a `main` es un solo PR** (`paridad-2` → `main`) con la CI completa en verde, y sólo
   **después** de migrar la base de producción (la lección de la PAR-1: el código que lee tablas
   nuevas no llega a `main` antes que su migración, porque `main` se despliega solo).
6. Lo de dinero, permisos, PIN, seguridad y migraciones lo resuelve o lo revisa la dirección; el
   resto, los agentes, con revisor y escéptico.

## 4. Consecuencias y riesgos

| Riesgo                                                                                             | Cómo se cierra                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Una fusión limpia para git puede estar mal (los dos lados cambiaron el archivo en zonas distintas) | `MAPA.md` lista esos archivos («CHOQUE · fusión limpia»); se revisan, y los cierran `typecheck`, las pruebas de todos los giros y las puertas completas del maestro |
| El commit de importación no se puede bisecar por commit de Don Poncho                              | `ORIGEN-PAR2.md` y el remoto `donponcho` (sólo lectura) conservan la correspondencia; cada función queda en `docs/CATALOGO-DE-FUNCIONES.md` con su prueba           |
| La CI de `paridad-2` está roja hasta que cierran los lotes                                         | cada lote declara las pruebas que lo cierran; el PR a `main` exige la CI entera                                                                                     |
| `main` recibe todo de un golpe                                                                     | respaldo, ensayo de la migración en una copia, prueba de que el código viejo convive con la base en la 204, migrar, fusionar, humo por giro y del modo presentación |
| Se cuela algo del cliente                                                                          | las reglas por ruta, una prueba que falla si aparece «don-poncho» o el prefijo «DP» fuera de los documentos de la paridad, y la revisión del escéptico              |

## 5. Cómo se midió (para repetirlo)

Con el remoto `donponcho` traído en el maestro:

```bash
# A′ · en bloque
git merge-tree --write-tree --merge-base=6ade1d9 main donponcho/main

# B · paso 1: las seis reversiones, en una rama desechable sobre a6c2649
for c in a5624d7 dad8d37 d82d863 d2f4a84 d0d56ca d5793ab; do git revert --no-commit $c; …; done
# B · paso 2: la fusión del maestro con base en el origen
git merge-tree --write-tree --merge-base=5f4534c main ensayo/ruta-b

# A · commit por commit, en una rama desechable sobre main
for c in $(git rev-list --reverse --first-parent 6ade1d9..donponcho/main | head -11); do
  git cherry-pick --no-commit [-m 1] $c; …
done
```

Las salidas completas quedaron en la laptop, en `D:\mpos-tmp\par2\ensayos\`. Las ramas
`ensayo/ruta-a` y `ensayo/ruta-b` son locales y desechables: no se suben.

Lo que no se midió, y por qué: cuántas pruebas de los otros giros rompe cada ruta. Para correrlas
hace falta un árbol que compile, y llegar a él es justo el trabajo de la ruta elegida; como la
brecha de fondo es la misma en las tres, ese número no cambia la elección. Se mide en el primer lote
de la Fase 2 y se anota en `HALLAZGOS.md`.
