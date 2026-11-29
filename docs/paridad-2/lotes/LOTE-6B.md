# LOTE 6B · Vocabulario y matriz por giro (PAR-2.L6B)

Rama `par2/lote-6b-giros` (desde `paridad-2`). Dos commits: `PAR-2.L6B.1` (H-042) y `PAR-2.L6B.2` (contrato por giro e informe).

## 1. H-042 · Vocabulario (cerrado)

La parte de vocabulario de `pnpm verify:acople` (las demás partes piden base, URL de despliegue o `gh`) corre sola en 3 s.

- ROJO antes: `VOCABULARIO: 6 pantalla(s) usan la palabra de OTRO giro` y `VOCABULARIO: 17 pantalla(s) escriben a mano una palabra`.
- VERDE después: `vocabulario ... 57 de 61 pantalla(s) de modelo lo consumen · 0 tecleados a mano · 0 rótulos con la palabra de otro giro`.

Las 17 con palabra a mano se tradujeron con `useVocabulario()` (frases con `enFrase`, `titulo`, `singular`, `terminacion`):
restaurante `AjustesDeLaCuenta`, `LeyendaDeLaMesa` (2); ferretería `Caja`, `EfectivoYMixto`, `ElegirClienteDelMostrador`, `FichaDePieza`, `Mostrador`, `ObrasYQuienRecoge`, `ImportarLaNota` (declarada, ver abajo); estética `Cobrar` (2), `FotosDeLaCita`, `GaleriaDeLaClienta`, `HistorialDePagos`, `NotaDeLaCita`, `ReglaDeComision`.
De las 6 de «otro giro», una se tradujo (`ferreteria/SurtirLista`: «Productos que coinciden» pasa a decir «Materiales…») y cuatro se DECLARARON en `NO_ES_LA_ENTIDAD_AQUI` de la puerta, cada una con su razón (la palabra se usa en su sentido común, no como entidad del giro):

| Pantalla                          | Palabra  | Razón                                                             |
| --------------------------------- | -------- | ----------------------------------------------------------------- |
| `ferreteria/ImportarLaNota`       | nota     | la nota del PROVEEDOR (igual que `Entradas`)                      |
| `estetica-salon/CitaEnCurso`      | nota     | texto libre sobre la cita, no un documento de venta               |
| `estetica-salon/CostoDelServicio` | material | «material de cabina», consumible del servicio                     |
| `estetica-salon/PagoDelCobro`     | cuenta   | cuenta de quien recibe la propina o comisión (igual que `Cobrar`) |

(`NotaDeLaCita` quedó traducida, no declarada.) La lista de declaradas crece en 4 filas: es una decisión de lectura, revisable por la dirección.

- Mutante: `LeyendaDeLaMesa` con «El color de la mesa en el mapa» vuelto a teclear (desde copia) -> `VOCABULARIO: 1 pantalla(s) escriben a mano... restaurante/LeyendaDeLaMesa.tsx:89`; restaurada -> verde.

## 2. Matriz giro x (impresión, tacto, modo compatible)

Giros: restaurante, cafetería, abarrotes (tienda), ferretería, estética (carpetas de `app/(modelos)`).

|             | Impresión                                                                                                                                                                                                                                                                                                                         | Tacto                                 | Modo compatible  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------- |
| restaurante | Ticket, comanda, corte: `printDocument` (`impresion/imprimir-documento.ts`) vía `heredado/` (POS, Mesero, Caja, `TicketViewerDialog`, `CorteViewerDialog`). Copias, 58/80, papel a tu gusto por contratos existentes. EXCEPCIÓN: `app/(modelos)/restaurante/cobro/page.tsx:30` aún llama `window.print()` (diálogo del navegador) | Contratos recorren `src` y `heredado` | Cubierto (abajo) |
| cafetería   | NO sale por `printDocument`: `cafeteria/Cobrar.tsx:390` deja el ticket a «la perilla» y no hay botón ni llamada; el corte va por `CorteEnPdf` (`cafeteria/Turno.tsx:936`)                                                                                                                                                         | Idem                                  | Cubierto         |
| abarrotes   | Sin camino de ticket en `Cobrar`/`BloqueDeCobro` (sólo columnas de pantalla)                                                                                                                                                                                                                                                      | Idem                                  | Cubierto         |
| ferretería  | Sin camino de ticket de la nota ni etiqueta por `printDocument`                                                                                                                                                                                                                                                                   | Idem                                  | Cubierto         |
| estética    | Sin camino de ticket ni comprobante de cita                                                                                                                                                                                                                                                                                       | Idem                                  | Cubierto         |

