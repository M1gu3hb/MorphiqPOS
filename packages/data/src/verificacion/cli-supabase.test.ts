import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { pareceLaVersionDeLaCli, resolverCli, rutaDeLaCli } from './cli-supabase.ts';

/**
 * PAR-2.L8C · L8D-2 y L8D-6 · La CLI de Supabase que se lanza: una sola función para todos los
 * guiones. Sin ruta, la del PATH; con `SUPABASE_CLI_PATH`, sólo un ARCHIVO que existe y se llama
 * `supabase` o `supabase.exe`; y, además, `<cli> --version` tiene que contestar como ella. Esto último
 * NO es una frontera de seguridad (cualquier binario puede imprimir una versión): sólo atrapa el error
 * de apuntar a otro programa.
 */
vi.setConfig({ testTimeout: 60_000 });

const NOMBRE = process.platform === 'win32' ? 'supabase.exe' : 'supabase';
let carpeta = '';

beforeAll(() => {
  carpeta = mkdtempSync(join(tmpdir(), 'morphiqpos-cli-ruta-'));
});
afterAll(() => {
  if (carpeta.includes('morphiqpos-cli-ruta-')) rmSync(carpeta, { recursive: true, force: true });
});

describe('rutaDeLaCli', () => {
  it('sin ruta, o con la cadena vacía, cae a la CLI del PATH', () => {
    expect(rutaDeLaCli(undefined)).toBe('supabase');
    expect(rutaDeLaCli('')).toBe('supabase');
  });

  it('una carpeta con el nombre de la CLI no es la CLI', () => {
    const dir = join(carpeta, 'carpeta', 'supabase');
    mkdirSync(dir, { recursive: true });
    expect(() => rutaDeLaCli(dir)).toThrow(/no apunta a un archivo que exista/);
  });

  it('un archivo con otro nombre no es la CLI', () => {
    const otro = join(carpeta, 'otro.exe');
    writeFileSync(otro, 'x');
    expect(() => rutaDeLaCli(otro)).toThrow(/tiene que llamarse supabase/);
  });

  it('lo que no existe se niega', () => {
    expect(() => rutaDeLaCli(join(carpeta, 'nada', NOMBRE))).toThrow(/no apunta a un archivo/);
  });

  it('un archivo supabase o supabase.exe (en cualquier caja) pasa', () => {
    const buena = join(carpeta, NOMBRE);
    writeFileSync(buena, 'x');
    expect(rutaDeLaCli(buena)).toBe(buena);
  });
});

describe('pareceLaVersionDeLaCli', () => {
  it('2.33.9 y 2.33.9\n sí', () => {
    expect(pareceLaVersionDeLaCli('2.33.9')).toBe(true);
    expect(pareceLaVersionDeLaCli('2.33.9\n')).toBe(true);
  });
  it('texto cualquiera, vacío o con basura delante, no', () => {
    expect(pareceLaVersionDeLaCli('')).toBe(false);
    expect(pareceLaVersionDeLaCli('hola')).toBe(false);
    expect(pareceLaVersionDeLaCli('Microsoft Windows [Versión 10.0]')).toBe(false);
    expect(pareceLaVersionDeLaCli('error 2.33.9')).toBe(false);
  });
});

describe('resolverCli', () => {
  it('un archivo con el nombre de la CLI que no se puede ejecutar se niega', () => {
    const rota = join(carpeta, 'rota');
    mkdirSync(rota, { recursive: true });
    const falsa = join(rota, NOMBRE);
    writeFileSync(falsa, 'esto no es un ejecutable');
    expect(() => resolverCli(falsa)).toThrow(/no contestó como la CLI de Supabase/);
  });

  it('un archivo que arranca pero NO contesta una versión se niega', () => {
    const rara = join(carpeta, 'rara');
    mkdirSync(rara, { recursive: true });
    const falsa = join(rara, NOMBRE);
    writeFileSync(falsa, 'x');
    expect(() =>
      resolverCli(falsa, () => ({ status: 0, stdout: 'Microsoft Windows [Versión 10.0]' })),
    ).toThrow(/no contestó como la CLI de Supabase/);
  });

  it('un archivo que contesta una versión pero termina con error se niega', () => {
    const rara = join(carpeta, 'rara2');
    mkdirSync(rara, { recursive: true });
    const falsa = join(rara, NOMBRE);
    writeFileSync(falsa, 'x');
    expect(() => resolverCli(falsa, () => ({ status: 1, stdout: '2.33.9' }))).toThrow(
      /no contestó como la CLI de Supabase/,
    );
    expect(resolverCli(falsa, () => ({ status: 0, stdout: '2.33.9' }))).toBe(falsa);
  });

  it('un ejecutable real con el nombre de la CLI que contesta una versión pasa', () => {
    const viva = join(carpeta, 'viva');
    mkdirSync(viva, { recursive: true });
    const copia = join(viva, NOMBRE);
    copyFileSync(process.execPath, copia);
    // `node --version` imprime `v<versión>`: es lo único ejecutable que hay en cualquier máquina.
    expect(resolverCli(copia)).toBe(copia);
  });
});
