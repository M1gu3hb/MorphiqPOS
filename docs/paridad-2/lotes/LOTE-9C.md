# LOTE 9C · permisos y políticas por negocio

Rama `par2/lote-9c` (desde `paridad-2`), base de pruebas `par2_l9c`. Commits `PAR-2.L9C.1` a `.6`.
Todo sin migraciones y sin tocar nada remoto.

## 1. Comandos de sala que otros giros usan (L9C.1)

Se listaron los 50 comandos declarados `PAQUETES_RESTAURANTE` y se buscó quién los llama desde
`apps/web/src` y `apps/web/heredado`. Antes de la paridad (`0dabd47`) NINGUNO estaba abierto a más
paquetes que hoy: no hay giro que haya perdido algo. Lo nuevo (`propinas.del_rango`,
`catalogo.marcar_agotado`, `cuenta.fijar_propina`) nació cerrado y las pantallas lo llaman en todos los giros.

| Comando                                                                                                                       | Pantalla de otro giro que lo llama                 | 0dabd47                                                 | Decisión                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `propinas.del_rango`                                                                                                          | Registros › Propinas y Dashboard (todos los giros) | no existía (la pestaña leía ventas por la API genérica) | abierto a los paquetes con el módulo `propinas`: cafetería, restaurante, estética. Tienda y ferretería: el servidor niega y la pantalla ya no enseña la pestaña ni la sección |
| `propinas.pendientes`                                                                                                         | corte de caja (propinas del corte)                 | sólo restaurante                                        | abierto igual que el anterior (lectura)                                                                                                                                       |
| `cuenta.fijar_propina`                                                                                                        | Caja (propina de la cuenta)                        | no existía                                              | abierto igual (mismos puestos)                                                                                                                                                |
| `catalogo.marcar_agotado`                                                                                                     | Productos y Cocina (cualquier giro con catálogo)   | no existía                                              | abierto a los cinco giros; mismos puestos (dueño, administrador, gerente, cocina)                                                                                             |
| `restaurante.rotar_qr`, `atender_solicitud`, `limpiar_solicitudes`, `vaciar_solicitudes`                                      | Portal QR (existe en los cinco giros)              | sólo restaurante                                        | siguen sólo restaurante: la pantalla ya no enseña «Mesas QR» ni «Solicitudes» sin el módulo `mesas`                                                                           |
| `restaurante.armar_para_llevar`, `descartar_para_llevar`, `para_llevar_del_dia`                                               | Caja                                               | no existían / ya guardado por `!isCajaDirecta`          | sin cambio: la pantalla ya lo guarda por el módulo `mesas`                                                                                                                    |
| `crear_estacion`, `marcar_estacion_general`, `conectar_telefono_de_cocina`, `fijar_zona_activa` y el resto de `restaurante.*` | pantallas de sala y cocina                         | sólo restaurante                                        | sin cambio: sólo se llaman donde hay salón o cocina                                                                                                                           |
| `propinas.liquidar`, `propinas.guardar_esquema`, `inventario.consumo_interno`                                                 | liquidación, esquema, comida del personal          | sólo restaurante                                        | sin cambio (ver pendientes)                                                                                                                                                   |

La lista de paquetes con propinas NO está escrita a mano: `PAQUETES_CON_PROPINAS` sale del módulo
`propinas` de `MODULOS_POR_PLANTILLA`, y la pantalla decide con el mismo módulo (`tipsEnabled` →
`canAccessModule('propinas', …)`).

Evidencia:

- `pnpm exec vitest run packages/app/src/comandos-del-restaurante-en-otros-giros.test.ts`: ROJO antes (6 fallan, 5 pasan), 11 de 11 verdes después. Cubre por paquete y por puesto (el mesero, la caja y la cocina siguen con `SIN_PERMISO`).
- `apps/web/src/cliente/propinas-segun-el-negocio.test.ts`: ROJO antes (3 fallan), 8 de 8 después.
- `apps/web/src/cliente/portal-qr-de-sala.contrato.test.ts`: ROJO antes (4 de 4), verde después.
- `pnpm verify:matriz`: verde (284 → 286 rutas de comando al sumar las dos políticas; las filas cambiadas de los cuatro comandos están en el diff).
- Mutantes (restaurado desde copia en cada uno): `marcar_agotado` a sólo restaurante → 2 rojas; `del_rango` a los cinco → 1 roja; `pendientes` a sólo restaurante → 1 roja; `tipsEnabled` siempre verdadero → 3 rojas; pestaña «Mesas QR» sin guarda → 1 roja; contenido de sala sin guarda → 2 rojas; pestaña inicial fija → 1 roja. Inocuo (línea en blanco): pasa.
- Cambio de un fixture ajeno: `propina-confirmacion.test.ts` pasaba `{}` como configuración; sin paquete un negocio es tienda, así que ahora declara `paquete_modo: 'restaurante'`. Las aserciones no cambiaron.

