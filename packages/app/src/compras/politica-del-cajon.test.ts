import { describe, expect, it } from 'vitest';

import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import { crearBaseFalsa } from '../restaurante/pruebas/base-falsa.ts';

import {
  CLAVE_ALMACEN_PAGA_DEL_CAJON,
  CLAVE_CAJERO_PAGA_DEL_CAJON,
  almacenPagaDelCajonEn,
  cajeroPagaDelCajonEn,
  politicaDelCajon,
  puedePagarDelCajonEn,
} from './politica-del-cajon.ts';

/**
 * A-64 / H-014 · QUÉ PUESTOS PAGAN UNA COMPRA CON EL EFECTIVO DEL CAJÓN ES POLÍTICA DEL NEGOCIO.
 *
 * Sin escribirla, vale la de la plantilla: en el restaurante el almacén NO paga del cajón (lo hace
 * quien lleva la caja, DP-D115); en ferretería, tienda, abarrotes, cafetería y estética SÍ, como
 * antes de la paridad. Lo que el negocio escribió (un sí/no) manda. La gerencia paga siempre.
 *
 * ENMIENDA (L9E-2): el cajero es la misma política con su propio interruptor
 * (`cajero_paga_del_cajon`), con el mismo valor por omisión por plantilla.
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

describe('A-64 (enmienda) · el valor por omisión del cajón para el cajero sale de la plantilla', () => {
  it.each([
    ['restaurante', 'restaurante', false],
    ['ferreteria', 'ferreteria', true],
    ['tienda', 'tienda', true],
    ['farmacia', 'tienda', true],
    ['cafeteria', 'cafeteria', true],
    ['estetica', 'estetica', true],
  ])('%s (paquete %s) sin escribir: el cajero paga del cajón = %s', (giro, paquete, esperado) => {
    expect(cajeroPagaDelCajonEn(sinEscribir, giro, paquete)).toBe(esperado);
  });

  it('lo escrito (un sí/no) manda, y lo que no es sí/no se ignora', () => {
    const si = { [CLAVE_CAJERO_PAGA_DEL_CAJON]: true };
    const no = { [CLAVE_CAJERO_PAGA_DEL_CAJON]: false };
    expect(cajeroPagaDelCajonEn(si, 'restaurante', 'restaurante')).toBe(true);
    expect(cajeroPagaDelCajonEn(no, 'tienda', 'tienda')).toBe(false);
    for (const basura of ['true', 1, null, {}, []]) {
      const valores = { [CLAVE_CAJERO_PAGA_DEL_CAJON]: basura };
      expect(cajeroPagaDelCajonEn(valores, 'tienda', 'tienda')).toBe(true);
      expect(cajeroPagaDelCajonEn(valores, 'restaurante', 'restaurante')).toBe(false);
    }
  });

  it('lo que no se reconoce cae en lo estricto: giro o paquete inválidos, el cajero no paga', () => {
    expect(cajeroPagaDelCajonEn(sinEscribir, 'zzz', 'zzz')).toBe(false);
    expect(cajeroPagaDelCajonEn(sinEscribir, null, null)).toBe(false);
    expect(cajeroPagaDelCajonEn(sinEscribir, 'ferreteria', 'xyz')).toBe(false);
  });
});

describe('A-64 (L9E-3) · un paquete que no se reconoce cae en lo estricto', () => {
  it('un paquete inventado no deja pagar aunque el giro sea de mostrador', () => {
    expect(almacenPagaDelCajonEn(sinEscribir, 'ferreteria', 'xyz')).toBe(false);
    expect(almacenPagaDelCajonEn(sinEscribir, 'tienda', 42)).toBe(false);
    expect(cajeroPagaDelCajonEn(sinEscribir, 'tienda', 42)).toBe(false);
  });

  it('un paquete heredado (nombre anterior a D-01) vale por su plantilla efectiva, la del gate', () => {
    expect(almacenPagaDelCajonEn(sinEscribir, 'restaurante', 'restaurante_pro')).toBe(false);
    expect(cajeroPagaDelCajonEn(sinEscribir, 'restaurante', 'restaurante_pro')).toBe(false);
    expect(almacenPagaDelCajonEn(sinEscribir, 'ferreteria', 'operativo')).toBe(true);
    expect(cajeroPagaDelCajonEn(sinEscribir, 'tienda', 'esencial')).toBe(true);
    // `restaurante_pro` en un giro que no es de alimentos baja a `tienda` (plantillaDe): el mismo
    // criterio que el gate de comandos, no uno propio.
    expect(almacenPagaDelCajonEn(sinEscribir, 'ferreteria', 'restaurante_pro')).toBe(true);
  });

  it('lo escrito manda aunque el paquete no se reconozca', () => {
    const si = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: true };
    expect(almacenPagaDelCajonEn(si, 'zzz', 'xyz')).toBe(true);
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

  it('mesero y cocina no pagan del cajón aunque las dos políticas estén encendidas', () => {
    const si = { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: true, [CLAVE_CAJERO_PAGA_DEL_CAJON]: true };
    for (const rol of ['mesero', 'cocina'] as const) {
      expect(puedePagarDelCajonEn(rol, si, 'ferreteria', 'ferreteria')).toBe(false);
    }
  });

  it('el interruptor del almacén no le da el cajón al cajero, ni al revés', () => {
    const soloAlmacen = {
      [CLAVE_ALMACEN_PAGA_DEL_CAJON]: true,
      [CLAVE_CAJERO_PAGA_DEL_CAJON]: false,
    };
    const soloCajero = {
      [CLAVE_ALMACEN_PAGA_DEL_CAJON]: false,
      [CLAVE_CAJERO_PAGA_DEL_CAJON]: true,
    };
    expect(puedePagarDelCajonEn('cajero', soloAlmacen, 'ferreteria', 'ferreteria')).toBe(false);
    expect(puedePagarDelCajonEn('almacen', soloCajero, 'ferreteria', 'ferreteria')).toBe(false);
    expect(puedePagarDelCajonEn('cajero', soloCajero, 'restaurante', 'restaurante')).toBe(true);
  });
});

/**
 * LA MATRIZ: puesto × plantilla × política. Las expectativas están escritas a mano (no salen de la
 * función que se prueba): la gerencia paga siempre; mesero y cocina nunca; almacén y cajero, lo que
 * diga SU interruptor (escrito sí/no) o, sin escribir, la plantilla. El interruptor AJENO se escribe
 * al revés de lo esperado: no debe mover el resultado.
 */
