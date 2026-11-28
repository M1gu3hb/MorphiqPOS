import type { Ambito, Resultado } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { enFila } from '../pruebas/carrera.ts';
import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  cobrarEnEfectivo,
  exigirOk,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';
import type { ResultadoCobro } from '../venta/cobrar.ts';

import { agregarBebida, type ResultadoBebida } from './bebida.ts';

/**
 * PAR-2.H017.13 · B-01 · LA BEBIDA QUE LLEGA MIENTRAS LA CUENTA SE COBRA.
 *
 * `cafeteria.agregar_bebida` busca el borrador de la terminal y le pone la bebida. Si entre la
 * búsqueda y el candado de la orden confirma un cobro, lo que leyó («es un borrador») ya no vale:
 * tiene que volver a mirar DESPUÉS del candado, como el resto del carrito (`exigirBorrador`). Sin
 * eso, la bebida queda escrita en una venta ya cobrada: una línea que nadie pagó, en un ticket
 * que ya se imprimió.
 *
 * La prueba no depende de la suerte: bloquea la fila de la orden, forma primero al cobro y después
 * a la bebida (que ya leyó el borrador), y los suelta en ese orden (`enFila`).
 */
const T = 120_000;

let ambito: Ambito;
let latte = '';

beforeAll(async () => {
  const negocio = await sembrarNegocio({
    nombre: 'La barra · bebida contra cobro',
    rol: 'cajero',
    giro: 'cafeteria',
    paquete: 'cafeteria',
  });
  const s = await sembrarSucursal(negocio, { terminales: ['Barra'] });
  ambito = ambitoDe(negocio, s.sucursalId, s.terminales[0] ?? null);
  latte = (
    await sembrarProducto(negocio, s.almacenId, {
      nombre: 'Latte',
      precioCentavos: 6_500n,
      existencia: '1000',
    })
  ).productoId;
  await abrirCajaReal(ambito, 50_000);
}, T);

const pedirBebida = (): Promise<Resultado<ResultadoBebida>> =>
  comando(agregarBebida, {
    entrada: { productoId: latte, cantidad: '1' },
    ambito,
    idempotencyKey: clave(),
  });

async function lineasDe(ordenId: string): Promise<number> {
  const filas = await obtenerDb()
    .selectFrom('orden_lineas')
    .select('id')
    .where('orden_id', '=', ordenId)
    .execute();
  return filas.length;
}

describe('B-01 · agregar una bebida vuelve a mirar la cuenta después de tomar su candado', () => {
  it(
    'la bebida que se formó detrás del cobro NO se escribe en la venta ya cobrada',
    { timeout: T },
    async () => {
      // Arrange: la cuenta de la barra con un latte, lista para cobrarse.
      const { ordenId, totalCentavos } = await armarVenta(ambito, [
        { productoId: latte, cantidad: '1' },
      ]);
      let cobro: Resultado<ResultadoCobro> | undefined;
      let bebida: Resultado<ResultadoBebida> | undefined;

      // Act: con la orden bloqueada, se forma el cobro y detrás la bebida, que ya leyó «borrador».
      await enFila(
        (tx) =>
          tx.selectFrom('ordenes').select('id').where('id', '=', ordenId).forUpdate().execute(),
        [
          async () => {
            cobro = await cobrarEnEfectivo(ambito, ordenId, totalCentavos);
          },
          async () => {
            bebida = await pedirBebida();
          },
        ],
      );

      // Assert: se cobró lo que había, y la bebida se rechaza diciendo por qué.
      expect(cobro?.ok, JSON.stringify(cobro)).toBe(true);
      expect(bebida?.ok, JSON.stringify(bebida)).toBe(false);
      expect(bebida?.ok === false ? bebida.error.datos?.['regla'] : null).toBe('ORDEN_NO_EDITABLE');
      expect(await lineasDe(ordenId)).toBe(1);
    },
  );

  it(
    'y al volver a pedirla cae en una cuenta nueva, no en la cobrada',
    { timeout: T },
    async () => {
      // Arrange: una cuenta cobrada, sin carrera.
      const { ordenId, totalCentavos } = await armarVenta(ambito, [
        { productoId: latte, cantidad: '1' },
      ]);
      exigirOk(await cobrarEnEfectivo(ambito, ordenId, totalCentavos), 'cobrar');

      // Act
      const nueva = exigirOk(await pedirBebida(), 'la bebida de después');

      // Assert
      expect(nueva.ordenId).not.toBe(ordenId);
      expect(await lineasDe(ordenId)).toBe(1);
      expect(await lineasDe(nueva.ordenId)).toBe(1);
    },
  );
});