## 2. PO-25 · el mesero mueve sólo sus cuentas (L9C.2)

Política `mesero_mueve_solo_sus_cuentas` (restaurante sí por omisión; los demás giros no; el dueño o el
administrador la cambian con `configuracion.mesero_mueve_solo_sus_cuentas` y su auditoría). Cambiar
de mesa, unir y agregar a la unión llaman a `exigirQueSeaSuCuenta` antes de escribir. «Quien atiende» es
la persona asignada si el negocio asigna mesas, o `empleado_atiende_id` si no. Las mesas libres (sin
responsable) se dejan unir; la cuenta que se cambia de mesa tiene que ser del mesero. Dividir ya era de
caja y dirección (sin mesero), así que no lleva guarda.

- Integración contra Postgres (`politica-de-cuentas-ajenas.integracion.test.ts`, 6 de 6): B no mueve la de A (`SIN_PERMISO`, la cuenta sigue en su mesa); gerente y caja sí; A sí la suya; B no une la mesa de A; el gerente no cambia la política, el dueño sí y queda auditado; con la política apagada B sí mueve.
- Unidad (omisión por plantilla, lo escrito manda, giro desconocido cae en lo estricto) y contrato de orden (la guarda va antes de la primera escritura en los tres comandos; agregar a la unión no tiene integración propia por la geometría del plano).
- Mutantes: quitar la guarda de agregar → contrato rojo; rol fijo en cambiar de mesa → 2 rojas; quitar la guarda de unir → 1 roja; `mesasLibresSePermiten: false` en unir → rompe `avisos-de-la-mesa.integracion` (el caso que me hizo ver que unir con mesas libres es un flujo real; arreglado en L9C.6).

## 3. PO-01 · el cajero cancela con el PIN de un gerente (L9C.3)

Política `cajero_cancela_con_pin_de_gerente` (restaurante sí; los demás giros no, que es lo que tenían en `0dabd47`: la caja cancelaba sin PIN). Comando `configuracion.cajero_cancela_con_pin`, sólo dueño o administrador, con auditoría antes/después. `restaurante.cancelar_orden` y `restaurante.anular_linea` leen la política en su transacción. Apagarla no abre nada al mesero, la cocina ni el almacén. Sin PIN real: la caja cancela sin firma.

- `politica-del-pin-al-cancelar.test.ts` (unidad, por plantilla y por puesto) y `.integracion.test.ts` (5 de 5): ROJO antes (módulo inexistente), verde después. Las 88 pruebas de cancelación/anulación que ya existían siguen verdes.
- Mutantes: cancelar ignora la política → 1 roja; política invertida → 2 rojas; omisión siempre «sí» → 1 roja. Inocuo pasa.
- Nota: las otras plantillas no pueden llamar `restaurante.cancelar_orden` (paquete restaurante); su valor por omisión «no» se prueba como función pura.

## 4. PO-23 · la zona horaria en un solo sitio (L9C.4)

`ZONA_HORARIA_POR_OMISION` vive en `packages/contracts/src/zona-horaria.ts`; el entorno, el dominio, el servidor, la pantalla de espera, el papel térmico, Auditoría y Proveedores la importan. El dato por organización (`organizaciones.zona_horaria`) ya existía y se sigue leyendo como antes; el valor de hoy no cambia y ningún resultado se movió (las pruebas de hora, historial y mantenimiento pasan igual). Contrato `packages/app/src/zona-horaria.contrato.test.ts`: ROJO antes (11 archivos con el literal), verde después; reintroducir el literal en `AuditoriaReciente.tsx` lo pone rojo, un comentario con el nombre de la zona no. Sin comentarios ni pruebas en el escaneo; `scripts/*.mjs` quedan fuera (guiones de Node sin cargador de TypeScript que fijan `TZ` del proceso hijo).

