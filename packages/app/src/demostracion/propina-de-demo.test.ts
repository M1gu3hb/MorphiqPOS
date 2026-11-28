import { GIROS, type Giro } from '@morphiqpos/contracts';
import { describe, expect, it } from 'vitest';

import { QUIEN_ELIGE_POR_OMISION, quienPuedeElegirEn } from '../propinas/una-sola-verdad.ts';
import { PROPINA_DE_DEMO, propinaDeLaDemo } from './como-nueva.ts';

/**
 * DP-21 · Bloque 4 · La demo de restaurante enciende la casilla del mesero; un negocio nuevo, no.
 *
 * Las suites del día completo piden la cuenta con la mesera preguntando la propina. Con lo de
 * omisión (comensales y Caja) ese diálogo no existe: si alguien quita esta semilla, esas suites
 * fallan en la CI veinte minutos después y por algo que no dicen.
 *
 * ADAPTADA AL MAESTRO (PAR-2 · lote 1): en Don Poncho la demo era una sola y siempre restaurante;
 * aquí hay una por giro, y la semilla sólo es del restaurante. Una cafetería, una tienda, una
 * ferretería o un salón no tienen mesera que pregunte: su reseteo no puede cambiarles la propina.
 */
describe('quién elige la propina en cada demo', () => {
  it('por omisión, un negocio: comensales y Caja, sin mesero', () => {
    expect(quienPuedeElegirEn({})).toEqual(QUIEN_ELIGE_POR_OMISION);
    expect(QUIEN_ELIGE_POR_OMISION.mesero).toBe(false);
  });

  it('la demo de restaurante: los tres', () => {
    expect(quienPuedeElegirEn({ ...propinaDeLaDemo('restaurante') })).toEqual({
      comensales: true,
      mesero: true,
      caja: true,
    });
    expect(propinaDeLaDemo('restaurante')).toEqual(PROPINA_DE_DEMO);
  });

  it('las demos de los otros giros conservan lo de omisión', () => {
    const otros = GIROS.filter((giro: Giro) => giro !== 'restaurante');
    expect(otros.length).toBeGreaterThan(0);
    for (const giro of otros) {
      expect(propinaDeLaDemo(giro), giro).toEqual({});
      expect(quienPuedeElegirEn({ ...propinaDeLaDemo(giro) }), giro).toEqual(
        QUIEN_ELIGE_POR_OMISION,
      );
    }
  });
});
