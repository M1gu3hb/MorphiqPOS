# PAR-2 · PLAN

La ruta está decidida en el ADR 0002 (A-60): una fusión de tres vías con base `6ade1d9`, el maestro
como tronco, en la rama de integración `paridad-2`. Los lotes van por zona y en orden de
dependencia. **Este plan se afina al medir lo que rompe la importación (lote 0).**

Quién: **D** = la dirección (Fable); los papeles son los de la Parte 3 del encargo (agentes Sonnet;
Haiku sólo para barridos y documentos). Todo lote pasa por revisor y escéptico antes de unirse.

## Lotes de la Fase 2

| Lote | Qué                                                                                                                                             | Quién                                                | Pruebas que lo cierran                                                                                                                                                            | Estado                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 0    | La importación mecánica (`scripts/paridad-2/importar.mjs`), `ORIGEN-PAR2.md` y `CHOQUES.md`                                                     | D                                                    | el guion es reproducible (mismo árbol en dos corridas); `mapa.mjs --verificar`                                                                                                    | hecho (`PAR-2.2`, `PAR-2.3`)                                   |
| 1    | Los nombres: traducir «prueba» → «demo» en lo que entró (el codemod inverso de DP-2) y mover `negocio-de-prueba/` a `demostracion/`             | Dominio y servidor                                   | cero apariciones de los nombres de Don Poncho fuera de `docs/paridad-2`; `typecheck` no empeora                                                                                   | en curso (agente)                                              |
| 2    | Migraciones 189 a 197, 201 y 204, la decisión de la 188, `esquema-esperado`, RLS                                                                | **D**                                                | base desde cero hasta la 204; `verify:esquema` y `verify:rls` estrictos; hashes iguales a los de Don Poncho; la integración de `main` pasa contra la base en la 204 (convivencia) | hecho en local (`PAR-2.7`, A-61); producción en la Fase 4      |
| 3    | Choques del núcleo con dinero, permisos, PIN y sesión (`packages/app`: identidad, sesión, caja/corte, portal/carrito, reportes; `app/api/auth`) | **D**                                                | las pruebas de esas zonas de los dos lados, en verde; mutantes de cada resolución                                                                                                 | 45 de 48 choques en `PAR-2.4`; H-012 en `PAR-2.5`; falta H-006 |
| 4    | `packages/*` en verde: tipos, unitarias e integración de TODOS los giros                                                                        | Dominio y servidor                                   | `typecheck` de paquetes; `test:unit`; `test:integracion` (tienda, cafetería, ferretería, estética y presentación incluidas)                                                       | pendiente                                                      |
| 5    | Pantallas: choques de `apps/web` (heredado, marca, corte, layout), tipos, lint y las puertas de interfaz                                        | Pantallas                                            | `typecheck` web; `lint`; `verify:primitivas`, `verify:aspecto`, `verify:adopcion`, `verify:estilos`, `verify:tipos-de-pantalla`                                                   | en curso (agente)                                              |
| 6    | Impresión, tacto y modo compatible como piezas del núcleo: que cada giro las use o las ignore sin romperse                                      | Pantallas + Diseño                                   | pruebas de impresión con el puente simulado; arnés táctil; `verify:modo-compatible`; humo de cada giro                                                                            | pendiente                                                      |
| 7    | Las pruebas de navegador de Don Poncho, traducidas, más las de los otros giros y el modo presentación                                           | QA                                                   | `test:e2e` completo como en la CI; galería regenerada                                                                                                                             | pendiente                                                      |
| 8    | Los guiones de producción, genéricos (`--org <slug>`, `--persona`), sin valores de Don Poncho                                                   | Datos                                                | cada guion contra una base desechable con un demo; se niega sin `--org`                                                                                                           | pendiente                                                      |
| 9    | Políticas de Don Poncho → configuración con su valor por omisión                                                                                | Arquitecto + Dominio; lo de permisos lo revisa **D** | una prueba por política en sus dos valores; prueba negativa por rol (R11)                                                                                                         | pendiente                                                      |
| 10   | Puertas completas, CI, la puerta contra la fuga del cliente, documentos y `docs/CATALOGO-DE-FUNCIONES.md`                                       | Seguridad + Documentación; revisa **D**              | `pnpm verify` entero; CI del PR `paridad-2` → `main` en verde                                                                                                                     | pendiente                                                      |

## Después

- **Fase 3 · Apps** (`morphiq-pos-apps`): `clientes/morphiq.json`, `canal-morphiq`, descargas por
  cliente, `.exe` y `.apk`. Pantallas + Despliegue.
- **Fase 4 · Producción**: respaldo, migrar (sólo en modo TRABAJO), variables de Vercel, PR a
  `main`, humo, resembrar los demos. Datos + Despliegue; revisa **D**.
- **Fase 5 · La pasada completa** al restaurante del maestro, con el arnés táctil y un día de bots.

## Reglas del plan

- El código que lee tablas nuevas no llega a `main` antes que su migración: por eso a `main` entra
  un solo PR, después de migrar.
- En modo DIRECTOR, los lotes 2 y 3 y lo de permisos del 9 se quedan en su rama con la etiqueta
  `cola-fable` en `ESTADO.md`.
