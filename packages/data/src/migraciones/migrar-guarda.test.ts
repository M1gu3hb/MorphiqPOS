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
