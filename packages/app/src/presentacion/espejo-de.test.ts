import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CLAVE_DEL_ESPEJO, espejoDe } from './espejo-de.ts';

/**
 * PAR-2 · L10B · R2-6 · UNA SOLA LECTURA de «este negocio es un espejo». La clave vive en
 * `espejo-de.ts` y nadie más la escribe a mano en código: quien la lea por su cuenta puede cambiar
 * de criterio sin que los demás se enteren (plataforma, historial, reseteo, dueño general).
 */
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const LITERAL = ['presentacion', 'espejo', 'de'].join('_');
const CON_DIAGONAL = (ruta: string): string => ruta.split('\\').join('/');

function archivosDeProduccion(carpeta: string): string[] {
  const salida: string[] = [];
  for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) {
      if (entrada.name !== 'node_modules') salida.push(...archivosDeProduccion(ruta));
    } else if (/\.tsx?$/.test(entrada.name) && !entrada.name.includes('.test.')) {
      salida.push(ruta);
    }
  }
  return salida;
}

const esComentario = (linea: string): boolean => /^\s*(?:\*|\/\/|\/\*)/.test(linea);

describe('espejoDe, la lectura única', () => {
  it('una clave con texto es el origen; vacía, ausente o de otro tipo no es espejo', () => {
    expect(espejoDe({ [CLAVE_DEL_ESPEJO]: 'abc' })).toBe('abc');
    for (const valores of [{ [CLAVE_DEL_ESPEJO]: '' }, {}, null, [], { [CLAVE_DEL_ESPEJO]: 3 }]) {
      expect(espejoDe(valores)).toBeNull();
    }
  });

  it('ningún código de producción escribe la clave a mano fuera de espejo-de.ts', () => {
    const intrusos = archivosDeProduccion(RAIZ)
      .map(CON_DIAGONAL)
      .filter((ruta) => !ruta.endsWith('/presentacion/espejo-de.ts'))
      .filter((ruta) =>
        readFileSync(ruta, 'utf8')
          .split('\n')
          .some((linea) => !esComentario(linea) && linea.includes(LITERAL)),
      )
      .map((ruta) => ruta.split('/packages/app/src/')[1]);
    expect(intrusos).toEqual([]);
  });
});
