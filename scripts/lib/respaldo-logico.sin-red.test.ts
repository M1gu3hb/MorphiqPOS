import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import {
  PROYECTO_DEL_MAESTRO,
  PROYECTOS_AJENOS,
} from '../../packages/contracts/src/negocios/index.ts';

/**
 * PAR-2.L8C · L8E-2 · `respaldo-logico` lee TODAS las tablas por la API REST con la `service_role`:
 * la URL pasa por la guarda de la URL REST ANTES de cualquier petición, y dice «Proyecto: <ref>» antes
 * de leer. Se corre como proceso con el gancho sin red: si la guarda no actúa, el intento de red lo
 * aborta con la salida 99 (`INTENTO DE RED`).
 */
vi.setConfig({ testTimeout: 90_000 });

const RAIZ = process.cwd();
const GANCHO = join(RAIZ, 'scripts', 'lib', 'gancho-sin-red.cjs');

function correr(url: string) {
  const entorno: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(process.env)) {
    if (
      valor !== undefined &&
      !clave.startsWith('PG') &&
      !['DATABASE_URL', 'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'].includes(clave)
    ) {
      entorno[clave] = valor;
    }
  }
  entorno['NEXT_PUBLIC_SUPABASE_URL'] = url;
  entorno['SUPABASE_SERVICE_ROLE_KEY'] = 'clave-de-prueba-que-no-es-real';
  entorno['DATABASE_URL'] = 'postgres://u:p@127.0.0.1:1/probe_l8e';
  const r = spawnSync(
    process.execPath,
    ['--require', GANCHO, '--conditions=react-server', join('scripts', 'respaldo-logico.mjs')],
    { cwd: RAIZ, env: entorno, encoding: 'utf8', timeout: 60_000 },
  );
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

describe('respaldo-logico · la URL REST pasa por la guarda antes de pedir nada', () => {
  it.each(PROYECTOS_AJENOS)('un proyecto ajeno (%s) se niega sin intentar la red', (ref) => {
    const r = correr(`https://${ref}.supabase.co`);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.texto).toMatch(/otro cliente/);
    expect(r.texto).not.toMatch(/Proyecto:/);
    expect(r.estado).toBe(2);
  });

  it('un host cualquiera se niega sin intentar la red', () => {
    const r = correr('https://ejemplo.invalid');
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.texto).toMatch(/no está en la lista/);
    expect(r.estado).toBe(2);
  });

  it('el maestro dice su proyecto ANTES de la primera petición', () => {
    const r = correr(`https://${PROYECTO_DEL_MAESTRO}.supabase.co`);
    expect(r.texto).toContain(`Proyecto: ${PROYECTO_DEL_MAESTRO}`);
    expect(r.texto.indexOf(`Proyecto: ${PROYECTO_DEL_MAESTRO}`)).toBeLessThan(
      r.texto.indexOf('INTENTO DE RED'),
    );
    expect(r.texto).toMatch(/INTENTO DE RED/);
    expect(r.texto).not.toContain('clave-de-prueba');
  });
});
