import { afterEach, describe, expect, it, vi } from 'vitest';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

import { PROYECTO_DE_LA_FASE_A, proyectoVerificado } from './consulta-directa.ts';

/**
 * DP-10.5 · `verify:esquema`, `verify:rls` y `verify:acople` comparan contra UN proyecto de
 * Supabase y se niegan a mirar otro. Tenían clavado el de la Fase A; el día de la mudanza tienen
 * que poder mirar el nuevo sin tocar el código: lo dice `MORPHIQPOS_PROYECTO_VERIFICADO`.
 */

const CLAVE = 'MORPHIQPOS_PROYECTO_VERIFICADO';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('proyectoVerificado', () => {
  it('sin la variable, el de la Fase A', () => {
    vi.stubEnv(CLAVE, '');
    expect(proyectoVerificado()).toBe(PROYECTO_DE_LA_FASE_A);
    expect(PROYECTO_DE_LA_FASE_A).toBe('wyqmzhliurwyxuyxznpb');
  });

  it('con la variable, el del maestro', () => {
    vi.stubEnv(CLAVE, PROYECTO_DEL_MAESTRO);
    expect(proyectoVerificado()).toBe(PROYECTO_DEL_MAESTRO);
  });

  it('una referencia que no tiene forma de referencia no se acepta', () => {
    vi.stubEnv(CLAVE, 'db.otro.supabase.co');
    expect(() => proyectoVerificado()).toThrow(/MORPHIQPOS_PROYECTO_VERIFICADO/);
  });
});

/**
 * PAR-2.L8C · L8D-2 · Las puertas lanzan la CLI de Supabase contra ESE ref: no puede ser el de otro
 * cliente ni ninguno que no sea el del maestro (la lista positiva de la guarda lo negaría igual para
 * la conexión directa; la CLI tiene que cerrarse igual).
 */
describe('proyectoVerificado niega lo que no es el maestro', () => {
  it.each(PROYECTOS_AJENOS.map((ref) => [ref]))('niega el proyecto ajeno %s', (ref) => {
    vi.stubEnv(CLAVE, ref);
    expect(() => proyectoVerificado()).toThrow(/otro cliente/);
  });

  it('niega cualquier referencia que no sea la del maestro', () => {
    vi.stubEnv(CLAVE, 'abcdefghijklmnopqrst');
    expect(() => proyectoVerificado()).toThrow(/no es el del maestro/);
  });

  it('sólo acepta la del maestro (con espacios); en mayúsculas no tiene forma de referencia', () => {
    vi.stubEnv(CLAVE, `  ${PROYECTO_DEL_MAESTRO.toUpperCase()} `);
    expect(() => proyectoVerificado()).toThrow(/20 letras minúsculas/);
    vi.stubEnv(CLAVE, `  ${PROYECTO_DEL_MAESTRO} `);
    expect(proyectoVerificado()).toBe(PROYECTO_DEL_MAESTRO);
  });
});
