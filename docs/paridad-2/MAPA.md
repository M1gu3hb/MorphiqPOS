# PAR-2 · MAPA de diferencias entre el maestro y POS Don Poncho

> **Generado** por `node scripts/paridad-2/mapa.mjs`. No se edita a mano: se cambian las reglas
> (`scripts/paridad-2/reglas.mjs`) o las funciones (`scripts/paridad-2/funciones.json`) y se vuelve a
> generar. El detalle por archivo está en `mapa-archivos.tsv`.

| Punto      | Commit    | Qué es                                                             |
| ---------- | --------- | ------------------------------------------------------------------ |
| Origen     | `5f4534c` | donde POS Don Poncho nació del maestro                             |
| PAR-1      | `6ade1d9` | hasta donde la PAR-1 ya trajo Don Poncho; **la base de la fusión** |
| Maestro    | `0dabd47` | `main` de MorphiqPOS al empezar                                    |
| Don Poncho | `a6c2649` | `main` de POS-Don-Poncho (DP-25)                                   |

Archivos distintos entre el maestro y Don Poncho: **3458**.

## 1 · Resumen por clase

| Clase                 | Qué se hace                                         | Archivos |
| --------------------- | --------------------------------------------------- | -------- |
| GENÉRICO              | entra                                               | 1259     |
| MULTIGIRO DEL MAESTRO | se queda                                            | 1231     |
| RESTAURANTE           | entra                                               | 587      |
| DEL CLIENTE           | no entra                                            | 203      |
| RESTAURANTE           | se regenera                                         | 74       |
| CHOQUE                | fusión limpia: revisar                              | 46       |
| CHOQUE                | resolver                                            | 46       |
| MULTIGIRO DEL MAESTRO | decidir: Don Poncho lo borró                        | 10       |
| GENÉRICO              | se regenera                                         | 1        |
| MULTIGIRO DEL MAESTRO | decidir: Don Poncho lo borró y el maestro lo cambió | 1        |

- **GENÉRICO** y **RESTAURANTE**: lo que entra. Genérico sirve a cualquier giro; restaurante es del giro.
- **DEL CLIENTE**: no entra (su marca, su menú, sus documentos, sus guiones).
- **MULTIGIRO DEL MAESTRO**: lo que Don Poncho quitó o nunca tuvo, y la variante del maestro de lo que comparten. Se queda.
- **CHOQUE**: los dos lo cambiaron después de la PAR-1. «resolver» lleva marcas de git; «fusión limpia» la resolvió git sola y hay que revisarla.

## 2 · Lo que entra, por zona

