import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it, vi } from 'vitest';

import {
  PROYECTO_DEL_MAESTRO,
  PROYECTOS_AJENOS,
} from '../../packages/contracts/src/negocios/index.ts';

/**
 * PAR-2.L8C · L8E-3 y L8E-8 · TODO guion que toca una base DICE a cuál antes de tocarla (la etiqueta
 * `host:puerto/base`, sin credenciales), y `sembrar-demos` contra el MAESTRO exige además
 * `--confirmo`. Cada guion corre como proceso con el gancho sin red y una base local cerrada
 * (127.0.0.1:1): lo que importa es lo que imprime ANTES de que la conexión falle.
 */
vi.setConfig({ testTimeout: 90_000 });

const RAIZ = process.cwd();
const GANCHO = join(RAIZ, 'scripts', 'lib', 'gancho-sin-red.cjs');
const carpeta = mkdtempSync(join(tmpdir(), 'guiones-dicen-la-base-'));
afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

const LOCAL = 'postgres://u:ClaveL8E3@127.0.0.1:1/probe_l8e';
const ETIQUETA_LOCAL = 'Base: 127.0.0.1:1/probe_l8e';
const ID = '11111111-2222-4333-8444-555555555555';
const SIN_CLI = join(carpeta, 'no-existe', 'supabase.exe');
const QUITAR = [
  'DATABASE_URL',
  'DATABASE_URL_PRUEBAS',
  'MORPHIQPOS_DB_VERIFICACION',
  'MORPHIQPOS_PROYECTO_VERIFICADO',
  'MORPHIQPOS_SUPABASE_PROJECT_REF',
  'SUPABASE_CLI_PATH',
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
];

function correr(guion: string, args: readonly string[], extra: Record<string, string>) {
  const entorno: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(process.env)) {
    if (valor !== undefined && !clave.startsWith('PG') && !QUITAR.includes(clave)) {
      entorno[clave] = valor;
    }
  }
  const r = spawnSync(
    process.execPath,
    ['--require', GANCHO, '--conditions=react-server', join('scripts', guion), ...args],
    { cwd: RAIZ, env: { ...entorno, ...extra }, encoding: 'utf8', timeout: 60_000 },
  );
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

describe('L8E-3 · cada guion dice la base antes de tocarla', () => {
  const CON_BASE_LOCAL: readonly (readonly [string, string, readonly string[]])[] = [
    [
      'exportar-negocio',
      'exportar-negocio.mjs',
      ['--org', 'x', '--id', ID, '--salida', join(carpeta, 'sal')],
    ],
    ['sembrar-demos', 'sembrar-demos.mjs', []],
    ['verify:esquema', 'verificar-esquema-aplicado.mjs', []],
    ['verify:rls', 'verificar-rls.mjs', []],
  ];

  it.each(CON_BASE_LOCAL)('%s imprime la etiqueta y no la contraseña', (_n, guion, args) => {
    const r = correr(guion, args, { DATABASE_URL: LOCAL });
    expect(r.texto).toContain(ETIQUETA_LOCAL);
    expect(r.texto).not.toContain('ClaveL8E3');
  });

  it('importar-negocio imprime la etiqueta de --base', () => {
    const desde = join(carpeta, 'desde');
    mkdirSync(desde, { recursive: true });
    writeFileSync(
      join(desde, 'manifiesto.json'),
      JSON.stringify({ negocio: { id: ID, slug: 'x' }, tablas: [] }),
    );
    const r = correr('importar-negocio.mjs', ['--desde', desde, '--id', ID, '--base', LOCAL], {});
    expect(r.texto).toContain(ETIQUETA_LOCAL);
    expect(r.texto).not.toContain('ClaveL8E3');
  });

  it('respaldo-logico imprime la base SQL y el proyecto REST antes de leer', () => {
    const r = correr('respaldo-logico.mjs', [], {
      DATABASE_URL: LOCAL,
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:1',
      SUPABASE_SERVICE_ROLE_KEY: 'clave-de-prueba',
    });
    expect(r.texto).toContain(ETIQUETA_LOCAL);
    expect(r.texto).toMatch(/Proyecto: local/);
    expect(r.texto).not.toContain('ClaveL8E3');
  });

  it.each([
    ['verify:esquema', 'verificar-esquema-aplicado.mjs'],
    ['verify:rls', 'verificar-rls.mjs'],
    ['ensayar-restauracion', 'ensayar-restauracion.mjs'],
  ])('%s por la CLI dice el proyecto vinculado del maestro', (_n, guion) => {
    const r = correr(guion, [], {
      MORPHIQPOS_SUPABASE_PROJECT_REF: PROYECTO_DEL_MAESTRO,
      SUPABASE_CLI_PATH: SIN_CLI,
    });
    expect(r.texto).toContain(`Base: proyecto vinculado del maestro (${PROYECTO_DEL_MAESTRO})`);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
  });
});