## 5. H-050 · el descuento del mostrador de tienda (L9C.5)

`abarrotes/Cobrar.tsx`: un efecto llama a `quitarElDescuentoQueYaNoCabe`, que BORRA el estado y avisa con el mismo ayudante de «descuento quitado» (`avisarSiSeQuitoElDescuento`); con la venta vacía se descarta sin avisar. Ya no reaparece al subir la venta. Prueba (6 de 6) ROJA antes (módulo inexistente). Mutantes: no quita → 3 rojas; borde `<=` → 1 roja; la pantalla no llama al ayudante → 1 roja; inocuo pasa.

## Puertas finales

- `pnpm exec vitest run packages/app/src apps/web/src packages/domain packages/contracts`: 780 archivos, 7840 pruebas verdes, 3 saltadas, 0 rojas (corrida previa al ajuste de L9C.6; tras él, `packages/app/src/restaurante`: 387 verdes).
- Integración de `packages/app/src/{propinas,restaurante,caja,catalogo}` contra `par2_l9c`: 647 verdes y 1 roja (`avisos-de-la-mesa`, por unir con mesas libres) que L9C.6 corrigió; el archivo vuelve a 4 de 4.
- `pnpm verify:matriz`, `verify:cobertura`, `verify:pruebas`, `verify:fuga`: verdes. `pnpm typecheck`: 7 de 7. ESLint: 0 errores. Prettier: limpio en lo tocado.

## Lo que NO cerré

1. **Interfaz de Configuración para las dos políticas nuevas** (`mesero_mueve_solo_sus_cuentas`, `cajero_cancela_con_pin_de_gerente`): existen el comando, la ruta, la auditoría y su descripción en el historial, pero no hay casilla en Configuración (la de A-64 sí la tiene). Hoy el dueño las cambia por la ruta; falta la sección.
2. **Liquidar propinas en cafetería y estética**: `propinas.liquidar` y `guardar_esquema` siguen siendo sólo restaurante (lo eran en `0dabd47`); el botón «Liquidar» de Registros/Dashboard sigue visible en cafetería y estética, y al pulsarlo contesta 403. Pide decidir cómo se reparte la propina en esos giros (la cafetería tiene su bote; la estética, su liquidación por profesional).
3. **Ferretería y tienda ya no enseñan la pestaña «Propinas»** que en `0dabd47` enseñaban (vacía): es lo que pedía el encargo, pero es un cambio visible.
4. **Zona horaria por sucursal**: sigue siendo la de la organización o la constante; no existe el dato por sucursal.
5. **E2E del rastreo de la CI** (cafetería, ferretería, estética) no se corrió: sin navegador en este lote. Lo que lo ponía rojo (el 403 de `del-rango`) quedó cerrado por el lado del servidor y de la pantalla, probado por unidad.
6. `propinas.liquidar`, `inventario.consumo_interno` y los demás `restaurante.*` no se abrieron: ninguna pantalla de otro giro los llama.

## También le aplica a Don Poncho

- PO-25 y PO-01 como políticas por plantilla: en el restaurante el valor por omisión es el de siempre, así que no cambia nada para él; sólo gana el interruptor.
- El contrato de la zona horaria única (si quiere un solo sitio para `America/Mexico_City`).
- `catalogo.marcar_agotado` abierto a todos los giros no le afecta (su paquete ya lo tenía).

---

# Segunda vuelta (L9C.7 a L9C.11)

Rama `par2/lote-9c`, partiendo de `19407243`. Base de pruebas `par2_l9c`. Sin migraciones, sin tocar remoto. Cada punto con su prueba en rojo primero y su mutante (restaurado desde copia).

## A. Lo que marcó el escéptico de permisos (`rev-l9c-esceptico.md`)

No hubo CRÍTICOS ni ALTOS. Se cerró el MEDIO y todo lo BAJO que era defecto o hueco de prueba.