| Zona                                    | Genérico | Restaurante | Total |
| --------------------------------------- | -------- | ----------- | ----- |
| `apps/web/src/restaurante`              | 0        | 209         | 209   |
| `pruebas/e2e`                           | 133      | 33          | 166   |
| `packages/app/src/restaurante`          | 0        | 128         | 128   |
| `qa/simulador`                          | 116      | 11          | 127   |
| `apps/web/heredado`                     | 82       | 39          | 121   |
| `apps/web/src/impresion`                | 97       | 0           | 97    |
| `packages/app/src/caja`                 | 66       | 1           | 67    |
| `apps/web/app/api`                      | 49       | 17          | 66    |
| `apps/web/src/venta`                    | 54       | 0           | 54    |
| `apps/web/src/configuracion`            | 49       | 2           | 51    |
| `packages/app/src/portal`               | 0        | 47          | 47    |
| `apps/web/src/tacto`                    | 35       | 2           | 37    |
| `apps/web/src/corte`                    | 32       | 0           | 32    |
| `apps/web/src/cocina`                   | 0        | 27          | 27    |
| `packages/app/src/venta`                | 26       | 1           | 27    |
| `apps/web/src/cliente`                  | 14       | 9           | 23    |
| `apps/web/src/portal`                   | 0        | 22          | 22    |
| `apps/web/src/registros`                | 22       | 0           | 22    |
| `packages/app/src/puente`               | 18       | 4           | 22    |
| `scripts/modo-compatible`               | 21       | 0           | 21    |
| `packages/app/src/compras`              | 20       | 0           | 20    |
| `packages/app/src/mantenimiento`        | 20       | 0           | 20    |
| `scripts`                               | 18       | 0           | 18    |
| `apps/web/src/inventario`               | 15       | 2           | 17    |
| `packages/app/src/inventario`           | 17       | 0           | 17    |
| `packages/app/src/identidad`            | 15       | 1           | 16    |
| `qa/qa-final`                           | 16       | 0           | 16    |
| `packages/app/src/propinas`             | 15       | 0           | 15    |
| `packages/domain/src/venta`             | 13       | 2           | 15    |
| `packages/app/src/configuracion`        | 14       | 0           | 14    |
| `scripts/lib`                           | 14       | 0           | 14    |
| `apps/web/src/corte-heredado`           | 11       | 2           | 13    |
| `packages/app/src/catalogo`             | 13       | 0           | 13    |
| `apps/web/src/compatibilidad`           | 12       | 0           | 12    |
| `packages/data/src/migraciones`         | 11       | 1           | 12    |
| `scripts/qa-final`                      | 12       | 0           | 12    |
| `(raíz)`                                | 11       | 0           | 11    |
| `packages/app/src/qa-final`             | 10       | 1           | 11    |
| `apps/web/src/sonidos`                  | 10       | 0           | 10    |
| `apps/web/src/telefono-de-cocina`       | 0        | 10          | 10    |
| `apps/web/src/voz`                      | 5        | 5           | 10    |
| `packages/app/src/reportes`             | 9        | 1           | 10    |
| `qa/dp21`                               | 10       | 0           | 10    |
| `apps/web/src/tablero`                  | 9        | 0           | 9     |
| `packages/app`                          | 9        | 0           | 9     |
| `packages/domain/src/catalogo`          | 9        | 0           | 9     |
| `packages/app/src/http`                 | 8        | 0           | 8     |
| `packages/app/src/sesion`               | 8        | 0           | 8     |
| `packages/data/src/repos`               | 8        | 0           | 8     |
| `packages/domain/src/inventario`        | 8        | 0           | 8     |
| `packages/app/src/registros`            | 7        | 0           | 7     |
| `apps/web/src/catalogo`                 | 3        | 3           | 6     |
| `packages/app/src/tablero`              | 6        | 0           | 6     |
| `packages/data`                         | 6        | 0           | 6     |
| `pruebas/impresion`                     | 6        | 0           | 6     |
| `apps/web/src/espera`                   | 5        | 0           | 5     |
| `apps/web/src/sistema`                  | 5        | 0           | 5     |
| `packages/ui/src/sistema`               | 5        | 0           | 5     |
| `apps/web/src/servidor`                 | 4        | 0           | 4     |
| `packages/domain/src/gastos`            | 4        | 0           | 4     |
| `apps/web/src/caja`                     | 3        | 0           | 3     |
| `apps/web/src/guias`                    | 3        | 0           | 3     |
| `packages/app/src/telefono-de-cocina`   | 0        | 3           | 3     |
| `packages/domain/src/auditoria`         | 3        | 0           | 3     |
| `packages/domain/src/sala`              | 0        | 3           | 3     |
| `packages/domain/src/tablero`           | 3        | 0           | 3     |
| `packages/ui/src/primitivas`            | 3        | 0           | 3     |
| `apps/web/src/exportacion`              | 1        | 1           | 2     |
| `apps/web/src/marca`                    | 2        | 0           | 2     |
| `packages/app/src/pruebas`              | 2        | 0           | 2     |
| `packages/contracts/src/comandos`       | 2        | 0           | 2     |
| `packages/contracts/src/configuracion`  | 2        | 0           | 2     |
| `packages/data/src/verificacion`        | 2        | 0           | 2     |
| `packages/domain/src/tiempo`            | 2        | 0           | 2     |
| `packages/ui/src/estilos`               | 2        | 0           | 2     |
| `apps/web/app`                          | 1        | 0           | 1     |
| `apps/web/app/sistema`                  | 1        | 0           | 1     |
| `apps/web/next.config.mjs`              | 1        | 0           | 1     |
| `apps/web/permisos-del-navegador.d.mts` | 1        | 0           | 1     |
| `apps/web/permisos-del-navegador.mjs`   | 1        | 0           | 1     |
| `apps/web/postcss.config.mjs`           | 1        | 0           | 1     |
| `apps/web/src/seguridad`                | 1        | 0           | 1     |
| `packages/app/src/negocio-de-prueba`    | 1        | 0           | 1     |
| `packages/contracts/src/entorno`        | 1        | 0           | 1     |
| `packages/contracts/src/errores`        | 1        | 0           | 1     |
| `packages/domain`                       | 1        | 0           | 1     |
| `packages/ui`                           | 1        | 0           | 1     |
| `packages/ui/src/tokens`                | 1        | 0           | 1     |
| `scripts/venta`                         | 1        | 0           | 1     |

