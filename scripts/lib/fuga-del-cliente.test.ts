import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  analizar,
  contarLineas,
  esDeProduccion,
  juzgar,
  REGLAS,
  type ExcepcionDeFuga,
} from './fuga-del-cliente.mjs';

/**
 * PAR-2 · lote 10 · La puerta contra la fuga del cliente (`verify:fuga`).
 *
 * Los nombres que la puerta persigue se ARMAN aquí por partes: este archivo es versionado y la
 * puerta lo lee como cualquier otro, y no puede contener el dato que prohíbe.
 */
const NOMBRE = ['Don', 'Poncho'].join(' ');
const SLUG = ['don', 'poncho'].join('-');
const UUID = ['617ec3ad', 'cdc5', '46d4', '8d71', 'a1ed479c496b'].join('-');
const URL_DEL_CLIENTE = `https://pos-${SLUG}.vercel.app`;
const REF_DE_SUPABASE = ['mqlcusx', 'wqrefpfttjjks'].join('');
const RAZON_SOCIAL = ['La', 'Tradicional', 'Barbacoa'].join(' ');
const LUGAR = ['San Lorenzo', ['Atemo', 'aya'].join('')].join(' ');
const COLOR_DE_MARCA = ['#83', '653f'].join('');

function reglaDe(id: string) {
  const regla = REGLAS.find((r) => r.id === id);
  if (regla === undefined) throw new Error(`no hay regla ${id}`);
  return regla;
}

function coincide(id: string, linea: string): boolean {
  return reglaDe(id).regex.test(linea);
}

describe('las expresiones de la puerta', () => {
  it('FUGA-01 atrapa el nombre del cliente en todas sus formas', () => {
    for (const forma of [
      NOMBRE,
      NOMBRE.toUpperCase(),
      SLUG,
      SLUG.replace('-', '_'),
      `POS ${NOMBRE}`,
      ['Don', 'Poncho'].join(''),
      ['DON', 'PONCHO'].join('_'),
    ]) {
      expect(coincide('FUGA-01', `const x = '${forma}';`), forma).toBe(true);
    }
  });

  it('FUGA-01 no se confunde con palabras que sólo se le parecen', () => {
    for (const inocua of ['Don Pedro', 'Doña Ponchita', 'poncho de lana', 'Morphiq POS', 'don']) {
      expect(coincide('FUGA-01', inocua), inocua).toBe(false);
    }
  });

  it('FUGA-05 atrapa la organización, el proyecto de Supabase y sus URLs', () => {
    expect(coincide('FUGA-05', UUID)).toBe(true);
    expect(coincide('FUGA-05', URL_DEL_CLIENTE)).toBe(true);
    expect(coincide('FUGA-05', `postgres://postgres.${REF_DE_SUPABASE}:x@host`)).toBe(true);
    expect(coincide('FUGA-05', 'https://demo-acople-restaurante.vercel.app')).toBe(false);
  });

  it('FUGA-06 atrapa sus colores de marca y su slug entre comillas, y no un hexadecimal cualquiera', () => {
    expect(coincide('FUGA-06', `color: '${COLOR_DE_MARCA}'`)).toBe(true);
    expect(coincide('FUGA-06', `slug = '${SLUG}'`)).toBe(true);
    expect(coincide('FUGA-06', `data-estilo="${SLUG}"`)).toBe(true);
    expect(coincide('FUGA-06', "color: '#3366ff'")).toBe(false);
  });

  it('FUGA-04 atrapa su prefijo de folio como literal y no las referencias de decisión «DP-12»', () => {
    expect(coincide('FUGA-04', "prefijo: 'DP',")).toBe(true);
    expect(coincide('FUGA-04', 'placeholder="DP"')).toBe(true);
    expect(coincide('FUGA-04', "const folio = 'DPC-0102';")).toBe(true);
    // Un ejemplo de formato escrito en un comentario no es un valor fijo.
    expect(contarLineas('// folio DPC-0102 en el corte', reglaDe('FUGA-04').regex, true)).toBe(0);
    expect(contarLineas(' * como se lee: «DP-01001»', reglaDe('FUGA-04').regex, true)).toBe(0);
    // Ni siquiera con el literal entre comillas: es un comentario. Sin la bandera sí cuenta.
    const comentario = "// ejemplo: el prefijo es 'DP'";
    expect(contarLineas(comentario, reglaDe('FUGA-04').regex, true)).toBe(0);
    expect(contarLineas(comentario, reglaDe('FUGA-04').regex, false)).toBe(1);
    expect(coincide('FUGA-04', '// DP-12.1 · los botones de mantenimiento')).toBe(false);
    expect(coincide('FUGA-04', '// DP-D44 decidió esto')).toBe(false);
  });

  it('FUGA-03 atrapa los platillos del cliente entre comillas y no la palabra suelta de un comentario', () => {
    expect(coincide('FUGA-03', "nombre: 'Barbacoa de borrego'")).toBe(true);
    expect(coincide('FUGA-03', 'const platillo = "Consomé grande";')).toBe(true);
    expect(coincide('FUGA-03', '// la barbacoa se vende por kilo')).toBe(false);
  });

  it('FUGA-02 atrapa su razón social y su lugar', () => {
    expect(coincide('FUGA-02', RAZON_SOCIAL)).toBe(true);
    expect(coincide('FUGA-02', LUGAR)).toBe(true);
    expect(coincide('FUGA-02', 'una forma tradicional de cobrar')).toBe(false);
  });
});

