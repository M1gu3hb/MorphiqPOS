import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { llamadasAPrint, llamadasEnCarta } from './llamadas-de-impresion.ts';

/**
 * PAR-2.L6C · UN SOLO CAMINO PARA IMPRIMIR.
 *
 * Todo papel sale por `printDocument` (`heredado/lib/print.js`): con la app, directo y con las
 * copias, el rollo y el papel a tu gusto del negocio; sin ella, el diálogo del navegador. Este
 * contrato recorre el código real y falla si:
 *
 *   1. aparece un `window.print()` (o `.print()`) fuera de `print.js`;
 *   2. aparece una llamada a `printDocument` en HOJA CARTA que no esté declarada aquí, con su razón
 *      (la hoja carta sale siempre por el navegador: ahí el diálogo es el camino);
 *   3. un giro cobra y su pantalla no ofrece el ticket por el camino único.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CARPETAS = ['src', 'heredado', 'app'] as const;
const CAMINO_UNICO = 'heredado/lib/print.js';

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    if (nombre === 'node_modules' || nombre === '.next') return [];
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.(jsx?|tsx?)$/.test(nombre) && !/\.test\.(jsx?|tsx?)$/.test(nombre) ? [ruta] : [];
  });
}

const FUENTES = CARPETAS.flatMap((carpeta) => archivos(join(RAIZ, carpeta))).map((ruta) => ({
  ruta: relative(RAIZ, ruta).split(sep).join('/'),
  codigo: readFileSync(ruta, 'utf8'),
}));

function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function leer(ruta: string): string {
  const fuente = FUENTES.find((f) => f.ruta === ruta);
  if (fuente === undefined) throw new Error(`No existe ${ruta}`);
  return sinComentarios(fuente.codigo);
}

describe('ningún papel se imprime por fuera del camino único', () => {
  it('sólo print.js llama a window.print()', () => {
    const fuera = FUENTES.filter(
      (f) => f.ruta !== CAMINO_UNICO && llamadasAPrint(f.codigo, f.ruta) > 0,
    ).map((f) => f.ruta);
    expect(fuera).toEqual([]);
  });

  it('print.js sigue siendo el que llama (la prueba vigila algo real)', () => {
    const camino = FUENTES.find((f) => f.ruta === CAMINO_UNICO);
    expect(llamadasAPrint(camino?.codigo ?? '', CAMINO_UNICO)).toBeGreaterThan(0);
  });
});

/**
 * La hoja carta (corte, reporte del periodo, desglose de un producto) no es térmica: no cabe en
 * el rollo de la impresora de la app y sale siempre por el diálogo del navegador (que también
 * guarda en PDF). Se declara UNA POR UNA; una nueva sin declarar falla.
 */
const HOJA_CARTA_DECLARADA: Readonly<Record<string, string>> = {
  'heredado/components/cortes/CorteViewerDialog.jsx':
    'el corte en hoja carta (el PDF del corte lo guarda `CorteEnPdf`); no es el rollo',
  'heredado/pages/Productos.jsx': 'el desglose de un producto, en hoja carta',
  'heredado/pages/Registros.jsx': 'el reporte del periodo, en hoja carta',
  'heredado/pages/Recetas.jsx': 'la ficha de la receta (ProductoDesglose), en hoja carta',
};

describe('la hoja carta declarada', () => {
  // Del árbol del código (`llamadas-de-impresion.ts`): no se esquiva con otra forma de escribirla.
  const enCarta = FUENTES.filter(
    (f) => f.ruta !== CAMINO_UNICO && llamadasEnCarta(f.codigo, f.ruta) > 0,
  ).map((f) => f.ruta);

  it('cada llamada en carta está declarada, con su razón', () => {
    expect(enCarta.filter((ruta) => HOJA_CARTA_DECLARADA[ruta] === undefined)).toEqual([]);
  });

  it('ninguna declaración sobra', () => {
    expect(Object.keys(HOJA_CARTA_DECLARADA).filter((r) => !enCarta.includes(r))).toEqual([]);
  });
});

/**
 * R3 · La hoja carta sólo sale si HAY hoja: `printDocument` en carta imprime el nodo
 * `.ticket-printable.letter-doc` (o `.cash-cut-pdf`) que esté montado, y el CSS de impresión
 * esconde todo lo demás. Una pantalla que llama a carta sin montar ninguno de los dos imprime una
 * hoja EN BLANCO. Cada pantalla declarada monta la hoja ella misma o por un componente que importa.
 */