## 3 · Migraciones que Don Poncho tiene y el maestro no

| Número | Archivo                                    | Blob      | Nota                                        |
| ------ | ------------------------------------------ | --------- | ------------------------------------------- |
| 188    | `188_demostraciones_archivadas.sql`        | `bc2b44f` | anterior a la PAR-1, que decidió no traerla |
| 189    | `189_agotado_del_dia.sql`                  | `75ed05c` | nueva después de la PAR-1                   |
| 190    | `190_search_path_lealtad.sql`              | `b66d33d` | nueva después de la PAR-1                   |
| 191    | `191_numero_para_llevar.sql`               | `886aa48` | nueva después de la PAR-1                   |
| 192    | `192_opciones_con_precio_y_menu.sql`       | `9001875` | nueva después de la PAR-1                   |
| 193    | `193_lugar_de_caja.sql`                    | `3b857a8` | nueva después de la PAR-1                   |
| 194    | `194_telefono_del_pedido_para_llevar.sql`  | `cef9d46` | nueva después de la PAR-1                   |
| 195    | `195_costo_exacto_del_insumo.sql`          | `cd8d221` | nueva después de la PAR-1                   |
| 196    | `196_orden_de_los_productos.sql`           | `78682ea` | nueva después de la PAR-1                   |
| 197    | `197_entrega_de_propina_desde_la_caja.sql` | `b364a19` | nueva después de la PAR-1                   |
| 201    | `201_mesa_de_origen_del_renglon.sql`       | `6645cc9` | nueva después de la PAR-1                   |
| 204    | `204_copia_cifrada_del_pin.sql`            | `e1bc168` | nueva después de la PAR-1                   |

## 4 · Choques con marcas (46)

| Zona                                 | Archivos | Tipos                      |
| ------------------------------------ | -------- | -------------------------- |
| `apps/web/heredado`                  | 8        | content 8                  |
| `scripts`                            | 8        | content 7, modify/delete 1 |
| `packages/app/src/portal`            | 5        | content 3, add/add 2       |
| `apps/web/src/marca`                 | 4        | content 4                  |
| `apps/web/src/portal`                | 3        | content 3                  |
| `packages/app/src/identidad`         | 3        | content 3                  |
| `apps/web/app/api`                   | 2        | content 2                  |
| `apps/web/src/corte`                 | 2        | content 2                  |
| `packages/app/src/negocio-de-prueba` | 2        | modify/delete 2            |
| `pruebas/e2e`                        | 2        | content 2                  |
| `.github`                            | 1        | content 1                  |
| `(raíz)`                             | 1        | content 1                  |
| `apps/web/app`                       | 1        | content 1                  |
| `apps/web/src/restaurante`           | 1        | content 1                  |
| `packages/app/src/caja`              | 1        | content 1                  |
| `packages/app/src/reportes`          | 1        | content 1                  |
| `packages/app/src/sesion`            | 1        | content 1                  |

