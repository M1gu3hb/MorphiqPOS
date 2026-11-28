import { describe, expect, it } from 'vitest';

import { ErrorApi } from '~/cliente/api';

import { montoQuePideElPin } from './pin-al-convertir.ts';

/**
 * H-017 · Convertir una cotización con descuento sobre el tope: el servidor dice CUÁNTO hay que
 * autorizar y la pantalla pide el PIN de un supervisor por ESE monto (la firma lo lleva exacto).
 */

const errorDe = (datos: Record<string, string | number | boolean | null>): ErrorApi =>
  new ErrorApi({ codigo: 'REGLA_DE_NEGOCIO', mensaje: 'x', datos }, 422, null);

describe('cuándo y por cuánto se pide el PIN al convertir la cotización', () => {
  it('si el puesto no alcanza, devuelve el monto que el servidor dijo', () => {
    expect(
      montoQuePideElPin(errorDe({ regla: 'PUESTO_NO_OTORGABLE', descuentoCentavos: 14_000 })),
    ).toBe(14_000);
  });

  it('sin monto en la respuesta no se adivina: no se abre el PIN', () => {
    expect(montoQuePideElPin(errorDe({ regla: 'PUESTO_NO_OTORGABLE' }))).toBeNull();
  });

  it('otro rechazo no abre el PIN aunque traiga un monto', () => {
    expect(
      montoQuePideElPin(errorDe({ regla: 'ORDEN_VACIA', descuentoCentavos: 14_000 })),
    ).toBeNull();
  });

  it('un monto que no es un entero positivo se ignora', () => {
    expect(
      montoQuePideElPin(errorDe({ regla: 'PUESTO_NO_OTORGABLE', descuentoCentavos: '14000' })),
    ).toBeNull();
    expect(
      montoQuePideElPin(errorDe({ regla: 'PUESTO_NO_OTORGABLE', descuentoCentavos: 0 })),
    ).toBeNull();
  });

  it('lo que no es un error de la API no abre nada', () => {
    expect(montoQuePideElPin(new Error('se cayó'))).toBeNull();
  });
});
