import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  validarPerfil,
  leerPerfil,
  // @ts-expect-error el módulo es un .mjs sin tipos (como el resto de `scripts/lib`).
} from './perfil-de-negocio.mjs';

/**
 * PAR-2.L8 · Lo que el arranque de un negocio decide (prefijo de folio, primer folio, IVA, cajas y
 * sus nombres, políticas) vive en un PERFIL por negocio, validado con un esquema. Nada de un cliente en particular
 * es un valor fijo del guion.
 */

type Resultado = { ok: true; perfil: Record<string, unknown> } | { ok: false; errores: string[] };
const validarCrudo = validarPerfil as (crudo: unknown, opciones?: { org?: string }) => Resultado;
const leerCrudo = leerPerfil as (ruta: string, opciones?: { org?: string }) => Resultado;

/** El slug de ejemplo del perfil de ejemplo: el perfil dice para qué negocio es (H-10). */
const SLUG_DE_EJEMPLO = 'negocio-de-ejemplo';
const validar = (
  crudo: unknown,
  opciones: { org?: string } = { org: SLUG_DE_EJEMPLO },
): Resultado => validarCrudo(crudo, opciones);
const leer = (ruta: string, opciones: { org?: string } = { org: SLUG_DE_EJEMPLO }): Resultado =>
  leerCrudo(ruta, opciones);

const EJEMPLO = join(process.cwd(), 'scripts', 'perfiles', 'ejemplo.json');
const valido = (): Record<string, unknown> =>
  JSON.parse(readFileSync(EJEMPLO, 'utf8')) as Record<string, unknown>;

describe('el perfil de ejemplo', () => {
  it('es válido y neutro: no trae nada de ningún cliente', () => {
    const r = leer(EJEMPLO);
    expect(r.ok).toBe(true);
    const texto = readFileSync(EJEMPLO, 'utf8').toLowerCase();
    for (const prohibido of ['poncho', 'jacaranda', 'chuy', 'broca', 'restaurante mh', '"dp"']) {
      expect(texto).not.toContain(prohibido);
    }
  });
});

describe('validarPerfil', () => {
  it('rechaza un campo que no existe (un error de dedo no se ignora)', () => {
    expect(validar({ ...valido(), ivaa: 1 }).ok).toBe(false);
  });

  it('rechaza un IVA que la aplicación no acepta', () => {
    expect(
      validar({ ...valido(), impuesto: { puntosBase: 1700, incluidoEnPrecio: true } }).ok,
    ).toBe(false);
  });

  it('rechaza un prefijo de folio fuera de 2 a 4 letras mayúsculas', () => {
    for (const prefijo of ['D', 'DPDPD', 'dp', 'D1']) {
      const folios = { prefijo, primerFolioDeCuentas: 1, primerFolioDeCortes: 1 };
      expect(validar({ ...valido(), folios }).ok).toBe(false);
    }
  });

  it('acepta un perfil sin prefijo de folio (null)', () => {
    const folios = { prefijo: null, primerFolioDeCuentas: 1, primerFolioDeCortes: 1 };
    expect(validar({ ...valido(), folios }).ok).toBe(true);
  });

  it('rechaza un primer folio menor que 1', () => {
    const folios = { prefijo: 'EJ', primerFolioDeCuentas: 0, primerFolioDeCortes: 1 };
    expect(validar({ ...valido(), folios }).ok).toBe(false);
  });

  it('rechaza más cajas que nombres o más de 2 cajas', () => {
    expect(validar({ ...valido(), cajas: { simultaneas: 2, nombres: ['Única'] } }).ok).toBe(false);
    expect(validar({ ...valido(), cajas: { simultaneas: 3, nombres: ['a', 'b', 'c'] } }).ok).toBe(
      false,
    );
  });

  it('exige la versión del formato', () => {
    const sin = { ...valido() };
    delete sin['version'];
    expect(validar(sin).ok).toBe(false);
    expect(validar({ ...valido(), version: 2 }).ok).toBe(false);
  });

  it('H-10 · paraElNegocio es obligatorio: un perfil sin él no sirve a ningún negocio', () => {
    const sin = { ...valido() };
    delete sin['paraElNegocio'];
    const r = validar(sin);
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.errores.join(' ')).toMatch(/paraElNegocio/);
  });

  it('H-10 · sin --org con el que compararlo, el perfil se rechaza', () => {
    expect(validar(valido(), {}).ok).toBe(false);
  });

  it('H-10 · el perfil de ejemplo lleva un slug de ejemplo y no sirve a otro negocio', () => {
    expect(valido()['paraElNegocio']).toBe(SLUG_DE_EJEMPLO);
    expect(validar(valido(), { org: 'cliente-b' }).ok).toBe(false);
  });

  it('si el perfil dice para qué negocio es, se niega con otro slug', () => {
    const para = { ...valido(), paraElNegocio: 'cliente-a' };
    expect(validar(para, { org: 'cliente-a' }).ok).toBe(true);
    const otro = validar(para, { org: 'cliente-b' });
    expect(otro.ok).toBe(false);
    expect(otro.ok ? '' : otro.errores.join(' ')).toMatch(/cliente-a/);
  });
});

describe('leerPerfil', () => {
  it('un archivo que no existe o no es JSON da un error legible, no una excepción', () => {
    expect(leer(join(process.cwd(), 'scripts', 'perfiles', 'no-existe.json')).ok).toBe(false);
    expect(leer(join(process.cwd(), 'scripts', 'lib', 'guion.mjs')).ok).toBe(false);
  });
});