| id         | qué                                                                                                                       | cierre                                                                                       | commit     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------- |
| R1 (MEDIO) | Con `asignacion_mesas_activa` y la mesa sin asignar, el mesero que la abrió no podía cambiarla de mesa (fallaba cerrado). | Con asignación manda el asignado; si nadie está asignado, es de quien la atiende (la abrió). | L9C.7      |
| R2 (BAJO)  | Tres guardas con mutante vivo: mesas libres al cambiar de mesa, rama de asignación, mesas inexistentes o ajenas.          | Pruebas de integración nuevas que matan cada una (ver mutantes).                             | L9C.7      |
| R3 (BAJO)  | «Libre» = sin responsable, aunque tuviera cuenta viva (la mesa del portal QR).                                            | «Libre» exige además `orden_activa_id` nulo.                                                 | L9C.7      |
| R5 (BAJO)  | `anular_linea` y cancelar con la política apagada, sin prueba para mesero, cocina y almacén.                              | Prueba de integración propia (`politica-del-pin-al-cancelar-puestos`).                       | L9C.8      |
| R6 (BAJO)  | Import de la zona horaria fuera de su bloque.                                                                             | Movido.                                                                                      | L9C.8      |
| R4 (BAJO)  | Pedir la cuenta, enviar pedido y liberar mesa no tienen guarda de dueño.                                                  | NO es defecto del lote: es una regla por elegir (abajo).                                     | sin cambio |

R3 se reprodujo con datos reales: la prueba de unir y agregar con una mesa sin responsable y con cuenta viva estaba en ROJO antes del arreglo (unir y agregar devolvían `ok`).

### Evidencia en rojo antes del arreglo (R1 y R3)

`DATABASE_URL=<par2_l9c> pnpm exec vitest run --config vitest.integracion.config.ts packages/app/src/restaurante/politica-de-cuentas-ajenas-guardas.integracion.test.ts` antes del arreglo: 4 rojas de 8 (unir con mesa sin responsable y con cuenta viva: `ok` en vez de `SIN_PERMISO`; agregar a la unión, igual; la mesera con asignación activa y mesa sin asignar: `SIN_PERMISO` en su propia cuenta; la cuarta era un error mío de la prueba, corregido). Después: 9/9.

## B. Decisión de dirección, parte (a): políticas en Configuración (L9C.9)

- Dos tarjetas: «El mesero mueve sólo sus cuentas» (sección Salón, sólo con mesas) y «La caja cancela con el PIN de un gerente» (sección Caja, sólo en restaurante), junto a «El almacén paga del cajón». Las ven y las cambian sólo dueño y administrador.
- Escriben con los comandos que ya existían (`configuracion.mesero_mueve_solo_sus_cuentas`, `configuracion.cajero_cancela_con_pin`); el valor que se pinta lo da un comando de lectura nuevo, `configuracion.politicas_de_la_sala` (sólo dueño y administrador): la pantalla no adivina la plantilla.
- Matriz regenerada: una ruta nueva (286 a 287 rutas de comando); `pnpm verify:matriz` en verde.
- Contrato `politicas-de-la-sala.contrato.test.ts` (9 pruebas) e integración `politicas-de-la-sala.integracion.test.ts` (3).
- Mutantes que FALLAN: tarjeta sin exigir dueño o administrador · campo del comando cruzado · valor de un interruptor tomado del otro · tarjeta quitada de la pantalla · lectura abierta al gerente · un giro escrito a mano en el componente.

## C. Decisión de dirección, parte (b): «Liquidar» sólo donde el servidor liquida (L9C.10)

- `PAQUETES_CON_REPARTO_DE_PROPINAS` (contratos) es la lista que declaran ahora `propinas.liquidar` y `propinas.guardar_esquema`; la pantalla pregunta `repartoDePropinasEn` (y `repartoDePropinasSeEnseña`, que además exige el módulo de propinas y la configuración cargada). No hay lista de giros a mano en la pantalla.
- Se esconden el botón y el diálogo de liquidar en Tablero, Registros y el corte de caja para cafetería y estética. El servidor sigue negando con `PAQUETE_NO_INCLUYE` (lo confirmó el escéptico, C4) y el reparto de propinas NO se abre. La pantalla de esquema de reparto no existe en la interfaz actual (ninguna pantalla llama a `/api/propinas/esquema`), así que sólo el servidor lo cierra.
- Pruebas: `reparto-de-propinas.test.ts` (la lista del servidor coincide con la de la pantalla, paquete por paquete) y `reparto-de-propinas-en-pantalla.test.ts` (14).
- Mutantes que FALLAN: botón del Tablero, de Registros y del corte sin compuerta · diálogo del corte sin compuerta · el ayudante siempre verdadero · `propinas.liquidar` abierto a cafetería. Inocua que PASA: espacios dentro del botón.

