import { conTransaccion } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';
import { cobrarOrden } from './cobrar.ts';
import { ticketDeOrden } from './consultas.ts';

/**
 * PAR-2.L6D · LO QUE EL TICKET NO TRAÍA, COMO DATOS DE SÓLO LECTURA, contra Postgres.
 *
 * El papel es de dinero: no calcula ni adivina. Quien cobró, el porcentaje de la propina y la
 * medida de una línea a granel los dice el servidor, desde lo que quedó congelado en la orden.
 * Los campos son NUEVOS; ninguno de los que ya traía `venta.ticket` cambia.
 */

let negocio: NegocioReal;
let ajeno: NegocioReal;
let cobradoraId: string;
let productoId: string;
let ambitoDeLaCobradora: ReturnType<typeof ambitoDe>;
let ambitoDeQuienAtiende: ReturnType<typeof ambitoDe>;

beforeAll(async () => {
  negocio = await sembrarNegocio({ nombre: 'Abarrotes del Ticket', rol: 'cajero' });
  ajeno = await sembrarNegocio({ nombre: 'Otra Tienda', rol: 'cajero' });
  cobradoraId = await sembrarCompanero(negocio, { nombre: 'Lupe Cobradora', rol: 'cajero' });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const base = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  ambitoDeLaCobradora = { ...base, empleoId: cobradoraId };
  // Quien arma la venta (Rosa) NO es quien cobra (Lupe): el ticket tiene que decir la segunda.
  ambitoDeQuienAtiende = base;
  await abrirCajaReal(ambitoDeLaCobradora);
  ({ productoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Frijol a granel',
    precioCentavos: 10_000n,
    existencia: '100',
  }));
});

async function cobrada(propinaCentavos: number): Promise<string> {
  const { ordenId, totalCentavos } = await armarVenta(ambitoDeQuienAtiende, [
    { productoId, cantidad: '1' },
  ]);
  exigirOk(
    await comando(cobrarOrden, {
      entrada: {
        ordenId,
        pagos: [{ metodo: 'efectivo', montoCentavos: totalCentavos, propinaCentavos }],
        totalEsperadoCentavos: totalCentavos,
      },
      ambito: ambitoDeLaCobradora,
      idempotencyKey: clave(),
    }),
    'venta.cobrar',
  );
  return ordenId;
}

const leerTicket = async (ordenId: string, ambito = ambitoDeLaCobradora) =>
  exigirOk(
    await comando(ticketDeOrden, { entrada: { ordenId }, ambito, idempotencyKey: clave() }),
    'venta.ticket',
  );

describe('venta.ticket · campos de sólo lectura', () => {
  it('trae el nombre de quien cobró, no el de quien abrió el negocio', async () => {
    const ticket = await leerTicket(await cobrada(0));
    expect(ticket.cajeroNombre).toBe('Lupe Cobradora');
  });

  it('el porcentaje de la propina sale de lo cobrado: 10 % de $100', async () => {
    const ticket = await leerTicket(await cobrada(1_000));
    expect(ticket.propinaPorcentaje).toBe(10);
  });

  it('sin propina, el porcentaje es 0', async () => {
    const ticket = await leerTicket(await cobrada(0));
    expect(ticket.propinaPorcentaje).toBe(0);
  });

  it('cada línea dice su tipo de venta y, a granel, su cantidad y su unidad', async () => {
    const { ordenId, totalCentavos } = await armarVenta(ambitoDeQuienAtiende, [
      { productoId, cantidad: '1' },
    ]);
    await conTransaccion((tx) =>
      tx
        .updateTable('orden_lineas')
        .set({ tipo_venta: 'variable_medida', cantidad_variable: '500', unidad_variable: 'g' })
        .where('orden_id', '=', ordenId)
        .execute(),
    );
    exigirOk(
      await comando(cobrarOrden, {
        entrada: {
          ordenId,
          pagos: [{ metodo: 'efectivo', montoCentavos: totalCentavos }],
          totalEsperadoCentavos: totalCentavos,
        },
        ambito: ambitoDeLaCobradora,
        idempotencyKey: clave(),
      }),
      'venta.cobrar',
    );
    const ticket = await leerTicket(ordenId);
    expect(ticket.lineas[0]).toMatchObject({
      tipoVenta: 'variable_medida',
      cantidadVariable: '500.0000',
      unidadVariable: 'g',
    });
  });

  it('una venta normal dice precio_fijo y no inventa medida', async () => {
    const ticket = await leerTicket(await cobrada(0));
    expect(ticket.lineas[0]).toMatchObject({
      tipoVenta: 'precio_fijo',
      cantidadVariable: null,
      unidadVariable: null,
    });
  });

  it('otro negocio no lee la venta ni el nombre de quien cobró', async () => {
    const ordenId = await cobrada(0);
    const sucursalAjena = await sembrarSucursal(ajeno, { terminales: ['Caja'] });
    const ambitoAjeno = ambitoDe(
      ajeno,
      sucursalAjena.sucursalId,
      sucursalAjena.terminales[0] ?? null,
    );
    const respuesta = await comando(ticketDeOrden, {
      entrada: { ordenId },
      ambito: ambitoAjeno,
      idempotencyKey: clave(),
    });
    expect(respuesta.ok).toBe(false);
  });
});
