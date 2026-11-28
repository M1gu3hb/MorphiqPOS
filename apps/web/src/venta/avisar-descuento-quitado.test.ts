import { describe, expect, it, vi } from 'vitest';

import {
  avisarSiSeQuitoElDescuento,
  ID_DEL_AVISO_DE_DESCUENTO_QUITADO,
} from './avisar-descuento-quitado.ts';

/**
 * PAR-2 · H-029 · El aviso de «el descuento se quitó» NO SE PIERDE.
 *
 * Quien cobra tiene que enterarse de que el descuento ya no está y por qué. Un aviso que se va a los
 * 3 segundos mientras el cajero mira el teclado no cumple: éste se queda hasta que se cierra.
 */
const respuestaConAviso = {
  descuentoQuitado: { centavos: '5000', porque: 'ya_no_cabe_en_el_tope', aviso: 'Se quitó.' },
};

describe('avisarSiSeQuitoElDescuento', () => {
  it('dice lo que el servidor dijo, con el aviso que se queda hasta cerrarse', () => {
    const avisar = vi.fn();
    expect(avisarSiSeQuitoElDescuento(respuestaConAviso, avisar)).toBe(true);
    expect(avisar).toHaveBeenCalledTimes(1);
    expect(avisar).toHaveBeenCalledWith('Se quitó.', {
      id: ID_DEL_AVISO_DE_DESCUENTO_QUITADO,
      duration: Number.POSITIVE_INFINITY,
      closeButton: true,
    });
  });

  it('no avisa nada cuando el descuento sigue en pie', () => {
    const avisar = vi.fn();
    expect(avisarSiSeQuitoElDescuento({ lineaId: 'x', descuentoQuitado: null }, avisar)).toBe(
      false,
    );
    expect(avisarSiSeQuitoElDescuento(undefined, avisar)).toBe(false);
    expect(avisar).not.toHaveBeenCalled();
  });
});
