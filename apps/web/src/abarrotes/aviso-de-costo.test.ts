import { describe, expect, it } from 'vitest';
import {
  avisoDeCosto,
  costoAnteriorDelInsumo,
  costoAnteriorDelSugerido,
  type RenglonParaElAviso,
} from './aviso-de-costo';

/** Diezmilésimas de centavo en un centavo: 2.4 ¢ son 24 000. */
const DMC = 10_000n;

function renglon(cambios: Partial<RenglonParaElAviso>): RenglonParaElAviso {
  return {
    nombre: 'Leche',
    cantidad: '20000',
    equivalencia: '1',
    costoTotal: '480',
    costoAnteriorDmc: 24_000n,
    precioVentaCentavos: null,
    ...cambios,
  };
}

describe('avisoDeCosto compara contra el costo EXACTO, en enteros', () => {
  it('leche a 2.4 ¢/ml comprada al mismo precio: sin aviso (0 %)', () => {
    // 20 L = 20 000 ml por $480 = 2.4 ¢/ml. Contra el costo redondeado (2 ¢) salía «subió 20 %».
    expect(avisoDeCosto(renglon({}))).toBeNull();
  });

  it('azúcar a 2.2 ¢/g al mismo precio: sin aviso (0 %)', () => {
    const aviso = avisoDeCosto(
      renglon({
        nombre: 'Azúcar',
        cantidad: '10000',
        costoTotal: '220',
        costoAnteriorDmc: 22_000n,
      }),
    );
    expect(aviso).toBeNull();
  });

  it('una subida real de 2.4 a 3.0 ¢ avisa 25.0 % y sugiere con el margen conservado', () => {
    const aviso = avisoDeCosto(renglon({ costoTotal: '600', precioVentaCentavos: 500 }));
    expect(aviso).not.toBeNull();
    expect(aviso?.subidaPct).toBe('25.0');
    expect(aviso?.anteriorCentavos).toBe(2); // 2.4 ¢ se enseña como 2 ¢, redondeado una sola vez
    expect(aviso?.nuevoCentavos).toBe(3);
    // 3.0 / 2.4 × 500 = 625 → hacia arriba al peso: 700. (Contra 2 ¢ salía 750 → 800.)
    expect(aviso?.precioSugeridoCentavos).toBe(700);
  });

  it('una bajada de 2.4 a 2.0 ¢ no avisa', () => {
    expect(avisoDeCosto(renglon({ costoTotal: '400' }))).toBeNull();
  });

  it('costo anterior nulo o cero: sin aviso y sin dividir entre cero', () => {
    expect(avisoDeCosto(renglon({ costoAnteriorDmc: null, costoTotal: '600' }))).toBeNull();
    expect(avisoDeCosto(renglon({ costoAnteriorDmc: 0n, costoTotal: '600' }))).toBeNull();
  });

  it('renglón a medio teclear: sin aviso', () => {
    expect(avisoDeCosto(renglon({ cantidad: '', costoTotal: '600' }))).toBeNull();
    expect(avisoDeCosto(renglon({ costoTotal: '' }))).toBeNull();
    expect(avisoDeCosto(renglon({ cantidad: '0', costoTotal: '600' }))).toBeNull();
  });

  it('unidades de la nota: 18 cajas que traen 12 son 216', () => {
    // 216 piezas por $540 = 250 ¢ cada una; antes costaban 200 ¢ → 25 %.
    const aviso = avisoDeCosto(
      renglon({
        cantidad: '18',
        equivalencia: '12',
        costoTotal: '540',
        costoAnteriorDmc: 200n * DMC,
      }),
    );
    expect(aviso?.subidaPct).toBe('25.0');
    expect(aviso?.nuevoCentavos).toBe(250);
  });

  describe('costo de centavos enteros: da lo mismo que antes (0dabd47)', () => {
    it('de 100 ¢ a 120 ¢ avisa 20.0 % y sugiere 200 sobre un precio de 150', () => {
      const aviso = avisoDeCosto(
        renglon({
          cantidad: '10',
          costoTotal: '12.00',
          costoAnteriorDmc: 100n * DMC,
          precioVentaCentavos: 150,
        }),
      );
      expect(aviso).toEqual({
        nombre: 'Leche',
        subidaPct: '20.0',
        anteriorCentavos: 100,
        nuevoCentavos: 120,
        precioSugeridoCentavos: 200,
      });
    });

    it('justo 5 % avisa; 4.9 % no', () => {
      const cinco = avisoDeCosto(
        renglon({ cantidad: '100', costoTotal: '105.00', costoAnteriorDmc: 100n * DMC }),
      );
      expect(cinco?.subidaPct).toBe('5.0');
      const menos = avisoDeCosto(
        renglon({ cantidad: '1000', costoTotal: '1049.00', costoAnteriorDmc: 100n * DMC }),
      );
      expect(menos).toBeNull();
    });

    it('sin precio de venta no se inventa uno', () => {
      const aviso = avisoDeCosto(
        renglon({
          cantidad: '10',
          costoTotal: '12.00',
          costoAnteriorDmc: 100n * DMC,
          precioVentaCentavos: null,
        }),
      );
      expect(aviso?.precioSugeridoCentavos).toBeNull();
    });
  });
});

describe('el costo anterior que llega a la nota, en diezmilésimas', () => {
  it('del catálogo: los pesos del puente con sus sub-centavos, sin redondear ni multiplicar', () => {
    expect(costoAnteriorDelInsumo(0.024)).toBe(24_000n); // 2.4 ¢
    expect(costoAnteriorDelInsumo(0.02)).toBe(20_000n); // 2 ¢
    expect(costoAnteriorDelInsumo(0.000825)).toBe(825n); // 0.0825 ¢
  });

  it('del catálogo: sin costo (quien no ve costos) es nulo, no cero', () => {
    expect(costoAnteriorDelInsumo(null)).toBeNull();
    expect(costoAnteriorDelInsumo(undefined)).toBeNull();
  });

  it('del sugerido: centavos enteros en texto, a diezmilésimas', () => {
    expect(costoAnteriorDelSugerido('200')).toBe(2_000_000n);
    expect(costoAnteriorDelSugerido('0')).toBe(0n);
  });

  it('H-020 · del sugerido: con el costo exacto que sirve el comando, leche a 2.4 ¢ no «sube»', () => {
    // El comando sirve «2» (redondeado) y «24000» (exacto): se compara contra el exacto.
    const anterior = costoAnteriorDelSugerido('2', '24000');
    expect(anterior).toBe(24_000n);
    expect(avisoDeCosto(renglon({ costoAnteriorDmc: anterior }))).toBeNull();
  });

  it('H-020 · del sugerido: sin el exacto (servidor viejo) se usa el de centavos, como antes', () => {
    expect(costoAnteriorDelSugerido('2')).toBe(20_000n);
    expect(costoAnteriorDelSugerido('2', undefined)).toBe(20_000n);
    expect(costoAnteriorDelSugerido('2', 'no es un entero')).toBe(20_000n);
  });

  it('del sugerido: lo que no es un entero es nulo', () => {
    expect(costoAnteriorDelSugerido('2.5')).toBeNull();
    expect(costoAnteriorDelSugerido('')).toBeNull();
    expect(costoAnteriorDelSugerido('abc')).toBeNull();
  });
});
