import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { analizarConexiones } from './inventario-de-conexiones.mjs';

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
 * Los que ejecutan comandos de la aplicación y NO usan la guarda de negocio (`--org`, `--confirmo`…),
 * con su razón. Una entrada nueva aquí es una decisión que se explica. Todos pasan, eso sí, por la guarda
 * de la BASE (`exigirBaseQueSePuedeTocar`, más abajo).
 */
const EXENTOS: Readonly<Record<string, string>> = {
  'sembrar-demos.mjs':
    'repone las demos con `resetear_demo` y sólo acepta lo que está en DEMOS por ID (exigirDemo); la CI lo corre sin banderas',
};

/** Los guiones que abren una conexión por su cuenta y por eso llaman a la guarda de la base. */
const CON_GUARDA_DE_BASE = [
  'exportar-negocio.mjs',
  'importar-negocio.mjs',
  'huella-de-negocios.mjs',
  'sembrar-demos.mjs',
  'demo-local.mjs',
] as const;

/**
 * Los que tocan una base y NO pasan por `exigirBaseQueSePuedeTocar`, con su razón: arman ellos mismos
 * una URL que sólo puede ser local, o leen por `huella-de-negocios` (que sí la usa).
 */
const BASE_PROPIA: Readonly<Record<string, string>> = {
  'base-desechable.mjs':
    'levanta su propio contenedor y arma una URL localhost; no lee DATABASE_URL',
  'paridad-laptop.mjs':
    'lee la base por huella-de-negocios (tomar) y por emitirTanda; la base la decide ANTES exigirQueEsLaBaseDelMaestro (o exigirQueEsLaBaseLocal), el destino resultante de la guarda',
  'verificar-mutaciones-backend.mjs': 'trabaja sobre un Postgres que él mismo levanta en 127.0.0.1',
};

