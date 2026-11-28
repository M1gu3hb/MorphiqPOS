import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  contrasteEn8Bits,
  contrasteLegible,
  distanciaPerceptual,
  leerHsl,
  type ColorHsl,
} from './color.ts';
import { CLAVES_ESTILO } from './estilos.ts';
import { leerArchivo, resolverTokens } from './leerCss.ts';

/**
 * DP-24 · 3.4 · LA PALETA DE LAS CATEGORÍAS SE LEE, en claro y en oscuro.
 *
 * Cada color de la paleta (`categorias.css`) trae tres tokens: franja, fondo y texto. El texto va
 * sobre el fondo (la pestaña de la categoría): debe pasar AA (4.5:1). La franja va sobre la
 * superficie de la tarjeta: debe verse (3:1, el mínimo de un elemento gráfico), en los dos modos.
 *
 * ADAPTADA AL MAESTRO (PAR-2 · lote 1): Don Poncho la comprobaba en su estilo (`don-poncho`) y en
 * el base. Aquí el negocio escoge entre todos los estilos de `ESTILOS`, así que se comprueba en
 * CADA uno: una paleta que sólo se lee en el estilo de la casa no sirve a quien escoge otro.
 */

const CARPETA = join(dirname(fileURLToPath(import.meta.url)), '..', 'estilos');
const paleta = leerArchivo(join(CARPETA, 'categorias.css'));
const base = leerArchivo(join(CARPETA, 'base.css'));

const color = (tokens: ReadonlyMap<string, string>, nombre: string): ColorHsl => {
  const hsl = leerHsl(tokens.get(nombre) ?? '');
  if (hsl === null) throw new Error(`El token ${nombre} no está o no es un color HSL`);
  return hsl;
};

/** Las dieciséis claves de la paleta (las mismas de `COLORES_DE_CATEGORIA` en el dominio). */
const COLORES_DE_CATEGORIA = Array.from({ length: 16 }, (_, i) => ({
  clave: `cat-${String(i + 1)}`,
}));

/** Los tokens de un estilo y modo, con la paleta de categorías encima. */
function tokens(estilo: string, modo: 'claro' | 'oscuro'): Map<string, string> {
  const hoja = leerArchivo(join(CARPETA, `${estilo}.css`));
  const raiz = `[data-estilo='${estilo}']`;
  const activos =
    modo === 'claro'
      ? [':root', raiz]
      : [':root', "[data-modo='oscuro']", raiz, `${raiz}[data-modo='oscuro']`];
  return resolverTokens([...base, ...paleta, ...hoja], activos);
}

