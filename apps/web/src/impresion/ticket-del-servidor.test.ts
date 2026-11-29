import { describe, expect, it } from 'vitest';

import {
  cobroDelTicket,
  detallesDelTicket,
  ventaDelTicket,
  type TicketDelServidor,
} from './ticket-del-servidor.ts';

/**
 * PAR-2.L6C · El ticket del servidor, con la forma que `PreCuentaTicket` pinta. Es el mismo armado
 * que usaba el POS del restaurante (se movió aquí sin cambiar un renglón): lo que cada giro
 * imprime dice lo mismo que el del restaurante, con los importes congelados de la orden.
 */
const TICKET: TicketDelServidor = {
  serie: 'A',
  folio: '17',
  emitidoEn: '2026-11-28T15:30:00.000Z',
  totalCentavos: '25000',
  propinaCentavos: '2500',
  lineas: [
    {
      nombre: 'Pieza',
      cantidad: '2',
      unidad: 'pza',
      precioUnitarioCentavos: '12500',
      importeCentavos: '25000',
      opciones: '',
    },
  ],
  pagos: [
    {
      metodo: 'efectivo',
      montoCentavos: '25000',
      propinaCentavos: '2500',
      recibidoCentavos: '30000',
      cambioCentavos: '2500',
    },
  ],
};

describe('cobroDelTicket', () => {
  it('saca la propina y el cambio del propio ticket', () => {
    expect(cobroDelTicket(TICKET)).toEqual({ propinaCentavos: 2500, cambioCentavos: 2500 });
  });

  it('suma el cambio de todos los pagos', () => {
    const doble = {
      ...TICKET,
      pagos: [
        { metodo: 'efectivo', cambioCentavos: '2500' },
        { metodo: 'efectivo', cambioCentavos: '500' },
      ],
    };
    expect(cobroDelTicket(doble).cambioCentavos).toBe(3000);
  });
});

describe('ventaDelTicket', () => {
  it('pinta en pesos lo congelado: total, efectivo con propina y cambio', () => {
    const venta = ventaDelTicket(TICKET, cobroDelTicket(TICKET), 'A-17', {}, undefined);
    expect(venta).toMatchObject({
      folio: 'A-17',
      estado: 'pagada',
      total: 250,
      subtotal: 250,
      metodo_pago: 'efectivo',
      monto_efectivo: 275,
      monto_tarjeta: 0,
      cambio: 25,
      propina_monto: 25,
    });
  });
});

describe('detallesDelTicket', () => {
  it('lleva nombre, cantidad, precio e importe en pesos', () => {
    expect(detallesDelTicket(TICKET, undefined)).toEqual([
      {
        producto_nombre: 'Pieza',
        cantidad: 2,
        precio_unitario_snapshot: 125,
        subtotal: 250,
        opciones_texto: '',
      },
    ]);
  });
});
