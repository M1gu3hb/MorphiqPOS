import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { apiSinRelleno, rellenosDeclarados } from './api-nuevas.mjs';

/**
 * PAR-2 · L6B · EL MODO COMPATIBLE ALCANZA A TODO GIRO, SIN UNA LISTA DE GIROS.
 *
 * El restaurante de origen construyó el modo compatible pensando en un solo giro. En el maestro
 * cada modelo (cafetería, abarrotes, ferretería, estética…) es una carpeta de `app/(modelos)` y
 * otra de pantallas en `src`. La vigilancia del build mira el JavaScript ya empaquetado, pero sólo
 * existe después de `next build`: esta es la que corre desde la fuente, sin build, y RECORRE las
 * carpetas de modelo que haya —un giro nuevo entra solo, no hay que acordarse de añadirlo—.
 *
 * Dos propiedades:
 *   1 · ninguna fuente de ningún modelo llama a una función más nueva que el piso del modo
 *       compatible (Chromium 99) sin que `rellenos.ts` la cubra;
 *   2 · el recorrido no está ciego: cada carpeta de modelo tiene su carpeta de pantallas con
 *       archivos, y la puerta de vocabulario (`verificar-acople.mjs`) conoce el mismo conjunto.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WEB = join(RAIZ, 'apps', 'web');
const MODELOS = join(WEB, 'app', '(modelos)');

function carpetasDeModelo(): string[] {
  return readdirSync(MODELOS).filter((n) => statSync(join(MODELOS, n)).isDirectory());
}

function fuentes(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return nombre === 'node_modules' ? [] : fuentes(ruta);
    return /\.(tsx?|jsx?)$/.test(nombre) && !/\.test\.tsx?$/.test(nombre) ? [ruta] : [];
  });
}

function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const RELLENOS = rellenosDeclarados(
  readFileSync(join(WEB, 'src', 'compatibilidad', 'rellenos.ts'), 'utf8'),
);

describe('cada modelo (giro) se construye para el aparato viejo', () => {
  const giros = carpetasDeModelo();

  it('encuentra los giros (el recorrido no está ciego)', () => {
    expect(giros.length).toBeGreaterThanOrEqual(5);
    expect(giros).toEqual(expect.arrayContaining(['restaurante', 'cafeteria', 'ferreteria']));
  });

  for (const giro of giros) {
    it(`${giro}: tiene pantallas en src y ninguna usa una función sin relleno`, () => {
      const archivos = [...fuentes(join(WEB, 'src', giro)), ...fuentes(join(MODELOS, giro))];
      expect(archivos.length, `sin pantallas en src/${giro}`).toBeGreaterThan(3);
      const sueltas = archivos.flatMap((ruta) => {
        const { sinRelleno } = apiSinRelleno(sinComentarios(readFileSync(ruta, 'utf8')), RELLENOS);
        return sinRelleno.map(
          (s) => `${ruta.slice(WEB.length + 1)}: ${s.nombre} (Chromium ${s.desde})`,
        );
      });
      expect(sueltas, 'función más nueva que Chromium 99 sin su relleno').toEqual([]);
    });
  }

  it('la puerta de vocabulario conoce todas las carpetas de modelo', () => {
    const puerta = readFileSync(join(RAIZ, 'scripts', 'verificar-acople.mjs'), 'utf8');
    const bloque = /const GIRO_DE_LA_CARPETA = \{([\s\S]*?)\n\};/.exec(puerta)?.[1] ?? '';
    const conocidas = [...bloque.matchAll(/^\s*'?([a-z-]+)'?:/gm)].map((m) => m[1]);
    expect(conocidas.length, 'no se leyó el mapa de la puerta').toBeGreaterThanOrEqual(5);
    expect([...giros].sort()).toEqual([...conocidas].sort());
  });
});