const ABRE_CONEXION = /new Client\(|new Pool\(|obtenerDb|produccion\.ts/;
const QUE_ABREN_CONEXION = readdirSync(SCRIPTS)
  .filter((f) => f.endsWith('.mjs') && !f.startsWith('verificar-'))
  .filter((f) => ABRE_CONEXION.test(codigo(leer(f))));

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

      it('no trae nada de otro cliente: ni su slug, ni su prefijo, ni su lista de ajenos', () => {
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
  it('todo guion que abre una conexión pasa por la guarda de la base, o dice por qué no', () => {
    const conocidos = new Set<string>([
      ...CON_GUARDA,
      ...CON_GUARDA_DE_BASE,
      ...Object.keys(BASE_PROPIA),
    ]);
    expect(QUE_ABREN_CONEXION.filter((f) => !conocidos.has(f))).toEqual([]);
  });

  it.each(CON_GUARDA_DE_BASE)(
    '%s llama a `exigirBaseQueSePuedeTocar` antes de conectar',
    (guion) => {
      const limpio = codigo(leer(guion));
      const guarda = limpio.search(/exigirBaseQueSePuedeTocar\(/);
      const conecta = limpio.search(/new Client\(|obtenerDb\(|cliente\.ts/);
      expect(guarda).toBeGreaterThanOrEqual(0);
      expect(guarda).toBeLessThan(conecta);
    },
  );

  it('la guarda y la mudanza usan `exigirBaseQueSePuedeTocar` (lista positiva y proyectos ajenos)', () => {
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

describe('el menú del heredado de un cliente no se quedó sin guiones', () => {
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

describe('PAR-2.L8 · lo que se cerró en la revisión, atado al código', () => {
  const arnes = codigo(leer('lib', 'guarda-de-negocio.mjs'));

  it('A6 · el arnés quita el proyecto vinculado del CLI DESPUÉS de comprobar la base y ANTES de conectar', () => {
    const base = arnes.search(/exigirBaseQueSePuedeTocar\(/);
    const quita = arnes.search(/delete process\.env\['MORPHIQPOS_SUPABASE_PROJECT_REF'\]/);
    const conecta = arnes.search(/obtenerDb\(\)/);
    expect(base).toBeGreaterThanOrEqual(0);
    expect(quita).toBeGreaterThan(base);
    expect(quita).toBeLessThan(conecta);
  });

  it('L8C-11 · la guarda de la base no se puede reemplazar por una opción de producción', () => {
    expect(arnes).not.toMatch(/guardaDeBase/);
    expect(arnes).toMatch(/exigirBaseQueSePuedeTocar\(process\.env\['DATABASE_URL'\]\)/);
  });

  it('el arnés busca el negocio por igualdad de slug, no por prefijo', () => {
    expect(arnes).toMatch(/\.where\('slug', '=', banderas\.org\)/);
    expect(arnes).not.toMatch(/'like'|ilike/i);
  });

  it('H5 · marcar-plataforma sólo traduce SIN_DUENO y relanza lo demás', () => {
    const limpio = codigo(leer('marcar-plataforma.mjs'));
    expect(limpio).toMatch(/error instanceof ErrorDeGuarda\s*&&\s*error\.codigo === 'SIN_DUENO'/);
    expect(limpio).toMatch(/throw error;/);
  });

  it.each(['marcar-plataforma.mjs', 'renombrar-aparatos.mjs'])(
    'H-5 · %s sobre un real exige además --negocio-id',
    (guion) => {
      expect(codigo(leer(guion))).toMatch(/exigeNegocioIdEnReal: true/);
    },
  );

  it('H-6 · operacion-real firma con el usuario de plataforma, también al quitar el bloqueo', () => {
    const limpio = codigo(leer('operacion-real.mjs'));
    expect(limpio).toMatch(/await actuarComoPlataforma\(banderas\.persona\)/);
    expect(limpio).not.toMatch(/\bactuarComo\(/);
  });

  it('el ejemplo de perfil dice para qué negocio es y ese negocio no existe', () => {
    const ejemplo = JSON.parse(readFileSync(join(SCRIPTS, 'perfiles', 'ejemplo.json'), 'utf8')) as {
      paraElNegocio?: string;
    };
    expect(ejemplo.paraElNegocio).toBe('negocio-de-ejemplo');
  });

  it('los guiones que no corren en el maestro ya no están (rutas de otro repositorio)', () => {
    const archivos = readdirSync(SCRIPTS);
    expect(archivos).not.toContain('inventariar-configuracion.mjs');
    expect(archivos).not.toContain('generar-guia-cliente.mjs');
  });
});

/**
 * PAR-2.L8 · H-038 y PAR-2.L8C · L8C-10 · EL INVENTARIO DE LO QUE ABRE UNA CONEXIÓN, en `scripts/`, `qa/`, `pruebas/`, `packages/<paquete>/bin` y `apps/web/scripts` (los que existan).
 * Cada archivo que abre una conexión —un cliente, el cliente de la aplicación, o `psql`/`pg_dump`/`supabase`
 * lanzados con `spawn`/`execFile`— llama a la guarda de la base ANTES de la primera conexión y con la MISMA
 * cadena (`inventario-de-conexiones.mjs`, con su prueba de juguete), o queda declarado aquí con su razón.
 */
const RAIZ = process.cwd();

function archivosDe(carpeta: string, salida: string[] = []): string[] {
  if (!existsSync(join(RAIZ, carpeta))) return salida;
  for (const entrada of readdirSync(join(RAIZ, carpeta), { withFileTypes: true })) {
    const ruta = `${carpeta}/${entrada.name}`;
    if (entrada.isDirectory()) {
      if (!['node_modules', 'dist', '.next', 'test-results'].includes(entrada.name)) {
        archivosDe(ruta, salida);
      }
    } else if (/\.(mjs|cjs|ts)$/.test(entrada.name) && !entrada.name.endsWith('.test.ts')) {
      salida.push(ruta);
    }
  }
  return salida;
}

/** Las carpetas del inventario: las fijas y cada `packages/<paquete>/bin` que exista. */
const CARPETAS = [
  'scripts',
  'qa',
  'pruebas',
  'apps/web/scripts',
  ...readdirSync(join(RAIZ, 'packages'))
    .map((paquete) => `packages/${paquete}/bin`)
    .filter((carpeta) => existsSync(join(RAIZ, carpeta))),
];

/** Los que abren una conexión y NO llaman a la guarda de la base, con su razón. Una entrada nueva se explica. */
const CONEXION_PROPIA: Readonly<Record<string, string>> = {
  'scripts/base-desechable.mjs':
    'levanta su propio contenedor y arma una URL localhost; no lee DATABASE_URL',
  'scripts/venta/mutaciones.mjs':
    'sólo contiene TEXTO de una mutación (obtenerDb dentro de una cadena): no abre nada',
  'scripts/paridad-laptop.mjs':
    'lee la base por huella-de-negocios y por emitirTanda, ambas tras exigirQueEsLaBaseDelMaestro (o exigirQueEsLaBaseLocal) sobre DATABASE_URL; el CLI de Supabase sólo se lanza con --version',
  'scripts/verificar-mutaciones-backend.mjs':
    'lanza node/vitest sobre copias mutadas del código; nombra psql y supabase sólo dentro de textos de mutación',
  'scripts/verificar-rls.mjs':
    'la lectura directa va por consultarViva (guarda); el respaldo por CLI sólo LEE, con la CLI resuelta por resolverCli y con el ref de proyectoVerificado(), que niega los proyectos de otro cliente y todo lo que no sea el del maestro',
  'scripts/verificar-esquema-aplicado.mjs':
    'igual que verificar-rls: lectura directa por consultarViva; CLI (resolverCli) sólo de lectura con el ref de proyectoVerificado()',
  'qa/simulador/copia.ts':
    'la guarda (exigirCopiaLocal) se llama en main() antes de crear nada; los ayudantes de arriba sólo se invocan desde ahí con la misma base',
  'pruebas/e2e/carrito-caducado-dp14-ronda2.spec.ts':
    'arma su propia URL de psql: 127.0.0.1 con el puerto de la base desechable de la corrida; sin entrada del usuario',
};

describe('PAR-2.L8 · H-038 · todo lo que abre una conexión pasa por la guarda o dice por qué no', () => {
  const analisis = CARPETAS.flatMap((c) => archivosDe(c)).map((f) => ({
    f,
    ...analizarConexiones(readFileSync(join(RAIZ, f), 'utf8')),
  }));
  const quienes = analisis.filter((a) => a.abre).map((a) => a.f);

  it('el alcance incluye packages/app/bin, packages/data/bin, pruebas y la restauración', () => {
    expect(CARPETAS).toEqual(expect.arrayContaining(['packages/app/bin', 'packages/data/bin']));
    expect(quienes).toEqual(
      expect.arrayContaining([
        'packages/app/bin/alta-negocio.mjs',
        'packages/app/bin/bootstrap.mjs',
        'scripts/ensayar-restauracion.mjs',
      ]),
    );
  });

  it('no queda ninguno sin guarda previa con la misma cadena y sin razón', () => {
    const mal = analisis.filter((a) => a.abre && !a.ok && !(a.f in CONEXION_PROPIA));
    expect(mal.map((a) => `${a.f}: ${a.razon}`).join(' | ')).toBe('');
  });

  it('las razones declaradas son de archivos que existen y que de verdad abren una conexión', () => {
    for (const f of Object.keys(CONEXION_PROPIA)) {
      expect(quienes, f).toContain(f);
    }
  });

  it('migrar.mjs, el candado y consultarEn comparten el módulo único; ninguno lee la cadena con `new URL`', () => {
    for (const f of [
      'packages/data/bin/migrar.mjs',
      'packages/data/src/verificacion/consulta-directa.ts',
      'qa/simulador/candado.ts',
      'scripts/lib/lectura-segura.mjs',
    ]) {
      const limpio = codigo(readFileSync(join(RAIZ, f), 'utf8'));
      expect(limpio, f).toMatch(/base-permitida\.ts|lectura-segura\.mjs/);
      // `referenciaDeLaCadena` (consulta-directa) sólo LEE el ref esperado; no decide a dónde va.
      if (!f.endsWith('consulta-directa.ts')) {
        expect(limpio, f).not.toMatch(/new URL\((cadena|databaseUrl|base|destino\.databaseUrl)\b/);
      }
    }
    const consulta = codigo(
      readFileSync(join(RAIZ, 'packages/data/src/verificacion/consulta-directa.ts'), 'utf8'),
    );
    const cuerpo = consulta.slice(consulta.indexOf('export async function consultarEn('));
    const guarda = cuerpo.search(/exigirBaseQueSePuedeTocar\(/);
    expect(guarda).toBeGreaterThanOrEqual(0);
    expect(guarda).toBeLessThan(cuerpo.search(/new pg\.Client\(/));
    expect(codigo(readFileSync(join(RAIZ, 'scripts/lib/lectura-segura.mjs'), 'utf8'))).not.toMatch(
      /function destinoResultante|pg-connection-string/,
    );
  });
});