describe('qué es código de producción', () => {
  it('lo es el código de apps, packages y scripts', () => {
    expect(esDeProduccion('apps/web/src/marca/nombre-visible.ts')).toBe(true);
    expect(esDeProduccion('packages/app/src/caja/corte/documento.ts')).toBe(true);
    expect(esDeProduccion('scripts/dia-cero.mjs')).toBe(true);
  });

  it('no lo son las pruebas, el QA ni la utilería de pruebas', () => {
    for (const ruta of [
      'apps/web/src/marca/nombre-visible.test.ts',
      'pruebas/e2e/caja.spec.ts',
      'qa/simulador/candado.ts',
      'packages/app/src/qa-final/pruebas/mundo.ts',
      'docs/algo.md',
      'scripts/aspecto-permitido.json',
    ]) {
      expect(esDeProduccion(ruta), ruta).toBe(false);
    }
  });
});

describe('contar y analizar', () => {
  it('cuenta líneas, no coincidencias: dos en una línea son una', () => {
    expect(contarLineas(`${NOMBRE} y ${NOMBRE}\nnada\n${NOMBRE}`, reglaDe('FUGA-01').regex)).toBe(
      2,
    );
  });

  it('un platillo del cliente en código de producción cae, y en una prueba no', () => {
    const texto = "const a = 'Barbacoa de horno';";
    const hallazgos = analizar([
      { ruta: 'apps/web/src/menu.ts', texto },
      { ruta: 'apps/web/src/menu.test.ts', texto },
    ]);
    expect(hallazgos.map((h) => h.ruta)).toEqual(['apps/web/src/menu.ts']);
  });

  it('la historia de la paridad está exenta, y un archivo cualquiera de docs no', () => {
    const texto = `Viene de ${NOMBRE}.`;
    const hallazgos = analizar([
      { ruta: 'docs/paridad-2/ESTADO.md', texto },
      { ruta: 'docs/adr/0002-ruta-a.md', texto },
      { ruta: 'ORIGEN-PAR2.md', texto },
      { ruta: 'scripts/paridad-2/mapa.mjs', texto },
      { ruta: 'docs/otra-cosa.md', texto },
    ]);
    expect(hallazgos.map((h) => h.ruta)).toEqual(['docs/otra-cosa.md']);
  });

  it('la lista de excepciones está exenta por su ruta exacta, y ningún otro archivo de scripts', () => {
    const texto = `Viene de ${NOMBRE}.`;
    const hallazgos = analizar([
      { ruta: 'scripts/fuga-del-cliente.excepciones.json', texto },
      { ruta: 'scripts/fuga-del-cliente.excepciones.json.bak', texto },
      { ruta: 'scripts/otra-lista.json', texto },
    ]);
    expect(hallazgos.map((h) => h.ruta)).toEqual([
      'scripts/fuga-del-cliente.excepciones.json.bak',
      'scripts/otra-lista.json',
    ]);
  });
});

function excepcion(parcial: Partial<ExcepcionDeFuga>): ExcepcionDeFuga {
  return {
    archivo: 'apps/web/src/a.ts',
    regla: 'FUGA-01',
    maximo: 1,
    porque: 'Comentario de procedencia de una decisión ya tomada, sin efecto en el código.',
    ...parcial,
  };
}

