import { describe, expect, it } from 'vitest';

import { avisoDelDescuentoQuitado } from './descuento-quitado.ts';

/**
 * H-018 · Cuando la cuenta cambia y el descuento ya no cabe, el servidor lo quita y lo dice en la
 * respuesta del comando. La pantalla enseña SU texto, sin inventar uno ni calcular nada.
 */

describe('el aviso de «el descuento se quitó porque la cuenta cambió»', () => {
  it('devuelve el texto que el servidor mandó', () => {
    expect(
      avisoDelDescuentoQuitado({
        descuentoQuitado: { centavos: '5000', porque: 'ya_no_cabe_en_el_tope', aviso: 'Se quitó.' },
      }),
    ).toBe('Se quitó.');
  });

  it('sin descuento quitado no hay aviso', () => {
    expect(avisoDelDescuentoQuitado({ subtotalCentavos: '1000' })).toBeNull();
    expect(avisoDelDescuentoQuitado({ descuentoQuitado: null })).toBeNull();
  });

  it('lo que no tiene la forma esperada no avisa nada', () => {
    expect(avisoDelDescuentoQuitado(null)).toBeNull();
    expect(avisoDelDescuentoQuitado('hola')).toBeNull();
    expect(avisoDelDescuentoQuitado({ descuentoQuitado: { aviso: 42 } })).toBeNull();
    expect(avisoDelDescuentoQuitado({ descuentoQuitado: { aviso: '' } })).toBeNull();
  });
});
