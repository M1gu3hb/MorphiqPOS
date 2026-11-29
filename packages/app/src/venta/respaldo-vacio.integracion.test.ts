import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb, type Transaccion } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { ContextoComando } from '../definicion.ts';
import { firmarAutorizacion } from '../identidad/supervisor.ts';
import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  cobrarEnEfectivo,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';

import { agregarLinea } from './carrito.ts';
import { cotizar } from './cotizar.ts';
import { aplicarDescuento } from './descuento-de-mostrador.ts';
import {
  puestosQueRespaldan,
  respaldoDeLasCuentas,
  revaluarElDescuento,
} from './revaluar-descuento.ts';

/**
 * PAR-2.H017.13 · B-02 · UN RESPALDO VACÍO NO RESPALDA NADA.
 *
 * El respaldo de un descuento es la lista de puestos que lo firmaron (H-028). Una fila de herencia
 * con la lista VACÍA —hoy ningún comando la escribe, pero la auditoría es un dato que se lee, no una
 * promesa— hacía que la revaluación recorriera cero puestos y conservara el descuento: un 30 % de la
 * gerente convertido en un descuento sin dueño que ya nadie volvía a medir contra ningún tope.
 *
 * La regla, que falla cerrado: sin NINGÚN puesto que lo respalde, el descuento se quita.
 */
const SECRETO = 'secreto_de_integracion_del_respaldo_vacio_h017_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 120_000;
const DESCUENTO = 18_000;

let negocio: NegocioReal;
let ambito: Ambito;
let gerenteId = '';
let a = '';
let b = '';

beforeAll(async () => {
  negocio = await sembrarNegocio({
    nombre: 'Respaldo vacío · tienda',
    rol: 'cajero',
    giro: 'tienda',
    paquete: 'tienda',
  });
  gerenteId = await sembrarCompanero(negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const s = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  ambito = ambitoDe(negocio, s.sucursalId, s.terminales[0] ?? null);
  const semilla = { existencia: '100000' };
  a = (
    await sembrarProducto(negocio, s.almacenId, {
      ...semilla,
      nombre: 'A',
      precioCentavos: 10_000n,
    })
  ).productoId;
  b = (
    await sembrarProducto(negocio, s.almacenId, { ...semilla, nombre: 'B', precioCentavos: 2_000n })
  ).productoId;
  await abrirCajaReal(ambito, 50_000);
}, T);

/** Un carrito de $600 (5 de A y 5 de B) con $180 de descuento firmado por la gerente: su 30 %. */
async function carritoConDescuento(): Promise<string> {
  const { ordenId } = await armarVenta(ambito, [
    { productoId: a, cantidad: '5' },
    { productoId: b, cantidad: '5' },
  ]);
  const autorizacion = firmarAutorizacion(
    {
      org: negocio.organizacionId,
      supervisor: gerenteId,
      rol: 'gerente',
      solicita: negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      monto: String(DESCUENTO),
    },
    SECRETO,
  );
  exigirOk(
    await comando(aplicarDescuento, {
      entrada: {
        ordenId,
        descuentoCentavos: DESCUENTO,
        motivo: 'Cliente frecuente',
        autorizacion,
      },
      ambito,
      idempotencyKey: clave(),
    }),
    'descuento de la gerente',
  );
  return ordenId;
}

/** La fila que ningún comando escribe hoy: una herencia de respaldo con la lista que se le dé. */
async function heredar(ordenId: string, puestos: readonly string[]): Promise<void> {
  await obtenerDb()
    .insertInto('auditoria')
    .values({
      organizacion_id: negocio.organizacionId,
      accion: 'restaurante.unir_mesas',
      entidad: 'ordenes',
      entidad_id: ordenId,
      payload: JSON.stringify({ respaldoDelDescuento: { [ordenId]: puestos } }),
    })
    .execute();
}

async function descuentoVivo(ordenId: string): Promise<bigint> {
  const lineas = await obtenerDb()
    .selectFrom('orden_lineas')
    .select('descuento_centavos')
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  return lineas.reduce((suma, l) => suma + l.descuento_centavos, 0n);
}

/** Deja libre el borrador de la terminal para la prueba siguiente. */
async function cerrar(ordenId: string): Promise<void> {
  const { totales } = await conTransaccion((tx) => cotizar(tx, negocio.organizacionId, ordenId));
  exigirOk(await cobrarEnEfectivo(ambito, ordenId, Number(totales.totalCentavos)), 'cerrar');
}

describe('B-02 · una lista de respaldo vacía no respalda ningún descuento', () => {
  it(
    'al cambiar la cuenta, el descuento con respaldo vacío se quita aunque quepa en el tope',
    { timeout: T },
    async () => {
      // Arrange: $180 sobre $600; con una B más la base crece y el 30 % de la gerente alcanzaría.
      const ordenId = await carritoConDescuento();
      await heredar(ordenId, []);

      // Act
      const puesta = exigirOk(
        await comando(agregarLinea, {
          entrada: { ordenId, productoId: b, cantidad: '5' },
          ambito,
          idempotencyKey: clave(),
        }),
        'agregar una línea',
      );

      // Assert
      expect(puesta.descuentoQuitado?.porque).toBe('sin_quien_lo_respalde');
      expect(await descuentoVivo(ordenId)).toBe(0n);
      await cerrar(ordenId);
    },
  );

  it(
    'la lectura del respaldo dice «nadie» y no «ninguno que revisar»',
    { timeout: T },
    async () => {
      // Arrange: una cuenta con herencia vacía y otra con la firma de la gerente.
      const vacia = await carritoConDescuento();
      await heredar(vacia, []);

      // Act
      const [deLaVacia, juntas] = await conTransaccion(async (tx) => [
        await puestosQueRespaldan(tx, negocio.organizacionId, [vacia]),
        await respaldoDeLasCuentas(tx, negocio.organizacionId, [vacia]),
      ]);

      // Assert: `null` es «sin respaldo», y contamina la unión con cualquier otra cuenta.
      expect(deLaVacia).toEqual([[null]]);
      expect(juntas).toEqual([null]);
      await cerrar(vacia);
    },
  );

  it(
    'revaluar sin ninguna cuenta de donde venga el descuento lo quita',
    { timeout: T },
    async () => {
      // Arrange
      const ordenId = await carritoConDescuento();
      const pasos = {
        tx: null as unknown as Transaccion,
        ambito,
        paso: <R>(_nombre: string, hacer: () => Promise<R>): Promise<R> => hacer(),
      };

      // Act: `desde` vacío, que hoy ningún comando manda.
      const revaluado = await conTransaccion((tx) =>
        revaluarElDescuento(
          { ...pasos, tx } as unknown as ContextoComando<Transaccion>,
          ordenId,
          BigInt(DESCUENTO),
          [],
        ),
      );

      // Assert
      expect(revaluado.descuentoQuitado?.porque).toBe('sin_quien_lo_respalde');
      expect(revaluado.respaldo).toEqual([]);
      expect(await descuentoVivo(ordenId)).toBe(0n);
      await cerrar(ordenId);
    },
  );
});
