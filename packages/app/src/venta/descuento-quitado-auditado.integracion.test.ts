import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { sql } from 'kysely';
import { beforeAll, describe, expect, it } from 'vitest';

import { agregarPartida } from '../ferreteria/partida.ts';
import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  exigirOk,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';

import { agregarLinea, crearOrden, vaciarOrden } from './carrito.ts';
import { puestosQueRespaldan } from './revaluar-descuento.ts';

/**
 * PAR-2.H017.9 · A-04 y H2 (R12: ningún error se silencia): cuando agregar una línea quita el descuento,
 * el comando lo dice en su respuesta Y lo deja en su auditoría. Una prueba por comando que LEE la fila.
 * Y N1 (R16): el respaldo de un descuento sale de la auditoría de SU organización, nunca de otra.
 */
const T = 180_000;

let negocio: NegocioReal;
let ambito: ReturnType<typeof ambitoDe>;
let productoId: string;

beforeAll(async () => {
  negocio = await sembrarNegocio({
    nombre: 'Ferretería del descuento quitado',
    rol: 'cajero',
    giro: 'ferreteria',
    paquete: 'ferreteria',
  });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  ambito = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const producto = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Cemento gris',
    precioCentavos: 10_000n,
    existencia: '100000',
  });
  productoId = producto.productoId;
  await abrirCajaReal(ambito, 50_000);
}, T);

/** Un carrito de $500 con $50 de descuento anterior a la regla: sin fila de auditoría que lo respalde. */
async function carritoConDescuentoSinRespaldo(): Promise<string> {
  const previo = exigirOk(
    await comando(crearOrden, { entrada: {}, ambito, idempotencyKey: clave() }),
    'crear',
  );
  exigirOk(
    await comando(vaciarOrden, {
      entrada: { ordenId: previo.ordenId },
      ambito,
      idempotencyKey: clave(),
    }),
    'vaciar',
  );
  const { ordenId } = await armarVenta(ambito, [{ productoId, cantidad: '5' }]);
  const db = obtenerDb();
  await db
    .updateTable('orden_lineas')
    .set({ descuento_centavos: 5_000n, total_centavos: 45_000n })
    .where('orden_id', '=', ordenId)
    .execute();
  await db
    .updateTable('ordenes')
    .set({ descuento_centavos: 5_000n, total_centavos: 45_000n })
    .where('id', '=', ordenId)
    .execute();
  return ordenId;
}

async function ultimaAuditoria(accion: string, ordenId: string): Promise<Record<string, unknown>> {
  const filas = await sql<{ payload: Record<string, unknown> }>`
    select payload from auditoria
    where accion = ${accion} and organizacion_id = ${negocio.organizacionId} and entidad_id = ${ordenId}
    order by id desc limit 1`.execute(obtenerDb());
  const fila = filas.rows[0];
  if (fila === undefined) throw new Error(`No hay fila de auditoría de ${accion}.`);
  return fila.payload;
}

describe('A-04 · venta.agregar_linea audita el descuento que quitó', () => {
  it('la respuesta lo trae y la fila de auditoría también', { timeout: T }, async () => {
    const ordenId = await carritoConDescuentoSinRespaldo();

    const r = exigirOk(
      await comando(agregarLinea, {
        entrada: { ordenId, productoId, cantidad: '1' },
        ambito,
        idempotencyKey: clave(),
      }),
      'venta.agregar_linea',
    );

    expect(r.descuentoQuitado).toMatchObject({ centavos: '5000', porque: 'sin_quien_lo_respalde' });
    expect(
      (await ultimaAuditoria('venta.agregar_linea', ordenId))['descuentoQuitado'],
    ).toMatchObject({
      centavos: '5000',
      porque: 'sin_quien_lo_respalde',
    });
  });
});

describe('H2 · ferreteria.agregar_partida audita y devuelve el descuento que quitó', () => {
  it('la respuesta lo trae y la fila de auditoría también', { timeout: T }, async () => {
    const ordenId = await carritoConDescuentoSinRespaldo();

    const r = exigirOk(
      await comando(agregarPartida, {
        entrada: { piezaId: productoId, cantidad: '1' },
        ambito,
        idempotencyKey: clave(),
      }),
      'ferreteria.agregar_partida',
    );

    expect(r.ordenId).toBe(ordenId);
    expect(r.descuentoQuitado).toMatchObject({ centavos: '5000', porque: 'sin_quien_lo_respalde' });
    expect(
      (await ultimaAuditoria('ferreteria.agregar_partida', ordenId))['descuentoQuitado'],
    ).toMatchObject({
      centavos: '5000',
      porque: 'sin_quien_lo_respalde',
    });
  });
});

describe('N1 · R16 · el respaldo sale de la auditoría de la propia organización', () => {
  it(
    'una fila de otra organización sobre la misma orden no respalda nada',
    { timeout: T },
    async () => {
      const ordenId = await carritoConDescuentoSinRespaldo();
      const otro = await sembrarNegocio({
        nombre: 'Otra ferretería',
        rol: 'dueno',
        giro: 'ferreteria',
        paquete: 'ferreteria',
      });
      await obtenerDb()
        .insertInto('auditoria')
        .values({
          organizacion_id: otro.organizacionId,
          identidad_id: null,
          terminal_id: null,
          accion: 'venta.aplicar_descuento',
          entidad: 'orden',
          entidad_id: ordenId,
          payload: JSON.stringify({ ordenId, pidioRol: 'dueno', autorizadoRol: 'dueno' }),
          ip: null,
          correlation_id: null,
        })
        .execute();

      const propia = await conTransaccion((tx) =>
        puestosQueRespaldan(tx, negocio.organizacionId, [ordenId]),
      );
      const ajena = await conTransaccion((tx) =>
        puestosQueRespaldan(tx, otro.organizacionId, [ordenId]),
      );

      expect(propia).toEqual([[null]]);
      // El control: la fila SÍ es visible para quien la escribió, así que el filtro es lo único que la separa.
      expect(ajena).toEqual([['dueno']]);
    },
  );
});
