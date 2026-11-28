# PAR-2 · CHOQUES

La lista viva de lo que la importación (`PAR-2.2`) dejó sin resolver. Cada renglón se cierra con el
commit que lo resuelve; una resolución de la columna **D** (dinero, permisos, PIN, sesión) la hace o
la revisa la dirección. Las marcas son de estilo `zdiff3`: «nuestro» es el maestro, la base es Don
Poncho en `6ade1d9`, «suyo» es Don Poncho en `a6c2649`.

## 1 · Archivos con marcas (48)

| Lote | Archivo                                                              | Tipo          | Quién                            | Estado    |
| ---- | -------------------------------------------------------------------- | ------------- | -------------------------------- | --------- |
| 1    | `packages/app/src/demostracion/propina-de-prueba.test.ts`            | otro          | Dominio y servidor               | pendiente |
| 1    | `packages/app/src/negocio-de-prueba/como-nueva.ts`                   | modify/delete | Dominio y servidor               | pendiente |
| 1    | `packages/app/src/negocio-de-prueba/resetear.ts`                     | modify/delete | Dominio y servidor               | pendiente |
| 3    | `apps/web/app/api/auth/entrar/route.ts`                              | content       | **D**                            | pendiente |
| 3    | `apps/web/app/api/catalogo/sesion/route.ts`                          | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/components/cortes/CorteAutoDownloader.jsx`        | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/components/cortes/CorteViewerDialog.jsx`          | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/components/registros/PeriodoPDF.jsx`              | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/components/tickets/CorteTicket.jsx`               | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/components/tickets/PreCuentaTicket.jsx`           | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/lib/POSAuthContext.jsx`                           | content       | **D**                            | pendiente |
| 3    | `apps/web/heredado/pages/POSLogin.jsx`                               | content       | **D**                            | pendiente |
| 3    | `apps/web/src/corte/corte.test.ts`                                   | content       | **D**                            | pendiente |
| 3    | `apps/web/src/corte/giros.ts`                                        | content       | **D**                            | pendiente |
| 3    | `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.test.ts`  | content       | **D**                            | pendiente |
| 3    | `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.ts`       | content       | **D**                            | pendiente |
| 3    | `apps/web/src/portal/carrito-compartido/CarritoDeLaMesa.tsx`         | content       | **D**                            | pendiente |
| 3    | `apps/web/src/restaurante/AjustesDeLaCuenta.tsx`                     | content       | **D**                            | pendiente |
| 3    | `packages/app/src/caja/corte/documento.ts`                           | content       | **D**                            | pendiente |
| 3    | `packages/app/src/identidad/comandos.ts`                             | content       | **D**                            | pendiente |
| 3    | `packages/app/src/identidad/empleados.ts`                            | content       | **D**                            | pendiente |
| 3    | `packages/app/src/identidad/index.ts`                                | content       | **D**                            | pendiente |
| 3    | `packages/app/src/portal/carrito-comandos.ts`                        | content       | **D**                            | pendiente |
| 3    | `packages/app/src/portal/carrito-disponibilidad.integracion.test.ts` | add/add       | **D**                            | pendiente |
| 3    | `packages/app/src/portal/carrito-disponibilidad.ts`                  | add/add       | **D**                            | pendiente |
| 3    | `packages/app/src/portal/carrito.ts`                                 | content       | **D**                            | pendiente |
| 3    | `packages/app/src/portal/pedido.ts`                                  | content       | **D**                            | pendiente |
| 3    | `packages/app/src/reportes/index.ts`                                 | content       | **D**                            | pendiente |
| 3    | `packages/app/src/sesion/index.ts`                                   | content       | **D**                            | pendiente |
| 3    | `pruebas/e2e/aislamiento.json`                                       | content       | **D** (se regenera con su guion) | pendiente |
| 3    | `pruebas/e2e/matriz-de-permisos.json`                                | content       | **D** (se regenera con su guion) | pendiente |
| 5    | `apps/web/app/layout.tsx`                                            | content       | Pantallas                        | pendiente |
| 5    | `apps/web/heredado/pages/Configuracion.jsx`                          | content       | Pantallas                        | pendiente |
| 5    | `apps/web/src/marca/contenido.test.ts`                               | content       | Pantallas                        | pendiente |
| 5    | `apps/web/src/marca/contenido.ts`                                    | content       | Pantallas                        | pendiente |
| 5    | `apps/web/src/marca/nombre-visible.test.ts`                          | content       | Pantallas                        | pendiente |
| 5    | `apps/web/src/marca/nombre-visible.ts`                               | content       | Pantallas                        | pendiente |
| 8    | `scripts/exportar-negocio.mjs`                                       | content       | Datos                            | pendiente |
| 8    | `scripts/huella-ajena.mjs`                                           | modify/delete | Datos                            | pendiente |
| 8    | `scripts/importar-negocio.mjs`                                       | content       | Datos                            | pendiente |
| 10   | `.github/workflows/verificar.yml`                                    | content       | Puertas                          | pendiente |
| 10   | `.gitignore`                                                         | content       | Puertas                          | pendiente |
| 10   | `scripts/aspecto-permitido.json`                                     | content       | Puertas                          | pendiente |
| 10   | `scripts/verificar-acople.mjs`                                       | content       | Puertas                          | pendiente |
| 10   | `scripts/verificar-adopcion.mjs`                                     | content       | Puertas                          | pendiente |
| 10   | `scripts/verificar-lecturas.mjs`                                     | content       | Puertas                          | pendiente |
| 10   | `scripts/verificar-primitivas.mjs`                                   | content       | Puertas                          | pendiente |
| 10   | `tsconfig.json`                                                      | content       | Puertas                          | pendiente |

