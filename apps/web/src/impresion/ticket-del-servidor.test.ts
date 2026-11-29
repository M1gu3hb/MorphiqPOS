import { describe, expect, it } from 'vitest';

import { propinaDerivada } from '../../heredado/utils/tipsUtils.js';
import { formatearCantidadVariable } from '../../heredado/utils/tipoVentaUtils.js';
import { totalesDelPapel } from '~/venta/totales-del-papel';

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

/**
 * PAR-2.L6D · R1 · EL PAPEL ES UN PAPEL DE DINERO: lo que imprime es lo que el servidor cobró.
 *
 * El ticket de todos los giros se arma con `ventaDelTicket` y `detallesDelTicket` y lo pinta
 * `PreCuentaTicket` con `totalesDelPapel` y `propinaDerivada` (las mismas funciones que aquí). Se
 * reconstruyen los renglones del papel y se afirma que SUMAN: subtotal − descuento (+ IVA si no
 * va incluido) + propina = TOTAL impreso, y que el TOTAL es el del servidor más la propina.
 */
const GIROS = ['restaurante', 'cafetería', 'abarrotes', 'ferretería', 'estética'] as const;

interface Caso {
  readonly nombre: string;
  readonly subtotal: number;
  readonly descuento: number;
  readonly impuestos: number;
  readonly total: number;
  readonly propina: number;
  readonly ivaSumado: boolean;
}

// Cantidades en centavos, como las manda `venta.ticket`.
const CASOS: readonly Caso[] = [
  {
    nombre: 'sin descuento ni IVA',
    subtotal: 30000,
    descuento: 0,
    impuestos: 0,
    total: 30000,
    propina: 0,
    ivaSumado: false,
  },
  {
    nombre: 'con descuento',
    subtotal: 30000,
    descuento: 5000,
    impuestos: 0,
    total: 25000,
    propina: 0,
    ivaSumado: false,
  },
  {
    nombre: 'IVA incluido en el precio',
    subtotal: 11600,
    descuento: 0,
    impuestos: 1600,
    total: 11600,
    propina: 0,
    ivaSumado: false,
  },
  {
    nombre: 'IVA NO incluido (se suma)',
    subtotal: 10000,
    descuento: 0,
    impuestos: 1600,
    total: 11600,
    propina: 0,
    ivaSumado: true,
  },
  {
    nombre: 'descuento con IVA no incluido y propina',
    subtotal: 20000,
    descuento: 2000,
    impuestos: 2880,
    total: 20880,
    propina: 1500,
    ivaSumado: true,
  },
];

function ticketDe(caso: Caso): TicketDelServidor {
  return {
    serie: 'N',
    folio: '9',
    emitidoEn: '2026-11-28T10:00:00.000Z',
    subtotalCentavos: String(caso.subtotal),
    descuentoCentavos: String(caso.descuento),
    impuestosCentavos: String(caso.impuestos),
    totalCentavos: String(caso.total),
    propinaCentavos: String(caso.propina),
    lineas: [
      {
        nombre: 'Articulo',
        cantidad: '1',
        unidad: 'pza',
        precioUnitarioCentavos: String(caso.subtotal),
        importeCentavos: String(caso.subtotal),
        opciones: '',
      },
    ],
    pagos: [
      {
        metodo: 'tarjeta',
        montoCentavos: String(caso.total),
        propinaCentavos: String(caso.propina),
        recibidoCentavos: null,
        cambioCentavos: '0',
      },
    ],
  };
}

const aCentavos = (pesos: number): number => Math.round(pesos * 100);

function renglonesDelPapel(ticket: TicketDelServidor) {
  const venta = ventaDelTicket(ticket, cobroDelTicket(ticket), 'N-9', null, null);
  const papel = totalesDelPapel(venta, detallesDelTicket(ticket, null));
  const propina = aCentavos(propinaDerivada(venta));
  return {
    subtotal: aCentavos(papel.renglones),
    descuento: aCentavos(papel.descuento),
    iva: papel.ivaSeSuma ? aCentavos(papel.iva) : 0,
    propina,
    total: aCentavos(papel.total) + propina,
  };
}

