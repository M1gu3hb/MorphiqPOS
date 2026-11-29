import {
  PAQUETES,
  PAQUETES_CON_REPARTO_DE_PROPINAS,
  repartoDePropinasEn,
} from '@morphiqpos/contracts';
import { describe, expect, it } from 'vitest';

import { guardarEsquemaPropina } from './esquema.ts';
import { liquidarPropinas } from './liquidar.ts';

/**
 * PAR-2 · L9C (segunda vuelta) · LA PANTALLA NO ENSEÑA «LIQUIDAR» DONDE EL SERVIDOR LO NIEGA.
 *
 * Liquidar propinas y guardar el esquema de reparto son del giro con esquema de reparto
 * (restaurante). Cafetería y estética tienen propinas, pero no ese reparto, y no se abre en esta
 * paridad. La pantalla decide con `repartoDePropinasEn`, que sale de la MISMA lista que declaran los
 * dos comandos: si una cambia, esta prueba obliga a que la otra cambie con ella.
 */
describe('el reparto de propinas: una sola lista para el servidor y la pantalla', () => {
  it('los comandos de liquidar y de guardar el esquema usan la lista compartida', () => {
    expect([...liquidarPropinas.paquetes].sort()).toEqual([...PAQUETES_CON_REPARTO_DE_PROPINAS]);
    expect([...guardarEsquemaPropina.paquetes].sort()).toEqual([
      ...PAQUETES_CON_REPARTO_DE_PROPINAS,
    ]);
  });

  it('la pantalla responde por paquete exactamente lo que el comando acepta', () => {
    for (const paquete of PAQUETES) {
      const acepta = (liquidarPropinas.paquetes as readonly string[]).includes(paquete);
      expect(repartoDePropinasEn(paquete), paquete).toBe(acepta);
    }
  });

  it('cafetería y estética no tienen reparto; lo desconocido tampoco', () => {
    expect(repartoDePropinasEn('restaurante')).toBe(true);
    for (const paquete of ['cafeteria', 'estetica', 'tienda', 'ferreteria', 'inventado', null]) {
      expect(repartoDePropinasEn(paquete), String(paquete)).toBe(false);
    }
  });
});