Tipos: `content` = los dos cambiaron las mismas líneas; `add/add` = los dos lo crearon (la PAR-1 y
Don Poncho); `modify/delete` = el maestro no lo tiene con ese nombre y Don Poncho lo cambió (quedó
la versión de Don Poncho en su ruta); `otro` = git sugiere otra carpeta.

## 2 · Lo que Don Poncho borró y el maestro conserva (11)

La importación NO los borró. Hay que decidir cada uno: si lo borró porque lo reemplazó (entonces se
borra aquí también, y sus usos) o porque era de lo multigiro (entonces se queda).

| Archivo                                                                 | Decisión | Estado    |
| ----------------------------------------------------------------------- | -------- | --------- |
| `apps/web/app/api/venta/autorizar-descuento/route.ts`                   |          | pendiente |
| `apps/web/heredado/components/caja/CajaEnOtraTerminal.jsx`              |          | pendiente |
| `apps/web/heredado/components/common/SoundUnlockButton.jsx`             |          | pendiente |
| `apps/web/heredado/components/configuracion/IntegracionesRespaldos.jsx` |          | pendiente |
| `apps/web/heredado/components/portalqr/ProductoPlaceholder.jsx`         |          | pendiente |
| `apps/web/heredado/components/productos/ModificadoresDialog.jsx`        |          | pendiente |
| `apps/web/heredado/components/productos/ModificadoresEditor.jsx`        |          | pendiente |
| `apps/web/heredado/lib/sounds.jsx`                                      |          | pendiente |
| `apps/web/src/restaurante/AccesosDelDueno.tsx`                          |          | pendiente |
| `apps/web/src/restaurante/unir-mesas/MesasQueSeFunden.tsx`              |          | pendiente |
| `packages/app/src/venta/descuento.test.ts`                              |          | pendiente |

## 3 · Fusiones limpias por revisar

Las 46 de `MAPA.md` §5: git las fusionó sin marcas, pero los dos lados cambiaron el archivo. Las
revisa el escéptico de cada lote.
