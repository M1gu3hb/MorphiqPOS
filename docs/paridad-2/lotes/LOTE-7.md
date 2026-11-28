# Lote 7 · pruebas de navegador (H-025)

Rama `par2/lote-7-e2e` (sale de `paridad-2`), base `par2_l7`. Commits `PAR-2.L7.1` a `PAR-2.L7.3`, más el de este informe. Nada remoto. Registros de cada corrida en `D:/mpos-tmp/par2/l7/`.

## 1. Cómo corre la CI las e2e, y cómo se reprodujo

La CI tiene tres familias: el rastreo y la suite de cada modelo (un servidor por `ORGANIZACION`), la «Paridad del restaurante» en cuatro tandas (`sala`, `experiencia`, `mesas-y-cocina`, `caja`, todas contra `demo-acople-restaurante`) y los permisos. Aquí se reprodujo la paridad del restaurante tal cual: base `par2_l7` migrada desde cero, `db:alta-negocio` + `db:bootstrap` (PIN de demo), `sembrar-demos.mjs --solo demo-acople-restaurante`, build de producción, `next start -p 3200` y `playwright test <spec> --workers=1 --retries=0` con los mismos proyectos que usa la CI por archivo. El servidor se arrancó aparte y se corrió con `MORPHIQPOS_URL_DESPLIEGUE` (equivale al `webServer` de la config, sin reconstruir en cada archivo).

## 2. Número de partida (restaurante, 38 archivos de la paridad)

| Resultado                                                                                          | Archivos                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Verde a la primera                                                                                 | 28                                                                                                                                                                  |
| Rojo por PRUEBA                                                                                    | 2 (`restaurante-menu-personalizado`, `jugo-mixto`)                                                                                                                  |
| Rojo por entorno (Postgres devolvió `57P03`, «no acepta conexiones», unos minutos a media corrida) | 6 (`qr-de-mesas`, `estaciones-de-cocina`, `qr-de-mesa-unida`, `pedido-compartido`, `unir-mesas-en-el-mapa`, `morfi`): repetidos, 3+3+3+2+3+18 pruebas, todas verdes |
| Intermitente                                                                                       | 1 (`vista-de-solicitudes` en tableta: «La mesa 6 no tiene su código QR»; en la repetición pasó; no se reprodujo, sin causa hallada)                                 |

Pruebas contadas por archivo (escritorio+tableta+teléfono según la CI): `recetas-area-y-visibilidad` 2, `cocina-toques-en-camino` 2, `portal-sin-asignacion` 3, `telefono-de-cocina` 2, `botones-del-menu-qr` 2, `modo-espera` 27 + 3 saltadas, `modo-espera-pin` 9, `sonidos` 31 + 2 saltadas, `configuracion-que-no-se-regresa` 1, `cajas-del-negocio` 1, `personalizar-menu` 1, `donde-se-ve-el-platillo` 2, `agregar-mesas-al-tacto` 2, `unir-poco-a-poco-sin-error` 2, `cuenta-con-pendientes` 2, `lo-que-ve-el-mesero` 4, `mapa-de-mesas-editor` 2, `cocina-por-platillo` 1, `mini-jornada-de-cocina` 1, `tarjeta-de-cobro` 1, `la-caja-manda` 1, `propina-una-sola-verdad` 1, `quitado-en-la-caja` 2, `ticket-con-descuento` 1, `sin-iva` 1, `dividir-en-la-caja` 1, `sala-dp14c-cierre` 1, `folios-con-prefijo` 1, `barbacoa-por-kilo` 1. Las 5 saltadas son los `test.skip` condicionales que ya existían (sólo PC / sólo táctil); no se añadió ninguno.

La semilla del maestro SÍ coincide con lo que las pruebas dan por supuesto: la carta (`CARTA` en `ayudantes/mesas-heredadas.ts`), los PIN y los nombres del equipo, el folio y las mesas. El rojo no vino de la semilla.

## 3. Lo que se arregló

