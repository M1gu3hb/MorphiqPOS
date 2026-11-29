import { afterEach, describe, expect, it, vi } from 'vitest';

import { leerAviso, soltarAviso } from './aviso-de-descuento-quitado.ts';
import { avisarSiSeQuitoElDescuento } from './avisar-descuento-quitado.ts';

/**
 * PAR-2 · H-029 · El aviso de «el descuento se quitó» NO SE PIERDE.
 *
 * Quien cobra tiene que enterarse de que el descuento ya no está y por qué. Un aviso que se va a los
 * 3 segundos mientras el cajero mira el teclado no cumple: éste se queda mientras aplique.
 */
const respuestaConAviso = {
  descuentoQuitado: { centavos: '5000', porque: 'ya_no_cabe_en_el_tope', aviso: 'Se quitó.' },
};

afterEach(() => {
  soltarAviso();
});

describe('avisarSiSeQuitoElDescuento', () => {
  it('dice lo que el servidor dijo', () => {
    const avisar = vi.fn();
    expect(avisarSiSeQuitoElDescuento(respuestaConAviso, avisar)).toBe(true);
    expect(avisar).toHaveBeenCalledExactlyOnceWith('Se quitó.');
  });

  it('por omisión lo deja en la región de avisos, sin tiempo que lo cierre', () => {
    vi.useFakeTimers();
    try {
      expect(avisarSiSeQuitoElDescuento(respuestaConAviso)).toBe(true);
      vi.advanceTimersByTime(10 * 60 * 1000);
      expect(leerAviso()?.texto).toBe('Se quitó.');
    } finally {
      vi.useRealTimers();
    }
  });

  it('no avisa nada cuando el descuento sigue en pie', () => {
    const avisar = vi.fn();
    expect(avisarSiSeQuitoElDescuento({ lineaId: 'x', descuentoQuitado: null }, avisar)).toBe(
      false,
    );
    expect(avisarSiSeQuitoElDescuento(undefined, avisar)).toBe(false);
    expect(avisar).not.toHaveBeenCalled();
    expect(leerAviso()).toBeNull();
  });
});
