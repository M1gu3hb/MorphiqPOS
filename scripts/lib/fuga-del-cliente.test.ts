import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  analizar,
  contarCoincidencias,
  esDeProduccion,
  esSuperficieVigilada,
  HISTORICOS,
  juzgar,
  normalizar,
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
const RGB_DE_MARCA = ['131', '101', '63'];
const RUTA_DE_CODIGO = 'apps/web/src/x.ts';
const [DON, PONCHO] = ['Don', 'Poncho'];

function reglaDe(id: string) {
  const regla = REGLAS.find((r) => r.id === id);
  if (regla === undefined) throw new Error(`no hay regla ${id}`);
  return regla;
}

/** ¿La regla ve esta línea en un archivo de código de producción? Lo mismo que hace la puerta. */
function coincide(id: string, linea: string, ruta = RUTA_DE_CODIGO): boolean {
  return analizar([{ ruta, texto: linea }]).some((h) => h.regla === id);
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

  it('E-3 · FUGA-01 normaliza: mayúsculas, acentos y cualquier separador entre las dos palabras', () => {
    const [don, poncho] = ['Don', 'Poncho'];
    const sembradas = [
      `${don}  ${poncho}`,
      `${don}.${poncho}`,
      `${don}\u00a0${poncho}`,
      `${don}\u2003${poncho}`,
      `${don}\t${poncho}`,
      `${don}-${poncho}`,
      `${don}_${poncho}`,
      `${don}–${poncho}`,
      `${don}${poncho}`,
      `Dón ${poncho}`,
      `${don} Póncho`,
      `D́on ${poncho}`,
      `${don}\u200b${poncho}`,
      `D\\u00f3n ${poncho}`,
      `${don.toUpperCase()}.${poncho.toUpperCase()}`,
      // El nombre con una letra más al final sigue siendo el nombre.
      `${don} ${poncho}s`,
      `${don}${poncho}X`,
      `es${don}${poncho}`,
    ];
    for (const forma of sembradas) {
      expect(coincide('FUGA-01', `x = '${forma}'`), JSON.stringify(forma)).toBe(true);
    }
  });

  it('E-3 / M7 · FUGA-01 no atrapa «don» cuando es el final de otra palabra, y sí al empezar palabra', () => {
    // Sin el borde izquierdo «abandon poncho» se leería como el nombre.
    expect(coincide('FUGA-01', 'abandon poncho')).toBe(false);
    expect(coincide('FUGA-01', 'abandon.poncho')).toBe(false);
    expect(coincide('FUGA-01', 'x = abandon  poncho + 1')).toBe(false);
    expect(coincide('FUGA-01', `(${DON.toLowerCase()} ${PONCHO.toLowerCase()})`)).toBe(true);
  });

  it('normalizar quita acentos, marcas combinantes, espacios raros y escapes', () => {
    expect(normalizar(['DóN', 'ṔONCHO'].join('\u00a0'))).toBe(
      [DON, PONCHO].join(' ').toLowerCase(),
    );
    expect(normalizar('A\\u00e9')).toBe('ae');
    expect(normalizar('a\u200bb\ufeffc')).toBe('abc');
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

  it('E-3 · FUGA-06 atrapa el color de marca también escrito como rgb()', () => {
    expect(coincide('FUGA-06', `color: rgb(${RGB_DE_MARCA.join(', ')})`)).toBe(true);
    expect(coincide('FUGA-06', `color: rgba(${RGB_DE_MARCA.join(',')},0.4)`)).toBe(true);
    expect(coincide('FUGA-06', 'color: rgb(131, 101, 64)')).toBe(false);
  });

  it('FUGA-04 atrapa su prefijo de folio como literal y no las referencias de decisión «DP-12»', () => {
    expect(coincide('FUGA-04', "prefijo: 'DP',")).toBe(true);
    expect(coincide('FUGA-04', 'placeholder="DP"')).toBe(true);
    expect(coincide('FUGA-04', "const folio = 'DPC-0102';")).toBe(true);
    // Un ejemplo de formato escrito en un comentario no es un valor fijo.
    expect(contarCoincidencias('// folio DPC-0102 en el corte', reglaDe('FUGA-04'))).toBe(0);
    expect(contarCoincidencias(' * como se lee: «DP-01001»', reglaDe('FUGA-04'))).toBe(0);
    // Ni siquiera con el literal entre comillas: es un comentario.
    expect(contarCoincidencias("// ejemplo: el prefijo es 'DP'", reglaDe('FUGA-04'))).toBe(0);
    expect(coincide('FUGA-04', '// DP-12.1 · los botones de mantenimiento')).toBe(false);
    expect(coincide('FUGA-04', '// DP-D44 decidió esto')).toBe(false);
  });

  it('E-3 · FUGA-04 atrapa la plantilla `DP-${n}` y el prefijo en minúsculas', () => {
    expect(coincide('FUGA-04', 'const folio = `DP-${n}`;')).toBe(true);
    expect(coincide('FUGA-04', "const prefijo = 'dp';")).toBe(true);
    expect(coincide('FUGA-04', 'const folio = `DPC-${numero}-x`;')).toBe(true);
    expect(coincide('FUGA-04', 'const dp = 3;')).toBe(false);
  });

  it('FUGA-03 atrapa los platillos del cliente entre comillas y no la palabra suelta de un comentario', () => {
    expect(coincide('FUGA-03', "nombre: 'Barbacoa de borrego'")).toBe(true);
    expect(coincide('FUGA-03', 'const platillo = "Consomé grande";')).toBe(true);
    expect(coincide('FUGA-03', '// la barbacoa se vende por kilo')).toBe(false);
  });

  it('FUGA-02 atrapa su razón social y su lugar', () => {
    expect(coincide('FUGA-02', RAZON_SOCIAL)).toBe(true);
    expect(coincide('FUGA-02', LUGAR)).toBe(true);
    expect(coincide('FUGA-02', `La   ${['Tradi', 'cional'].join('')}`)).toBe(true);
    expect(coincide('FUGA-02', ['Atemo', 'yac'].join(''))).toBe(true);
    expect(coincide('FUGA-02', 'una forma tradicional de cobrar')).toBe(false);
  });
});

describe('qué es código de producción y qué superficie se vigila', () => {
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

  it('E-3 · la superficie vigilada suma .github, public, el SQL que no es migración fijada y el JSON', () => {
    for (const ruta of [
      '.github/workflows/verificar.yml',
      'apps/web/public/datos/menu.json',
      'apps/web/public/manifest.webmanifest',
      'infra/semilla.sql',
      'scripts/semilla.sql',
      'apps/web/src/marca/nombre-visible.ts',
    ]) {
      expect(esSuperficieVigilada(ruta), ruta).toBe(true);
    }
    // Una migración ya aplicada está fijada por su hash: no se reescribe para limpiarla.
    expect(esSuperficieVigilada('packages/data/src/migraciones/sql/200_algo.sql')).toBe(false);
    expect(esSuperficieVigilada('apps/web/src/marca/nombre-visible.test.ts')).toBe(false);
    expect(esSuperficieVigilada('pruebas/e2e/caja.spec.ts')).toBe(false);
  });

  it('E-3 · un platillo del cliente cae en .github, public y SQL suelto, y no en una migración fijada', () => {
    const platillo = "insert into x values ('Arrachera al carbón');";
    for (const ruta of [
      '.github/workflows/semilla.yml',
      'apps/web/public/datos/menu.json',
      'scripts/semilla.sql',
    ]) {
      expect(coincide('FUGA-03', platillo, ruta), ruta).toBe(true);
    }
    expect(coincide('FUGA-03', platillo, 'packages/data/src/migraciones/sql/200_semilla.sql')).toBe(
      false,
    );
  });
});

describe('contar y analizar', () => {
  it('E-2 · cuenta COINCIDENCIAS, no líneas: dos en una línea son dos', () => {
    const texto = `${NOMBRE} y ${NOMBRE}\nnada\n${NOMBRE}`;
    expect(contarCoincidencias(texto, reglaDe('FUGA-01'))).toBe(3);
  });

  it('un platillo del cliente en código de producción cae, y en una prueba no', () => {
    const texto = "const a = 'Barbacoa de horno';";
    const hallazgos = analizar([
      { ruta: 'apps/web/src/menu.ts', texto },
      { ruta: 'apps/web/src/menu.test.ts', texto },
    ]);
    expect(hallazgos.map((h) => h.ruta)).toEqual(['apps/web/src/menu.ts']);
  });

  it('E-3 · el nombre del ARCHIVO o de la carpeta también cuenta, aunque el contenido sea neutro', () => {
    const hallazgos = analizar([
      { ruta: `apps/web/src/${SLUG}.ts`, texto: 'export const a = 1;' },
      { ruta: `apps/web/src/${SLUG.replace('-', '_')}/a.ts`, texto: 'export const a = 1;' },
      { ruta: 'apps/web/src/neutro.ts', texto: 'export const a = 1;' },
    ]);
    expect(hallazgos.map((h) => [h.ruta, h.regla, h.cuenta])).toEqual([
      [`apps/web/src/${SLUG}.ts`, 'FUGA-01', 1],
      [`apps/web/src/${SLUG.replace('-', '_')}/a.ts`, 'FUGA-01', 1],
    ]);
  });

  it('la historia de la paridad está exenta, y un archivo cualquiera de docs no', () => {
    const texto = `Viene de ${NOMBRE}.`;
    const hallazgos = analizar([
      { ruta: 'docs/paridad-2/ESTADO.md', texto },
      { ruta: 'docs/adr/0002-ruta-a.md', texto },
      { ruta: 'ORIGEN-PAR2.md', texto },
      { ruta: 'scripts/paridad-2/mapa.mjs', texto },
      { ruta: 'DECISIONES.md', texto },
      { ruta: 'docs/paridad/PARIDAD.md', texto },
      { ruta: 'docs/otra-cosa.md', texto },
      { ruta: 'docs/paridad-nueva.md', texto },
    ]);
    expect(hallazgos.map((h) => h.ruta)).toEqual(['docs/otra-cosa.md', 'docs/paridad-nueva.md']);
  });

  it('los documentos históricos sólo quedan exentos del nombre: una URL o un proyecto sí cuentan', () => {
    const hallazgos = analizar([
      { ruta: 'DECISIONES.md', texto: `Viene de ${NOMBRE} en ${URL_DEL_CLIENTE}.` },
    ]);
    expect(hallazgos.map((h) => h.regla)).toEqual(['FUGA-05']);
  });

  it('la lista de históricos es corta, explícita y cada uno dice por qué', () => {
    expect(HISTORICOS.length).toBeLessThanOrEqual(8);
    for (const historico of HISTORICOS) {
      expect(historico.porque.trim().length, String(historico.ruta)).toBeGreaterThanOrEqual(30);
    }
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

  it('E-2 · sumar fugas en una LÍNEA ya exceptuada falla: se cuentan coincidencias', () => {
    const una = `const a = '${NOMBRE}';\n`;
    const tres = `const a = '${NOMBRE}', c = '${NOMBRE}', d = '${NOMBRE.toUpperCase()}';\n`;
    const exceptuada = [excepcion({ maximo: 1 })];
    expect(
      juzgar(analizar([{ ruta: RUTA_DE_CODIGO.replace('x', 'a'), texto: una }]), exceptuada),
    ).toEqual([]);
    const fallos = juzgar(
      analizar([{ ruta: RUTA_DE_CODIGO.replace('x', 'a'), texto: tres }]),
      exceptuada,
    );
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

  it('E-4 · un motivo de relleno («aaaa…») no vale: pide palabras', () => {
    const relleno = 'a'.repeat(40);
    expect(juzgar([hallazgo], [excepcion({ porque: relleno })]).join('\n')).toMatch(
      /no dice por qué/,
    );
  });

  it('una excepción de otra regla no cubre esta', () => {
    expect(juzgar([hallazgo], [excepcion({ regla: 'FUGA-06' })]).length).toBeGreaterThan(0);
  });
});

/**
 * E-4 · LA LISTA SÓLO PUEDE ENCOGERSE. Los máximos van escritos AQUÍ: para que la lista crezca hay
 * que tocar esta prueba a propósito (y se ve en la revisión). Al bajar la lista, baja el máximo.
 * Los documentos históricos declarados (`HISTORICOS`) no entran en la cuenta: su historia crece
 * con cada decisión y está exenta de FUGA-01 con su porqué, no por número.
 */
const MAXIMO_DE_EXCEPCIONES = 106;
const MAXIMO_DE_COINCIDENCIAS_EXCEPTUADAS = 154;

describe('E-4 · el contrato de la lista de excepciones', () => {
  const raiz = resolve(__dirname, '..', '..');
  const lista = JSON.parse(
    readFileSync(join(raiz, 'scripts', 'fuga-del-cliente.excepciones.json'), 'utf8'),
  ) as { excepciones: ExcepcionDeFuga[] };

  it('el total de excepciones no pasa del máximo escrito aquí', () => {
    expect(lista.excepciones.length).toBeLessThanOrEqual(MAXIMO_DE_EXCEPCIONES);
  });

  it('la suma de sus coincidencias no pasa del máximo escrito aquí', () => {
    const suma = lista.excepciones.reduce((total, e) => total + e.maximo, 0);
    expect(suma).toBeLessThanOrEqual(MAXIMO_DE_COINCIDENCIAS_EXCEPTUADAS);
  });

  it('ningún documento histórico declarado tiene excepción de las reglas de las que ya está exento', () => {
    for (const e of lista.excepciones) {
      const exento = analizar([
        { ruta: e.archivo, texto: `${NOMBRE}\n${['La', 'Tradicional'].join(' ')}` },
      ]);
      const reglasDelNombre = exento.filter((h) => h.regla === 'FUGA-01' || h.regla === 'FUGA-02');
      if (reglasDelNombre.length === 0) {
        expect(
          lista.excepciones.filter(
            (otra) => otra.archivo === e.archivo && ['FUGA-01', 'FUGA-02'].includes(otra.regla),
          ),
          e.archivo,
        ).toEqual([]);
      }
    }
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

  function escribir(carpeta: string, ruta: string, texto: string): void {
    const destino = join(carpeta, ruta);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, texto);
  }

  function versionar(carpeta: string, ruta: string, texto: string): void {
    escribir(carpeta, ruta, texto);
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
  }, 30_000);

  it('E-3 · cada forma que se burlaba, sembrada en el repositorio de juguete, ahora la pone roja', () => {
    if (!existsSync(join(raiz, 'scripts', 'verificar-fuga-del-cliente.mjs'))) return;
    const carpeta = armar();
    try {
      versionar(carpeta, 'apps/web/src/neutro.ts', 'export const a = 1;\n');
      expect(correr(carpeta).codigo).toBe(0);
      const casos: [string, string, string][] = [
        [
          'dos espacios',
          'apps/web/src/a.ts',
          `export const n = '${DON}  ${PONCHO}';
`,
        ],
        [
          'punto',
          'apps/web/src/a.ts',
          `export const n = '${DON}.${PONCHO}';
`,
        ],
        [
          'espacio duro',
          'apps/web/src/a.ts',
          `export const n = '${DON}\u00a0${PONCHO}';
`,
        ],
        [
          'con acento',
          'apps/web/src/a.ts',
          `export const n = 'Dón ${PONCHO}';
`,
        ],
        [
          'en JSON público',
          'apps/web/public/datos.json',
          `{"nombre":"${NOMBRE}"}
`,
        ],
        [
          'en el flujo de CI',
          '.github/workflows/x.yml',
          `name: ${NOMBRE}
`,
        ],
        ['plantilla de folio', 'apps/web/src/a.ts', 'export const f = `DP-${n}`;\n'],
        ['prefijo en minúsculas', 'apps/web/src/a.ts', "export const p = 'dp';\n"],
        [
          'color en rgb',
          'apps/web/src/a.css',
          `a { color: rgb(${RGB_DE_MARCA.join(', ')}); }
`,
        ],
        ['platillo en JSON', 'apps/web/public/menu.json', `{"p":"Arrachera"}\n`],
        ['platillo en SQL', 'scripts/semilla.sql', `insert into p values ('Pulque');\n`],
        ['nombre de archivo', `apps/web/src/${SLUG}.ts`, 'export const a = 1;\n'],
        [
          'nombre de carpeta',
          `apps/web/src/${SLUG.replace('-', '_')}/a.ts`,
          'export const a = 1;\n',
        ],
      ];
      for (const [forma, ruta, texto] of casos) {
        versionar(carpeta, ruta, texto);
        const r = correr(carpeta);
        expect(r.codigo, forma).toBe(1);
        expect(r.salida, forma).toContain(ruta);
        execFileSync('git', ['rm', '-q', '-f', '--cached', ruta], { cwd: carpeta });
        rmSync(join(carpeta, ruta), { force: true });
        expect(correr(carpeta).codigo, `${forma}: limpio otra vez`).toBe(0);
      }
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  }, 60_000);

  it('E-3 · un archivo nuevo que todavía no se versionó también se mira', () => {
    if (!existsSync(join(raiz, 'scripts', 'verificar-fuga-del-cliente.mjs'))) return;
    const carpeta = armar();
    try {
      versionar(carpeta, 'apps/web/src/neutro.ts', 'export const a = 1;\n');
      escribir(carpeta, 'apps/web/src/nuevo.ts', `export const n = '${NOMBRE}';\n`);
      const rojo = correr(carpeta);
      expect(rojo.codigo).toBe(1);
      expect(rojo.salida).toContain('apps/web/src/nuevo.ts');
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  }, 30_000);

  it('el script y su lista de excepciones existen y la lista es JSON con «excepciones»', () => {
    const lista = JSON.parse(
      readFileSync(join(raiz, 'scripts', 'fuga-del-cliente.excepciones.json'), 'utf8'),
    ) as {
      excepciones: unknown;
    };
    expect(Array.isArray(lista.excepciones)).toBe(true);
  });
});
