import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { instanteQueSepara } from './instante.ts';

/**
 * PAR-2 · H-056 · El reloj de la prueba es de mentira y sólo avanza cuando la prueba lo mueve: así
 * se ve, sin azar, que el instante NO es el milisegundo en que se pidió ni aquel en que se entrega.
 */
describe('instanteQueSepara', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('queda después del milisegundo en que se pidió', async () => {
    // Arrange
    const pedidoEn = Date.now();

    // Act
    const promesa = instanteQueSepara();
    await vi.advanceTimersByTimeAsync(10);
    const instante = await promesa;

    // Assert
    expect(instante.getTime()).toBeGreaterThan(pedidoEn);
  });

  it('se entrega cuando el reloj ya pasó de él', async () => {
    // Arrange
    let entregadoEn = 0;

    // Act
    const promesa = instanteQueSepara().then((instante) => {
      entregadoEn = Date.now();
      return instante;
    });
    await vi.advanceTimersByTimeAsync(10);
    const instante = await promesa;

    // Assert
    expect(entregadoEn).toBeGreaterThan(instante.getTime());
  });

  it('no se entrega mientras el reloj no avance', async () => {
    // Arrange
    let entregado = false;

    // Act
    void instanteQueSepara().then(() => {
      entregado = true;
    });
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(entregado).toBe(false);
  });
});