<details><summary>La lista</summary>

- `.github/workflows/verificar.yml` — content · GENÉRICO
- `apps/web/app/api/auth/entrar/route.ts` — content · GENÉRICO
- `apps/web/app/api/catalogo/sesion/route.ts` — content · GENÉRICO
- `apps/web/app/layout.tsx` — content · GENÉRICO
- `apps/web/heredado/components/cortes/CorteAutoDownloader.jsx` — content · GENÉRICO
- `apps/web/heredado/components/cortes/CorteViewerDialog.jsx` — content · GENÉRICO
- `apps/web/heredado/components/registros/PeriodoPDF.jsx` — content · GENÉRICO
- `apps/web/heredado/components/tickets/CorteTicket.jsx` — content · GENÉRICO
- `apps/web/heredado/components/tickets/PreCuentaTicket.jsx` — content · GENÉRICO
- `apps/web/heredado/lib/POSAuthContext.jsx` — content · GENÉRICO
- `apps/web/heredado/pages/Configuracion.jsx` — content · GENÉRICO
- `apps/web/heredado/pages/POSLogin.jsx` — content · GENÉRICO
- `apps/web/src/corte/corte.test.ts` — content · GENÉRICO
- `apps/web/src/corte/giros.ts` — content · GENÉRICO
- `apps/web/src/marca/contenido.test.ts` — content · GENÉRICO
- `apps/web/src/marca/contenido.ts` — content · GENÉRICO
- `apps/web/src/marca/nombre-visible.test.ts` — content · GENÉRICO
- `apps/web/src/marca/nombre-visible.ts` — content · GENÉRICO
- `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.test.ts` — content · RESTAURANTE
- `apps/web/src/portal/carrito-compartido/carrito-de-la-mesa.ts` — content · RESTAURANTE
- `apps/web/src/portal/carrito-compartido/CarritoDeLaMesa.tsx` — content · RESTAURANTE
- `apps/web/src/restaurante/AjustesDeLaCuenta.tsx` — content · RESTAURANTE
- `packages/app/src/caja/corte/documento.ts` — content · GENÉRICO
- `packages/app/src/identidad/comandos.ts` — content · GENÉRICO
- `packages/app/src/identidad/empleados.ts` — content · GENÉRICO
- `packages/app/src/identidad/index.ts` — content · GENÉRICO
- `packages/app/src/negocio-de-prueba/como-nueva.ts` — modify/delete · GENÉRICO
- `packages/app/src/negocio-de-prueba/resetear.ts` — modify/delete · GENÉRICO
- `packages/app/src/portal/carrito-comandos.ts` — content · RESTAURANTE
- `packages/app/src/portal/carrito-disponibilidad.integracion.test.ts` — add/add · RESTAURANTE
- `packages/app/src/portal/carrito-disponibilidad.ts` — add/add · RESTAURANTE
- `packages/app/src/portal/carrito.ts` — content · RESTAURANTE
- `packages/app/src/portal/pedido.ts` — content · RESTAURANTE
- `packages/app/src/reportes/index.ts` — content · GENÉRICO
- `packages/app/src/sesion/index.ts` — content · GENÉRICO
- `pruebas/e2e/aislamiento.json` — content · GENÉRICO
- `pruebas/e2e/matriz-de-permisos.json` — content · GENÉRICO
- `scripts/aspecto-permitido.json` — content · GENÉRICO
- `scripts/exportar-negocio.mjs` — content · GENÉRICO
- `scripts/huella-ajena.mjs` — modify/delete · GENÉRICO
- `scripts/importar-negocio.mjs` — content · GENÉRICO
- `scripts/verificar-acople.mjs` — content · GENÉRICO
- `scripts/verificar-adopcion.mjs` — content · GENÉRICO
- `scripts/verificar-lecturas.mjs` — content · GENÉRICO
- `scripts/verificar-primitivas.mjs` — content · GENÉRICO
- `tsconfig.json` — content · GENÉRICO

