# PAR-2 · CHOQUES

La lista viva de lo que la importación (`PAR-2.2`) dejó sin resolver. Cada renglón se cierra con el
commit que lo resuelve; una resolución de la columna **D** (dinero, permisos, PIN, sesión) la hace o
la revisa la dirección. Las marcas son de estilo `zdiff3`: «nuestro» es el maestro, la base es Don
Poncho en `6ade1d9`, «suyo» es Don Poncho en `a6c2649`.

## 1 · Archivos con marcas (48)

| Lote | Archivo                                                              | Tipo          | Quién                            | Estado                                                                                             |
| ---- | -------------------------------------------------------------------- | ------------- | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1    | `packages/app/src/demostracion/propina-de-prueba.test.ts`            | otro          | Dominio y servidor               | pendiente (lote 1)                                                                                 |
| 1    | `packages/app/src/negocio-de-prueba/como-nueva.ts`                   | modify/delete | Dominio y servidor               | pendiente (lote 1: va a `demostracion/`)                                                           |
| 1    | `packages/app/src/negocio-de-prueba/resetear.ts`                     | modify/delete | Dominio y servidor               | pendiente (lote 1: va a `demostracion/`)                                                           |
| 3    | `apps/web/app/api/auth/entrar/route.ts`                              | content       | **D**                            | resuelto en PAR-2.4; revisar `es_plataforma` en modo presentación                                  |
| 3    | `apps/web/app/api/catalogo/sesion/route.ts`                          | content       | **D**                            | resuelto en PAR-2.4; revisar `es_plataforma` en modo presentación                                  |
| 3    | `apps/web/heredado/components/cortes/CorteAutoDownloader.jsx`        | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/components/cortes/CorteViewerDialog.jsx`          | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/components/registros/PeriodoPDF.jsx`              | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/components/tickets/CorteTicket.jsx`               | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/components/tickets/PreCuentaTicket.jsx`           | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/lib/POSAuthContext.jsx`                           | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/heredado/pages/POSLogin.jsx`                               | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/corte/corte.test.ts`                                   | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/corte/giros.ts`                                        | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.test.ts`  | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.ts`       | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/portal/carrito-compartido/CarritoDeLaMesa.tsx`         | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `apps/web/src/restaurante/AjustesDeLaCuenta.tsx`                     | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/caja/corte/documento.ts`                           | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/identidad/comandos.ts`                             | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/identidad/empleados.ts`                            | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/identidad/index.ts`                                | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/portal/carrito-comandos.ts`                        | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/portal/carrito-disponibilidad.integracion.test.ts` | add/add       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/portal/carrito-disponibilidad.ts`                  | add/add       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/portal/carrito.ts`                                 | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/portal/pedido.ts`                                  | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/reportes/index.ts`                                 | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `packages/app/src/sesion/index.ts`                                   | content       | **D**                            | resuelto en PAR-2.4                                                                                |
| 3    | `pruebas/e2e/aislamiento.json`                                       | content       | **D** (se regenera con su guion) | quedó la del maestro; se regenera en el lote 10                                                    |
| 3    | `pruebas/e2e/matriz-de-permisos.json`                                | content       | **D** (se regenera con su guion) | quedó la del maestro; se regenera en el lote 10                                                    |
| 5    | `apps/web/app/layout.tsx`                                            | content       | Pantallas                        | resuelto en PAR-2.4                                                                                |
| 5    | `apps/web/heredado/pages/Configuracion.jsx`                          | content       | Pantallas                        | resuelto en PAR-2.4 con la de Don Poncho; **falta la sección «Presentación»** del maestro (lote 5) |
| 5    | `apps/web/src/marca/contenido.test.ts`                               | content       | Pantallas                        | resuelto en PAR-2.4                                                                                |
| 5    | `apps/web/src/marca/contenido.ts`                                    | content       | Pantallas                        | resuelto en PAR-2.4                                                                                |
| 5    | `apps/web/src/marca/nombre-visible.test.ts`                          | content       | Pantallas                        | resuelto en PAR-2.4                                                                                |
| 5    | `apps/web/src/marca/nombre-visible.ts`                               | content       | Pantallas                        | resuelto en PAR-2.4                                                                                |
| 8    | `scripts/exportar-negocio.mjs`                                       | content       | Datos                            | resuelto en PAR-2.4                                                                                |
| 8    | `scripts/huella-ajena.mjs`                                           | modify/delete | Datos                            | pendiente (lote 8: sus cambios van a `huella-de-negocios.mjs`)                                     |
| 8    | `scripts/importar-negocio.mjs`                                       | content       | Datos                            | resuelto en PAR-2.4                                                                                |
| 10   | `.github/workflows/verificar.yml`                                    | content       | Puertas                          | pendiente (con marcas)                                                                             |
| 10   | `.gitignore`                                                         | content       | Puertas                          | resuelto en PAR-2.4                                                                                |
| 10   | `scripts/aspecto-permitido.json`                                     | content       | Puertas                          | pendiente (con marcas)                                                                             |
| 10   | `scripts/verificar-acople.mjs`                                       | content       | Puertas                          | pendiente (con marcas)                                                                             |
| 10   | `scripts/verificar-adopcion.mjs`                                     | content       | Puertas                          | resuelto en PAR-2.4                                                                                |
| 10   | `scripts/verificar-lecturas.mjs`                                     | content       | Puertas                          | quedó la cuenta del maestro; el número lo fija la puerta en el lote 10                             |
| 10   | `scripts/verificar-primitivas.mjs`                                   | content       | Puertas                          | resuelto en PAR-2.4                                                                                |
| 10   | `tsconfig.json`                                                      | content       | Puertas                          | resuelto en PAR-2.4                                                                                |

Tipos: `content` = los dos cambiaron las mismas líneas; `add/add` = los dos lo crearon (la PAR-1 y
Don Poncho); `modify/delete` = el maestro no lo tiene con ese nombre y Don Poncho lo cambió (quedó
la versión de Don Poncho en su ruta); `otro` = git sugiere otra carpeta.

## 2 · Lo que Don Poncho borró y el maestro conserva (11)

La importación NO los borró. Hay que decidir cada uno: si lo borró porque lo reemplazó (entonces se
borra aquí también, y sus usos) o porque era de lo multigiro (entonces se queda).

| Archivo                                                                 | Decisión                                                                                                              | Estado           |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `apps/web/app/api/venta/autorizar-descuento/route.ts`                   | se borra: `venta.autorizar_descuento` era un comando muerto (nadie lo llamaba; Don Poncho lo quitó en DP-14, ronda 2) | hecho en PAR-2.4 |
| `apps/web/heredado/components/caja/CajaEnOtraTerminal.jsx`              | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/components/common/SoundUnlockButton.jsx`             | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/components/configuracion/IntegracionesRespaldos.jsx` | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/components/portalqr/ProductoPlaceholder.jsx`         | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/components/productos/ModificadoresDialog.jsx`        | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/components/productos/ModificadoresEditor.jsx`        | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/heredado/lib/sounds.jsx`                                      | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/src/restaurante/AccesosDelDueno.tsx`                          | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `apps/web/src/restaurante/unir-mesas/MesasQueSeFunden.tsx`              | se borra: nadie lo importa en el árbol fusionado (Don Poncho lo reemplazó)                                            | hecho en PAR-2.4 |
| `packages/app/src/venta/descuento.test.ts`                              | se borra con su comando                                                                                               | hecho en PAR-2.4 |

## 3 · Fusiones limpias por revisar

Las 46 de `MAPA.md` §5: git las fusionó sin marcas, pero los dos lados cambiaron el archivo. Las
revisa el escéptico de cada lote.