1. **`restaurante-menu-personalizado`** (PRUEBA). El diálogo «Personalizar producto» confirma con «Agregar · $importe» y la prueba buscaba «Agregar al pedido», un botón que ese diálogo nunca tuvo. Antes: 1 fallida (timeout al hacer clic). Después: `playwright test restaurante-menu-personalizado.spec.ts --project=escritorio` → 1 passed, 3 corridas seguidas (30.9 s, 30.0 s, 27.5 s). Commit `PAR-2.L7.2`. Es un defecto de la prueba que ya traía Don Poncho (el diálogo es el mismo en `donponcho/main`).
2. **PRODUCTO, de pantalla y pequeño (H-029): el aviso «el descuento se quitó» se borraba al instante en la caja.** Visto con un observador de la región de avisos: el texto aparecía y la región quedaba vacía en el mismo instante. Causa: la caja lee quién autorizó el descuento con `/api/venta/descuento-autorizado` (una LECTURA, `restaurante/DescuentoAutorizado.tsx:26`) y esa ruta estaba en `RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO` (`apps/web/src/venta/aviso-de-descuento-quitado.ts`). Se sacó de la lista. Prueba unitaria nueva (`aviso-de-descuento-quitado.test.ts`, «una LECTURA de la cuenta… no lo quita»); su mutante (volver a poner la ruta) la pone en rojo: `vitest run` → 1 failed | 35 passed; restaurado desde copia → 35 passed. Commit `PAR-2.L7.1`.
3. **PRODUCTO, de pantalla y pequeño: tras cobrar, la alerta seguía en pantalla.** La Caja cobra con `api.comandos.ejecutar` (`heredado/api/cliente.ts`), que no llamaba a `alTerminarUnComando`; sólo `invocarComando` lo hacía. Ahora el cliente heredado lo llama al terminar cada comando. Prueba de navegador (abajo): antes, en rojo (`toHaveCount(0)` recibió 1 con el ticket abierto); después, verde. Commit `PAR-2.L7.3`.

## 4. Pruebas nuevas (`pruebas/e2e/descuento-aviso-y-politica.spec.ts`)

- **El interruptor «Todo descuento pide el PIN de un supervisor»** (Configuración → Ventas y cobro): la dueña lo apaga y lo enciende por pantalla; se espera la respuesta 200 de `/api/configuracion/descuento-siempre-pide-pin`, se recarga y se lee de vuelta el estado y `/api/venta/tope-de-descuento` (`siempreConPin`). Siempre lo deja encendido (`finally`) y resetea la demo.
- **El aviso en la caja del restaurante**: la cajera descuenta $150 con el PIN de la gerente ($509 de cuenta, 29.5 %), quita el guacamole con el PIN de la gerente, el servidor quita el descuento (39 % ya no cabe en 30 %; lo dice su respuesta: `ya_no_cabe_en_el_tope`) y se comprueba que (a) la región `role="alert"` `aria-live="assertive"` está montada desde el principio, (b) el texto del servidor aparece, (c) SIGUE visible con el diálogo modal «Descuento» abierto (`getByRole` no ve lo que Radix esconde con `aria-hidden`) y el foco no es suyo, (d) se quita al cobrar.
- Corridas: `playwright test descuento-aviso-y-politica.spec.ts --project=escritorio` → 2 passed (38.0 s), 2 passed (31.6 s), 2 passed (27.1 s). Esperas por condición (`expect`, `waitForResponse`, `poll`), ninguna por tiempo. Commit `PAR-2.L7.3`.
- **El diálogo del descuento** ya estaba cubierto: `descuento-y-cancelar-dp14-ronda2.spec.ts` (tope del PIN, borrar la autorización rechazada, doble toque, «Reemplaza el descuento»). Corrido: 3 passed. No se duplicó.
- **(d) El folio con prefijo** ya estaba: `folios-con-prefijo.spec.ts` (prefijo, primer folio, búsqueda y corte). Corrido: 1 passed (47.6 s). No se duplicó.