## D. Mutantes de la segunda vuelta (resumen)

| mutante                                                         | resultado                                                                                                                                                |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| quitar `?? empleado_atiende_id` (R1)                            | MUERE                                                                                                                                                    |
| ignorar la asignación de mesas                                  | MUERE                                                                                                                                                    |
| quitar `mesas.length === Set.size`                              | MUERE (2 rojas)                                                                                                                                          |
| quitar `orden_activa_id === null` de «libre»                    | MUERE (2 rojas)                                                                                                                                          |
| permitir mesas libres al cambiar de mesa                        | MUERE (con la prueba de mesa sin cuenta registrada; sin ella sobrevivía porque `orden_activa_id` ya lo cubría: hay dos cerrojos y los dos tienen prueba) |
| ampliar roles de cancelar y anular + quitar la guarda de puesto | MUERE (3 rojas); cada cerrojo por separado NO pone roja la prueba, porque el otro lo cubre (dos cerrojos declarados)                                     |

Un hallazgo propio: el primer intento de la prueba «sin lista de giros» llevaba un carácter de retroceso en lugar de `\b` y nunca podía fallar; lo detectó el lint, se corrigió (L9C.11) y se comprobó con un giro metido a mano.

## E. Decisión de producto que NO tomé (R4)

Hoy, un mesero B puede pedir la cuenta, enviar el pedido o liberar la mesa de la cuenta de un mesero A (así llegó con la paridad; no hay guarda de dueño en `cuenta.ts`, `pedido.ts`, `mesas.ts`). La política «el mesero mueve sólo sus cuentas» cubre cambiar de mesa, unir y agregar. Opciones:

1. Dejarlo como está (colaboración entre meseros en piso; es lo más abierto).
2. Ampliar la misma política para que también cubra pedir la cuenta, enviar pedido y liberar (todo lo que toca la cuenta de otro).
3. Una segunda política aparte sólo para «liberar mesa» (lo único que destruye estado).

Se deja el comportamiento actual (no se tocó nada): es lo que había y el lote no lo cambió.

## F. Lo que no cerré

- R3 con el portal QR de verdad: lo reproduje poniendo la mesa en ese estado en la base (sin responsable, con cuenta), no con el flujo de comensal completo.
- Los E2E de navegador no se corrieron (ni en la primera vuelta ni en ésta): las tarjetas nuevas y el «Liquidar» escondido están cubiertos por contrato sobre el código, no vistos en pantalla.
- Cambio de día y cortes tras la zona única, sin corrida (sólo por diff).

## G. Lo que también le aplica a Don Poncho

- R1 aplica a DP si activa la asignación de mesas: sin el arreglo, sus meseros no podían mover una mesa recién abierta sin asignar. Traer el arreglo junto con PO-25.
- R3 igual (mesa del portal QR con cuenta sin responsable).
- R4 igual (no hay guarda de dueño en pedir cuenta, enviar pedido y liberar).
- Las tarjetas de Configuración y el esconder «Liquidar» son del maestro multigiro: DP es restaurante, no cambia nada para él.

## H. Puertas de la segunda vuelta (comando → resultado)

- `pnpm exec vitest run packages/app/src apps/web/src` → 712 archivos, 6 551 pruebas verdes, 3 saltadas y 5 rojas, TODAS por tiempo (`Test timed out`: 4 contratos que recorren el árbol entero, mientras corrían a la vez la integración y las demás puertas). Las cinco (`sonidos`, `sin-instalacion`, `zona-horaria`, `ventanas`, `cuerpo-inerte`) vueltas a correr solas: 5 archivos, 51 pruebas, todas verdes. Ninguna tiene que ver con el lote.
- Integración de `packages/app/src/{propinas,restaurante,caja,catalogo,configuracion}` contra `par2_l9c` → 117 archivos, 704 pruebas verdes.
- `pnpm verify:matriz` → 287 rutas de comando, 92 fuera con su razón; aislamiento 208 rutas. En verde.
- `pnpm verify:cobertura`, `pnpm verify:pruebas` (877 unitarias, 237 de integración cubiertas) y `pnpm verify:fuga` (4 180 archivos) → en verde.
- `pnpm typecheck` → 7/7. ESLint sobre lo tocado → 0 errores (los archivos de `heredado/` están fuera del lint por su configuración). Prettier sobre lo tocado → limpio.
