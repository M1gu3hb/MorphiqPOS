import { describe, expect, it } from 'vitest';

import { crearBaseFalsa } from '../restaurante/pruebas/base-falsa.ts';

import {
  CLAVE_ALMACEN_PAGA_DEL_CAJON,
  almacenPagaDelCajonEn,
  politicaDelCajon,
  puedePagarDelCajonEn,
} from './politica-del-cajon.ts';

/**
 * A-64 / H-014 · QUÉ PUESTOS PAGAN UNA COMPRA CON EL EFECTIVO DEL CAJÓN ES POLÍTICA DEL NEGOCIO.
 *
 * Sin escribirla, vale la de la plantilla: en el restaurante el almacén NO paga del cajón (lo hace
 * quien lleva la caja, DP-D115); en ferretería, tienda, abarrotes, cafetería y estética SÍ, como
 * antes de la paridad. Lo que el negocio escribió (un sí/no) manda. La gerencia paga siempre.
 */

const sinEscribir = {};

describe('A-64 · el valor por omisión sale de la plantilla del negocio', () => {
  it.each([
    ['restaurante', 'restaurante', false],
    ['ferreteria', 'ferreteria', true],
    ['tienda', 'tienda', true],
    ['farmacia', 'tienda', true],
    ['cafeteria', 'cafeteria', true],
    ['estetica', 'estetica', true],
  ])('%s (paquete %s) sin escribir: el almacén paga del cajón = %s', (giro, paquete, esperado) => {
    expect(almacenPagaDelCajonEn(sinEscribir, giro, paquete)).toBe(esperado);
  });

  it('un negocio sin paquete guardado toma la plantilla de su giro', () => {
    expect(almacenPagaDelCajonEn(sinEscribir, 'restaurante', null)).toBe(false);
    expect(almacenPagaDelCajonEn(sinEscribir, 'ferreteria', undefined)).toBe(true);
  });

  it('un giro que no se reconoce cae en lo estricto: el almacén no paga', () => {
    expect(almacenPagaDelCajonEn(sinEscribir, 'zzz', 'zzz')).toBe(false);
    expect(almacenPagaDelCajonEn(sinEscribir, null, null)).toBe(false);
  });
});

describe('A-64 · lo que el negocio escribió manda', () => {
  it('un restaurante lo enciende y una ferretería lo apaga', () => {
    const si = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: true };
    const no = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: false };
    expect(almacenPagaDelCajonEn(si, 'restaurante', 'restaurante')).toBe(true);
    expect(almacenPagaDelCajonEn(no, 'ferreteria', 'ferreteria')).toBe(false);
  });

  it('algo que no es un sí/no se ignora y vale la plantilla', () => {
    for (const basura of ['true', 1, null, {}, []]) {
      const valores = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: basura };
      expect(almacenPagaDelCajonEn(valores, 'ferreteria', 'ferreteria')).toBe(true);
      expect(almacenPagaDelCajonEn(valores, 'restaurante', 'restaurante')).toBe(false);
    }
    expect(almacenPagaDelCajonEn(null, 'ferreteria', 'ferreteria')).toBe(true);
    expect(almacenPagaDelCajonEn([], 'restaurante', 'restaurante')).toBe(false);
  });
});

describe('A-64 · quién paga del cajón, por puesto', () => {
  it('la gerencia paga del cajón en cualquier negocio', () => {
    for (const rol of ['dueno', 'administrador', 'gerente'] as const) {
      expect(puedePagarDelCajonEn(rol, sinEscribir, 'restaurante', 'restaurante')).toBe(true);
      expect(puedePagarDelCajonEn(rol, sinEscribir, 'ferreteria', 'ferreteria')).toBe(true);
    }
  });

  it('el almacén paga sólo si la política del negocio lo deja', () => {
    expect(puedePagarDelCajonEn('almacen', sinEscribir, 'ferreteria', 'ferreteria')).toBe(true);
    expect(puedePagarDelCajonEn('almacen', sinEscribir, 'restaurante', 'restaurante')).toBe(false);
  });

  it('mesero, cocina y cajero no pagan del cajón aunque la política esté encendida', () => {
    const si = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: true };
    for (const rol of ['mesero', 'cocina', 'cajero'] as const) {
      expect(puedePagarDelCajonEn(rol, si, 'ferreteria', 'ferreteria')).toBe(false);
    }
  });
});

describe('A-64 · la política se lee en la transacción', () => {
  const ORG = '11111111-1111-4111-8111-111111111111';
  const leer = (tablas: Parameters<typeof crearBaseFalsa>[0]) =>
    politicaDelCajon(crearBaseFalsa(tablas).tx, ORG);

  it('una ferretería sin escribir: el almacén paga', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'ferreteria', paquete: 'ferreteria' }],
      configuracion: [],
    });
    expect(politica.almacenPaga).toBe(true);
  });

  it('un restaurante sin escribir: el almacén no paga', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'restaurante', paquete: 'restaurante' }],
      configuracion: [],
    });
    expect(politica.almacenPaga).toBe(false);
  });

  it('lo escrito en el documento de configuración manda sobre la plantilla', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'ferreteria', paquete: 'ferreteria' }],
      configuracion: [{ organizacion_id: ORG, valores: { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: false } }],
    });
    expect(politica.almacenPaga).toBe(false);
  });

  it('un negocio que no se encuentra cae en lo estricto', async () => {
    expect((await leer({ organizaciones: [], configuracion: [] })).almacenPaga).toBe(false);
  });
});
