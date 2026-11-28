import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2.L8C · L8C-8. `sqlLocal` (las e2e) pasaba la URL a `psql`, que obedece `?host=`, tras una regex
 * propia. Ahora entra por la misma guarda que el resto (`exigirBaseDesechable`, origen local), y la
 * guarda se LLAMA antes de lanzar `psql`. Se recorta el cuerpo de la función y se le quitan los
 * comentarios: así el contrato no encuentra su propio texto ni el de una explicación.
 */
const RUTA = fileURLToPath(
  new URL('../../../pruebas/e2e/qa-final/parte7/comun.ts', import.meta.url),
);

function cuerpoSinComentarios(nombre: string): string {
  const fuente = readFileSync(RUTA, 'utf8');
  const inicio = fuente.indexOf(`export function ${nombre}(`);
  expect(inicio).toBeGreaterThan(-1);
  const fin = fuente.indexOf('\n}\n', inicio);
  expect(fin).toBeGreaterThan(inicio);
  return fuente
    .slice(inicio, fin)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

describe('sqlLocal: la base la decide la guarda común', () => {
  const cuerpo = cuerpoSinComentarios('sqlLocal');

  it('llama a exigirBaseDesechable con la URL ANTES de lanzar psql', () => {
    const guarda = /exigirBaseDesechable\(\s*url\s*\)/.exec(cuerpo);
    const lanza = /spawnSync\(/.exec(cuerpo);
    expect(guarda).not.toBeNull();
    expect(lanza).not.toBeNull();
    expect(guarda?.index ?? Infinity).toBeLessThan(lanza?.index ?? -1);
  });

  it('ya no valida con una regex propia de la URL', () => {
    expect(cuerpo).not.toMatch(/\.test\(\s*url\s*\)/);
  });

  it('se niega con una URL vacía', () => {
    expect(cuerpo).toMatch(/url\s*===\s*''/);
  });
});
