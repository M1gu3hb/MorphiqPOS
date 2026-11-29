import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

/**
 * PAR-2.L8 · B-2 · EL EJECUTOR DE MIGRACIONES TIENE GUARDA.
 *
 * `pnpm db:migrate` es el guion que más escribe (DDL). Entra a la base por la misma lista positiva
 * que los demás y se niega ANTES de conectar. Sin red: el proceso corre con un gancho que aborta
 * (salida 99) ante cualquier DNS o socket que no sea de esta máquina; si la guarda fallara, el
 * proceso moriría con 99 y no con el mensaje de la guarda.
 */

vi.setConfig({ testTimeout: 90_000 });

const RAIZ = process.cwd();
const GANCHO = join(RAIZ, 'scripts', 'lib', 'gancho-sin-red.cjs');
const MIGRAR = join(RAIZ, 'packages', 'data', 'bin', 'migrar.mjs');
const [CONFETTI = '', OTRO_CLIENTE = ''] = PROYECTOS_AJENOS;

function correrBin(
  bin: string,
  entornoExtra: Record<string, string>,
  args: readonly string[] = ['--ensayo'],
) {
  const entorno: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(process.env)) {
    if (
      valor !== undefined &&
      !clave.startsWith('PG') &&
      !['DATABASE_URL', 'MORPHIQPOS_SUPABASE_PROJECT_REF', 'SUPABASE_CLI_PATH'].includes(clave)
    ) {
      entorno[clave] = valor;
    }
  }
  const r = spawnSync(
    process.execPath,
    [
      '--conditions=react-server',
      '--require',
      GANCHO,
      join(RAIZ, 'packages', 'data', 'bin', bin),
      ...args,
    ],
    { cwd: RAIZ, env: { ...entorno, ...entornoExtra }, encoding: 'utf8', timeout: 60_000 },
  );
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

const migrar = (entorno: Record<string, string>) => correrBin('migrar.mjs', entorno);

function exigirNegadoSinRed(r: { estado: number; texto: string }, mensaje: RegExp) {
  expect(r.texto).not.toMatch(/INTENTO DE RED/);
  expect(r.estado).not.toBe(99);
  expect(r.texto).toMatch(mensaje);
  expect(r.estado).not.toBe(0);
}

describe('B-2 · migrar.mjs se niega antes de conectar', () => {
  it.each([
    [
      'el proyecto del otro cliente (conexión directa)',
      `postgres://postgres:p@db.${OTRO_CLIENTE}.supabase.co:5432/postgres`,
      /no se toca ni para leer/,
    ],
    [
      'Confetti (pooler de sesión)',
      `postgres://postgres.${CONFETTI}:p@aws-0-us-east-2.pooler.supabase.com:5432/postgres`,
      /no se toca ni para leer/,
    ],
    [
      'el pooler de transacción (6543) del propio maestro',
      `postgres://postgres.${PROYECTO_DEL_MAESTRO}:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
      /6543/,
    ],
    [
      'un host inventado',
      'postgres://postgres:p@db.zzzzzzzzzzzzzzzzzzzz.supabase.co:5432/postgres',
      /no está en la lista/,
    ],
    ['un host .invalid', 'postgres://u:p@h.invalid:5432/x', /no está en la lista/],
    [
      '?host= que manda sobre la URL',
      'postgres://u:p@127.0.0.1:5432/x?host=h.invalid',
      /parámetros/,
    ],
  ])('%s', (_que, cadena, mensaje) => {
    exigirNegadoSinRed(migrar({ DATABASE_URL: cadena }), mensaje);
  });

  it('el proyecto vinculado del CLI que no es el del maestro se niega', () => {
    exigirNegadoSinRed(
      migrar({ MORPHIQPOS_SUPABASE_PROJECT_REF: OTRO_CLIENTE }),
      /no se toca ni para leer|no es el del maestro/,
    );
    exigirNegadoSinRed(
      migrar({ MORPHIQPOS_SUPABASE_PROJECT_REF: 'zzzzzzzzzzzzzzzzzzzz' }),
      /no es el del maestro/,
    );
  });

  it('imprime la base resultante (sin credenciales) ANTES de aplicar nada', () => {
    const limpio = readFileSync(MIGRAR, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((l) => !l.trim().startsWith('//'))
      .join('\n');
    const guarda = limpio.search(/exigirBaseQueSePuedeTocar\(/);
    const imprime = limpio.search(/Base: \$\{/);
    const aplica = limpio.search(/ejecutor\.(migrar|migrarVinculado|emitirTanda)\(/);
    expect(guarda).toBeGreaterThanOrEqual(0);
    expect(imprime).toBeGreaterThan(guarda);
    expect(aplica).toBeGreaterThan(imprime);
  });
});

describe('H-038 · generar-tipos.mjs pasa por la misma guarda', () => {
  it.each([
    ['un host que no está en la lista', 'postgres://u:p@h.invalid:5432/x', /no está en la lista/],
    ['el pooler 6543', 'postgres://u:p@127.0.0.1:6543/x', /6543/],
    [
      'el proyecto de otro cliente',
      `postgres://postgres:p@db.${OTRO_CLIENTE}.supabase.co:5432/postgres`,
      /no se toca ni para leer/,
    ],
  ])('%s', (_que, cadena, mensaje) => {
    exigirNegadoSinRed(correrBin('generar-tipos.mjs', { DATABASE_URL: cadena }, []), mensaje);
  });

  it('el proyecto vinculado que no es el del maestro se niega', () => {
    exigirNegadoSinRed(
      correrBin(
        'generar-tipos.mjs',
        { MORPHIQPOS_SUPABASE_PROJECT_REF: 'zzzzzzzzzzzzzzzzzzzz' },
        [],
      ),
      /no es el del maestro/,
    );
  });
});

