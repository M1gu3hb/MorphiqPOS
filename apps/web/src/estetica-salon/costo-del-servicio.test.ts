import { describe, expect, it } from 'vitest';

import { costoDeLaCita, materialDe } from './costo-del-servicio.ts';

describe('lo que le cuesta al salón la cita', () => {
  it('suma el material de las recetas, del puente en pesos a centavos', () => {
    expect(materialDe([{ costo_linea_calculado: 42.5 }, { costo_linea_calculado: 7.25 }])).toBe(
      4_975,
    );
  });

  it('suma exacto y redondea una vez: cuatro líneas de 2.4 ¢ son 10 ¢, no 8', () => {
    const lineas = [0.024, 0.024, 0.024, 0.024].map((c) => ({ costo_linea_calculado: c }));
    expect(materialDe(lineas)).toBe(10);
  });

  it('diez líneas de 0.4 ¢ son 4 ¢, no 0; tres de 1.49 ¢ son 4 ¢, no 3', () => {
    const diez = Array.from({ length: 10 }, () => ({ costo_linea_calculado: 0.004 }));
    expect(materialDe(diez)).toBe(4);
    const tres = Array.from({ length: 3 }, () => ({ costo_linea_calculado: 0.0149 }));
    expect(materialDe(tres)).toBe(4);
  });

  it('una línea sin costo deja el material en «no se sabe», no en cero', () => {
    expect(
      materialDe([{ costo_linea_calculado: 42.5 }, { costo_linea_calculado: null }]),
    ).toBeNull();
    expect(materialDe([{ costo_linea_calculado: 42.5 }, {}])).toBeNull();
  });

  it('le queda el precio menos material y comisión', () => {
    expect(costoDeLaCita(90_000, 4_975, 36_000)).toEqual({
      materialCentavos: 4_975,
      comisionCentavos: 36_000,
      leQuedaCentavos: 49_025,
    });
  });

  it('sin la comisión no hay «le queda»', () => {
    expect(costoDeLaCita(90_000, 4_975, null).leQuedaCentavos).toBeNull();
  });
});
