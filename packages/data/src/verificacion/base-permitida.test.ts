import { describe, expect, it } from 'vitest';

import { exigirCopiaLocal } from '../../../../qa/simulador/candado.ts';

import { exigirBaseQueSePuedeTocar, interpretarDestino } from './base-permitida.ts';

/**
 * PAR-2.L8C · L8C-7 · Una contraseña que no se puede leer (con `%`, `#`, `?` o `/` sin codificar) dice
 * lo que es —«la cadena no se pudo leer: codifica la contraseña»— y no «proyecto de otro cliente»; y el
 * mensaje no repite ni un pedazo de la cadena.
 */
const LEGIBLE = /la cadena no se pudo leer: codifica la contraseña/i;

const CONTRASENAS_ROTAS: ReadonlyArray<readonly [string, string, string]> = [
  ['un % mal codificado', 'postgres://u:SEC%zzRETO@127.0.0.1:55433/db', 'SEC'],
  ['un % suelto', 'postgres://u:CLA%VE@127.0.0.1:55433/db', 'CLA'],
  ['un ? sin codificar', 'postgres://u:CLA?VE@127.0.0.1:55433/db', 'CLA'],
  ['un # sin codificar', 'postgres://u:CLA#VE@127.0.0.1:55433/db', 'CLA'],
  ['un / sin codificar', 'postgres://u:CLA/VE@127.0.0.1:55433/db', 'CLA'],
];

describe.each(CONTRASENAS_ROTAS)('contraseña con %s', (_que, cadena, pedazo) => {
  it('la guarda dice que no se pudo leer y que hay que codificar la contraseña', () => {
    let mensaje = '';
    try {
      exigirBaseQueSePuedeTocar(cadena);
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(LEGIBLE);
    expect(mensaje).not.toMatch(/otro cliente|proyecto real/i);
    expect(mensaje).not.toContain(pedazo);
    expect(mensaje).not.toContain('VE');
  });

  it('interpretarDestino también', () => {
    expect(() => interpretarDestino(cadena)).toThrow(LEGIBLE);
  });

  it('el candado del simulador también (no «nombra el proyecto real»)', () => {
    let mensaje = '';
    try {
      exigirCopiaLocal({ databaseUrl: cadena, entorno: {} });
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(LEGIBLE);
    expect(mensaje).not.toMatch(/proyecto real|otro cliente/i);
  });
});

describe('lo que NO es una contraseña rota sigue diciendo lo suyo', () => {
  it('una contraseña bien codificada pasa', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://u:p%40ss%23%3F%2F@127.0.0.1:55433/db'),
    ).not.toThrow();
  });

  it('?host= sigue siendo un parámetro que cambia el destino', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/db?host=x.invalid'),
    ).toThrow(/parámetros/);
  });
});
