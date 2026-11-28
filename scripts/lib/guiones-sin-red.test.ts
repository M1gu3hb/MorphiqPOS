import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it, vi } from 'vitest';

import { PROYECTOS_AJENOS } from '../../packages/contracts/src/negocios/index.ts';

/**
 * PAR-2.L8 · H-030 · «SE NIEGA ANTES DE CONECTAR», probado sin red.
 *
 * Cada guion que abre una conexión se corre como proceso con una cadena que apunta a un host
 * `.invalid` (que no resuelve): si la guarda no actúa, el guion intenta conectar y el error es de
 * red (`ENOTFOUND`, `ECONNREFUSED`, la traza de `pg-pool`). Si actúa, el error es el de la guarda.
 * Esa diferencia es lo que se comprueba, sin tocar ninguna base.
 */

const RAIZ = process.cwd();

// El primer arranque de `node` con TypeScript en frío tarda; el resto, no.
vi.setConfig({ testTimeout: 90_000 });
const carpeta = mkdtempSync(join(tmpdir(), 'guiones-sin-red-'));
afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

const ID = '11111111-2222-4333-8444-555555555555';
const OTRO_CLIENTE = PROYECTOS_AJENOS[1] ?? '';

/** Sin variables PG* ni .env que pongan otra base: sólo lo que la prueba dice. */
function correr(guion: string, args: readonly string[], databaseUrl: string) {
  const entorno: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(process.env)) {
    if (valor !== undefined && !clave.startsWith('PG') && clave !== 'DATABASE_URL') {
      entorno[clave] = valor;
    }
  }
  entorno['DATABASE_URL'] = databaseUrl;
  const r = spawnSync(
    process.execPath,
    ['--conditions=react-server', join('scripts', guion), ...args],
    {
      cwd: RAIZ,
      env: entorno,
      encoding: 'utf8',
      timeout: 60_000,
    },
  );
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

const DE_RED = /ENOTFOUND|ECONNREFUSED|getaddrinfo|EAI_AGAIN|pg-pool|ETIMEDOUT/;
const DE_LA_GUARDA = /sólo se toca|no se toca ni para leer|parámetro/;

function exigirNegadoSinConectar(r: { estado: number; texto: string }) {
  expect(r.texto).not.toMatch(DE_RED);
  expect(r.texto).toMatch(DE_LA_GUARDA);
  expect(r.estado).not.toBe(0);
}

const LOS_SIETE = [
  'configurar-produccion.mjs',
  'dejar-en-ceros.mjs',
  'dia-cero.mjs',
  'limpiar-ventas-de-prueba.mjs',
  'marcar-plataforma.mjs',
  'operacion-real.mjs',
  'renombrar-aparatos.mjs',
];

describe('los 7 guiones que escriben se niegan antes de conectar', () => {
  it.each(LOS_SIETE)('%s · un host que no está en la lista', (guion) => {
    exigirNegadoSinConectar(
      correr(guion, ['--org', 'cualquiera'], 'postgres://u:p@h.invalid:5432/x'),
    );
  });

  it.each(LOS_SIETE)('%s · el pooler de transacción (6543)', (guion) => {
    exigirNegadoSinConectar(
      correr(guion, ['--org', 'cualquiera'], 'postgres://u:p@h.invalid:6543/x'),
    );
  });
});

describe('dejar-en-ceros · las formas de burlar la guarda', () => {
  const CASOS: readonly (readonly [string, string])[] = [
    ['?port=6543 sobre la base local', 'postgres://u:p@127.0.0.1:5432/x?port=6543'],
    ['?host= que manda sobre el host de la URL', 'postgres://u:p@h.invalid:5432/x?host=127.0.0.1'],
    [
      'el proyecto del cliente en el usuario',
      `postgres://postgres.${OTRO_CLIENTE}:p@h.invalid:5432/postgres`,
    ],
    [
      'el proyecto del cliente en el host',
      `postgres://postgres:p@db.${OTRO_CLIENTE}.supabase.co.invalid:5432/postgres`,
    ],
    [
      'el proyecto del cliente en mayúsculas',
      `postgres://postgres.${OTRO_CLIENTE.toUpperCase()}:p@h.invalid:5432/postgres`,
    ],
    [
      'el proyecto del cliente con %xx',
      `postgres://postgres.%${OTRO_CLIENTE.charCodeAt(0).toString(16)}${OTRO_CLIENTE.slice(1)}:p@h.invalid:5432/postgres`,
    ],
    [
      'el proyecto del cliente en las opciones',
      `postgres://postgres:p@h.invalid:5432/postgres?options=project%3D${OTRO_CLIENTE}`,
    ],
    [
      'un host inventado de Supabase',
      'postgres://postgres:p@db.zzzzzzzzzzzzzzzzzzzz.supabase.co:5432/postgres',
    ],
  ];

  it.each(CASOS)('se niega con %s', (_que, cadena) => {
    exigirNegadoSinConectar(correr('dejar-en-ceros.mjs', ['--org', 'cualquiera'], cadena));
  });
});

