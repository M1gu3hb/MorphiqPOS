import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  leerComandosYRutas,
  nombresImportadosYUsados,
  quitarComentarios,
  quitarComentariosYCadenas,
} from './comandos-conectados.mjs';

/**
 * PAR-2 · L10B · H-033 (E-5 del escéptico, H3 del revisor) · `verify:acople`: un comando que
 * escribe sólo cuenta como «conectado por un ayudante» si el ayudante lo IMPORTA y lo USA en
 * código. Un comentario o una cadena no cuentan.
 */

describe('quitar comentarios y cadenas', () => {
  it('los comentarios de línea y de bloque desaparecen, y el código queda', () => {
    const limpio = quitarComentarios(
      'const a = 1; // nombreEnComentario\n/* otroNombre */ const b = 2;',
    );
    expect(limpio).not.toContain('nombreEnComentario');
    expect(limpio).not.toContain('otroNombre');
    expect(limpio).toContain('const a = 1;');
    expect(limpio).toContain('const b = 2;');
  });

  it('el contenido de una cadena desaparece, y lo de una plantilla sólo fuera de ${…}', () => {
    const limpio = quitarComentariosYCadenas(
      'const a = \'enCadena\'; const b = "enOtra"; const c = `texto ${enCodigo()} resto`;',
    );
    expect(limpio).not.toContain('enCadena');
    expect(limpio).not.toContain('enOtra');
    expect(limpio).not.toContain('texto');
    expect(limpio).toContain('enCodigo');
  });

  it('un // dentro de una cadena no es un comentario', () => {
    const limpio = quitarComentarios("const url = 'https://x.test'; const usado = 1;");
    expect(limpio).toContain('https://x.test');
    expect(limpio).toContain('usado');
  });

  it('una comilla dentro de una expresión regular no abre una cadena que se coma el código', () => {
    const limpio = quitarComentariosYCadenas('const r = /[\'"]/; const visible = 1;');
    expect(limpio).toContain('visible');
  });
});

describe('qué nombres importa y usa un ayudante', () => {
  it('importado y usado cuenta; importado sin usar, no; el alias cuenta por su nombre original', () => {
    const texto = [
      "import { usado, sinUsar, original as alias } from '@morphiqpos/app/venta';",
      'usado(1);',
      'alias(2);',
    ].join('\n');
    expect([...nombresImportadosYUsados(texto)].sort()).toEqual(['original', 'usado']);
  });

  it('un nombre que sólo aparece en un comentario o en una cadena no cuenta', () => {
    const texto = [
      "import { enComentario, enCadena } from '@morphiqpos/app/venta';",
      '// enComentario(1)',
      "const t = 'enCadena';",
    ].join('\n');
    expect([...nombresImportadosYUsados(texto)]).toEqual([]);
  });

  it('un nombre que sólo se nombra y no se importa no cuenta', () => {
    expect([...nombresImportadosYUsados('// tmpHuerfano\nconst x = tmpHuerfano;\n')]).toEqual([]);
  });

  it('un import de tipo no es un uso', () => {
    const texto = "import type { soloTipo } from '@morphiqpos/app/venta';\nlet x: soloTipo;\n";
    expect([...nombresImportadosYUsados(texto)]).toEqual([]);
  });
});