## 5. Lo que NO se cerró, y por qué

- **`jugo-mixto.spec.ts` (rojo, 1 fallida en teléfono).** Falla con «Cannot find module `scripts/agregar-jugo-mixto-produccion.mjs`»: la prueba corre un guion que existe en `donponcho/main` y que el maestro no tiene (es un guion de la producción de Don Poncho: agrega «Jugo mixto» a su carta). Es una prueba de DP, no del maestro. Está en la tanda `mesas-y-cocina` de la CI de `paridad-2`, así que esa tanda sale roja. La decisión es de la dirección: sacar la prueba del maestro (y de la CI), o traer el guion. No se tocó la CI ni se saltó la prueba.
- **(b) Humos de los otros giros**: las cuatro suites (`abarrotes`, `cafeteria`, `ferreteria`, `estetica-salon`) ya existen, venden/cobran y miran el corte, y la CI las corre en «La suite de su modelo». NO se corrieron en este lote (cada una pide su propio servidor con otra `ORGANIZACION` y el tiempo se acabó): su estado es desconocido, no verde. Tampoco `dia-completo-*`, rastreo, galería ni permisos.
- **(a) El aviso en el mostrador** (cafetería/tienda): sin prueba de navegador. La cafetería lo emite desde `cafeteria/OpcionesDeLaBebida.tsx:523`; el mostrador de tienda (`POS.jsx`) también. Pide servidores de otros giros.
- **(c) Modo presentación** (entrar al espejo, que no salgan los botones de plataforma, salir): no hay prueba de navegador y no se escribió. Pide desbloquear con el PIN del dueño general y preparar el espejo (copia del negocio, hasta 300 s), y el PIN lo teclea Miguel.
- Unos 50 archivos de `pruebas/e2e` que la CI no corre (`restaurante.spec.ts`, `restaurante-operaciones.spec.ts` salvo lo corrido arriba, `sala-dp14c-*`, `tactil-*`, `sonido-*`, etc.) no se corrieron.
- `vista-de-solicitudes` en tableta falló una vez con «La mesa 6 no tiene su código QR» y pasó en la repetición: intermitente no explicado (candidato: «Generar tokens faltantes» en `ayudantes/mesas-heredadas.ts:1110-1127`). No se tocó.
- Las 3 corridas seguidas se hicieron sólo en `descuento-aviso-y-politica` y `restaurante-menu-personalizado`.

## 6. Verificación

- `pnpm verify:fuga` → «Sin fugas del cliente: 4152 archivos, 6 reglas, 100 excepciones».
- `pnpm verify:pruebas` → «866 unitarias en la puerta correcta, 232 de integración cubiertas».
- `pnpm typecheck` → 7 tareas correctas.
- `vitest run apps/web/src/venta apps/web/heredado` → 31 archivos, 277 pruebas, todas verdes.
- ESLint de los archivos nuevos o tocados: 0 errores (`heredado/` está ignorado por la configuración). Prettier sin diferencias.
- Aviso de entorno: `next build` falló tres veces con `SecurityFatalError` («su versión de Next.js tiene una vulnerabilidad conocida») DESPUÉS de compilar, y a la siguiente pasó; el aviso depende de consultar el registro de npm. Lo dice la propia salida y sugiere correr `next upgrade`; no se hizo (no estaba en el encargo). La dirección debe decidir qué hacer con la versión de Next fijada en el catálogo.
- Postgres desechable: durante unos minutos contestó `57P03` y luego volvió solo; las seis corridas de ese rato se repitieron.

## 7. También le aplica a Don Poncho

- El selector «Agregar al pedido» de `restaurante-menu-personalizado.spec.ts` es el mismo en `donponcho/main` y el diálogo confirma con «Agregar · $importe» (`SeleccionModificadoresDialog.jsx:280` idéntico): la prueba de DP falla igual, si corre.
- Los dos defectos del aviso son de la PAR-2 (el aviso es de H-029), no de DP.
