# LOTE 9B · el folio por giro (A-65) y el costo exacto del sugerido (H-020)

Rama `par2/lote-9b-folio` (desde `paridad-2`). Mensajes `PAR-2.L9B.0` a `PAR-2.L9B.6`.

## 1 · A-65 · nadie pinta el folio crudo

- Formateador (`packages/domain/src/venta/folio-visible.ts`): con prefijo configurado, el folio de
  CUALQUIER serie con serie conocida (remisión, cotización, nota, pieza) lleva el prefijo delante, tal
  como lo sirve el servidor; sin prefijo sale idéntico al guardado. Un número sin serie conocida se queda
  como viene. `entenderElFolio` acepta el folio de otra serie con y sin prefijo (buscar y devolver).
- Pantallas y papeles por grupo (un commit cada uno): abarrotes/Cortes, cafeteria/{CierreDeTurno,Turno},
  corte/giros-{mostrador,salon} (+ `documentoDelCorte` recibe la configuración), estetica-salon/*,
  ferreteria/*. Gancho nuevo `venta/usar-folios.ts`.
- Donde el folio es clave, orden o dato al servidor se usa tal como se guardó con otro nombre de variable
  (desestructurado o renombrado); no se pinta. `folio.contrato.test.ts` NO se tocó ni recibió excepciones.
- Pruebas: dominio (con y sin prefijo, entender), corte de mostrador, estado de cuenta, y un contrato nuevo
  que impide pasar `null` como configuración al formateador en los giros.

| Comando | Antes | Después |
| --- | --- | --- |
| `vitest run apps/web/src/venta/folio.contrato.test.ts` | rojo (~90 accesos) | verde |
| `pnpm test:unit` | 7 rojas | 6 rojas (sin la del folio): `ferreteria/entrada.test.ts` x2 y `ui/tokens/categorias.test.ts` x4, ajenas a este lote |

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
