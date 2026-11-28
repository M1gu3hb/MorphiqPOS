import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2.L8C · L8D-6 · Todo guion que lanza la CLI de Supabase la resuelve por `resolverCli` (archivo
 * que existe, llamado supabase, que contesta una versión): ninguno lee `SUPABASE_CLI_PATH` por su
 * cuenta ni cae a `?? 'supabase'`. Se lee el código SIN comentarios.
 */
const RAIZ = process.cwd();
const GUIONES = [
  'scripts/verificar-rls.mjs',
  'scripts/verificar-esquema-aplicado.mjs',
  'scripts/ensayar-restauracion.mjs',
  'scripts/paridad-laptop.mjs',
  'packages/data/bin/generar-tipos.mjs',
];

function codigo(ruta: string): string {
  return readFileSync(join(RAIZ, ruta), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

describe.each(GUIONES)('%s', (ruta) => {
  const fuente = codigo(ruta);

  it('resuelve la CLI con resolverCli', () => {
    expect(fuente).toMatch(/resolverCli\(\s*process\.env\['SUPABASE_CLI_PATH'\]/);
  });

  it('no cae al PATH por su cuenta', () => {
    expect(fuente).not.toMatch(/SUPABASE_CLI_PATH'\]\s*\?\?\s*'supabase'/);
    expect(fuente).not.toMatch(/\?\?\s*\(?process\.platform === 'win32' \? 'supabase\.exe'/);
  });
});