describe('la hoja carta tiene qué imprimir', () => {
  const HOJA = /letter-doc|cash-cut-pdf/;
  const IMPORTA = /import\s+([\w$\s{},]+?)\s+from\s+'((?:@|~)\/[^']+)'/g;

  /** El código de un módulo local por su especificador (`@/` = heredado, `~/` = src). */
  function moduloLocal(especificador: string): string | null {
    const base = especificador.startsWith('@/') ? 'heredado' : 'src';
    const ruta = `${base}/${especificador.slice(2)}`;
    const fuente = FUENTES.find((f) =>
      ['', '.js', '.jsx', '.ts', '.tsx', '/index.jsx', '/index.tsx', '/index.ts'].some(
        (sufijo) => f.ruta === `${ruta}${sufijo}`,
      ),
    );
    // `print.js` nombra la clase en su selector: no es una hoja, es quien la busca.
    if (fuente === undefined || fuente.ruta === CAMINO_UNICO) return null;
    return sinComentarios(fuente.codigo);
  }

  /** Los nombres que trae un `import … from`: `Hoja`, `{ A, B as C }`. */
  const nombresImportados = (clausula: string): string[] =>
    clausula
      .replace(/[{}]/g, ' ')
      .split(',')
      .map(
        (parte) =>
          parte
            .trim()
            .split(/\s+as\s+/)
            .pop() ?? '',
      )
      .filter((nombre) => nombre !== '');

  /** Monta la hoja ella misma, o RENDERIZA (`<Nombre`) un componente importado que la trae. */
  function montaLaHoja(ruta: string): boolean {
    const codigo = leer(ruta);
    if (HOJA.test(codigo)) return true;
    return [...codigo.matchAll(IMPORTA)].some(([, clausula, especificador]) => {
      const modulo = moduloLocal(especificador ?? '');
      if (modulo === null || !HOJA.test(modulo)) return false;
      return nombresImportados(clausula ?? '').some((nombre) =>
        new RegExp(`<${nombre}[\\s/>]`).test(codigo),
      );
    });
  }

  it.each(Object.keys(HOJA_CARTA_DECLARADA))('%s monta la hoja que imprime', (ruta) => {
    expect(montaLaHoja(ruta)).toBe(true);
  });

  it('«Imprimir ficha» de Recetas abre la ficha de ESA receta; no imprime a ciegas', () => {
    const recetas = leer('heredado/pages/Recetas.jsx');
    expect(recetas).toMatch(/const handlePrint = \(producto\) => setFichaImprimible\(producto\);/);
    expect(recetas).toMatch(/<ProductoDesglose\s+producto=\{fichaImprimible\}/);
  });

  it('una pantalla que llama a carta SIN hoja se nota (la vigilancia vigila algo)', () => {
    expect(HOJA.test('printDocument({ mode: "letter" })')).toBe(false);
  });
});

/** Las pantallas donde cada giro cobra: ofrecen el ticket por `TicketDeLaVenta`. */
const PANTALLAS_DE_COBRO: Readonly<Record<string, string>> = {
  cafetería: 'src/cafeteria/Cobrar.tsx',
  abarrotes: 'src/abarrotes/Cobrar.tsx',
  ferretería: 'src/ferreteria/Caja.tsx',
  estética: 'src/estetica-salon/Cobrar.tsx',
  restaurante: 'app/(modelos)/restaurante/cobro/page.tsx',
};

describe('cada giro ofrece su ticket por el camino único', () => {
  it.each(Object.entries(PANTALLAS_DE_COBRO))('%s (%s)', (_giro, ruta) => {
    const codigo = leer(ruta);
    expect(codigo).toMatch(/from '~\/impresion\/TicketDeLaVenta'/);
    expect(codigo).toMatch(/<(?:UltimoTicket|TicketDeLaVenta)[\s\S]*?ordenId=/);
  });

  it('el ticket imprime con `imprimirElTicket`, que es `printDocument` en térmico', () => {
    expect(leer('src/impresion/TicketDeLaVenta.tsx')).toMatch(/imprimirElTicket\(/);
    expect(leer('src/impresion/imprimir-el-ticket.ts')).toMatch(
      /printDocument\(\{\s*mode:\s*'thermal'/,
    );
  });
});
