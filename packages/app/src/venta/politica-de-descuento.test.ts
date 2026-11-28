import { describe, expect, it } from 'vitest';

import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import { crearBaseFalsa } from '../restaurante/pruebas/base-falsa.ts';

import {
  CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN,
  descuentoSiemprePidePinEn,
  politicaDeDescuentoEn,
} from './politica-de-descuento.ts';

/**
 * H-006 · LA POLÍTICA DE DESCUENTO DE UN NEGOCIO (decisión de la dirección, PAR-2).
 *
 * «Todo descuento pide el PIN de un supervisor» (DP-D61) es una política del negocio, no una ley
 * del sistema. Un negocio la escribe en su documento de configuración (`descuento_siempre_pide_pin`)
 * y, si no la escribió, vale la de su giro: en el restaurante, sí (lo que decidió Don Poncho); en
 * los demás, no (cada puesto descuenta hasta su tope, que es lo que ya tenían). Nadie cambia de
 * comportamiento sin pedirlo.
 */

const sinEscribir = {};

describe('H-006 · el valor por omisión sale del giro (plantilla del negocio)', () => {
  it.each([
    ['restaurante', 'restaurante', true],
    ['cafeteria', 'cafeteria', false],
    ['tienda', 'tienda', false],
    ['ferreteria', 'ferreteria', false],
    ['estetica', 'estetica', false],
    ['farmacia', 'tienda', false],
  ])('%s (paquete %s) sin escribir: %s', (giro, paquete, esperado) => {
    expect(descuentoSiemprePidePinEn(sinEscribir, giro, paquete)).toBe(esperado);
  });

  it('un negocio sin paquete guardado toma la plantilla de su giro', () => {
    expect(descuentoSiemprePidePinEn(sinEscribir, 'restaurante', null)).toBe(true);
    expect(descuentoSiemprePidePinEn(sinEscribir, 'ferreteria', undefined)).toBe(false);
  });

  it('los nombres comerciales anteriores a D-01 se traducen antes de decidir', () => {
    expect(descuentoSiemprePidePinEn(sinEscribir, 'restaurante', 'restaurante_pro')).toBe(true);
    expect(descuentoSiemprePidePinEn(sinEscribir, 'tienda', 'esencial')).toBe(false);
    expect(descuentoSiemprePidePinEn(sinEscribir, 'cafeteria', 'operativo')).toBe(false);
  });

  it('la que decide es la PLANTILLA que el negocio compró, no el giro a secas', () => {
    // Café Jacaranda: giro cafetería con el paquete completo de sala (mesero y cocina).
    expect(descuentoSiemprePidePinEn(sinEscribir, 'cafeteria', 'restaurante')).toBe(true);
  });

  it('un giro o paquete que no se reconoce cae en lo estricto: el PIN siempre (H-019)', () => {
    expect(descuentoSiemprePidePinEn(sinEscribir, 'nave_espacial', 'raro')).toBe(true);
    expect(descuentoSiemprePidePinEn(sinEscribir, 'restaurante', 'zzz')).toBe(true);
    expect(descuentoSiemprePidePinEn(sinEscribir, 'xyz', 'tienda')).toBe(true);
  });
});

