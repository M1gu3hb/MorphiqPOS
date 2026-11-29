import { PAQUETES } from '@morphiqpos/contracts';
import { describe, expect, it } from 'vitest';

import {
  CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS,
  meseroMueveSoloSusCuentasEn,
} from './politica-de-cuentas-ajenas.ts';

/** PO-25 · el valor por omisión sale de la plantilla y lo escrito por el dueño manda. */
describe('PO-25 · el valor por omisión según la plantilla', () => {
  it('restaurante: sí, como llegó con la paridad', () => {
    expect(meseroMueveSoloSusCuentasEn(undefined, 'restaurante', 'restaurante')).toBe(true);
    expect(meseroMueveSoloSusCuentasEn({}, 'restaurante', undefined)).toBe(true);
  });

  it('los demás giros no la aplican por omisión', () => {
    for (const paquete of PAQUETES.filter((p) => p !== 'restaurante')) {
      expect(meseroMueveSoloSusCuentasEn({}, paquete, paquete), paquete).toBe(false);
    }
  });

  it('lo escrito por el dueño manda sobre la plantilla, en los dos sentidos', () => {
    const apagada = { [CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS]: false };
    const encendida = { [CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS]: true };
    expect(meseroMueveSoloSusCuentasEn(apagada, 'restaurante', 'restaurante')).toBe(false);
    expect(meseroMueveSoloSusCuentasEn(encendida, 'cafeteria', 'cafeteria')).toBe(true);
  });

  it('un giro o paquete que no se reconoce cae en lo estricto (la regla aplica)', () => {
    expect(meseroMueveSoloSusCuentasEn({}, 'giro-inventado', 'restaurante')).toBe(true);
    expect(meseroMueveSoloSusCuentasEn({}, 'restaurante', 'paquete-inventado')).toBe(true);
  });

  it('un valor escrito que no es sí/no se ignora', () => {
    expect(
      meseroMueveSoloSusCuentasEn(
        { [CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS]: 'no' },
        'restaurante',
        'restaurante',
      ),
    ).toBe(true);
  });
});
