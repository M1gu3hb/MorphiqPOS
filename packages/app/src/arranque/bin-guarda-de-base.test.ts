import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

/**
 * PAR-2.L8C · L8C-1. `pnpm db:alta-negocio` y `pnpm db:bootstrap` ESCRIBEN en la base de
 * `DATABASE_URL`. Pasan por la misma lista positiva que los demás guiones, ANTES de conectar, y dicen
 * «Base: host:puerto/base» antes de escribir. Sin red: el proceso corre con un gancho que aborta
 * (salida 99) ante cualquier DNS o socket que no sea de esta máquina; si la guarda faltara, el
 * proceso moriría con 99 y no con el mensaje de la guarda.
 */
vi.setConfig({ testTimeout: 90_000 });

const RAIZ = process.cwd();
const GANCHO = join(RAIZ, 'scripts', 'lib', 'gancho-sin-red.cjs');
const [CONFETTI = '', OTRO_CLIENTE = ''] = PROYECTOS_AJENOS;

const BINS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['alta-negocio.mjs', ['--slug', 'prueba-guarda', '--nombre', 'Prueba']],
  ['bootstrap.mjs', ['--org', 'prueba-guarda', '--persona', 'Yo', '--pin', '1234']],
];

function correr(bin: string, args: readonly string[], databaseUrl: string) {
  const entorno: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(process.env)) {
    if (
      valor !== undefined &&
      !clave.startsWith('PG') &&
      !['DATABASE_URL', 'MORPHIQPOS_SUPABASE_PROJECT_REF', 'PIN_PEPPER'].includes(clave)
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
      join(RAIZ, 'packages', 'app', 'bin', bin),
      ...args,
    ],
    {
      cwd: RAIZ,
      env: { ...entorno, DATABASE_URL: databaseUrl, PIN_PEPPER: 'pimienta-de-prueba-local' },
      encoding: 'utf8',
      timeout: 60_000,
    },
  );
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

describe.each(BINS)('L8C-1 · %s se niega antes de conectar', (bin, args) => {
  it.each([
    [
      'un proyecto de otro cliente (conexión directa)',
      `postgres://postgres:p@db.${OTRO_CLIENTE}.supabase.co:5432/postgres`,
      /no se toca ni para leer/,
    ],
    [
      'otro cliente por el pooler de sesión',
      `postgres://postgres.${CONFETTI}:p@aws-0-us-east-2.pooler.supabase.com:5432/postgres`,
      /no se toca ni para leer/,
    ],
    [
      'el pooler de transacción (6543) del maestro',
      `postgres://postgres.${PROYECTO_DEL_MAESTRO}:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
      /6543/,
    ],
    ['un host inventado', 'postgres://u:p@base.invalid:5432/x', /no está en la lista/],
    [
      '?host= que manda sobre la URL',
      'postgres://u:p@127.0.0.1:5432/x?host=h.invalid',
      /parámetros/,
    ],
  ])('%s', (_que, cadena, mensaje) => {
    const r = correr(bin, args, cadena);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).not.toBe(99);
    expect(r.estado).not.toBe(0);
    expect(r.texto).toMatch(mensaje);
  });

  it('con una base local dice «Base: host:puerto/base» (sin la contraseña) antes de escribir', () => {
    // El puerto 1 no tiene a nadie: la conexión falla DESPUÉS de la guarda, y eso basta.
    const r = correr(bin, args, 'postgres://u:ClaveSecreta77@127.0.0.1:1/base_de_prueba');
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.texto).toContain('Base: 127.0.0.1:1/base_de_prueba');
    expect(r.texto).not.toContain('ClaveSecreta77');
  });
});
