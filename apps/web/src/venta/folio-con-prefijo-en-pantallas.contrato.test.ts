import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * A-65 · CONTRATO: las pantallas y papeles de los giros le dan al formateador la configuración del
 * negocio. `folio.contrato.test.ts` obliga a que todo folio pase por `folioVisible`; esta cierra el
 * hueco que deja: pasar por él con `null` (sin prefijo) y que el prefijo del negocio no se vea nunca.
 */

const SRC = fileURLToPath(new URL('..', import.meta.url));

const GRUPOS: readonly { carpeta: string; solo?: readonly string[] }[] = [
  { carpeta: 'ferreteria' },
  { carpeta: 'estetica-salon' },
  { carpeta: 'abarrotes', solo: ['Cortes.tsx'] },
  { carpeta: 'cafeteria', solo: ['Turno.tsx', 'CierreDeTurno.tsx', 'folio-del-turno.ts'] },
  { carpeta: 'corte', solo: ['giros-mostrador.ts', 'giros-salon.ts'] },
];

function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

/** Los argumentos de cada llamada `folioVisible(…)`, separados por comas del mismo nivel. */
export function argumentosDeLasLlamadas(codigo: string): string[][] {
  const salida: string[][] = [];
  for (const m of codigo.matchAll(/\bfolioVisible\(/g)) {
    const args: string[] = [];
    let profundidad = 0;
    let actual = '';
    for (let i = m.index + m[0].length; i < codigo.length; i += 1) {
      const c = codigo[i] ?? '';
      if ('([{'.includes(c)) profundidad += 1;
      if (')]}'.includes(c)) {
        if (profundidad === 0) break;
        profundidad -= 1;
      }
      if (c === ',' && profundidad === 0) {
        args.push(actual.trim());
        actual = '';
      } else actual += c;
    }
    if (actual.trim() !== '') args.push(actual.trim());
    salida.push(args);
  }
  return salida;
}

const archivos = GRUPOS.flatMap(({ carpeta, solo }) =>
  readdirSync(join(SRC, carpeta))
    .filter((n) => /\.(ts|tsx)$/.test(n) && !n.includes('.test.'))
    .filter((n) => solo === undefined || solo.includes(n))
    .map((n) => ({
      ruta: `${carpeta}/${n}`,
      codigo: sinComentarios(readFileSync(join(SRC, carpeta, n), 'utf8')),
    })),
);

describe('A-65 · el prefijo del negocio llega al formateador del folio', () => {
  it('ninguna llamada a `folioVisible` de los giros le pasa la configuración vacía', () => {
    const malas: string[] = [];
    for (const { ruta, codigo } of archivos) {
      for (const args of argumentosDeLasLlamadas(codigo)) {
        const config = args[2];
        if (config === undefined || config === 'null' || config === 'undefined') {
          malas.push(`${ruta}: folioVisible(${args.join(', ')})`);
        }
      }
    }
    expect(malas).toEqual([]);
  });

  it('las pantallas con `folioVisible` toman la configuración del negocio', () => {
    const conLlamada = archivos.filter((a) => /\bfolioVisible\(/.test(a.codigo));
    expect(conLlamada.length).toBeGreaterThanOrEqual(18);
    for (const { ruta, codigo } of conLlamada) {
      const esPantalla = ruta.endsWith('.tsx');
      const loRecibe = /\bconfig\s*:\s*ConFolios/.test(codigo);
      const loLee = codigo.includes('useFoliosDelNegocio()');
      expect(esPantalla ? loLee || loRecibe : loRecibe, ruta).toBe(true);
    }
  });

  it('el recorrido de argumentos ve un `null` aunque venga anidado', () => {
    expect(argumentosDeLasLlamadas('x(folioVisible(a(1, 2), b.c, null))')[0]).toEqual([
      'a(1, 2)',
      'b.c',
      'null',
    ]);
  });

  it('R2 · el folio de otro emisor (proveedor, rótulo del rollo) no pasa por `folioVisible`', () => {
    const AJENOS = /\b(pieza|piezaDelCorte|elegida|sugerida|laRecomendada|p)\??\.folio\b/;
    const mal: string[] = [];
    for (const ruta of [
      'ferreteria/Material.tsx',
      'ferreteria/CorteDeMaterial.tsx',
      'corte/giros-mostrador.ts',
    ]) {
      const codigo = archivos.find((a) => a.ruta === ruta)?.codigo ?? '';
      expect(codigo, ruta).not.toBe('');
      for (const args of argumentosDeLasLlamadas(codigo)) {
        // En el corte de mostrador `c.folio` también es la cuenta por pagar: sólo ese archivo.
        const mira = ruta.startsWith('corte/') ? /\bc\.folio\b/ : AJENOS;
        if (mira.test(args[1] ?? '')) mal.push(`${ruta}: folioVisible(${args.join(', ')})`);
      }
    }
    expect(mal).toEqual([]);
  });

  it('R2 · y se pintan con `folioAjeno`', () => {
    for (const ruta of [
      'ferreteria/Material.tsx',
      'ferreteria/CorteDeMaterial.tsx',
      'corte/giros-mostrador.ts',
    ]) {
      expect(archivos.find((a) => a.ruta === ruta)?.codigo ?? '', ruta).toMatch(/\bfolioAjeno\(/);
    }
  });
});