</details>

## 5 · Fusiones limpias que hay que revisar (46)

Los dos lados cambiaron el archivo después de la PAR-1 y git los fusionó sin marcas. Compila o no,
puede estar mal: es la lista del revisor.

| Zona                             | Archivos |
| -------------------------------- | -------- |
| `pruebas/e2e`                    | 16       |
| `apps/web/heredado`              | 6        |
| `packages/app/src/configuracion` | 3        |
| `apps/web/src/corte`             | 2        |
| `apps/web/src/servidor`          | 2        |
| `packages/app/src/venta`         | 2        |
| `apps/web/app/api`               | 1        |
| `apps/web/src/proveedores`       | 1        |
| `apps/web/src/sonidos`           | 1        |
| `packages/app`                   | 1        |
| `packages/app/src/arranque`      | 1        |
| `packages/app/src/caja`          | 1        |
| `packages/app/src/catalogo`      | 1        |
| `packages/app/src/http`          | 1        |
| `packages/app/src/negocio`       | 1        |
| `packages/app/src/portal`        | 1        |
| `packages/app/src/puente`        | 1        |
| `packages/app/src/sesion`        | 1        |
| `packages/data/src/repos`        | 1        |
| `packages/ui/src/estilos`        | 1        |
| `scripts`                        | 1        |

<details><summary>La lista</summary>

- `apps/web/app/api/auth/empleados/route.ts`
- `apps/web/heredado/api/cliente.ts`
- `apps/web/heredado/components/common/MobileAdminRadialMenu.jsx`
- `apps/web/heredado/components/dashboard/PrimerosPasosCard.jsx`
- `apps/web/heredado/components/mesero/MeseroCartFAB.jsx`
- `apps/web/heredado/lib/ConfigContext.jsx`
- `apps/web/heredado/pages/PortalCliente.jsx`
- `apps/web/src/corte/hoja.ts`
- `apps/web/src/corte/HojaDelCorte.tsx`
- `apps/web/src/proveedores/Proveedores.tsx`
- `apps/web/src/servidor/auth-entrar-cuota.test.ts`
- `apps/web/src/servidor/http.ts`
- `apps/web/src/sonidos/llamadas.contrato.test.ts`
- `packages/app/package.json`
- `packages/app/src/arranque/primer-acceso.ts`
- `packages/app/src/caja/corte/corte.sql.test.ts`
- `packages/app/src/catalogo/index.ts`
- `packages/app/src/configuracion/apariencia.ts`
- `packages/app/src/configuracion/configuracion.ts`
- `packages/app/src/configuracion/index.ts`
- `packages/app/src/http/limite.ts`
- `packages/app/src/negocio/despliegue.ts`
- `packages/app/src/portal/pruebas/mesa-con-portal.ts`
- `packages/app/src/puente/configuracion.ts`
- `packages/app/src/sesion/resolver.ts`
- `packages/app/src/venta/consultas.ts`
- `packages/app/src/venta/index.ts`
- `packages/data/src/repos/sesion.ts`
- `packages/ui/src/estilos/index.css`
- `pruebas/e2e/ayudantes/mesas-en-estados.ts`
- `pruebas/e2e/ayudantes/roles.ts`
- `pruebas/e2e/ayudantes/sesion.ts`
- `pruebas/e2e/botones-del-menu-qr.spec.ts`
- `pruebas/e2e/dia-completo-restaurante.spec.ts`
- `pruebas/e2e/estilos-del-negocio.spec.ts`
- `pruebas/e2e/modo-espera-pin.spec.ts`
- `pruebas/e2e/pedido-compartido.spec.ts`
- `pruebas/e2e/portal-sin-asignacion.spec.ts`
- `pruebas/e2e/rastreo.spec.ts`
- `pruebas/e2e/recetas-area-y-visibilidad.spec.ts`
- `pruebas/e2e/restaurante-concurrencia.spec.ts`
- `pruebas/e2e/restaurante-menu-personalizado.spec.ts`
- `pruebas/e2e/restaurante-operaciones.spec.ts`
- `pruebas/e2e/restaurante-portal-qr.spec.ts`
- `pruebas/e2e/restaurante.spec.ts`
- `scripts/verificar-mutaciones-backend.mjs`

