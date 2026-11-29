import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ZONA_HORARIA_POR_OMISION } from '@morphiqpos/contracts';

/**
 * PAR-2 · PO-23 · LA ZONA HORARIA SALE DE UN SOLO SITIO.
 *
 * Estaba escrita como literal en unos quince archivos: cambiar la de omisión (o leerla de la
 * sucursal el día que exista ese dato) era buscar y reemplazar a ciegas. Ahora vive en
 * `packages/contracts/src/zona-horaria.ts` y todo lo demás la importa.
 *
 * Contrato por mutación: se afirma sobre el CÓDIGO sin comentarios (un comentario que explica la
 * zona no cuenta) y sin pruebas (que pueden declarar su literal a propósito: lo que prueban es que el
 * resultado no cambió). `scripts/` queda fuera: son guiones de Node sin cargador de TypeScript que
 * fijan `TZ` del proceso hijo.
 */
const RAIZ = resolve(__dirname, '../../..');
const UNICO_SITIO = join('packages', 'contracts', 'src', 'zona-horaria.ts');
const CARPETAS = ['packages', 'apps'];
const EXTENSIONES = /\.(ts|tsx|js|jsx|mjs)$/;
const PRUEBA = /\.(test|spec|integracion\.test)\.[a-z]+$/;
const LITERAL = /['"`]America\/Mexico_City['"`]/;

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    if (['node_modules', '.next', 'dist', 'coverage', '.turbo'].includes(nombre)) return [];
    const ruta = join(carpeta, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

describe('PO-23 · la zona horaria del negocio', () => {
  it('el valor de hoy no cambió', () => {
    expect(ZONA_HORARIA_POR_OMISION).toBe('America/Mexico_City');
  });

  it('el literal sólo existe en su único sitio', () => {
    const fuera = CARPETAS.flatMap((c) => archivos(join(RAIZ, c)))
      .filter((ruta) => EXTENSIONES.test(ruta) && !PRUEBA.test(ruta))
      .filter((ruta) => relative(RAIZ, ruta) !== UNICO_SITIO)
      .filter((ruta) => LITERAL.test(sinComentarios(readFileSync(ruta, 'utf8'))))
      .map((ruta) => relative(RAIZ, ruta).split(sep).join('/'));
    expect(fuera).toEqual([]);
  });
});