describe('A-64 (enmienda) · matriz puesto × plantilla × política', () => {
  const NEGOCIOS = [
    { nombre: 'restaurante', giro: 'restaurante', paquete: 'restaurante', porOmision: false },
    { nombre: 'cafetería', giro: 'cafeteria', paquete: 'cafeteria', porOmision: true },
    {
      nombre: 'cafetería (paquete restaurante)',
      giro: 'cafeteria',
      paquete: 'restaurante',
      porOmision: false,
    },
    { nombre: 'ferretería', giro: 'ferreteria', paquete: 'ferreteria', porOmision: true },
    { nombre: 'tienda', giro: 'tienda', paquete: 'tienda', porOmision: true },
    { nombre: 'farmacia', giro: 'farmacia', paquete: 'tienda', porOmision: true },
    { nombre: 'estética', giro: 'estetica', paquete: 'estetica', porOmision: true },
  ] as const;
  const ESTADOS = ['sin escribir', 'sí', 'no'] as const;
  const PUESTOS = [
    'dueno',
    'administrador',
    'gerente',
    'cajero',
    'almacen',
    'mesero',
    'cocina',
  ] as const;

  function esperado(
    puesto: (typeof PUESTOS)[number],
    estado: (typeof ESTADOS)[number],
    porOmision: boolean,
  ): boolean {
    if (puesto === 'dueno' || puesto === 'administrador' || puesto === 'gerente') return true;
    if (puesto === 'mesero' || puesto === 'cocina') return false;
    if (estado === 'sí') return true;
    if (estado === 'no') return false;
    return porOmision;
  }

  for (const negocio of NEGOCIOS) {
    for (const estado of ESTADOS) {
      for (const puesto of PUESTOS) {
        it(`${negocio.nombre} · política ${estado} · ${puesto}`, () => {
          const propia =
            puesto === 'cajero' ? CLAVE_CAJERO_PAGA_DEL_CAJON : CLAVE_ALMACEN_PAGA_DEL_CAJON;
          const ajena =
            puesto === 'cajero' ? CLAVE_ALMACEN_PAGA_DEL_CAJON : CLAVE_CAJERO_PAGA_DEL_CAJON;
          const deseado = esperado(puesto, estado, negocio.porOmision);
          const valores: Record<string, unknown> = { [ajena]: !deseado };
          if (estado !== 'sin escribir') valores[propia] = estado === 'sí';
          expect(puedePagarDelCajonEn(puesto, valores, negocio.giro, negocio.paquete)).toBe(
            deseado,
          );
        });
      }
    }
  }
});

