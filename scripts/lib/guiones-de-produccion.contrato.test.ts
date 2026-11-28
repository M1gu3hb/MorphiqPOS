import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2.L8 · H-024 · CONTRATO ESTÁTICO de los guiones de producción.
 *
 * Los guiones que borran o reescriben datos de un negocio pasan TODOS por la guarda compartida
 * (`lib/guarda-de-negocio.mjs`); ninguno trae un valor de un cliente; ninguno recibe un PIN; y los de
 * la mudanza y la huella comparten la guarda de la base. La prueba lee el código real: si alguien
 * escribe un guion nuevo que ejecuta comandos de la aplicación sin la guarda, se pone roja.
 */

/** Las clases que declara un guion: lo que hay entre los corchetes de `clases: [...]`. */
const CLASES_DECLARADAS = /clases: \[([^\]]*)\]/;

const SCRIPTS = join(process.cwd(), 'scripts');
const leer = (...ruta: string[]): string => readFileSync(join(SCRIPTS, ...ruta), 'utf8');

/** El código sin comentarios de bloque ni de línea (los comentarios cuentan su historia). */
function codigo(texto: string): string {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((linea) => linea.replace(/^\s*\/\/.*$/, ''))
    .join('\n');
}

/** Los guiones que escriben en un negocio de la base compartida y por eso pasan por la guarda. */
const CON_GUARDA = [
  'configurar-produccion.mjs',
  'dejar-en-ceros.mjs',
  'dia-cero.mjs',
  'limpiar-ventas-de-prueba.mjs',
  'marcar-plataforma.mjs',
  'operacion-real.mjs',
  'renombrar-aparatos.mjs',
] as const;

/**
 * Los que ejecutan comandos de la aplicación y NO usan la guarda, con su razón. Una entrada nueva aquí
 * es una decisión que se explica.
 */
const EXENTOS: Readonly<Record<string, string>> = {
  'sembrar-demos.mjs':
    'repone las demos con `resetear_demo` y sólo acepta lo que está en DEMOS por ID (exigirDemo); la CI lo corre sin banderas',
};

const ESCRITORES_DE_BASE = readdirSync(SCRIPTS)
  .filter((f) => f.endsWith('.mjs') && !f.startsWith('verificar-'))
  .filter((f) => leer(f).includes('produccion.ts'));

describe('todo guion que ejecuta comandos de la aplicación pasa por la guarda', () => {
  it('los escritores de la base son los de la lista, más los exentos con su razón', () => {
    const conocidos = new Set<string>([...CON_GUARDA, ...Object.keys(EXENTOS)]);
    expect(ESCRITORES_DE_BASE.filter((f) => !conocidos.has(f))).toEqual([]);
  });

  for (const guion of CON_GUARDA) {
    describe(guion, () => {
      const fuente = leer(guion);
      const limpio = codigo(fuente);

      it('importa la guarda y la usa', () => {
        expect(fuente).toMatch(/from '\.\/lib\/guarda-de-negocio\.mjs'/);
        expect(limpio).toMatch(/correrGuion\(/);
      });

      it('no tiene `--org` con valor por omisión ni lo lee a mano', () => {
        expect(limpio).not.toMatch(/argumento\(\s*'org'/);
        expect(limpio).not.toMatch(/--org', *'/);
      });

      it('no trae nada de Don Poncho: ni su slug, ni «DP», ni su lista de ajenos', () => {
        expect(limpio).not.toMatch(/don-poncho/i);
        expect(limpio).not.toMatch(/['"«]DP['"»]/);
        expect(limpio).not.toMatch(/negocioAjeno|NEGOCIOS_DE_PRUEBA/);
      });

      it('no decide con la lista ancha «reales o demos»', () => {
        expect(limpio).not.toMatch(/\[\.\.\.NEGOCIOS_REALES, \.\.\.DEMOS\]/);
      });

      it('no recibe un PIN por argumento ni conserva --en-serio', () => {
        expect(limpio).not.toMatch(/--pin|argumento\(\s*'pin'/);
        expect(limpio).not.toMatch(/--en-serio|enSerio/);
      });

      it('no se conecta por su cuenta: la base se resuelve en la guarda', () => {
        expect(limpio).not.toMatch(
          /new Client\(|exigirConexionDirecta|process\.env\['DATABASE_URL'\]/,
        );
      });
    });
  }

  it.each(['dejar-en-ceros.mjs', 'limpiar-ventas-de-prueba.mjs', 'dia-cero.mjs'])(
    '%s borra dinero: lo declara y nunca sirve a un negocio real',
    (nombre) => {
      const limpio = codigo(leer(nombre));
      expect(limpio).toMatch(/destruyeDinero: true/);
      expect(CLASES_DECLARADAS.exec(limpio)?.[1] ?? '').not.toMatch(/real/);
    },
  );

  it('configurar-produccion tampoco sirve a un negocio real', () => {
    const limpio = codigo(leer('configurar-produccion.mjs'));
    expect(CLASES_DECLARADAS.exec(limpio)?.[1] ?? '').not.toMatch(/real/);
  });

  it('dia-cero no lee el entorno privado ni trae una fecha de otro cliente', () => {
    const limpio = codigo(leer('dia-cero.mjs'));
    expect(limpio).not.toMatch(/_PRIVADO|fase-b\.env|POSTGRES_URL_SESION/);
    expect(limpio).not.toMatch(/20\d\d-\d\d-\d\d/);
  });

  it('configurar-produccion recibe el perfil y no trae valores de arranque fijos', () => {
    const limpio = codigo(leer('configurar-produccion.mjs'));
    expect(limpio).toMatch(/leerPerfil\(/);
    expect(limpio).not.toMatch(/\b1001\b|\b101\b/);
    expect(limpio).not.toMatch(/Caja 1|Caja 2|Almacén principal/);
  });

  it('estado-de-arranque no trae valores de arranque fijos', () => {
    const limpio = codigo(leer('lib', 'estado-de-arranque.mjs'));
    expect(limpio).not.toMatch(/\b1001\b|\b101\b|'DP'|Caja 1|Caja 2/);
  });
});

describe('la guarda de la base se comparte', () => {
  it('la guarda y la mudanza usan `exigirBaseQueSePuedeTocar` (pooler y Confetti)', () => {
    for (const archivo of [
      ['lib', 'guarda-de-negocio.mjs'],
      ['exportar-negocio.mjs'],
      ['importar-negocio.mjs'],
      ['huella-de-negocios.mjs'],
    ]) {
      expect(codigo(leer(...archivo))).toMatch(/exigirBaseQueSePuedeTocar\(/);
    }
  });

  it('importar-negocio escribe sólo con --aplicar y --confirmo', () => {
    const limpio = codigo(leer('importar-negocio.mjs'));
    expect(limpio).toMatch(/--aplicar/);
    expect(limpio).toMatch(/--confirmo/);
  });
});

describe('el menú de Don Poncho no se quedó sin guiones', () => {
  it('no hay librerías de menú sueltas: eran de su carta', () => {
    const lib = readdirSync(join(SCRIPTS, 'lib'));
    for (const huerfano of ['plan-del-menu.mjs', 'leer-el-menu.mjs', 'menu-de-la-hoja.mjs']) {
      expect(lib).not.toContain(huerfano);
    }
  });
});

describe('cada guion tiene su comando npm', () => {
  const paquete = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };
  for (const guion of CON_GUARDA) {
    it(`${guion} se corre con un script de package.json`, () => {
      const existe = Object.values(paquete.scripts).some((orden) =>
        orden.includes(`scripts/${guion}`),
      );
      expect(existe).toBe(true);
    });
  }
});
