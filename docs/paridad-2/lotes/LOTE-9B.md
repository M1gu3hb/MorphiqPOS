# LOTE 9B · el folio por giro (A-65) y el costo exacto del sugerido (H-020)

Rama `par2/lote-9b-folio` (desde `paridad-2`). Mensajes `PAR-2.L9B.0` a `PAR-2.L9B.11`.

## 1 · A-65 · nadie pinta el folio crudo

- Formateador (`packages/domain/src/venta/folio-visible.ts`): con prefijo configurado, el folio de
  CUALQUIER serie con serie conocida (remisión, cotización, nota, pieza) lleva el prefijo delante, tal
  como lo sirve el servidor; sin prefijo sale idéntico al guardado. Un número sin serie conocida se queda
  como viene. `entenderElFolio` acepta el folio de otra serie con y sin prefijo (buscar y devolver).
- Pantallas y papeles por grupo (un commit cada uno): abarrotes/Cortes, cafeteria/{CierreDeTurno,Turno},
  corte/giros-{mostrador,salon} (+ `documentoDelCorte` recibe la configuración), estetica-salon/_,
  ferreteria/_. Gancho nuevo `venta/usar-folios.ts`.
- Donde el folio es clave, orden o dato al servidor se usa tal como se guardó con otro nombre de variable
  (desestructurado o renombrado); no se pinta. `folio.contrato.test.ts` NO se tocó ni recibió excepciones.
- Pruebas: dominio (con y sin prefijo, entender), corte de mostrador, estado de cuenta, y un contrato nuevo
  que impide pasar `null` como configuración al formateador en los giros.

| Comando                                                | Antes              | Después                                                                                                             |
| ------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `vitest run apps/web/src/venta/folio.contrato.test.ts` | rojo (~90 accesos) | verde                                                                                                               |
| `pnpm test:unit`                                       | 7 rojas            | 6 rojas (sin la del folio): `ferreteria/entrada.test.ts` x2 y `ui/tokens/categorias.test.ts` x4, ajenas a este lote |

Mutantes (cada uno puso rojo y se restauró desde copia): acceso crudo en `giros-mostrador.ts`, en
`cuenta-del-cliente.ts`, en `estetica-salon/Cobrar.tsx`; `null` en lugar de la configuración en
`abarrotes/Cortes.tsx`; apagar el prefijo en `folioVisible`.

Decisiones abiertas para la dirección: (a) el rótulo de una pieza de material (cinta del rack) y el folio de
proveedor también pasan por el formateador porque el contrato no admite excepciones; con prefijo configurado
y rótulo compuesto («T-12») saldrían «PRE-T-12». (b) Se relajó `cierre-igual-al-visor.contrato.test.ts` para
aceptar el tercer argumento de `documentoDelCorte`.

## 2 · H-020 · costo exacto en el pedido sugerido

`compras.sugerir_pedido` sirve además `costoExactoDmc` (diezmilésimas, migración 195); el de centavos no
cambia. `Entradas` compara contra el exacto cuando llega (servidor viejo: el de centavos). Prueba roja
primero en servidor y en pantalla; mutantes: servir centavos como exacto, ignorar el exacto en la pantalla.

## También le aplica a Don Poncho

El formateador generalizado y la serie de `entenderElFolio`; el campo `costoExactoDmc` del sugerido.

## Segunda vuelta (revisión R1 a R7)

Mensajes `PAR-2.L9B.8` a `PAR-2.L9B.11`. Cada arreglo nació de una prueba vista en rojo.

| Id  | Qué se hizo                                                                                                                                                                                                                    | Rojo visto                                | Mutante (rojo, restaurado desde copia)                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | --------------------------------------------------------- |
| R1  | El historial de turnos de cafetería vuelve a decir «12» sin prefijo (`cafeteria/folio-del-turno.ts`, folio «como número»). Prueba de tabla `venta/sin-prefijo-nada-cambia.test.ts`: 11 sitios × 7 configuraciones sin prefijo. | `expected 'CC-12' to be '12'`             | quitar `'numero'`: 1 roja                                 |
| R2  | El folio de otro emisor (proveedor en el corte de ferretería, rótulo del rollo en `Material` y `CorteDeMaterial`) se pinta con `folioAjeno`, que no antepone nada. El contrato exige que esos sitios no usen `folioVisible`.   | 3 rojas (corte, 2 del contrato)           | volver un sitio a `folioVisible`: 1 y 3 rojas             |
| R3  | `folioVisible` devuelve igual un folio ya vestido (`f(f(x)) = f(x)`).                                                                                                                                                          | `expected 'ZZ-ZZ-01001' to be 'ZZ-01001'` | apagar la guarda: 2 rojas                                 |
| R4  | `CorteEnPdf` no pide ni arma la hoja hasta que la configuración llegó (`foliosListos`).                                                                                                                                        | contrato de la fuente                     | quitar la guarda: 1 roja; invertir `foliosListos`: 1 roja |
| R5  | `folio.contrato.test.ts` también ve `const { folio } = x` y `({ folio }) =>` (y `['folio']`). Quince accesos que sólo pasan el dato de mano quedan declarados con su razón. `folioAjeno` entra a la lista de formateadores.    | 2 rojas                                   | quitar el patrón: 1 roja                                  |
| R6  | `prettier --write` de este documento.                                                                                                                                                                                          | `prettier --check` avisaba                | —                                                         |
| R7  | `coincideConElFolio` entiende «PREFIJO-SERIE-n» en cualquier serie.                                                                                                                                                            | `expected false to be true`               | devolver `false`: 1 roja                                  |

Limitaciones: la guarda de idempotencia (R3) trata como ya vestido todo `PRE-` + 5 o más cifras; una serie
propia con el mismo texto del prefijo y 5 cifras se confundiría (no existe hoy). El folio abarrotes con
`serie` nula en el histórico pasa de «-3» a «3» (se descarta el guion suelto). R4 se prueba por la fuente y
por la función pura, no con un render.

También le aplica a Don Poncho: `folioAjeno`, la idempotencia, `coincideConElFolio` con prefijo y la espera
de la configuración en el PDF del corte.