</details>

## 6 · Lo que Don Poncho borró después de la PAR-1 y el maestro conserva (11)

- `apps/web/app/api/venta/autorizar-descuento/route.ts` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/caja/CajaEnOtraTerminal.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/common/SoundUnlockButton.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/configuracion/IntegracionesRespaldos.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/portalqr/ProductoPlaceholder.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/productos/ModificadoresDialog.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/components/productos/ModificadoresEditor.jsx` — decidir: Don Poncho lo borró
- `apps/web/heredado/lib/sounds.jsx` — decidir: Don Poncho lo borró
- `apps/web/src/restaurante/AccesosDelDueno.tsx` — decidir: Don Poncho lo borró y el maestro lo cambió
- `apps/web/src/restaurante/unir-mesas/MesasQueSeFunden.tsx` — decidir: Don Poncho lo borró
- `packages/app/src/venta/descuento.test.ts` — decidir: Don Poncho lo borró

## 7 · Del cliente: no entra (203)

| Por qué                                           | Archivos |
| ------------------------------------------------- | -------- |
| documento de Don Poncho: se cita, no se copia     | 132      |
| anterior a la PAR-1, que ya decidió no portarlo   | 30       |
| lleva el nombre del cliente                       | 16       |
| su menú en imágenes                               | 8        |
| guion atado a su organización                     | 6        |
| configuración local de quien desarrolla           | 4        |
| sus datos y su carta                              | 4        |
| documento de raíz: cada repositorio lleva el suyo | 3        |

## 8 · Multigiro del maestro: se queda (1242)

| Por qué                                                            | Archivos |
| ------------------------------------------------------------------ | -------- |
| Don Poncho lo quitó (DP-2) o lo borró                              | 1153     |
| la variante del maestro; Don Poncho no lo tocó después de la PAR-1 | 75       |
| nuevo del maestro después del origen                               | 14       |

| Zona (las 25 mayores)           | Archivos |
| ------------------------------- | -------- |
| `pruebas/e2e`                   | 192      |
| `docs/reports`                  | 189      |
| `apps/web/app/api`              | 174      |
| `apps/web/src/estetica-salon`   | 60       |
| `packages/app/src/ferreteria`   | 56       |
| `apps/web/app/(modelos)`        | 55       |
| `apps/web/src/ferreteria`       | 46       |
| `apps/web/src/cafeteria`        | 42       |
| `docs/fase-2`                   | 42       |
| `packages/app/src/salon`        | 41       |
| `apps/web/src/abarrotes`        | 36       |
| `apps/web/public`               | 34       |
| `docs/archivo`                  | 25       |
| `packages/app/src/abarrotes`    | 24       |
| `packages/app/src/cafeteria`    | 21       |
| `packages/app/src/presentacion` | 21       |
| `packages/app/src/demostracion` | 19       |
| `docs/fase-1`                   | 15       |
| `docs`                          | 12       |
| `apps/web/src/servidor`         | 11       |
| `apps/web/heredado`             | 10       |
| `scripts`                       | 10       |
| `packages/app/src/venta`        | 9        |
| `packages/domain/src/agenda`    | 9        |
| `apps/web/src/cliente`          | 5        |

## 9 · Por función

Pendiente: falta `scripts/paridad-2/funciones.json`.
