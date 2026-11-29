import { describe, expect, it } from 'vitest';

import { particionarMigraciones, versionesHasta } from './particion-de-migraciones.mjs';

/**
 * El ensayo con datos parte las migraciones por el CONJUNTO que producción tiene, no por su máximo (A-66: el
 * maestro numera desde la 900 y el cliente de origen sigue en la 205).
 */
const m = (...versiones: number[]) => versiones.map((version) => ({ version }));

describe('particionarMigraciones', () => {
  it('con la 900 aplicada, una 205 que llega después es PENDIENTE (con el máximo se vería aplicada)', () => {
    const { base, pendientes } = particionarMigraciones(
      m(1, 204, 205, 900),
      new Set([1, 204, 900]),
    );
    expect(base.map((x) => x.version)).toEqual([1, 204, 900]);
    expect(pendientes.map((x) => x.version)).toEqual([205]);
  });

  it('la 900 pendiente sobre una producción en la 204 es la única pendiente', () => {
    const { pendientes } = particionarMigraciones(m(1, 204, 900), new Set([1, 204]));
    expect(pendientes.map((x) => x.version)).toEqual([900]);
  });

  it('avisa de las versiones aplicadas que ya no están en disco', () => {
    expect(particionarMigraciones(m(1, 2), new Set([1, 2, 7, 5])).sinArchivo).toEqual([5, 7]);
  });

  it('la frontera forzada a mano es «todo lo menor o igual»', () => {
    expect([...versionesHasta(m(1, 57, 58, 900), 57)]).toEqual([1, 57]);
  });
});
