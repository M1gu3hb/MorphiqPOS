import { describe, expect, it } from 'vitest';

import { motivosParaNoDejarEnCeros, type LoQueHay } from './en-ceros.ts';

/**
 * PAR-2.L8 · H-9 · `--ventas` es una IGUALDAD con lo que hay, no una cota superior: decir «hay 5» con
 * 0 cobradas, o «hay 0» con 3, es no haber mirado lo que el ensayo contó.
 */

function hay(cobradas: number, anteriores = 0): LoQueHay {
  return {
    conteos: {
      cuentas: cobradas,
      cobradas,
      pagos: 0,
      cajas: 0,
      cortes: 0,
      comandas: 0,
      carritos: 0,
      movimientosDeCaja: 0,
      inventarioDeVentas: 0,
      foliosUsados: 0,
    },
    anteriores: { cuentas: anteriores, cajas: 0, pagos: 0 },
  };
}

describe('motivosParaNoDejarEnCeros · --ventas es igualdad', () => {
  it('igual a lo cobrado: se puede', () => {
    expect(motivosParaNoDejarEnCeros(hay(3), 3)).toEqual([]);
    expect(motivosParaNoDejarEnCeros(hay(0), 0)).toEqual([]);
  });

  it('menos de lo cobrado: se niega', () => {
    expect(motivosParaNoDejarEnCeros(hay(3), 2).join()).toMatch(/cuentas cobradas/);
  });

  it('más de lo cobrado: también se niega (con 0 cobradas, --ventas 1 no pasa)', () => {
    expect(motivosParaNoDejarEnCeros(hay(0), 1).join()).toMatch(/cuentas cobradas/);
    expect(motivosParaNoDejarEnCeros(hay(3), 4).join()).toMatch(/cuentas cobradas/);
  });

  it('lo de antes se niega aunque el número cuadre', () => {
    expect(motivosParaNoDejarEnCeros(hay(3, 1), 3).join()).toMatch(/cuentas de antes/);
  });
});
