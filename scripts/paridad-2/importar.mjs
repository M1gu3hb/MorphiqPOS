#!/usr/bin/env node
/**
 * PAR-2 · La importación: lo que POS Don Poncho hizo después de la PAR-1, sobre la rama actual.
 *
 *   node scripts/paridad-2/importar.mjs --ensayo   dice qué haría, sin tocar nada
 *   node scripts/paridad-2/importar.mjs            deja el resultado en el índice y en el árbol de
 *                                                  trabajo, SIN commit (el commit lo hace quien lo corre)
 *
 * Es mecánico a propósito (ADR 0002): una fusión de tres vías con base en el punto de la PAR-1,
 * nuestro = la rama actual, suyo = Don Poncho. No resuelve nada:
 *
 *   - los archivos que chocan quedan con las marcas de git (estilo zdiff3: con la base a la vista);
 *   - lo que es del cliente o se regenera (reglas.mjs) se queda como está en la rama actual;
 *   - lo que Don Poncho borró y el maestro conserva NO se borra: se decide después, a mano.
 *
 * No trae la historia de git de Don Poncho: el resultado es un árbol, y el commit que lo guarde
 * tiene un solo padre. De qué commits sale cada cosa lo dice ORIGEN-PAR2.md.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { arbol, exigirPunto, fusionar, git } from './lib.mjs';
import { reglaQueLaDejaFuera, reglaQueLaRegenera } from './reglas.mjs';

const ENSAYO = process.argv.includes('--ensayo');
const CERO = '0'.repeat(40);

const par1 = exigirPunto('par1');
const dp = exigirPunto('cliente');
const cabeza = git(['rev-parse', 'HEAD']).trim();
const rama = git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();

if (!ENSAYO && git(['status', '--porcelain']).trim() !== '') {
  console.error('✗ El árbol de trabajo tiene cambios. La importación exige partir de limpio.');
  process.exit(1);
}

const { arbol: arbolFusion, choques } = fusionar(par1, cabeza, dp);
const nuestro = arbol(cabeza);
const fusionado = arbol(arbolFusion);

/** Lo que la fusión cambió respecto a la rama actual, y qué se hace con cada ruta. */
const entra = [];
const devueltas = []; // { ruta, motivo }
for (const ruta of new Set([...nuestro.keys(), ...fusionado.keys()])) {
  const antes = nuestro.get(ruta);
  const despues = fusionado.get(ruta);
  if (antes?.blob === despues?.blob && antes?.modo === despues?.modo) continue;
  const fuera = reglaQueLaDejaFuera(ruta);
  const regenera = reglaQueLaRegenera(ruta);
  if (fuera) devueltas.push({ ruta, motivo: `del cliente: ${fuera.por}` });
  else if (regenera) devueltas.push({ ruta, motivo: `se regenera: ${regenera.por}` });
  else if (!despues) devueltas.push({ ruta, motivo: 'Don Poncho lo borró: se decide después' });
  else entra.push(ruta);
}

const conMarcas = entra.filter((ruta) => choques.has(ruta));
const contar = (lista, clave) => {
  const cuenta = new Map();
  for (const e of lista) cuenta.set(clave(e), (cuenta.get(clave(e)) ?? 0) + 1);
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1]);
};

console.log(
  `Rama: ${rama} (${cabeza.slice(0, 7)}) · base ${par1.slice(0, 7)} · Don Poncho ${dp.slice(0, 7)}`,
);
console.log(
  `Entran ${entra.length} archivos (${entra.filter((r) => !nuestro.has(r)).length} nuevos), ${conMarcas.length} con marcas de choque:`,
);
for (const [tipo, n] of contar(conMarcas, (r) => choques.get(r)))
  console.log(`   ${String(n).padStart(4)}  ${tipo}`);
console.log(`Se quedan como están ${devueltas.length}:`);
for (const [motivo, n] of contar(devueltas, (d) => d.motivo))
  console.log(`   ${String(n).padStart(4)}  ${motivo}`);

if (ENSAYO) {
  console.log('\n(ensayo: no se tocó nada)');
  process.exit(0);
}

// El árbol final se arma en un índice aparte: el de la fusión, con lo devuelto a su estado actual.
const carpeta = mkdtempSync(join(tmpdir(), 'par2-importar-'));
const entorno = { GIT_INDEX_FILE: join(carpeta, 'indice') };
let arbolFinal;
try {
  git(['read-tree', arbolFusion], { entorno });
  const lineas = devueltas.map(({ ruta }) => {
    const antes = nuestro.get(ruta);
    return antes ? `${antes.modo} ${antes.blob}\t${ruta}` : `0 ${CERO}\t${ruta}`;
  });
  if (lineas.length)
    git(['update-index', '--index-info'], { entorno, entrada: `${lineas.join('\n')}\n` });
  arbolFinal = git(['write-tree'], { entorno }).trim();
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}

// HEAD no se mueve: el índice y el árbol de trabajo quedan en el árbol final, listos para el commit.
git(['read-tree', '-u', '--reset', arbolFinal]);
console.log(
  `\n✓ Árbol ${arbolFinal.slice(0, 12)} en el índice y en el árbol de trabajo. Falta el commit.`,
);
console.log('  Archivos con marcas (para CHOQUES.md):');
for (const ruta of conMarcas.sort()) console.log(`   ${choques.get(ruta).padEnd(14)} ${ruta}`);
