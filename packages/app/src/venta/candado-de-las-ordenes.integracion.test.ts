import { randomUUID } from 'node:crypto';

import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb, type Transaccion } from '@morphiqpos/data';
import {
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from 'kysely';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  cobrarEnEfectivo,
  exigirOk,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
} from '../pruebas/negocio-real.ts';

import { bloquearLasOrdenes } from './revaluar-descuento.ts';

/**
 * PAR-2.H017.13 · B-05 · EL CANDADO DE LAS ÓRDENES, probado por lo que promete.
 *
 * `bloquearLasOrdenes` es la pieza de la que cuelga A-01: toma TODAS las órdenes que se le piden, en
 * una sola consulta y en orden de id. Las carreras de los comandos no distinguían dos mutantes:
 * «bloquear sólo la primera» y «no ordenar por id» seguían verdes, porque con dos cuentas y el plan de
 * hoy Postgres las entrega igual. Aquí se prueba cada promesa por separado:
 *  · que ninguna de las órdenes pedidas queda libre (otra conexión no puede tomarlas), y
 *  · que la consulta lleva su `order by id` antes del `for update`, que es lo que hace que dos
 *    comandos que cruzan las mismas cuentas las pidan en el mismo orden pase lo que pase con el plan.
 */
const T = 120_000;

let ambito: Ambito;
let organizacionId = '';
let ordenes: string[] = [];

beforeAll(async () => {
  const negocio = await sembrarNegocio({
    nombre: 'El candado de las órdenes',
    rol: 'cajero',
    giro: 'tienda',
    paquete: 'tienda',
  });
  organizacionId = negocio.organizacionId;
  const s = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  ambito = ambitoDe(negocio, s.sucursalId, s.terminales[0] ?? null);
  const { productoId } = await sembrarProducto(negocio, s.almacenId, {
    nombre: 'A',
    precioCentavos: 1_000n,
    existencia: '1000',
  });
  await abrirCajaReal(ambito, 50_000);
  // Tres órdenes del negocio: el candado no mira su estado, así que sirven cobradas.
  for (let i = 0; i < 3; i += 1) {
    const { ordenId, totalCentavos } = await armarVenta(ambito, [{ productoId, cantidad: '1' }]);
    exigirOk(await cobrarEnEfectivo(ambito, ordenId, totalCentavos), 'cobrar');
    ordenes = [...ordenes, ordenId];
  }
}, T);

/** Las órdenes que OTRA conexión todavía puede tomar: las que nadie tiene bloqueadas. */
async function libres(): Promise<string[]> {
  const filas = await obtenerDb()
    .selectFrom('ordenes')
    .select('id')
    .where('id', 'in', ordenes)
    .forUpdate()
    .skipLocked()
    .execute();
  return filas.map((f) => f.id).sort();
}

describe('B-05 · bloquearLasOrdenes toma todas las órdenes que se le piden', () => {
  it(
    'ninguna queda libre para otra conexión mientras dura la transacción',
    { timeout: T },
    async () => {
      // Arrange: sin candado, las tres están libres (la prueba no es vacía).
      const [x, y, z] = ordenes;
      expect(await libres()).toEqual([...ordenes].sort());

      // Act: se piden desordenadas, con una repetida y un hueco.
      const durante = await conTransaccion(async (tx) => {
        await bloquearLasOrdenes(tx, organizacionId, [
          z ?? null,
          x ?? null,
          null,
          y ?? null,
          x ?? null,
        ]);
        return libres();
      });

      // Assert: dentro, ninguna; al confirmar, todas otra vez.
      expect(durante).toEqual([]);
      expect(await libres()).toEqual([...ordenes].sort());
    },
  );

  it('no toma las órdenes de otro negocio aunque se le den sus ids', { timeout: T }, async () => {
    const durante = await conTransaccion(async (tx) => {
      await bloquearLasOrdenes(tx, randomUUID(), ordenes);
      return libres();
    });

    expect(durante).toEqual([...ordenes].sort());
  });

  it('las pide en UNA consulta, sin repetidas ni huecos y en orden de id', async () => {
    // Arrange: una base que sólo compila, para leer la consulta que el candado manda.
    const consultas: { readonly sql: string; readonly parameters: readonly unknown[] }[] = [];
    const base = new Kysely<unknown>({
      dialect: {
        createAdapter: () => new PostgresAdapter(),
        createDriver: () => new DummyDriver(),
        createIntrospector: (db) => new PostgresIntrospector(db),
        createQueryCompiler: () => new PostgresQueryCompiler(),
      },
      log: (evento) => {
        if (evento.level === 'query') {
          consultas.push({ sql: evento.query.sql, parameters: evento.query.parameters });
        }
      },
    });

    // Act
    await bloquearLasOrdenes(base as unknown as Transaccion, 'org', ['c', 'a', null, 'b', 'a']);

    // Assert
    expect(consultas).toHaveLength(1);
    expect(consultas[0]?.sql).toMatch(/order by "id" for update$/);
    expect(consultas[0]?.parameters).toEqual(['org', 'a', 'b', 'c']);
  });

  it('sin órdenes que pedir no hace nada, ni falla', { timeout: T }, async () => {
    const durante = await conTransaccion(async (tx) => {
      await bloquearLasOrdenes(tx, organizacionId, [null]);
      return libres();
    });

    expect(durante).toEqual([...ordenes].sort());
  });
});
