# Integración 2 de la PAR-2

Rama `par2/integracion-2`, desde `paridad-2` (f2eb3878). Base de la corrida: `par2_int2`, creada y migrada desde cero. Los registros de cada comprobación están en `D:/mpos-tmp/par2/int2/`.

## Las ocho uniones

| #   | Rama                    | Commit | Choques                                                                                                                 | Resolución                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `par2/catalogo`         | I2.1   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2   | `par2/lote-10-arreglos` | I2.2   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 3   | `par2/lote-4-dinero`    | I2.3   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 4   | `par2/lote-9-politicas` | I2.4   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 5   | `par2/lote-9c`          | I2.5   | `Configuracion.jsx`, `puente/configuracion.ts`, `restaurante/anulacion-linea.ts`, `pruebas/e2e/matriz-de-permisos.json` | se conservaron los dos lados. En `Configuracion.jsx` queda `QuienPagaDelCajon` (el lote 9 renombró el componente) más las dos secciones nuevas del 9c. En `configuracion.ts` quedan las cuatro claves (`cajero_paga_del_cajon`, `mesero_mueve_solo_sus_cuentas`, `cajero_cancela_con_pin_de_gerente`, `almacen_paga_del_cajon`) con sus cuatro validaciones. En `anulacion-linea.ts` quedan los tres imports. La matriz se regeneró con su guion y pasa `--verificar` (288 rutas). |
| 6   | `par2/lote-6b-giros`    | I2.6   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 7   | `par2/lote-7-e2e`       | I2.7   | ninguno                                                                                                                 | limpia                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 8   | `par2/lote-8-tercera`   | I2.8   | `pruebas/e2e/jugo-mixto.spec.ts` (el lote 7 lo sacó del maestro; el lote 8 le puso la guarda común)                     | queda borrado (el lote 7 lo sacó a propósito: es del cliente de origen). Dentro de la misma unión se quitó su ruta de la lista de `packages/testing/src/sql-local-guarda.contrato.test.ts`, que si no leía un archivo inexistente.                                                                                                                                                                                                                                                 |

## Rojos que causó la unión, arreglados (cambio mínimo)

- I2.8 (dentro de la unión): la lista de rutas del contrato de la guarda común nombraba el guion que ya no existe.
- I2.9: `pruebas/e2e/modo-presentacion.spec.ts` (lote 7) abría `psql` con su propia regex y el contrato del lote 8 (`guiones-de-produccion.contrato.test.ts`) lo rechazó. Ahora llama primero a `exigirBaseDesechable(url)` y conserva además su guarda por nombre (más estricta).
- I2.10: `verify:lecturas` esperaba 46 lecturas de `tipo_venta` y hay 44: el lote 6b hizo que el ticket dijera lo cobrado y quitó dos lecturas. El tope BAJA de 46 a 44.
- I2.11: `verify:aspecto` en rojo por «Barbacoa» a «Parrilla» en el ejemplo de estaciones (lote 10, puerta de fuga, no lo declaró). Se declaran los 4 testigos en `scripts/aspecto-permitido.json`. Es sólo texto de ejemplo.
- I2.12: `scripts/lib/guiones-de-produccion.integracion.test.ts` (lote 8) traía `@ts-expect-error` para `guarda-de-negocio.mjs`, que el lote 10 tipó con un `.d.mts`; el `tsc` de la raíz lo marcaba como directiva sin uso.
- I2.13: formato (prettier) de lo editado en I2.8.
- I2.14: `tsconfig.json` de la raíz no listaba `scripts/paridad-2/catalogo.d.mts` ni `catalogo.test.ts` (defecto de la rama del catálogo) y `pnpm lint` fallaba con dos errores de análisis.

## Comprobaciones finales

Ver la sección de resultados al pie (se llena con los registros).

## PARA LA DIRECCIÓN

1. `anulacion-linea.ts` (dinero/permisos): el lote 9 (`cerrarLaParteCancelada`, `cerrarOrdenCancelada`) y el 9c (`leerCajeroCancelaConPin`) tocaron el mismo archivo en hunks vecinos; sólo chocaron los imports y se conservaron los tres. No hay lógica solapada en la misma función, pero conviene que la dirección lea el flujo completo (líneas 19 a 27 y 160 a 175).
2. `puente/configuracion.ts` (permisos): líneas 154 a 165, 205 a 215 y 625 a 650; cuatro claves editables, sólo por comando. Revisar que las cuatro estén también en la matriz (lo está: `verify:matriz` en verde).
3. `modo-presentacion.spec.ts` (I2.9): el guion pasa la URL de la base como argumento de `psql`; el contrato del lote 8 sólo prohíbe eso en `sql-local-guarda`. Es de pruebas de navegador, que no se corrieron.
4. `scripts/paridad-2/funciones.json` (catálogo) y `qa/qa-final/datos/matriz.json` todavía nombran `pruebas/e2e/jugo-mixto.spec.ts` y los guiones `jugo-mixto`, que el lote 7 sacó. Las puertas (`catalogo --verificar`, `verify:cobertura`) pasan, pero son referencias a archivos que ya no existen: limpiar en el siguiente corte.
5. Las pruebas de navegador no se corrieron (por indicación); el lote 7 y el cambio I2.9 quedan sin ejecutar en navegador.

## Lo que también le aplica a Don Poncho

Nada de esta integración: son uniones de ramas del maestro. Lo único portable es el patrón de I2.9 (guarda común de la base en una prueba que lanza `psql`).

## Resultados finales (en `par2/integracion-2`, base `par2_int2` desde cero)

- `pnpm install --frozen-lockfile`: sale 0.
- migración desde cero de `par2_int2`: sale 0.
- `pnpm typecheck` (turbo y los tres tsc extra): sale 0. `tsc --noEmit -p tsconfig.json` en la raíz: sale 0.
- `pnpm test:unit`: 904 archivos, 10138 pruebas pasan, 3 omitidas (antes de I2.9 a I2.14: 1 roja, la del contrato del lote 8 contra `modo-presentacion.spec.ts`).
- `pnpm test:integracion` contra `par2_int2`: 244 archivos, 1549 pruebas, todas verdes.
- `verify:fuga`: 4226 archivos, 99 excepciones, el archivo de excepciones sólo perdió 6 líneas respecto de `paridad-2` (nada subió).
- `verify:lecturas` (44 campos, 193 lecturas), `verify:matriz` (288 rutas; 208 rutas con id), `verify:cobertura`, `verify:pruebas` (895 unitarias, 244 de integración), `verify:residuos`, `verify:escrituras` (53), `verify:aspecto` (146 archivos), `verify:estructura`: todas salen 0.
- `pnpm lint` completo y `pnpm format:check`: salen 0.
- `node scripts/paridad-2/catalogo.mjs --verificar`: al día.

No se corrieron mutantes: no se escribió función nueva; los seis arreglos son de unión (listas, topes, directivas, una guarda).