describe('juzgar', () => {
  const hallazgo = { ruta: 'apps/web/src/a.ts', regla: 'FUGA-01', cuenta: 1, ejemplo: '…' };

  it('un hallazgo sin excepción es un fallo', () => {
    expect(juzgar([hallazgo], [])).toHaveLength(1);
  });

  it('con su excepción exacta no hay fallo', () => {
    expect(juzgar([hallazgo], [excepcion({})])).toEqual([]);
  });

  it('si el archivo crece, falla aunque tenga excepción (una fuga nueva no cabe en la vieja)', () => {
    const fallos = juzgar([{ ...hallazgo, cuenta: 2 }], [excepcion({})]);
    expect(fallos).toHaveLength(1);
    expect(fallos[0]).toMatch(/creció/);
  });

  it('si el archivo se limpia, la excepción debe bajar o irse: la lista sólo puede encogerse', () => {
    expect(juzgar([{ ...hallazgo, cuenta: 1 }], [excepcion({ maximo: 3 })])[0]).toMatch(/bajó/);
    expect(juzgar([], [excepcion({})])[0]).toMatch(/sobra/);
  });

  it('una excepción sin motivo, sin número o por carpeta se rechaza', () => {
    expect(juzgar([hallazgo], [excepcion({ porque: 'viejo' })]).join('\n')).toMatch(
      /no dice por qué/,
    );
    expect(juzgar([hallazgo], [excepcion({ maximo: 0 })]).join('\n')).toMatch(/número exacto/);
    expect(juzgar([], [excepcion({ archivo: 'apps/web/src/' })]).join('\n')).toMatch(/carpeta/);
    expect(juzgar([], [excepcion({ archivo: 'apps/**/a.ts' })]).join('\n')).toMatch(/comodín/);
  });

  it('una excepción de otra regla no cubre esta', () => {
    expect(juzgar([hallazgo], [excepcion({ regla: 'FUGA-06' })]).length).toBeGreaterThan(0);
  });
});

/**
 * La puerta de verdad, sobre un repositorio de juguete: un archivo de producción con el nombre
 * del cliente la pone roja, y el mismo árbol limpio la deja en verde. Es el mutante de la puerta.
 */
describe('verify:fuga sobre un repositorio de juguete', () => {
  const raiz = resolve(__dirname, '..', '..');

  function correr(carpeta: string): { codigo: number; salida: string } {
    try {
      const salida = execFileSync(
        process.execPath,
        [join(carpeta, 'scripts', 'verificar-fuga-del-cliente.mjs')],
        { cwd: carpeta, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );
      return { codigo: 0, salida };
    } catch (error) {
      const e = error as { status?: number; stderr?: string; stdout?: string };
      return { codigo: e.status ?? 1, salida: `${e.stdout ?? ''}${e.stderr ?? ''}` };
    }
  }

  function armar(): string {
    const carpeta = mkdtempSync(join(tmpdir(), 'fuga-'));
    cpSync(
      join(raiz, 'scripts', 'verificar-fuga-del-cliente.mjs'),
      join(carpeta, 'scripts', 'verificar-fuga-del-cliente.mjs'),
    );
    cpSync(
      join(raiz, 'scripts', 'lib', 'fuga-del-cliente.mjs'),
      join(carpeta, 'scripts', 'lib', 'fuga-del-cliente.mjs'),
    );
    writeFileSync(
      join(carpeta, 'scripts', 'fuga-del-cliente.excepciones.json'),
      '{"excepciones":[]}',
    );
    writeFileSync(join(carpeta, 'package.json'), '{"type":"module"}');
    execFileSync('git', ['init', '-q'], { cwd: carpeta });
    return carpeta;
  }

  function versionar(carpeta: string, ruta: string, texto: string): void {
    const destino = join(carpeta, ruta);
    execFileSync(process.execPath, [
      '-e',
      `require('node:fs').mkdirSync(require('node:path').dirname(${JSON.stringify(destino)}),{recursive:true})`,
    ]);
    writeFileSync(destino, texto);
    execFileSync('git', ['add', '-f', ruta], { cwd: carpeta });
  }

  it('limpio pasa; con el nombre sembrado en producción, falla señalando el archivo', () => {
    if (!existsSync(join(raiz, 'scripts', 'verificar-fuga-del-cliente.mjs'))) return;
    const carpeta = armar();
    try {
      versionar(carpeta, 'apps/web/src/marca.ts', "export const NOMBRE = 'Morphiq POS';\n");
      expect(correr(carpeta).codigo).toBe(0);

      versionar(carpeta, 'apps/web/src/marca.ts', `export const NOMBRE = '${NOMBRE}';\n`);
      const rojo = correr(carpeta);
      expect(rojo.codigo).toBe(1);
      expect(rojo.salida).toContain('apps/web/src/marca.ts');
      expect(rojo.salida).toContain('FUGA-01');

      versionar(
        carpeta,
        'apps/web/src/marca.ts',
        `export const NOMBRE = 'Morphiq POS'; // ${NOMBRE.toLowerCase()}\n`,
      );
      expect(correr(carpeta).codigo).toBe(1);

      versionar(carpeta, 'apps/web/src/marca.ts', "export const NOMBRE = 'Morphiq POS';\n");
      expect(correr(carpeta).codigo).toBe(0);
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  it('el script y su lista de excepciones existen y la lista es JSON con «excepciones»', () => {
    const lista = JSON.parse(
      readFileSync(join(raiz, 'scripts', 'fuga-del-cliente.excepciones.json'), 'utf8'),
    ) as {
      excepciones: unknown;
    };
    expect(Array.isArray(lista.excepciones)).toBe(true);
  });
});