describe('la paleta de las categorías', () => {
  it('hay estilos que comprobar', () => {
    expect(CLAVES_ESTILO.length).toBeGreaterThanOrEqual(2);
    expect(CLAVES_ESTILO).toContain('morphiq');
  });

  it('declara franja, fondo y texto para cada color, en claro y en oscuro, en cada estilo', () => {
    for (const estilo of CLAVES_ESTILO) {
      for (const modo of ['claro', 'oscuro'] as const) {
        const t = tokens(estilo, modo);
        for (const { clave } of COLORES_DE_CATEGORIA) {
          for (const parte of ['franja', 'fondo', 'texto']) {
            expect(
              leerHsl(t.get(`${clave}-${parte}`) ?? ''),
              `${clave} ${parte} en ${modo} y estilo ${estilo}`,
            ).not.toBeNull();
          }
        }
      }
    }
  });

  for (const modo of ['claro', 'oscuro'] as const) {
    for (const estilo of CLAVES_ESTILO) {
      it(`en ${modo} y estilo ${estilo}, el texto sobre el fondo de cada color pasa AA (4.5:1)`, () => {
        const t = tokens(estilo, modo);
        const fallas = COLORES_DE_CATEGORIA.flatMap(({ clave }) => {
          const razon = contrasteLegible(color(t, `${clave}-texto`), color(t, `${clave}-fondo`));
          return razon >= 4.5 ? [] : [`${clave}: ${razon.toFixed(2)}:1`];
        });
        expect(fallas).toEqual([]);
      });
    }

    for (const estilo of CLAVES_ESTILO) {
      it(`en ${modo} y estilo ${estilo}, la franja de cada color se ve sobre la superficie (3:1)`, () => {
        const t = tokens(estilo, modo);
        const superficie = color(t, 'superficie');
        const fallas = COLORES_DE_CATEGORIA.flatMap(({ clave }) => {
          const razon = contrasteLegible(color(t, `${clave}-franja`), superficie);
          return razon >= 3 ? [] : [`${clave}: ${razon.toFixed(2)}:1`];
        });
        expect(fallas).toEqual([]);
      });
    }
  }

  // PAR-2 · H-015 / L6A-01 / L6A-04: la franja se mide COMO LA PINTA EL NAVEGADOR (canales a 8
  // bits) y con margen: 3.05:1 contra la superficie de la tarjeta Y contra el fondo de la página
  // (la fila de OrdenDelMenu no lleva fondo propio: su franja se pinta sobre `--fondo`). Con
  // canales en float, noche/claro/cat-15 daba 3.001:1 y ya pintado 2.988:1. La razón es simétrica:
  // es también la de la palomita del selector.
  const MARGEN_DE_LA_FRANJA = 3.05;
  for (const modo of ['claro', 'oscuro'] as const) {
    for (const estilo of CLAVES_ESTILO) {
      it(`en ${modo} y estilo ${estilo}, la franja llega a ${String(MARGEN_DE_LA_FRANJA)}:1 a 8 bits sobre la superficie y sobre el fondo`, () => {
        const t = tokens(estilo, modo);
        const fallas = COLORES_DE_CATEGORIA.flatMap(({ clave }) => {
          const franja = color(t, `${clave}-franja`);
          return (['superficie', 'fondo'] as const).flatMap((sobre) => {
            const razon = contrasteEn8Bits(franja, color(t, sobre));
            return razon >= MARGEN_DE_LA_FRANJA
              ? []
              : [`${clave} sobre ${sobre}: ${razon.toFixed(4)}:1`];
          });
        });
        expect(fallas).toEqual([]);
      });
    }
  }

  // PAR-2 · L6A-02: el ajuste por estilo NO vuelve parecidos a vecinos que se distinguían. La
  // referencia es la paleta base (`:root` y modo oscuro, SIN los ajustes por estilo): así estaban
  // antes del lote. Cada par de vecinos (cat-N, cat-N+1) queda a una distancia OKLab de al menos
  // min(la de antes, 0.08). Los pares que ya venían parecidos no empeoran (L6A-03 va aparte).
  const DISTANCIA_QUE_SE_DISTINGUE = 0.08;
  const paletaBase = (modo: 'claro' | 'oscuro'): Map<string, string> =>
    resolverTokens(paleta, modo === 'claro' ? [':root'] : [':root', "[data-modo='oscuro']"]);
  for (const modo of ['claro', 'oscuro'] as const) {
    for (const estilo of CLAVES_ESTILO) {
      it(`en ${modo} y estilo ${estilo}, ningún par de vecinos se parece más que antes del ajuste`, () => {
        const t = tokens(estilo, modo);
        const antes = paletaBase(modo);
        const fallas: string[] = [];
        for (let i = 1; i < COLORES_DE_CATEGORIA.length; i += 1) {
          const a = `cat-${String(i)}-franja`;
          const b = `cat-${String(i + 1)}-franja`;
          const distanciaAntes = distanciaPerceptual(color(antes, a), color(antes, b));
          const minima = Math.min(distanciaAntes, DISTANCIA_QUE_SE_DISTINGUE);
          const ahora = distanciaPerceptual(color(t, a), color(t, b));
          if (ahora < minima - 1e-6) {
            fallas.push(`${a}/${b}: antes ${distanciaAntes.toFixed(3)}, ahora ${ahora.toFixed(3)}`);
          }
        }
        expect(fallas).toEqual([]);
      });
    }
  }

  it('los dieciséis colores son distintos entre sí (matiz o tono, en claro)', () => {
    const t = tokens('morphiq', 'claro');
    const huellas = COLORES_DE_CATEGORIA.map(({ clave }) => t.get(`${clave}-franja`));
    expect(new Set(huellas).size).toBe(16);
  });
});