describe('PAR-2.L8C · L8C-6 y L8C-3 · --emitir y los argumentos que el ejecutor no conoce', () => {
  const LOCAL_CERRADA = 'postgres://u:p@127.0.0.1:1/base_de_prueba';
  const AJENA = 'postgres://u:p@h.invalid:5432/x';

  it('--emitir SIN archivo falla con un mensaje (antes caía a APLICAR)', () => {
    const r = correrBin('migrar.mjs', { DATABASE_URL: LOCAL_CERRADA }, ['--emitir']);
    expect(r.estado).not.toBe(0);
    expect(r.texto).toMatch(/--emitir.*archivo/);
    // No llegó a decidir la base ni a conectar: ni «Base:» ni intento de red.
    expect(r.texto).not.toMatch(/Base:/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
  });

  it('--emitir seguido de otra bandera tampoco trae archivo', () => {
    const r = correrBin('migrar.mjs', { DATABASE_URL: LOCAL_CERRADA }, ['--emitir', '--ensayo']);
    expect(r.estado).not.toBe(0);
    expect(r.texto).toMatch(/--emitir.*archivo/);
    expect(r.texto).not.toMatch(/Base:/);
  });

  it('el separador `--` de pnpm no es un argumento desconocido: el que sigue sí se lee', () => {
    const r = correrBin('migrar.mjs', { DATABASE_URL: LOCAL_CERRADA }, ['--', '--emitir']);
    expect(r.estado).not.toBe(0);
    expect(r.texto).toMatch(/--emitir.*archivo/);
  });

  it('un argumento que el ejecutor no conoce falla (no se ignora)', () => {
    const r = correrBin('migrar.mjs', { DATABASE_URL: LOCAL_CERRADA }, ['--emitr', 'x.sql']);
    expect(r.estado).not.toBe(0);
    expect(r.texto).toMatch(/argumento.*no conoce|no conoce.*argumento/i);
    expect(r.texto).not.toMatch(/Base:/);
  });

  it('--emitir con el ref del maestro puesto NO aprueba por el ref: mira DATABASE_URL', () => {
    // Sin `emitir === undefined &&` en decidirLaBase, el ref del maestro aprobaría y emitirTanda
    // conectaría a DATABASE_URL (aquí un host que no está en la lista): moriría con 99, sin mensaje.
    const r = correrBin(
      'migrar.mjs',
      { DATABASE_URL: AJENA, MORPHIQPOS_SUPABASE_PROJECT_REF: PROYECTO_DEL_MAESTRO },
      ['--emitir', 'salida.sql'],
    );
    exigirNegadoSinRed(r, /no está en la lista/);
  });

  it('--emitir con una base local y el ref del maestro dice la base de DATABASE_URL', () => {
    const r = correrBin(
      'migrar.mjs',
      { DATABASE_URL: LOCAL_CERRADA, MORPHIQPOS_SUPABASE_PROJECT_REF: PROYECTO_DEL_MAESTRO },
      ['--emitir', 'salida.sql'],
    );
    expect(r.texto).toContain('Base: 127.0.0.1:1/base_de_prueba');
    expect(r.texto).not.toMatch(/proyecto vinculado/);
  });
});

describe('L8D-8 y L8D-10 · los argumentos de migrar.mjs', () => {
  // Con el pooler (6543) la guarda niega justo DESPUÉS de leer los argumentos: si el argumento se
  // acepta, el mensaje es el de la guarda; si no, es el del argumento.
  const POOLER = {
    DATABASE_URL: `postgres://postgres.${PROYECTO_DEL_MAESTRO}:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
  };

  it('el separador -- de pnpm se tolera (pnpm db:migrate -- --ensayo)', () => {
    const r = correrBin('migrar.mjs', POOLER, ['--', '--ensayo']);
    expect(r.texto).not.toMatch(/argumento que el ejecutor no conoce/);
    exigirNegadoSinRed(r, /6543/);
  });

  it('--emitir con el archivo vacío se niega', () => {
    exigirNegadoSinRed(
      correrBin('migrar.mjs', POOLER, ['--emitir', '']),
      /--emitir pide un archivo/,
    );
  });

  it('--emitir repetido se niega: no gana el último en silencio', () => {
    exigirNegadoSinRed(
      correrBin('migrar.mjs', POOLER, ['--emitir', 'a.sql', '--emitir', 'b.sql']),
      /--emitir sólo se admite una vez/,
    );
  });
});

/**
 * PAR-2.L8C · L8E-4 · Dos destinos a la vez: el ref vinculado y una `DATABASE_URL` que no es la del
 * maestro. Nunca gana uno en silencio: se niega diciendo que hay dos destinos y que se quite uno.
 */
describe('PAR-2.L8C · L8E-4 · el ref vinculado y DATABASE_URL a la vez', () => {
  const CERRADA = 'postgres://u:p@127.0.0.1:1/base_de_prueba';
  const DEL_MAESTRO = `postgres://postgres:p@db.${PROYECTO_DEL_MAESTRO}.supabase.co:5432/postgres`;
  const REF = { MORPHIQPOS_SUPABASE_PROJECT_REF: PROYECTO_DEL_MAESTRO };

  it.each([
    ['una base local', CERRADA],
    ['un host que no está en la lista', 'postgres://u:p@h.invalid:5432/x'],
    [
      'el pooler de la app',
      `postgres://postgres.${PROYECTO_DEL_MAESTRO}:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
    ],
  ])('el ref del maestro y %s se niega: hay dos destinos', (_que, cadena) => {
    const r = correrBin('migrar.mjs', { ...REF, DATABASE_URL: cadena }, ['--ensayo']);
    expect(r.texto).toMatch(/dos destinos/);
    expect(r.texto).toMatch(/quita uno/i);
    expect(r.texto).not.toMatch(/Base:/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
  });

  it('el ref del maestro y la cadena DEL MAESTRO no son dos destinos', () => {
    const r = correrBin('migrar.mjs', { ...REF, DATABASE_URL: DEL_MAESTRO }, ['--ensayo']);
    expect(r.texto).not.toMatch(/dos destinos/);
    expect(r.texto).toContain(`Base: proyecto vinculado del maestro (${PROYECTO_DEL_MAESTRO})`);
  });

  it('el ref solo, sin DATABASE_URL, sigue siendo el proyecto vinculado', () => {
    const r = correrBin('migrar.mjs', REF, ['--ensayo']);
    expect(r.texto).not.toMatch(/dos destinos/);
    expect(r.texto).toContain('Base: proyecto vinculado del maestro');
  });

  it('el mensaje no repite la cadena', () => {
    const r = correrBin(
      'migrar.mjs',
      { ...REF, DATABASE_URL: 'postgres://u:ClaveL8E4@127.0.0.1:1/x' },
      ['--ensayo'],
    );
    expect(r.texto).not.toContain('ClaveL8E4');
  });
});