describe('L8E-3 · sembrar-demos contra el maestro exige --confirmo', () => {
  const MAESTRO = `postgres://postgres:p@db.${PROYECTO_DEL_MAESTRO}.supabase.co:5432/postgres`;
  const ETIQUETA = `Base: db.${PROYECTO_DEL_MAESTRO}.supabase.co:5432/postgres`;

  it('sin --confirmo dice la base, se niega y no intenta la red', () => {
    const r = correr('sembrar-demos.mjs', [], { DATABASE_URL: MAESTRO });
    expect(r.texto).toContain(ETIQUETA);
    expect(r.texto).toMatch(/--confirmo/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
  });

  it('con un --confirmo que no es la palabra se niega', () => {
    const r = correr('sembrar-demos.mjs', ['--confirmo', 'cualquiera'], { DATABASE_URL: MAESTRO });
    expect(r.texto).toMatch(/--confirmo/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
  });

  /**
   * L8F-2 · Contra el maestro la palabra nombra QUÉ demo se borra: `--solo <slug>` es obligatorio y la
   * palabra es `resembrar-<slug>`. La palabra fija de antes resembraba las cinco, entre ellas la del
   * restaurante que Miguel opera.
   */
  it.each([
    ['la palabra fija de antes, sin --solo', ['--confirmo', 'resembrar-demos']],
    [
      'la palabra fija de antes, con --solo',
      ['--confirmo', 'resembrar-demos', '--solo', 'demo-acople-tienda'],
    ],
    [
      'la palabra de OTRA demo',
      ['--confirmo', 'resembrar-demo-acople-restaurante', '--solo', 'demo-acople-tienda'],
    ],
    ['la palabra vacía de una demo, sin --solo', ['--confirmo', 'resembrar-']],
    ['la palabra de una demo sin --solo', ['--confirmo', 'resembrar-demo-acople-tienda']],
    ['--solo sin valor', ['--confirmo', 'resembrar-demo-acople-tienda', '--solo']],
  ])('%s se niega sin intentar la red', (_que, args) => {
    const r = correr('sembrar-demos.mjs', args, { DATABASE_URL: MAESTRO });
    expect(r.texto).toContain(ETIQUETA);
    expect(r.texto).toMatch(/✗ .*--solo <demo>.*--confirmo resembrar-<demo>/s);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
  });

  it.each(['demo-acople-tienda', 'demo-acople-restaurante'])(
    'con --solo %s y la palabra de ESA demo sigue adelante (el gancho corta la red)',
    (slug) => {
      const r = correr('sembrar-demos.mjs', ['--confirmo', `resembrar-${slug}`, '--solo', slug], {
        DATABASE_URL: MAESTRO,
      });
      expect(r.texto).toContain(ETIQUETA);
      expect(r.texto).toMatch(/INTENTO DE RED/);
    },
  );

  it('en local no pide nada (así lo llama la CI)', () => {
    const r = correr('sembrar-demos.mjs', [], { DATABASE_URL: LOCAL });
    expect(r.texto).not.toMatch(/--confirmo/);
  });
});

describe('L8E-8 · un ref ajeno en MORPHIQPOS_PROYECTO_VERIFICADO falla con mensaje, no con traza', () => {
  it.each(['verificar-esquema-aplicado.mjs', 'verificar-rls.mjs'])('%s', (guion) => {
    const r = correr(guion, [], {
      MORPHIQPOS_PROYECTO_VERIFICADO: PROYECTOS_AJENOS[0] ?? '',
      MORPHIQPOS_SUPABASE_PROJECT_REF: PROYECTO_DEL_MAESTRO,
    });
    expect(r.texto).toMatch(/✗ .*otro cliente/);
    expect(r.texto).not.toMatch(/throw new Error|\n\s+at /);
    expect(r.estado).toBe(1);
  });
});

/**
 * PAR-2.L8C · L8F-1 · EL ALMACÉN DE ARCHIVOS de `exportar-negocio` e `importar-negocio` pasa por la
 * lista positiva ANTES de cualquier petición, se dice («Archivos: …») y tiene que ser del mismo
 * proyecto que la base aprobada.
 */
describe('L8F-1 · el almacén de archivos de los guiones de mudanza', () => {
  const AJENO = PROYECTOS_AJENOS[0] ?? '';
  const ALMACEN_AJENO = `https://${AJENO}.supabase.co/storage/v1`;
  const ALMACEN_MAESTRO = `https://${PROYECTO_DEL_MAESTRO}.supabase.co/storage/v1`;
  const ALMACEN_LOCAL = 'http://localhost:9000';
  const STORAGE = { STORAGE_BUCKET: 'b', STORAGE_ACCESS_KEY: 'a', STORAGE_SECRET_KEY: 's' };
  const salida = (n: string) => join(carpeta, `sal-${n}`);
  const exportar = (n: string, extra: Record<string, string>, args: readonly string[] = []) =>
    correr('exportar-negocio.mjs', ['--org', 'x', '--id', ID, '--salida', salida(n), ...args], {
      DATABASE_URL: LOCAL,
      ...STORAGE,
      ...extra,
    });

  function manifiestoDe(n: string): string {
    const desde = join(carpeta, `desde-${n}`);
    mkdirSync(desde, { recursive: true });
    writeFileSync(
      join(desde, 'manifiesto.json'),
      JSON.stringify({ negocio: { id: ID, slug: 'x' }, tablas: [] }),
    );
    return desde;
  }
  const importar = (n: string, extra: Record<string, string>, args: readonly string[] = []) =>
    correr(
      'importar-negocio.mjs',
      [
        '--desde',
        manifiestoDe(n),
        '--id',
        ID,
        '--base',
        LOCAL,
        '--aplicar',
        '--confirmo',
        'x',
        ...args,
      ],
      { ...STORAGE, ...extra },
    );

  it('exportar: un almacén de otro cliente se niega por nombre, después de la base y sin red', () => {
    const r = exportar('ajeno', { STORAGE_ENDPOINT: ALMACEN_AJENO });
    expect(r.texto).toContain(ETIQUETA_LOCAL);
    expect(r.texto).toMatch(/✗ .*otro cliente/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(2);
  });

  it('exportar: un almacén del maestro con una base local se niega diciendo los dos', () => {
    const r = exportar('maestro', { STORAGE_ENDPOINT: ALMACEN_MAESTRO });
    expect(r.texto).toMatch(/✗ .*almacén.*maestro.*base.*local/is);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(2);
  });

  it('exportar: un almacén local con la base local dice «Archivos:» antes de tocar la base', () => {
    const r = exportar('local', { STORAGE_ENDPOINT: ALMACEN_LOCAL });
    expect(r.texto).toMatch(/Archivos: localhost:9000/);
    expect(r.texto.indexOf('Archivos:')).toBeGreaterThan(r.texto.indexOf(ETIQUETA_LOCAL));
    expect(r.texto).not.toMatch(/✗ .*almac/i);
  });

  it('exportar --sin-archivos no mira el almacén', () => {
    const r = exportar('sin', { STORAGE_ENDPOINT: ALMACEN_AJENO }, ['--sin-archivos']);
    expect(r.texto).not.toMatch(/otro cliente/);
    expect(r.texto).not.toContain('Archivos:');
  });

  it('importar: un almacén de otro cliente se niega antes de conectar', () => {
    const r = importar('ajeno', { STORAGE_ENDPOINT: ALMACEN_AJENO });
    expect(r.texto).toMatch(/✗ .*otro cliente/);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(2);
  });

  it('importar: el almacén del maestro con una base local se niega diciendo los dos', () => {
    const r = importar('maestro', { STORAGE_ENDPOINT: ALMACEN_MAESTRO });
    expect(r.estado).toBe(2);
    expect(r.texto).toMatch(/✗ /);
  });

  it('importar: un almacén local con la base local lo dice', () => {
    const r = importar('local', { STORAGE_ENDPOINT: ALMACEN_LOCAL });
    expect(r.texto).toMatch(/Archivos: localhost:9000/);
  });

  it('importar a una carpeta (--archivos-destino) no mira el almacén', () => {
    const r = importar('carpeta', { STORAGE_ENDPOINT: ALMACEN_AJENO }, [
      '--archivos-destino',
      join(carpeta, 'dest'),
    ]);
    expect(r.texto).not.toContain('Archivos:');
  });
});
