import { describe, expect, it } from 'vitest';

import { PAQUETES, modulosActivos } from '@morphiqpos/contracts';

import { tipsEnabled } from '../../heredado/utils/tipsUtils.js';

/**
 * PAR-2 · L9C-1 · LA PANTALLA NO ENSEÑA LO QUE EL SERVIDOR NIEGA.
 *
 * `propinas.del_rango` (Registros › Propinas y el Dashboard) sólo contesta a las plantillas que
 * tienen el módulo `propinas`. Antes `tipsEnabled` era verdadero por omisión en TODO giro y en
 * cafetería, ferretería y estética la pestaña pedía el rango y recibía 403. Ahora la pantalla
 * decide con el MISMO módulo que el servidor, no con una lista de giros.
 */
describe('tipsEnabled · el módulo propinas de la plantilla manda', () => {
  for (const paquete of PAQUETES) {
    const tiene = modulosActivos(paquete).has('propinas');
    it(`${paquete}: ${tiene ? 'enseña' : 'no enseña'} las propinas`, () => {
      expect(tipsEnabled({ paquete_modo: paquete })).toBe(tiene);
    });
  }

  it('los dos giros sin el concepto son tienda y ferretería', () => {
    const sin = PAQUETES.filter((p) => !tipsEnabled({ paquete_modo: p }));
    expect([...sin].sort()).toEqual(['ferreteria', 'tienda']);
  });

  it('apagarlas en la configuración las apaga aunque la plantilla las tenga', () => {
    expect(tipsEnabled({ paquete_modo: 'restaurante', propinas_activas: false })).toBe(false);
    expect(tipsEnabled({ paquete_modo: 'cafeteria', propinas_activas: false })).toBe(false);
  });

  it('mientras la configuración no ha llegado no se esconde nada', () => {
    expect(tipsEnabled(null)).toBe(true);
    expect(tipsEnabled(undefined)).toBe(true);
  });
});