describe.each(GIROS)('el papel del ticket de %s suma lo que el servidor cobró', () => {
  it.each(CASOS)('$nombre', (caso) => {
    const papel = renglonesDelPapel(ticketDe(caso));
    expect(papel.subtotal - papel.descuento + papel.iva + papel.propina).toBe(papel.total);
    expect(papel.total).toBe(caso.total + caso.propina);
    expect(papel.descuento).toBe(caso.descuento);
    expect(papel.iva).toBe(caso.ivaSumado ? caso.impuestos : 0);
  });
});

describe('ventaDelTicket · lo que el servidor manda y el papel enseña', () => {
  it('lleva el descuento y los impuestos congelados, en pesos', () => {
    const caso = CASOS[4]!;
    const venta = ventaDelTicket(ticketDe(caso), null, 'N-9', null, null);
    expect(venta).toMatchObject({ descuentos: 20, impuestos: 28.8 });
  });
});

/** R2 · Cada método imprime lo suyo: la propina va en el método que la cobró. */
describe('ventaDelTicket · pago mixto con propina', () => {
  const MIXTO: TicketDelServidor = {
    serie: 'N',
    folio: '2',
    emitidoEn: '2026-11-28T10:00:00.000Z',
    totalCentavos: '25000',
    propinaCentavos: '2500',
    lineas: [],
    pagos: [
      {
        metodo: 'efectivo',
        montoCentavos: '10000',
        propinaCentavos: '0',
        recibidoCentavos: '10000',
        cambioCentavos: '0',
      },
      {
        metodo: 'tarjeta',
        montoCentavos: '15000',
        propinaCentavos: '2500',
        recibidoCentavos: null,
        cambioCentavos: '0',
      },
    ],
  };

  it('efectivo 100 + tarjeta 150 con propina 25 en la tarjeta imprime 100 y 175', () => {
    const venta = ventaDelTicket(MIXTO, cobroDelTicket(MIXTO), 'N-2', null, null);
    expect(venta).toMatchObject({
      monto_efectivo: 100,
      monto_tarjeta: 175,
      monto_transferencia: 0,
    });
  });

  it('lo impreso por método suma lo cobrado (total + propina)', () => {
    const venta = ventaDelTicket(MIXTO, cobroDelTicket(MIXTO), 'N-2', null, null) as Record<
      string,
      number
    >;
    const impreso = aCentavos(
      (venta['monto_efectivo'] ?? 0) +
        (venta['monto_tarjeta'] ?? 0) +
        (venta['monto_transferencia'] ?? 0),
    );
    expect(impreso).toBe(25000 + 2500);
  });

  it('la propina en el efectivo (con cambio) sigue saliendo en el efectivo', () => {
    // Un solo pago: igual que antes del arreglo.
    const venta = ventaDelTicket(TICKET, cobroDelTicket(TICKET), 'A-17', {}, undefined);
    expect(venta).toMatchObject({ monto_efectivo: 275, cambio: 25 });
  });
});

/**
 * PAR-2.L6D · Lo que el servidor sirve de sólo lectura se pinta: quien cobró, el porcentaje de la
 * propina, el para llevar y la medida de una línea a granel («500 g ×», no «500×»).
 */
