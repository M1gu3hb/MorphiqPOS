import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

import { rutaDeLaCli } from '../verificacion/cli-supabase.ts';

import { emitirTanda, exigirVinculoDelMaestro, migrarVinculado, resolverCli } from './ejecutor.ts';

/**
 * PAR-2.L8C · L8C-5 · `migrarVinculado` no confía en que la CLI «haga lo correcto»:
 * - pasa SIEMPRE el ref explícito (`--linked --project-ref <maestro>`) en cada llamada;
 * - antes de aplicar, el vínculo guardado de la máquina (`supabase/.temp/project-ref`), si existe,
 *   tiene que ser el del maestro;
 * - `SUPABASE_CLI_PATH` sólo vale si apunta a un archivo que existe y que se llama `supabase` o
 *   `supabase.exe`;
 * - y dice el ref y la ruta de la CLI antes de aplicar.
 * La CLI es SIMULADA: una copia de node con un precargador que registra los argumentos y contesta
 * con un ledger vacío. Sin red.
 */
// Lanza procesos (la CLI simulada es una copia de node): con la máquina cargada tarda más de 5 s.
vi.setConfig({ testTimeout: 90_000 });

const EJECUTOR = fileURLToPath(new URL('./ejecutor.ts', import.meta.url));
const NOMBRE_DE_LA_CLI = process.platform === 'win32' ? 'supabase.exe' : 'supabase';

const ignorar = (): void => undefined;

let carpeta = '';
let cliSimulada = '';
let registro = '';
let precargador = '';

beforeAll(() => {
  carpeta = mkdtempSync(join(tmpdir(), 'morphiqpos-cli-simulada-'));
  cliSimulada = join(carpeta, NOMBRE_DE_LA_CLI);
  copyFileSync(process.execPath, cliSimulada);
  chmodSync(cliSimulada, 0o755);
  registro = join(carpeta, 'llamadas.jsonl');
  precargador = join(carpeta, 'simulada.cjs');
  writeFileSync(
    precargador,
    [
      "const fs = require('node:fs');",
      "fs.appendFileSync(process.env.CLI_SIMULADA_REGISTRO, JSON.stringify(process.argv.slice(2)) + '\\n');",
      'process.stdout.write(\'{"rows":[]}\');',
      'process.exit(0);',
    ].join('\n'),
    'utf8',
  );
  // La primera ejecución de un .exe recién copiado puede tardar decenas de segundos (el antivirus lo
  // revisa): se calienta aquí, con holgura, y no dentro de la comprobación `--version` de resolverCli.
  spawnSync(cliSimulada, ['--version'], { timeout: 110_000 });
}, 120_000);

afterAll(() => {
  if (carpeta !== '' && carpeta.includes('morphiqpos-cli-simulada-')) {
    rmSync(carpeta, { recursive: true, force: true });
  }
});

function llamadasRegistradas(): string[][] {
  if (!existsSync(registro)) return [];
  return readFileSync(registro, 'utf8')
    .split('\n')
    .filter((linea) => linea !== '')
    .map((linea) => JSON.parse(linea) as string[]);
}

async function conLaCliSimulada<T>(trabajo: () => T | Promise<T>): Promise<T> {
  const antes = {
    opciones: process.env['NODE_OPTIONS'],
    registro: process.env['CLI_SIMULADA_REGISTRO'],
  };
  rmSync(registro, { force: true });
  process.env['NODE_OPTIONS'] = `--require=${precargador.replaceAll('\\', '/')}`;
  process.env['CLI_SIMULADA_REGISTRO'] = registro;
  try {
    return await trabajo();
  } finally {
    for (const [clave, valor] of [
      ['NODE_OPTIONS', antes.opciones],
      ['CLI_SIMULADA_REGISTRO', antes.registro],
    ] as const) {
      if (valor === undefined) Reflect.deleteProperty(process.env, clave);
      else process.env[clave] = valor;
    }
  }
}

describe('resolverCli · SUPABASE_CLI_PATH sólo vale si es la CLI', () => {
  it('sin ruta, la CLI del PATH (la ruta; que conteste una versión lo prueba cli-supabase.test)', () => {
    expect(rutaDeLaCli(undefined)).toBe('supabase');
  });

  it('una ruta que no existe se niega', () => {
    expect(() => resolverCli(join(carpeta, 'no-existe', NOMBRE_DE_LA_CLI))).toThrow(
      /no existe|CLI/,
    );
  });

  it('un archivo que existe pero NO se llama supabase se niega (cualquier otro ejecutable)', () => {
    expect(existsSync(process.execPath)).toBe(true);
    expect(basename(process.execPath).toLowerCase()).not.toMatch(/^supabase(\.exe)?$/);
    expect(() => resolverCli(process.execPath)).toThrow(/supabase/);
  });

  it('un archivo que existe y se llama supabase (o supabase.exe) se acepta', () => {
    expect(resolverCli(cliSimulada)).toBe(cliSimulada);
  });
});