Evidencia:

- Impresión: `grep printDocument` en `apps/web` sólo da `src/impresion/*`, `heredado/**` y dos contratos; `grep imprim|print` en `cafeteria abarrotes ferreteria estetica-salon venta corte caja` no da ninguna llamada al camino (sólo comentarios y `CorteEnPdf`).
- Tacto: `toque-seguro.contrato.test.ts` (`TODOS = heredado + src`), `input-mode.contrato.test.ts` (recorre `apps/web/src` y `packages/ui/src`) y `sin-color-mix-en-linea.contrato.test.ts` recorren todo, sin lista de giros. `blancos-por-componente.contrato.test.ts` SÍ es una lista fija (rejilla del restaurante y un icono). `pnpm verify:aspecto` -> exit 0. No medí el mínimo táctil pantalla por pantalla de los otros giros.
- Modo compatible: el build es uno para todas las rutas, y `verificar-modo-compatible.mjs` vigila ese CSS/JS; faltaba una vigilancia desde la fuente que recorra las carpetas de modelo (punto 3).

NO cerrado (grande, de servidor/pantalla, para la dirección):

1. Papel de venta, comanda, nota, cotización y etiqueta de cafetería, abarrotes, ferretería y estética por el camino de impresión (app de escritorio/Android, copias, papel a tu gusto, 58/80). Hoy sólo el restaurante lo tiene. Requiere generar el documento imprimible de cada giro y llamar a `printDocument`.
2. `restaurante/cobro/page.tsx` sigue con `window.print()`.
3. Medición del blanco táctil por pantalla de los otros giros (sólo hay contratos globales).

## 3. Contrato por giro (nuevo)

`scripts/modo-compatible/por-giro.contrato.test.ts`: recorre las carpetas de `app/(modelos)` (un giro nuevo entra solo), exige pantallas en `src/<giro>`, que ninguna fuente use una función más nueva que Chromium 99 sin relleno (`apiSinRelleno` de la propia vigilancia del build) y que el mapa `GIRO_DE_LA_CARPETA` de la puerta de vocabulario tenga exactamente esas carpetas.

- Mutantes (desde copia, restaurados): `new Set().isSubsetOf(...)` añadido a `ferreteria/Mostrador.tsx` -> rojo «Set.prototype.isSubsetOf (Chromium 122)»; quitar `abarrotes: 'tienda'` del mapa de la puerta -> rojo; restaurados -> 7 verdes.

## Verificación final

- `pnpm exec vitest run apps/web/src packages/ui scripts/modo-compatible` -> 452 archivos, 4416 pruebas verdes.
- `pnpm verify:aspecto`, `verify:estructura`, `verify:fuga` -> exit 0 (fuga: 4152 archivos). `pnpm typecheck` -> verde (7 de 7 tareas). Prettier de lo tocado limpio; ESLint de `apps/web` limpio (el contrato nuevo vive en `scripts/`, fuera del proyecto de ESLint, igual que sus vecinos).
- Sin migraciones, sin `any`, `@ts-ignore`, `eslint-disable` ni `catch` vacíos nuevos.

## Para Don Poncho

- El restaurante de origen no tiene giros: nada de vocabulario aplica salvo `LeyendaDeLaMesa` y `AjustesDeLaCuenta` si adopta el diccionario.
- Lo útil de aquí es la lección: el camino de impresión es sólo suyo; en el maestro hay que llevarlo a los demás giros.
