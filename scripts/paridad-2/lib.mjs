/**
 * PAR-2 · Lo que comparten el mapa y la importación: hablar con git y calcular la fusión.
 */
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PUNTOS } from './reglas.mjs';

export const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/**
 * Corre git en la raíz del repositorio y devuelve su salida.
 * `tolerar`: `merge-tree` sale con 1 cuando hay choques, y su salida es justo lo que se quiere.
 */
export function git(argumentos, { tolerar = false, entrada, entorno } = {}) {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=false', ...argumentos], {
      cwd: RAIZ,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 512,
      input: entrada,
      env: entorno ? { ...process.env, ...entorno } : process.env,
      stdio: [entrada === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    if (tolerar && typeof error.stdout === 'string' && error.status === 1) return error.stdout;
    throw error;
  }
}

/** El commit completo de uno de los `PUNTOS`, o un error que dice cómo traerlo. */
export function exigirPunto(nombre) {
  try {
    return git(['rev-parse', '--verify', '--quiet', `${PUNTOS[nombre]}^{commit}`]).trim();
  } catch {
    console.error(`✗ No encuentro el commit ${PUNTOS[nombre]} (${nombre}).`);
    console.error('  Falta traer Don Poncho, de sólo lectura:');
    console.error('    git remote add donponcho https://github.com/M1gu3hb/POS-Don-Poncho.git');
    console.error('    git remote set-url --push donponcho NO-SE-EMPUJA-A-DON-PONCHO');
    console.error('    git fetch donponcho');
    process.exit(1);
  }
}

/** ruta → { modo, blob } de un árbol entero. */
export function arbol(referencia) {
  const mapa = new Map();
  for (const linea of git(['ls-tree', '-r', '-z', referencia]).split('\0')) {
    if (!linea) continue;
    const tab = linea.indexOf('\t');
    const [modo, , blob] = linea.slice(0, tab).split(' ');
    mapa.set(linea.slice(tab + 1), { modo, blob });
  }
  return mapa;
}

/**
 * La fusión de tres vías, sin tocar el árbol de trabajo.
 * Devuelve el árbol que git escribió (con las marcas de choque dentro de los archivos que
 * chocan) y los choques: ruta → tipo (`content`, `modify/delete`, `add/add`, `file location`…).
 */
export function fusionar(base, nuestro, suyo) {
  const salida = git(
    [
      '-c',
      'merge.conflictStyle=zdiff3',
      'merge-tree',
      '--write-tree',
      `--merge-base=${base}`,
      nuestro,
      suyo,
    ],
    { tolerar: true },
  );
  const lineas = salida.split('\n');
  const choques = new Map();
  let i = 1;
  for (; i < lineas.length && lineas[i] !== ''; i++) {
    const encaja = /^\d{6} [0-9a-f]{40,64} [123]\t(.+)$/.exec(lineas[i]);
    if (encaja) choques.set(encaja[1], 'otro');
  }
  for (; i < lineas.length; i++) {
    const encaja = /^CONFLICT \(([^)]+)\): (.*)$/.exec(lineas[i]);
    if (!encaja) continue;
    const [, tipo, resto] = encaja;
    const ruta =
      /Merge conflict in (.+)$/.exec(resto)?.[1] ??
      /^(.+?) (?:deleted|added|renamed) in /.exec(resto)?.[1] ??
      [...choques.keys()].filter((r) => resto.includes(r)).sort((a, b) => b.length - a.length)[0];
    if (ruta) choques.set(ruta, tipo);
  }
  return { arbol: lineas[0].trim(), choques };
}