describe('A-64 · la política se lee en la transacción', () => {
  const ORG = '11111111-1111-4111-8111-111111111111';
  const leer = (tablas: Parameters<typeof crearBaseFalsa>[0]) =>
    politicaDelCajon(crearBaseFalsa(tablas).tx, ORG);

  it('una ferretería sin escribir: el almacén y el cajero pagan', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'ferreteria', paquete: 'ferreteria' }],
      configuracion: [],
    });
    expect(politica).toEqual({ almacenPaga: true, cajeroPaga: true });
  });

  it('un restaurante sin escribir: ninguno paga', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'restaurante', paquete: 'restaurante' }],
      configuracion: [],
    });
    expect(politica).toEqual({ almacenPaga: false, cajeroPaga: false });
  });

  it('lo escrito en el documento de configuración manda sobre la plantilla', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'ferreteria', paquete: 'ferreteria' }],
      configuracion: [{ organizacion_id: ORG, valores: { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: false } }],
    });
    expect(politica).toEqual({ almacenPaga: false, cajeroPaga: true });
  });

  it('cada interruptor se lee por separado: el del cajero no mueve el del almacén', async () => {
    const politica = await leer({
      organizaciones: [{ id: ORG, giro: 'restaurante', paquete: 'restaurante' }],
      configuracion: [{ organizacion_id: ORG, valores: { [CLAVE_CAJERO_PAGA_DEL_CAJON]: true } }],
    });
    expect(politica).toEqual({ almacenPaga: false, cajeroPaga: true });
  });

  it('un negocio que no se encuentra cae en lo estricto', async () => {
    expect(await leer({ organizaciones: [], configuracion: [] })).toEqual({
      almacenPaga: false,
      cajeroPaga: false,
    });
  });
});

describe('A-64 (enmienda) · las dos claves sólo se escriben por su comando y sólo como sí/no', () => {
  const ORG = '11111111-1111-4111-8111-111111111111';
  const tx = () => crearBaseFalsa({ organizaciones: [], configuracion: [] }).tx;

  it.each([CLAVE_ALMACEN_PAGA_DEL_CAJON, CLAVE_CAJERO_PAGA_DEL_CAJON])(
    'el camino genérico rechaza «%s»',
    async (clave) => {
      await expect(guardarConfiguracionParcial(tx(), ORG, { [clave]: true })).rejects.toMatchObject(
        {
          codigo: 'PUENTE_CAMPO_INVALIDO',
        },
      );
    },
  );

  it.each([CLAVE_ALMACEN_PAGA_DEL_CAJON, CLAVE_CAJERO_PAGA_DEL_CAJON])(
    'por su comando, «%s» con algo que no es sí/no se rechaza',
    async (clave) => {
      for (const basura of ['true', 1, null, {}, []]) {
        await expect(
          guardarConfiguracionParcial(tx(), ORG, { [clave]: basura }, { desdeComando: true }),
        ).rejects.toBeInstanceOf(Error);
      }
    },
  );
});
