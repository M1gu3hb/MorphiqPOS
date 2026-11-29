import { afterEach, describe, expect, it } from 'vitest';

import {
  ETIQUETA_DE_CERRAR_EL_AVISO,
  ETIQUETA_DE_LA_REGION_DE_AVISOS,
  REGION_DE_AVISOS,
  RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO,
  alTerminarUnComando,
  leerAviso,
  publicarAviso,
  soltarAviso,
} from './aviso-de-descuento-quitado.ts';

/**
 * PAR-2 · L6A-06..09 · EL AVISO DE «EL DESCUENTO SE QUITÓ» SE ANUNCIA Y SE QUITA SOLO CUANDO YA NO APLICA.
 *
 * Mientras aplique, no se cierra por tiempo. Deja de aplicar al cobrar o vaciar la venta, al cambiar de
 * cuenta o de mesa, al cerrar sesión o cambiar de usuario (eso lo hace el componente) y cuando se
 * vuelve a aplicar un descuento.
 */
afterEach(() => {
  soltarAviso();
});

describe('la región donde se anuncia', () => {
  it('es una alerta asertiva y atómica, siempre montada, con nombre en español', () => {
    expect(REGION_DE_AVISOS).toMatchObject({
      role: 'alert',
      'aria-live': 'assertive',
      'aria-atomic': true,
    });
    expect(ETIQUETA_DE_LA_REGION_DE_AVISOS).toBe('Avisos');
    expect(ETIQUETA_DE_CERRAR_EL_AVISO).toBe('Cerrar aviso');
  });
});

describe('el aviso se queda mientras aplica', () => {
  it('publicar lo deja; el mismo texto no se apila, se reemplaza', () => {
    publicarAviso('Se quitó el descuento.');
    publicarAviso('Se quitó otra vez.');
    expect(leerAviso()?.texto).toBe('Se quitó otra vez.');
  });

  it('otra llamada sobre la MISMA cuenta no lo quita', () => {
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando('/api/venta/cambiar-cantidad', { ordenId: 'o1', lineaId: 'l' });
    expect(leerAviso()?.texto).toBe('Se quitó.');
  });
});

describe('el aviso se quita cuando ya no aplica', () => {
  it.each(RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO)('al terminar %s', (ruta) => {
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando(ruta, { ordenId: 'o1' });
    expect(leerAviso()).toBeNull();
  });

  it('se piden al menos el cobro, el vaciado y el descuento nuevo', () => {
    expect(RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO).toEqual(
      expect.arrayContaining([
        '/api/venta/cobrar',
        '/api/venta/cobrar-mostrador',
        '/api/restaurante/carrito-vaciar',
        '/api/restaurante/descontar-cuenta',
      ]),
    );
  });

  it('una LECTURA de la cuenta («quién autorizó el descuento») no lo quita: la caja la pide al instante', () => {
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando('/api/venta/descuento-autorizado', { ordenId: 'o1' });
    expect(leerAviso()).not.toBeNull();
  });

  it('al pasar a OTRA cuenta', () => {
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o2' });
    expect(leerAviso()).toBeNull();
  });

  it('al pasar a OTRA mesa', () => {
    alTerminarUnComando('/api/restaurante/enviar-pedido', { mesaId: 'm1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando('/api/restaurante/enviar-pedido', { mesaId: 'm2' });
    expect(leerAviso()).toBeNull();
  });

  it('una llamada sin cuenta ni mesa (una lectura de catálogo) no lo quita', () => {
    alTerminarUnComando('/api/venta/agregar-linea', { ordenId: 'o1' });
    publicarAviso('Se quitó.');
    alTerminarUnComando('/api/catalogo/algo', {});
    expect(leerAviso()?.texto).toBe('Se quitó.');
  });

  it('soltarAviso lo quita (cerrar el aviso, cambiar de usuario, cerrar sesión)', () => {
    publicarAviso('Se quitó.');
    soltarAviso();
    expect(leerAviso()).toBeNull();
  });
});