describe('los demás guiones que abren una conexión pasan por la misma guarda', () => {
  const MALA = 'postgres://u:p@h.invalid:5432/x';

  it('sembrar-demos.mjs se niega con mensaje, no con traza (H-4)', () => {
    const r = correr('sembrar-demos.mjs', [], 'postgres://u:p@127.0.0.1:6543/x');
    exigirNegadoSinConectar(r);
    expect(r.texto).not.toMatch(/\n\s+at /);
  });

  it('sembrar-demos.mjs se niega ante el proyecto del cliente', () => {
    exigirNegadoSinConectar(
      correr(
        'sembrar-demos.mjs',
        [],
        `postgres://postgres.${OTRO_CLIENTE}:p@h.invalid:5432/postgres`,
      ),
    );
  });

  it('sembrar-demos.mjs se niega ante un host que no está en la lista', () => {
    exigirNegadoSinConectar(correr('sembrar-demos.mjs', [], MALA));
  });

  it('exportar-negocio.mjs', () => {
    exigirNegadoSinConectar(
      correr(
        'exportar-negocio.mjs',
        ['--org', 'abc', '--id', ID, '--salida', join(carpeta, 'salida')],
        MALA,
      ),
    );
  });

  it('huella-de-negocios.mjs', () => {
    exigirNegadoSinConectar(
      correr('huella-de-negocios.mjs', ['tomar', '--salida', join(carpeta, 'h.json')], MALA),
    );
  });

  it('importar-negocio.mjs', () => {
    const desde = join(carpeta, 'manifiesto');
    rmSync(desde, { recursive: true, force: true });
    writeFileSync(join(carpeta, 'nada.txt'), '');
    const manifiesto = join(desde, 'manifiesto.json');
    // El manifiesto mínimo: el importador lo lee antes de mirar la base.
    spawnSync(process.execPath, [
      '-e',
      `require('node:fs').mkdirSync(${JSON.stringify(desde)},{recursive:true});` +
        `require('node:fs').writeFileSync(${JSON.stringify(manifiesto)},` +
        `JSON.stringify({version:1,negocio:{id:${JSON.stringify(ID)},slug:'abc'},tablas:[]}))`,
    ]);
    exigirNegadoSinConectar(
      correr('importar-negocio.mjs', ['--desde', desde, '--id', ID, '--base', MALA], MALA),
    );
  });
});

/**
 * PAR-2.L8 · B-8 · `demo-local.mjs --base` pasa por la guarda de la base con origen LOCAL. Corre con
 * el gancho que aborta ante cualquier DNS o socket que no sea de esta máquina (salida 99): si la
 * guarda falla, el proceso muere con 99 o intenta algo local, nunca llega a una base real.
 */
describe('demo-local.mjs --base · la misma guarda, y sólo local', () => {
  const GANCHO = join(RAIZ, 'scripts', 'lib', 'gancho-sin-red.cjs');
  const MAESTRO = 'wyqmzhliurwyxuyxznpb';

  function demo(base: string, entornoExtra: Record<string, string> = {}) {
    const entorno: Record<string, string> = {};
    for (const [clave, valor] of Object.entries(process.env)) {
      if (valor !== undefined && !clave.startsWith('PG') && clave !== 'DATABASE_URL') {
        entorno[clave] = valor;
      }
    }
    const r = spawnSync(
      process.execPath,
      [
        '--conditions=react-server',
        '--require',
        GANCHO,
        join('scripts', 'demo-local.mjs'),
        'preparar',
        '--base',
        base,
      ],
      { cwd: RAIZ, env: { ...entorno, ...entornoExtra }, encoding: 'utf8', timeout: 60_000 },
    );
    return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
  }

  it.each([
    ['?port=6543 sobre el host local', 'postgres://u:p@127.0.0.1:5432/x?port=6543'],
    ['?options= sobre el host local', 'postgres://u:p@127.0.0.1:5432/x?options=-c%20a%3Db'],
    ['?service=', 'postgres://u:p@127.0.0.1:5432/x?service=otro'],
    ['el pooler 6543 en la URL', 'postgres://u:p@127.0.0.1:6543/x'],
    ['un host remoto', 'postgres://u:p@h.invalid:5432/x'],
    [
      'el maestro (lo admite la guarda de los guiones, la demo sólo es local)',
      `postgres://postgres:p@db.${MAESTRO}.supabase.co:5432/postgres`,
    ],
    ['el proyecto de otro cliente', `postgres://postgres.${OTRO_CLIENTE}:p@127.0.0.1:5432/x`],
  ])('se niega con %s, sin intentar red', (_que, base) => {
    const r = demo(base);
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
    expect(r.texto).toMatch(/✗/);
    expect(r.texto).toMatch(/parámetro|ESTA máquina|6543|otro cliente|no está en la lista/);
  });

  it('PGHOST en el entorno la cambiaría: se niega', () => {
    const r = demo('postgres:///x', { PGHOST: 'h.invalid' });
    expect(r.texto).not.toMatch(/INTENTO DE RED/);
    expect(r.estado).toBe(1);
  });

  it('el mensaje no repite texto de la cadena', () => {
    const r = demo('postgres://u:CLAVE?FALSA@127.0.0.1/x');
    expect(r.texto).not.toContain('FALSA');
    expect(r.estado).toBe(1);
  });
});
