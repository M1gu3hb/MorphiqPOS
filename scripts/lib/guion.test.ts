import { describe, expect, it } from 'vitest';

import {
  argumento,
  huella,
  // @ts-expect-error el módulo es un .mjs sin tipos (como el resto de `scripts/lib`).
} from './guion.mjs';

/** PAR-2.L8 · Lo que comparten todos los guiones: las banderas y la huella de lo que se manda. */

const huellaDe = huella as (entrada: unknown) => string;
const argumentoDe = argumento as (nombre: string, porOmision?: string | null) => string | null;

describe('huella', () => {
  it('con los mismos datos da la misma clave, y con otros, otra', () => {
    expect(huellaDe({ a: 1 })).toBe(huellaDe({ a: 1 }));
    expect(huellaDe({ a: 1 })).not.toBe(huellaDe({ a: 2 }));
  });

  it('el PIN no entra: la clave se guarda en la base y de cuatro dígitos se adivina', () => {
    expect(huellaDe({ nombre: 'x', pin: '1234' })).toBe(huellaDe({ nombre: 'x', pin: '9999' }));
  });

  it('mide 16 caracteres hexadecimales', () => {
    expect(huellaDe({ a: 1 })).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('argumento', () => {
  it('devuelve el valor por omisión si la bandera no viene', () => {
    expect(argumentoDe('bandera-que-no-existe', 'x')).toBe('x');
    expect(argumentoDe('bandera-que-no-existe')).toBeNull();
  });
});
