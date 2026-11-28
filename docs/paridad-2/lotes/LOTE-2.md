# PAR-2 · Lote 2 · Las migraciones

**Quién:** la dirección. **Estado:** cerrado en local (27-11-2026). Lo que falta es de la Fase 4:
aplicarlas en producción y correr ahí `verify:esquema` y `verify:rls`.

## Qué entró

Once migraciones de POS Don Poncho, con su número y su contenido: 189, 190, 191, 192, 193, 194,
195, 196, 197, 201 y 204. La 188 no entra (decisión A-61). Los números 198, 199, 200, 202 y 203
están vacíos también en Don Poncho.

| Migración                              | Qué hace                                          |
| -------------------------------------- | ------------------------------------------------- |
| 189 `agotado_del_dia`                  | el platillo agotado por hoy                       |
| 190 `search_path_lealtad`              | fija el `search_path` de las funciones de lealtad |
| 191 `numero_para_llevar`               | el número del día de los pedidos para llevar      |
| 192 `opciones_con_precio_y_menu`       | las opciones que cobran y el menú del comensal    |
| 193 `lugar_de_caja`                    | la caja es un lugar con nombre                    |
| 194 `telefono_del_pedido_para_llevar`  | el teléfono del pedido para llevar                |
| 195 `costo_exacto_del_insumo`          | el costo del insumo en diezmilésimas              |
| 196 `orden_de_los_productos`           | el orden del menú y el color de la categoría      |
| 197 `entrega_de_propina_desde_la_caja` | la entrega de propinas desde la caja              |
| 201 `mesa_de_origen_del_renglon`       | de qué mesa viene cada renglón al unir mesas      |
| 204 `copia_cifrada_del_pin`            | la copia cifrada del PIN que el dueño puede ver   |

## Evidencia

| Qué se comprobó                                          | Cómo                                                                                                  | Resultado                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Son las de Don Poncho, byte por byte                     | el blob de git de cada archivo en `paridad-2` contra `a6c2649`                                        | 11 de 11 iguales                                                    |
| El hash que guardará el ledger es el de Don Poncho       | `packages/data/src/migraciones/paridad-2.contrato.test.ts` fija los 13 hashes (186 a 204)             | 15 pruebas verdes                                                   |
| La prueba de contrato comprueba lo que dice              | cuatro mutantes: una 188 cualquiera, la 204 editada, una 205 sin anotar, la 197 renumerada            | los cuatro la ponen roja                                            |
| Migra desde cero                                         | base `par2_l2` vacía, `pnpm --filter @morphiqpos/data migrate`                                        | 130 aplicadas, última 204                                           |
| El esquema que queda es el de Don Poncho                 | `pg_dump --schema-only` de `par2_l2` contra la base de Don Poncho migrada con SU ejecutor (`par2_dp`) | 5,915 líneas, idénticas (sólo cambia la ficha al azar de `pg_dump`) |
| `scripts/esquema-esperado.json` es el contrato de la 204 | el blob contra el de Don Poncho `a6c2649`                                                             | idéntico                                                            |
| Los demos siguen encendidos                              | `select count(*) filter (where activa) from organizaciones`                                           | maestro 3 de 3; Don Poncho 0 de 3 (su 188 los apaga)                |
| El código viejo convive con la base nueva                | la integración de `main` (`0dabd47`) contra una base en la 204 (agente `linea-base`)                  | 68 archivos, 294 pruebas, 0 fallos                                  |

## Lo que hay que saber para la Fase 4

- **Se puede migrar producción antes de desplegar**: el código de hoy pasa toda su integración con
  la base ya en la 204.
- **Hay que migrar con el ejecutor del código nuevo** (desde un checkout de `paridad-2`). El de
  `main` aborta si el ledger tiene una migración que no está en su disco
  (`ejecutor.ts`: «tiene aplicada la 189 y ese archivo no está en el repositorio»). Por lo mismo,
  entre migrar y desplegar nadie debe correr `pnpm db:migrate` desde `main`.
- `verify:esquema` y `verify:rls` están fijadas al proyecto de producción a propósito: no corren
  contra una base local («la cadena apunta a un destino irreconocible»). Su corrida es el paso de
  después de migrar.
- La 195 reescribe costos (de centavos a diezmilésimas): es la única que toca datos de dinero.
  En el respaldo de antes y en la huella de después hay que mirar `ingredientes` y los costos de
  las recetas de los demos.
- El agente de la línea base vio fallar la 195 una vez al migrar desde cero y no lo pudo repetir;
  aquí migró bien a la primera. Si se repite en el ensayo de la Fase 4, se detiene todo.
