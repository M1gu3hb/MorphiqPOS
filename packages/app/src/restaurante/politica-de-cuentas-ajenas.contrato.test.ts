import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PO-25 · LOS TRES COMANDOS QUE MUEVEN UNA CUENTA PREGUNTAN ANTES DE ESCRIBIR.
 *
 * Contrato por mutación sobre el código sin comentarios: en cada comando, la llamada a
 * `exigirQueSeaSuCuenta(` va ANTES de la primera escritura (afirmación sobre el orden, no sobre la
 * distancia). Agregar a la unión no tiene prueba de integración propia (sus mesas dependen de la
 * geometría del plano): este contrato es lo que lo cubre. Dividir es de caja y dirección (sin
 * mesero), así que no lleva la guarda.
 */
const DIRECTORIO = resolve(__dirname);

function sinComentarios(archivo: string): string {
  return readFileSync(resolve(DIRECTORIO, archivo), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const COMANDOS = [
  ['cambio-de-mesa.ts', /\bcambiarDeMesa\(\s*ctx\.tx/],
  ['union-de-mesas.ts', /\bcambiarDeMesa\(\s*ctx\.tx/],
  ['agregar-a-la-union.ts', /\bcambiarDeMesa\(\s*tx/],
] as const;

describe('PO-25 · la guarda va antes de la primera escritura', () => {
  for (const [archivo, escritura] of COMANDOS) {
    it(`${archivo} llama a exigirQueSeaSuCuenta antes de mover nada`, () => {
      const fuente = sinComentarios(archivo);
      const guarda = fuente.search(/\bexigirQueSeaSuCuenta\(\s*(ctx\.)?tx/);
      const mueve = fuente.search(escritura);
      expect(guarda, 'falta la guarda').toBeGreaterThan(-1);
      expect(mueve, 'no se encontró la escritura').toBeGreaterThan(-1);
      expect(guarda).toBeLessThan(mueve);
    });
  }

  it('la guarda lee el rol y el empleo de la sesión, no de la entrada', () => {
    for (const [archivo] of COMANDOS) {
      const fuente = sinComentarios(archivo);
      expect(fuente, archivo).toMatch(/rol:\s*ctx\.ambito\.rol/);
      expect(fuente, archivo).toMatch(/\bempleoId\b/);
    }
  });
});