describe('exigirVinculoDelMaestro · el vínculo guardado de la CLI', () => {
  function raizConVinculo(contenido: string | undefined): string {
    const raiz = mkdtempSync(join(carpeta, 'raiz-'));
    if (contenido !== undefined) {
      mkdirSync(join(raiz, 'supabase', '.temp'), { recursive: true });
      writeFileSync(join(raiz, 'supabase', '.temp', 'project-ref'), contenido, 'utf8');
    }
    return raiz;
  }

  it('sin vínculo guardado pasa', () => {
    expect(() => {
      exigirVinculoDelMaestro(raizConVinculo(undefined));
    }).not.toThrow();
  });

  it('con el vínculo del maestro (con salto de línea) pasa', () => {
    expect(() => {
      exigirVinculoDelMaestro(raizConVinculo(`${PROYECTO_DEL_MAESTRO}\n`));
    }).not.toThrow();
  });

  it('con el vínculo de otro proyecto se niega, sin repetirlo', () => {
    const ajeno = PROYECTOS_AJENOS[0] ?? 'zzzzzzzzzzzzzzzzzzzz';
    let mensaje = '';
    try {
      exigirVinculoDelMaestro(raizConVinculo(ajeno));
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(/vinculado/);
    expect(mensaje).not.toContain(ajeno);
  });

  it('con un vínculo vacío o ilegible se niega (falla cerrado)', () => {
    expect(() => {
      exigirVinculoDelMaestro(raizConVinculo(''));
    }).toThrow(/vinculado/);
    expect(() => {
      exigirVinculoDelMaestro(raizConVinculo('%%%'));
    }).toThrow(/vinculado/);
  });
});

describe('migrarVinculado con una CLI simulada', () => {
  it('pasa el ref explícito del maestro en CADA llamada y dice el ref y la CLI', async () => {
    const dicho: string[] = [];
    await conLaCliSimulada(() =>
      migrarVinculado({
        projectRef: PROYECTO_DEL_MAESTRO,
        cliPath: cliSimulada,
        ensayo: true,
        informar: (texto) => dicho.push(texto),
      }),
    );
    const llamadas = llamadasRegistradas();
    expect(llamadas.length).toBeGreaterThanOrEqual(2);
    for (const argumentos of llamadas) {
      const i = argumentos.indexOf('--project-ref');
      expect(i).toBeGreaterThan(-1);
      expect(argumentos[i + 1]).toBe(PROYECTO_DEL_MAESTRO);
      expect(argumentos).toContain('--linked');
    }
    const texto = dicho.join('\n');
    expect(texto).toContain(PROYECTO_DEL_MAESTRO);
    expect(texto).toContain(cliSimulada);
  });

  it('un ref que no es el del maestro se niega ANTES de lanzar la CLI', async () => {
    await expect(
      conLaCliSimulada(() =>
        migrarVinculado({
          projectRef: 'zzzzzzzzzzzzzzzzzzzz',
          cliPath: cliSimulada,
          ensayo: true,
          informar: ignorar,
        }),
      ),
    ).rejects.toThrow(/no es el del maestro/);
    expect(llamadasRegistradas()).toEqual([]);
  });

  it('un ejecutable que no se llama supabase se niega ANTES de lanzarlo', async () => {
    await expect(
      conLaCliSimulada(() =>
        migrarVinculado({
          projectRef: PROYECTO_DEL_MAESTRO,
          cliPath: process.execPath,
          ensayo: true,
          informar: ignorar,
        }),
      ),
    ).rejects.toThrow(/supabase/);
    expect(llamadasRegistradas()).toEqual([]);
  });

  it('el vínculo y la CLI se comprueban y se dicen ANTES de la primera llamada a la CLI', () => {
    const fuente = readFileSync(EJECUTOR, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    const cuerpo = fuente.slice(fuente.indexOf('export function migrarVinculado('));
    const primera = cuerpo.search(/ejecutarConsultaVinculada\(/);
    expect(primera).toBeGreaterThan(-1);
    for (const antes of [
      /exigirProyectoVinculadoDelMaestro\(/,
      /exigirVinculoDelMaestro\(/,
      /resolverCli\(/,
      /opciones\.informar\(/,
    ]) {
      const donde = cuerpo.search(antes);
      expect(donde, String(antes)).toBeGreaterThan(-1);
      expect(donde, String(antes)).toBeLessThan(primera);
    }
  });
});

describe('el ref del vinculado se normaliza UNA vez (L8D-5)', () => {
  it.each([[` ${PROYECTO_DEL_MAESTRO.toUpperCase()} `], [PROYECTO_DEL_MAESTRO.toUpperCase()]])(
    'con %j la CLI recibe el ref canónico en cada llamada y el aviso lo dice',
    async (crudo) => {
      const dicho: string[] = [];
      await conLaCliSimulada(() =>
        migrarVinculado({
          projectRef: crudo,
          cliPath: cliSimulada,
          ensayo: true,
          informar: (texto) => dicho.push(texto),
        }),
      );
      const llamadas = llamadasRegistradas();
      expect(llamadas.length).toBeGreaterThanOrEqual(2);
      for (const argumentos of llamadas) {
        expect(argumentos[argumentos.indexOf('--project-ref') + 1]).toBe(PROYECTO_DEL_MAESTRO);
      }
      expect(dicho.join(' ')).toContain(`proyecto ${PROYECTO_DEL_MAESTRO}`);
    },
  );
});

describe('emitirTanda no pisa un archivo que ya existe (L8D-8)', () => {
  it('se niega ANTES de abrir ninguna conexión y deja el archivo como estaba', async () => {
    const existente = join(carpeta, 'ya-existe.sql');
    writeFileSync(existente, 'no me pises', 'utf8');
    await expect(emitirTanda({ archivo: existente })).rejects.toThrow(/ya existe/);
    expect(readFileSync(existente, 'utf8')).toBe('no me pises');
  });
});
