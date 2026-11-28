import { describe, expect, it } from 'vitest';

import {
  EN_CIENMILLONESIMAS,
  centavosDe,
  centavosDelCostoFino,
  centavosDelPuente,
  diezmilesimasDelPuente,
  redondearACentavos,
} from './dinero-del-puente';

/**
 * EL PUENTE SIRVE EN PESOS lo que se llama `…_centavos`. Los campos con
 * `conversion: 'dinero'` pasan por `haciaEl`, que divide entre 100: una remisión de
 * $18,000.00 llega como `18000`. La revisión adversarial encontró cinco pantallas que
 * se lo daban así a `<Dinero centavos>` —y pintaban $180.00— o lo mandaban en un pago.
 * Esta es LA conversión de vuelta, contando dígitos y no multiplicando por 100.
 */
describe('centavosDelPuente · de los pesos del puente a centavos enteros', () => {
  const casos: readonly (readonly [number | string | null | undefined, number | null])[] = [
    [18000, 1_800_000],
    [1840.5, 184_050],
    [58.99, 5899],
    [0.07, 7],
    [2.8, 280],
    [1180, 118_000],
    [0, 0],
    [-42.9, -4290],
    ['1234.50', 123_450],
    [null, null],
    [undefined, null],
    [Number.NaN, null],
    ['abc', null],
  ];
  for (const [pesos, centavos] of casos) {
    it(`${String(pesos)} → ${String(centavos)}`, () => {
      expect(centavosDelPuente(pesos)).toBe(centavos);
    });
  }

  it('ida y vuelta con `haciaEl` en todo el rango de un ticket, sin perder un centavo', () => {
    for (let centavos = -50_000; centavos <= 5_000_000; centavos += 997) {
      expect(centavosDelPuente(centavos / 100)).toBe(centavos);
    }
  });
});

/**
 * PAR-2 · H-007 · EL COSTO EXACTO (migración 195). El costo de un insumo por unidad base llega
 * del puente en pesos CON sus sub-centavos (`conversion: 'dinero_fino'`: 2.4 ¢/ml = 0.024), y la
 * base lo guarda en diezmilésimas de centavo (2.4 ¢ = 24 000). La conversión de vuelta cuenta
 * dígitos, igual que `centavosDelPuente`.
 */
describe('diezmilesimasDelPuente · del costo exacto del puente a diezmilésimas de centavo', () => {
  const casos: readonly (readonly [number | string | null | undefined, bigint | null])[] = [
    [0.024, 24_000n],
    [0.045, 45_000n],
    [0.003, 3000n],
    [0.029117, 29_117n],
    [12.5, 12_500_000n],
    [0.4, 400_000n],
    [3, 3_000_000n],
    [0, 0n],
    ['0.024', 24_000n],
    [null, null],
    [undefined, null],
    [Number.NaN, null],
    ['abc', null],
  ];
  for (const [pesos, dmc] of casos) {
    it(`${String(pesos)} → ${String(dmc)}`, () => {
      expect(diezmilesimasDelPuente(pesos)).toBe(dmc);
    });
  }
});

describe('centavosDelCostoFino · el costo exacto redondeado al centavo, como lo hace la base', () => {
  // La regla de la 195: costo_unitario_centavos = (costo_exacto_dmc + 5000) / 10000 (medio centavo arriba).
  const casos: readonly (readonly [number | null | undefined, number | null])[] = [
    // Costos de centavos enteros: IGUAL que `centavosDelPuente`, lo que valían antes de la 195.
    [0.4, 40],
    [0.03, 3],
    [0.08, 8],
    [3, 300],
    [0, 0],
    // Sub-centavos: 2.4 ¢ → 2 ¢; 4.5 ¢ → 5 ¢ (medio centavo arriba, no el 0.04 de `toFixed`).
    [0.024, 2],
    [0.045, 5],
    [0.003, 0],
    [null, null],
    [undefined, null],
  ];
  for (const [pesos, centavos] of casos) {
    it(`${String(pesos)} → ${String(centavos)}`, () => {
      expect(centavosDelCostoFino(pesos)).toBe(centavos);
    });
  }

  it('en los costos de centavos enteros coincide con centavosDelPuente', () => {
    for (let c = 0; c <= 2000; c += 7) {
      const pesos = Number((c / 100).toFixed(2));
      expect(centavosDelCostoFino(pesos), String(pesos)).toBe(centavosDelPuente(pesos));
    }
  });
});

describe('centavosDe sin redondear · cienmillonésimas de peso, y redondeo UNA vez', () => {
  it('un costo de línea en pesos con sub-centavos queda exacto', () => {
    // 0.024 pesos = 2.4 ¢ = 2 400 000 cienmillonésimas; 1 ¢ = 1 000 000.
    expect(
      centavosDe('RecetaEscandallo', 'costo_linea_calculado', 0.024, EN_CIENMILLONESIMAS),
    ).toBe(2_400_000n);
    expect(
      centavosDe('RecetaEscandallo', 'costo_linea_calculado', null, EN_CIENMILLONESIMAS),
    ).toBeNull();
  });

  it('medio centavo sube, como la base; menos de medio baja', () => {
    expect(redondearACentavos(500_000n)).toBe(1);
    expect(redondearACentavos(499_999n)).toBe(0);
    expect(redondearACentavos(9_600_000n)).toBe(10);
  });
});
