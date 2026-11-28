import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { sinComentarios } from '../configuracion/inventario/escanear.ts';

/**
 * PAR-2 · LA FUGA DEL CLIENTE (`apps/web`).
 *
 * El maestro es multigiro: la marca es la de cada negocio y Morphiq firma. El nombre de un
 * cliente, su prefijo de folio, su razón social, los colores de su marca, los identificadores
 * de su infraestructura y los platillos de su carta no pueden vivir como valor fijo en el
 * código que se ejecuta ni en un texto que se pinta. Se lee el CÓDIGO (sin comentarios) de
 * `src/`, `app/` y `heredado/`, sin pruebas; los comentarios de procedencia no cuentan.
 *
 * Cada regla se valida mutando el código real (ver `docs/paridad-2/lotes/LOTE-5.md`).
 */

const RAIZ_WEB = fileURLToPath(new URL('../..', import.meta.url));
const CARPETAS = ['src', 'app', 'heredado'];
const EXTENSIONES = /\.(?:ts|tsx|js|jsx|mjs|css|json)$/;
const ES_PRUEBA = /\.(?:test|spec)\.[a-z]+$/;

function archivosDe(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    if (nombre === 'node_modules' || nombre === '.next') return [];
    return statSync(ruta).isDirectory() ? archivosDe(ruta) : [ruta];
  });
}

const CODIGO = CARPETAS.flatMap((c) => archivosDe(join(RAIZ_WEB, c)))
  .filter((ruta) => EXTENSIONES.test(ruta) && !ES_PRUEBA.test(ruta))
  .map((ruta) => ({
    archivo: relative(RAIZ_WEB, ruta).split(sep).join('/'),
    codigo: sinComentarios(readFileSync(ruta, 'utf8')),
  }));

/**
 * `public/` se sirve tal cual: un aviso de licencias que nombra al cliente sale en la web de todos.
 * Los archivos de TEXTO se leen enteros (son prosa, no hay comentarios que quitar). Los BINARIOS
 * no se pueden leer como texto y se declaran uno por uno por extensión: un archivo de `public/`
 * que no sea ni lo uno ni lo otro hace fallar la prueba, para que nada entre sin que nadie lo mire.
 */
const TEXTO_PUBLICO = /\.(?:txt|md|json|svg|xml|webmanifest|html|css|js)$/;
const BINARIO_PUBLICO = /\.(?:png|webp|webm|jpe?g|gif|ico|avif|woff2?|mp3|mp4|pdf)$/;
const ARCHIVOS_PUBLICOS = archivosDe(join(RAIZ_WEB, 'public')).map((ruta) => ({
  archivo: relative(RAIZ_WEB, ruta).split(sep).join('/'),
  ruta,
}));

CODIGO.push(
  ...ARCHIVOS_PUBLICOS.filter((f) => TEXTO_PUBLICO.test(f.archivo)).map((f) => ({
    archivo: f.archivo,
    codigo: readFileSync(f.ruta, 'utf8'),
  })),
);

function dondeAparece(patron: RegExp): string[] {
  return CODIGO.filter((c) => patron.test(c.codigo)).map((c) => c.archivo);
}

/** Los platillos de una carta concreta como texto literal. */
const PLATILLO_DEL_CLIENTE =
  /(['"`])[^'"`\n]*\b(?:[Bb]arbacoa|[Cc]onsom[eé]s?|[Pp]ulque|[Mm]ixiotes?|[Aa]rrachera)\b[^'"`\n]*\1/;

/**
 * Lo que puede nombrar un platillo de estos aunque no sea la carta de nadie: los textos de ayuda
 * que ya traía el maestro antes de importar a Don Poncho (línea base de la PAR-2: ejemplos de lo
 * que escribe un restaurante) y la guía, que cita el TÍTULO de una prueba del servidor para
 * anclar lo que afirma. Esta lista no crece.
 */
const PLATILLOS_PERMITIDOS: readonly string[] = [
  'src/guias/guia-de-recetas-e-inventario.ts',
  // Las fotos de platillos con licencia libre: el maestro ya las traía (0dabd47) para sus demos de
  // restaurante; el manifiesto y los créditos nombran el platillo de cada foto, no la carta de nadie.
  'public/platillos/CREDITOS.md',
  'public/platillos/manifiesto.json',
  'heredado/components/configuracion/EstacionesAyuda.jsx',
  'heredado/components/configuracion/EstacionesPreparacionSection.jsx',
  'heredado/components/productos/TipoVentaSection.jsx',
  'heredado/pages/Caja.jsx',
  'src/restaurante/AnularLineaDialog.tsx',
  'src/restaurante/Cocina.tsx',
  'src/restaurante/listos-de-la-mesa.ts',
];

describe('apps/web no lleva datos de un cliente como valor fijo', () => {
  it('public/ se lee: sus archivos de texto, o sus binarios declarados', () => {
    expect(ARCHIVOS_PUBLICOS.length).toBeGreaterThan(10);
    expect(CODIGO.some((c) => c.archivo.startsWith('public/licencias/'))).toBe(true);
    const sinRevisar = ARCHIVOS_PUBLICOS.filter(
      (f) => !TEXTO_PUBLICO.test(f.archivo) && !BINARIO_PUBLICO.test(f.archivo),
    ).map((f) => f.archivo);
    expect(sinRevisar).toEqual([]);
  });

  it('lee código (si no leyera nada, todo lo de abajo pasaría ciego)', () => {
    expect(CODIGO.length).toBeGreaterThan(500);
  });

  it('el nombre del cliente no está en el código que se ejecuta ni en un texto', () => {
    expect(dondeAparece(/don[ _-]?poncho|donponcho|\bDON_PONCHO\b/i)).toEqual([]);
  });

  it('su razón social y su lugar no están', () => {
    expect(dondeAparece(/La Tradicional|Tradicional Barbacoa|Atemoaya|Xochimilco/)).toEqual([]);
  });

  it('los colores de su marca no están', () => {
    expect(dondeAparece(/#83653f|#ac8a5f|#161614/i)).toEqual([]);
  });

  it('los identificadores de su infraestructura no están', () => {
    expect(dondeAparece(/mqlcusxw|617ec3ad-cdc5-46d4|pos-don-poncho|donponcho\.mx/i)).toEqual([]);
  });

  it('su prefijo de folio no es un valor fijo', () => {
    expect(dondeAparece(/['"`]DPC?['"`]|\bDPC?-0\d{3,4}\b/)).toEqual([]);
  });

  it('sus proveedores y su dirección de ejemplo no están', () => {
    expect(dondeAparece(/La Barranca|labarranca|San Lorenzo/)).toEqual([]);
  });

  it('los platillos de su carta no están como texto, salvo los ejemplos que ya traía el maestro', () => {
    const donde = dondeAparece(PLATILLO_DEL_CLIENTE).filter(
      (a) => !PLATILLOS_PERMITIDOS.includes(a),
    );
    expect(donde).toEqual([]);
  });

  it('el ingrediente de su carta no está en ningún texto, ni en un ejemplo ni en un placeholder', () => {
    expect(dondeAparece(/\b(?:borrego|carnero)\b/i)).toEqual([]);
  });

  it('la guía de recetas no manda a leer documentos del cliente', () => {
    expect(dondeAparece(/docs\/cliente\//)).toEqual([]);
  });
});
