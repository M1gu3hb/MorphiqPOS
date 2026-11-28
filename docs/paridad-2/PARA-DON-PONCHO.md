# PAR-2 · PARA DON PONCHO

Lo que se encuentra en el maestro durante la PAR-2 y **también le aplica a POS Don Poncho**. Aquí
sólo se anota: en este encargo su repositorio y su producción son de sólo lectura, así que nada de
esto se arregla allá. Cada entrada dice cómo se reproduce y qué arreglo se hizo en el maestro, para
llevarlo después.

| Id    | Qué                                                                                                                                                                                                                         | Dónde (en Don Poncho `a6c2649`)               | Gravedad | Arreglo en el maestro                                                                                                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| DP-P1 | `packages/app/src/inventario/merma-en-negativo.integracion.test.ts` falla en su propio árbol: «El último movimiento está en el futuro». Reproducible en una base local desde cero; no es la zona horaria; causa sin aislar. | `packages/app/src/inventario/` (la valuación) | medio    | Pendiente: se mira al cerrar la integración de todos los giros (lote 4), porque `valuacion.ts` difiere entre los dos repos |