describe('comandos que escriben y las rutas que los alcanzan, sobre un árbol de juguete', () => {
  function armar(archivos: Record<string, string>): string {
    const raiz = mkdtempSync(join(tmpdir(), 'acople-'));
    for (const [ruta, texto] of Object.entries(archivos)) {
      const destino = join(raiz, ruta);
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, texto);
    }
    return raiz;
  }

  const COMANDO = (nombre: string) =>
    `export const ${nombre} = definirComando<A, B, C>({\n  nombre: 'x.${nombre}',\n  escribe: true,\n});\n`;

  function huerfanos(archivos: Record<string, string>): string[] {
    const raiz = armar({
      'packages/app/src/venta/comandos.ts': COMANDO('tmpHuerfano'),
      'apps/web/app/api/a/route.ts':
        "import { servir } from '~/servidor/aux';\nexport const POST = servir;\n",
      ...archivos,
    });
    try {
      const { comandos, importados } = leerComandosYRutas(raiz);
      return [...comandos.keys()].filter((nombre) => !importados.has(nombre));
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  }

  it('sin nadie que lo nombre, el comando es huérfano', () => {
    expect(huerfanos({ 'apps/web/src/servidor/aux.ts': 'export const servir = 1;\n' })).toEqual([
      'tmpHuerfano',
    ]);
  });

  it('E-5 · el nombre en un COMENTARIO del ayudante ya no esconde al huérfano', () => {
    expect(
      huerfanos({
        'apps/web/src/servidor/aux.ts':
          '// solo un comentario: tmpHuerfano\nexport const servir = 1;\n',
      }),
    ).toEqual(['tmpHuerfano']);
  });

  it('E-5 · el nombre en una CADENA del ayudante tampoco', () => {
    expect(
      huerfanos({
        'apps/web/src/servidor/aux.ts': "export const servir = 'tmpHuerfano';\n",
      }),
    ).toEqual(['tmpHuerfano']);
  });

  it('E-5 · importado y sin usar no lo conecta', () => {
    expect(
      huerfanos({
        'apps/web/src/servidor/aux.ts':
          "import { tmpHuerfano } from '@morphiqpos/app/venta';\nexport const servir = 1;\n",
      }),
    ).toEqual(['tmpHuerfano']);
  });

  it('el ayudante que lo importa y lo usa sí lo conecta', () => {
    expect(
      huerfanos({
        'apps/web/src/servidor/aux.ts':
          "import { tmpHuerfano } from '@morphiqpos/app/venta';\nexport const servir = () => tmpHuerfano(1);\n",
      }),
    ).toEqual([]);
  });

  it('un ayudante que ninguna ruta importa no cuenta, aunque lo use', () => {
    expect(
      huerfanos({
        'apps/web/app/api/a/route.ts': 'export const POST = 1;\n',
        'apps/web/src/servidor/aux.ts':
          "import { tmpHuerfano } from '@morphiqpos/app/venta';\nexport const servir = () => tmpHuerfano(1);\n",
      }),
    ).toEqual(['tmpHuerfano']);
  });

  it('el ayudante que sólo se nombra en un comentario de la ruta no cuenta como importado', () => {
    expect(
      huerfanos({
        'apps/web/app/api/a/route.ts': '// ver ~/servidor/aux\nexport const POST = 1;\n',
        'apps/web/src/servidor/aux.ts':
          "import { tmpHuerfano } from '@morphiqpos/app/venta';\nexport const servir = () => tmpHuerfano(1);\n",
      }),
    ).toEqual(['tmpHuerfano']);
  });

  it('la ruta que importa el comando lo conecta, y un comentario en la ruta no', () => {
    const real =
      "import { tmpHuerfano } from '@morphiqpos/app/venta';\nexport const POST = manejar(tmpHuerfano);\n";
    expect(huerfanos({ 'apps/web/app/api/a/route.ts': real })).toEqual([]);
    expect(
      huerfanos({ 'apps/web/app/api/a/route.ts': '// tmpHuerfano\nexport const POST = 1;\n' }),
    ).toEqual(['tmpHuerfano']);
  });

  describe('L10B-E1 / R-4 · en las RUTAS también se exige import Y uso', () => {
    const IMPORTA = "import { tmpHuerfano } from '@morphiqpos/app/venta';\n";
    const rutas: Record<string, string> = {
      'un import sin usar': `${IMPORTA}export const POST = 1;\n`,
      '`void cmd`': `${IMPORTA}void tmpHuerfano;\nexport const POST = 1;\n`,
      '`typeof cmd`': `${IMPORTA}export const T = typeof tmpHuerfano;\nexport const POST = 1;\n`,
      'una reexportación con from': "export { tmpHuerfano } from '@morphiqpos/app/venta';\n",
      'una reexportación de lo importado': `${IMPORTA}export { tmpHuerfano };\n`,
      'una variable local con el mismo nombre':
        'const tmpHuerfano = 1;\nexport const POST = tmpHuerfano;\n',
      'un import de tipo': "import type { tmpHuerfano } from '@x';\nlet a: tmpHuerfano;\n",
    };
    for (const [caso, texto] of Object.entries(rutas)) {
      it(`${caso} NO conecta el comando`, () => {
        expect(huerfanos({ 'apps/web/app/api/a/route.ts': texto })).toEqual(['tmpHuerfano']);
      });
    }

    it('`void cmd(…)` (una llamada de verdad) y el alias sí lo conectan', () => {
      expect(
        huerfanos({
          'apps/web/app/api/a/route.ts': `${IMPORTA}export const POST = () => { void tmpHuerfano(1); };\n`,
        }),
      ).toEqual([]);
      expect(
        huerfanos({
          'apps/web/app/api/a/route.ts':
            "import { tmpHuerfano as otro } from '@x';\nexport const POST = () => otro(1);\n",
        }),
      ).toEqual([]);
    });

    it('`import * as m` con `m.comando` usado sí lo conecta; sin usar `m.comando`, no', () => {
      const ns = "import * as m from '@morphiqpos/app/venta';\n";
      expect(
        huerfanos({
          'apps/web/app/api/a/route.ts': `${ns}export const POST = () => m.tmpHuerfano(1);\n`,
        }),
      ).toEqual([]);
      expect(
        huerfanos({ 'apps/web/app/api/a/route.ts': `${ns}export const POST = () => m.otro(1);\n` }),
      ).toEqual(['tmpHuerfano']);
    });
  });

  describe('L10B-E2 · se ven todas las formas de declarar un comando', () => {
    const FORMAS: Record<string, string> = {
      pubGenerico: 'export const pubGenerico = definirComandoPublico<T>({\n  escribe: true,\n});\n',
      sinGenerico: 'export const sinGenerico = definirComando({\n  escribe: true,\n});\n',
      conEspacio: 'export const conEspacio = definirComando <A, B>({\n  escribe: true,\n});\n',
    };
    for (const [nombre, texto] of Object.entries(FORMAS)) {
      it(`${nombre} entra en los comandos y, sin conectar, es huérfano`, () => {
        const raiz = armar({
          'packages/app/src/x/comandos.ts': texto,
          'apps/web/app/api/a/route.ts': 'export const POST = 1;\n',
        });
        try {
          const { comandos } = leerComandosYRutas(raiz);
          expect([...comandos.keys()]).toEqual([nombre]);
        } finally {
          rmSync(raiz, { recursive: true, force: true });
        }
      });
    }

    it('el catálogo de comandos usa LA MISMA expresión (una sola fuente)', () => {
      const catalogo = readFileSync(join(__dirname, '..', 'generar-catalogo-comandos.mjs'), 'utf8');
      expect(catalogo).toContain('DECLARACION_DE_COMANDO');
      expect(catalogo).not.toMatch(/export const \(\\w\+\) = definirComando/);
    });
  });

  describe('R2-2 · 22,000 líneas `import x` no vuelven cuadrática la lectura', () => {
    it('se leen en menos de 3 s (antes tardaba 9 s; ahora unos 0.4 s)', () => {
      const t0 = Date.now();
      expect([...nombresImportadosYUsados('import x\n'.repeat(22000))]).toEqual([]);
      expect(Date.now() - t0).toBeLessThan(3000);
    });
  });

  describe('R2-3 · bordes que NO caen del lado seguro, ya cerrados', () => {
    const IMPORTA = "import { tmpHuerfano } from '@morphiqpos/app/venta';\n";
    it('`export type { cmd }` no es un uso', () => {
      expect(
        huerfanos({
          'apps/web/app/api/a/route.ts': `${IMPORTA}export type { tmpHuerfano };\nexport const POST = 1;\n`,
        }),
      ).toEqual(['tmpHuerfano']);
    });
    for (const declaracion of ['const', 'let', 'var', 'function', 'class']) {
      it(`un import más \`${declaracion}\` local con el mismo nombre no conecta`, () => {
        const local =
          declaracion === 'function' || declaracion === 'class'
            ? `${declaracion} tmpHuerfano {}`.replace(
                'function tmpHuerfano {}',
                'function tmpHuerfano() {}',
              )
            : `${declaracion} tmpHuerfano = 1;`;
        expect(
          huerfanos({
            'apps/web/app/api/a/route.ts': `${IMPORTA}${local}\nexport const POST = () => tmpHuerfano;\n`,
          }),
        ).toEqual(['tmpHuerfano']);
      });
    }
    it('el alias importado con un local de OTRO nombre sigue conectando', () => {
      expect(
        huerfanos({
          'apps/web/app/api/a/route.ts':
            "import { tmpHuerfano as otro } from '@x';\nconst tmpHuerfano = 1;\nexport const POST = () => otro(1);\n",
        }),
      ).toEqual([]);
    });
  });

  describe('LÍMITES DECLARADOS de la lectura (caen del lado seguro: un falso huérfano, nunca un falso conectado)', () => {
    it('un comando cuyo nombre y `definirComando<` van en líneas distintas no se reconoce como comando', () => {
      const raiz = armar({
        'packages/app/src/venta/comandos.ts':
          "export const tmpPartido =\n  definirComando<A, B, C>({\n  nombre: 'x',\n  escribe: true,\n});\n",
      });
      try {
        expect([...leerComandosYRutas(raiz).comandos.keys()]).toEqual([]);
      } finally {
        rmSync(raiz, { recursive: true, force: true });
      }
    });
    const rutas: Record<string, string> = {
      'acceso con corchetes `m["cmd"]`':
        "import * as m from '@x';\nexport const POST = () => m['tmpHuerfano'](1);\n",
      'import() dinámico con `m.cmd`':
        "export const POST = async () => { const m = await import('@x'); return m.tmpHuerfano(1); };\n",
      'import() dinámico desestructurado':
        "export const POST = async () => { const { tmpHuerfano } = await import('@x'); return tmpHuerfano(1); };\n",
    };
    for (const [caso, texto] of Object.entries(rutas)) {
      it(`${caso} no conecta (límite conocido)`, () => {
        expect(huerfanos({ 'apps/web/app/api/a/route.ts': texto })).toEqual(['tmpHuerfano']);
      });
    }
  });

  describe('R-2 · la expresión de los imports no retrocede sin fin', () => {
    it('5,000 espacios (o 5,000 imports sin cierre) se leen en menos de un segundo', () => {
      for (const texto of [
        `import${' '.repeat(5000)}x`,
        `import {${' '.repeat(5000)}`,
        'import '.repeat(5000),
      ]) {
        const t0 = Date.now();
        expect([...nombresImportadosYUsados(texto)]).toEqual([]);
        expect(Date.now() - t0).toBeLessThan(1000);
      }
    });
  });
});