describe('H-006 · lo que el negocio escribió manda sobre el giro', () => {
  it('un restaurante lo apaga y una tienda lo enciende', () => {
    expect(
      descuentoSiemprePidePinEn(
        { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: false },
        'restaurante',
        'restaurante',
      ),
    ).toBe(false);
    expect(
      descuentoSiemprePidePinEn({ [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: true }, 'tienda', 'tienda'),
    ).toBe(true);
  });

  it('lo escrito que no es sí/no se ignora y vale el del giro', () => {
    for (const basura of ['si', 'false', 0, 1, null, [], {}]) {
      const valores = { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: basura };
      expect(descuentoSiemprePidePinEn(valores, 'restaurante', 'restaurante')).toBe(true);
      expect(descuentoSiemprePidePinEn(valores, 'tienda', 'tienda')).toBe(false);
    }
  });

  it('un documento que no es un objeto no rompe: vale el del giro', () => {
    for (const documento of [undefined, null, 'texto', 7, []]) {
      expect(descuentoSiemprePidePinEn(documento, 'restaurante', 'restaurante')).toBe(true);
      expect(descuentoSiemprePidePinEn(documento, 'ferreteria', 'ferreteria')).toBe(false);
    }
  });

  it('la clave se llama como la pantalla y el servidor la guardan', () => {
    expect(CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN).toBe('descuento_siempre_pide_pin');
  });
});

describe('H-006 · cómo se escribe la clave', () => {
  const tx = crearBaseFalsa({}).tx;
  const ORG = '11111111-1111-4111-8111-111111111111';

  it('por el camino genérico de la configuración NO se puede: exige su propio comando y su rol', async () => {
    await expect(
      guardarConfiguracionParcial(tx, ORG, { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: true }),
    ).rejects.toMatchObject({ codigo: 'PUENTE_CAMPO_INVALIDO' });
  });

  it('ni con su comando se guarda algo que no sea sí/no', async () => {
    for (const basura of ['si', 1, 'true', {}]) {
      await expect(
        guardarConfiguracionParcial(
          tx,
          ORG,
          { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: basura },
          { desdeComando: true },
        ),
      ).rejects.toMatchObject({ codigo: 'PUENTE_CAMPO_INVALIDO' });
    }
  });
});

/**
 * H-019 · DOS PREGUNTAS DISTINTAS, UNA SOLA FUNCIÓN.
 *   · `siemprePidePin`: ¿todo descuento pide el PIN? (configurable; por omisión sólo el restaurante).
 *   · `firmaAtadaALaCuenta`: ¿la firma del supervisor tiene que traer la cuenta? NO es configurable:
 *     en el restaurante la cuenta existe antes de pedir el PIN (regla de Don Poncho); en el mostrador
 *     la orden nace DESPUÉS del PIN, así que su diálogo firma sin cuenta.
 */
describe('H-019 · la política de descuento tiene dos preguntas', () => {
  it.each([
    // [giro, paquete, valores, siemprePidePin, firmaAtadaALaCuenta]
    ['restaurante', 'restaurante', {}, true, true],
    ['restaurante', 'restaurante', { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: false }, false, true],
    ['tienda', 'tienda', {}, false, false],
    ['tienda', 'tienda', { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: true }, true, false],
    ['cafeteria', 'cafeteria', { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: true }, true, false],
    ['ferreteria', 'ferreteria', { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: true }, true, false],
    ['estetica', 'estetica', {}, false, false],
    ['farmacia', 'tienda', {}, false, false],
    ['cafeteria', 'restaurante', {}, true, true],
  ])('%s/%s con %j: siempre=%s, atada=%s', (giro, paquete, valores, siempre, atada) => {
    expect(politicaDeDescuentoEn(valores, giro, paquete)).toEqual({
      siemprePidePin: siempre,
      firmaAtadaALaCuenta: atada,
    });
  });

  it('un giro o paquete irreconocible cae en lo estricto en LAS DOS', () => {
    for (const [giro, paquete] of [
      ['nave_espacial', 'raro'],
      ['restaurante', 'zzz'],
      ['xyz', 'tienda'],
    ]) {
      expect(politicaDeDescuentoEn(sinEscribir, giro, paquete)).toEqual({
        siemprePidePin: true,
        firmaAtadaALaCuenta: true,
      });
    }
  });

  it('atar la firma a la cuenta no se escribe: lo escrito en el documento no la mueve', () => {
    const valores = { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: false, firma_atada_a_la_cuenta: false };
    expect(politicaDeDescuentoEn(valores, 'restaurante', 'restaurante').firmaAtadaALaCuenta).toBe(
      true,
    );
    expect(
      politicaDeDescuentoEn({ firma_atada_a_la_cuenta: true }, 'tienda', 'tienda')
        .firmaAtadaALaCuenta,
    ).toBe(false);
  });

  it('los nombres anteriores a D-01 se traducen antes de decidir', () => {
    expect(politicaDeDescuentoEn(sinEscribir, 'restaurante', 'restaurante_pro')).toEqual({
      siemprePidePin: true,
      firmaAtadaALaCuenta: true,
    });
    expect(politicaDeDescuentoEn(sinEscribir, 'tienda', 'esencial')).toEqual({
      siemprePidePin: false,
      firmaAtadaALaCuenta: false,
    });
  });
});