describe('ventaDelTicket · lo que el servidor sirve de sólo lectura', () => {
  const base: TicketDelServidor = {
    ...TICKET,
    cajeroNombre: 'Lupe Cobradora',
    propinaPorcentaje: 10,
  };

  it('el cajero es el que cobró, según el servidor', () => {
    const venta = ventaDelTicket(base, cobroDelTicket(base), 'A-17', null, null);
    expect(venta).toMatchObject({ usuario_cajero_nombre: 'Lupe Cobradora' });
  });

  it('el usuario de la sesión que ya se conoce manda sobre el del servidor', () => {
    const venta = ventaDelTicket(base, cobroDelTicket(base), 'A-17', null, { nombre: 'Sesión' });
    expect(venta).toMatchObject({ usuario_cajero_nombre: 'Sesión' });
  });

  it('el porcentaje de la propina sale del servidor cuando la pantalla no lo trae', () => {
    const venta = ventaDelTicket(base, cobroDelTicket(base), 'A-17', null, null);
    expect(venta).toMatchObject({ propina_porcentaje: 10 });
  });

  it('el porcentaje que eligió la pantalla manda sobre el del servidor', () => {
    const venta = ventaDelTicket(
      base,
      cobroDelTicket(base),
      'A-17',
      { propina_porcentaje: 15 },
      null,
    );
    expect(venta).toMatchObject({ propina_porcentaje: 15 });
  });

  it('el pedido para llevar lleva su número y su nombre', () => {
    const llevar = { ...base, paraLlevar: { numero: 7, nombre: 'Don Beto' } };
    const venta = ventaDelTicket(llevar, null, 'A-17', null, null);
    expect(venta).toMatchObject({ canal: 'llevar', numero_pedido: 7, nombre_pedido: 'Don Beto' });
  });

  it('sin para llevar no inventa canal', () => {
    const venta = ventaDelTicket(base, null, 'A-17', null, null);
    expect(venta['canal']).toBeUndefined();
  });
});

describe('detallesDelTicket · la medida de una línea a granel', () => {
  const linea = {
    nombre: 'Frijol',
    precioUnitarioCentavos: '10000',
    importeCentavos: '5000',
    opciones: '',
  };
  const rotulo = (l: NonNullable<TicketDelServidor['lineas']>[number]): string =>
    formatearCantidadVariable(detallesDelTicket({ lineas: [l] }, null)[0] ?? {});

  it('una línea variable_medida del servidor dice «500 g»', () => {
    expect(
      rotulo({
        ...linea,
        cantidad: '1',
        unidad: 'pza',
        tipoVenta: 'variable_medida',
        cantidadVariable: '500.0000',
        unidadVariable: 'g',
      }),
    ).toBe('500 g');
  });

  it('una línea por porción dice «2 shots»', () => {
    expect(
      rotulo({
        ...linea,
        cantidad: '1',
        unidad: 'pza',
        tipoVenta: 'porcion_contenedor',
        cantidadPorciones: '2.0000',
        nombrePorcion: 'shot',
      }),
    ).toBe('2 shots');
  });

  it('un granel que sólo trae su unidad (0.5 kg) dice «½ kg», no «0.5×»', () => {
    expect(rotulo({ ...linea, cantidad: '0.5', unidad: 'kg', tipoVenta: 'precio_fijo' })).toBe(
      '½ kg',
    );
  });

  it('una pieza no lleva rótulo de medida', () => {
    expect(rotulo({ ...linea, cantidad: '2', unidad: 'pza', tipoVenta: 'precio_fijo' })).toBe('');
  });

  it('con el carrito cobrado (el POS) sigue mandando el carrito', () => {
    const [d] = detallesDelTicket({ lineas: [{ ...linea, cantidad: '1', unidad: 'pza' }] }, [
      { tipo_venta: 'variable_medida', cantidad_variable: 250, unidad_variable: 'g' },
    ]);
    expect(formatearCantidadVariable(d)).toBe('250 g');
  });
});

describe('ventaDelTicket · el id de la orden (R4)', () => {
  it('lleva el id de la orden para que el papel diga data-orden-id', () => {
    const venta = ventaDelTicket(TICKET, null, 'A-17', null, null, 'orden-1');
    expect(venta).toMatchObject({ id: 'orden-1' });
  });

  it('sin id no inventa uno', () => {
    const venta = ventaDelTicket(TICKET, null, 'A-17', null, null);
    expect('id' in venta).toBe(false);
  });
});
