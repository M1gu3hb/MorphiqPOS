#!/usr/bin/env node
/**
 * PAR-2 · LOTE 1 · EL CODEMOD DE NOMBRES (repetible).
 *
 * POS Don Poncho renombró «demo/demostración» a «prueba» (DP-2); lo que entró de él en la PAR-2
 * trae esos nombres. La tabla (`renombres.json`) dice a qué se traduce cada uno.
 *
 *   node scripts/paridad-2/nombres.mjs --aplicar      reemplaza los «seguros» en lo que entró y
 *                                                     mueve las rutas que se puedan mover solas
 *   node scripts/paridad-2/nombres.mjs --verificar    falla si queda un nombre de DP en el árbol
 *   node scripts/paridad-2/nombres.mjs --comprobar    cada par contra los dos árboles (DP y maestro)
 *
 * Los de «contexto» no se tocan solos: son de a uno, a mano (la forma cambió, no sólo el nombre).
 * `--verificar` los reporta hasta que se hayan traducido.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { git, RAIZ } from './lib.mjs';
import { buscarNombres, construirReglas, reemplazarSeguros } from './nombres-nucleo.mjs';

const TABLA = JSON.parse(readFileSync(join(RAIZ, 'scripts/paridad-2/renombres.json'), 'utf8'));
const REGLAS = construirReglas(TABLA);
const NO_TEXTO = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|pdf|zip|exe|apk|lock)$/iu;

function lista(salida) {
  return salida.split('\n').filter((linea) => linea !== '');
}

function fueraDeAlcance(ruta) {
  return NO_TEXTO.test(ruta) || TABLA.excluidos.some((prefijo) => ruta.startsWith(prefijo));
}

function archivosRastreados() {
  return lista(git(['ls-files'])).filter((ruta) => !fueraDeAlcance(ruta));
}

function archivosQueEntraron() {
  const { desde, hasta } = TABLA.importacion;
  return lista(git(['diff', '--name-only', desde, hasta])).filter(
    (ruta) => !fueraDeAlcance(ruta) && existsSync(join(RAIZ, ruta)),
  );
}

function aplicar() {
  let archivos = 0;
  let cambios = 0;
  for (const ruta of archivosQueEntraron()) {
    const original = readFileSync(join(RAIZ, ruta), 'utf8');
    const { texto, cambios: n } = reemplazarSeguros(original, REGLAS);
    if (n === 0) continue;
    writeFileSync(join(RAIZ, ruta), texto);
    archivos += 1;
    cambios += n;
    console.log(`  ${String(n).padStart(3)} · ${ruta}`);
  }
  console.log(`\nSeguros: ${cambios} reemplazos en ${archivos} archivos.`);
  for (const ruta of TABLA.rutas) {
    const origen = ruta.de.replace(/\/$/u, '');
    if (!existsSync(join(RAIZ, origen))) continue;
    if (existsSync(join(RAIZ, ruta.a.replace(/\/$/u, '')))) {
      console.log(`  A MANO · ${ruta.de} → ${ruta.a} (el destino ya existe): ${ruta.como}`);
    } else {
      git(['mv', origen, ruta.a.replace(/\/$/u, '')]);
      console.log(`  movido · ${ruta.de} → ${ruta.a}`);
    }
  }
}

function verificar() {
  const hallazgos = [];
  for (const ruta of archivosRastreados()) {
    if (!existsSync(join(RAIZ, ruta))) continue;
    hallazgos.push(...buscarNombres(readFileSync(join(RAIZ, ruta), 'utf8'), ruta, REGLAS));
  }
  const rutasVivas = TABLA.rutas.filter(
    (ruta) => ruta.prohibida && existsSync(join(RAIZ, ruta.de.replace(/\/$/u, ''))),
  );
  for (const hallazgo of hallazgos) {
    console.log(
      `✗ ${hallazgo.archivo}:${hallazgo.linea} · ${hallazgo.nombre} · ${hallazgo.texto.slice(0, 100)}`,
    );
  }
  for (const ruta of rutasVivas)
    console.log(`✗ la ruta ${ruta.de} sigue existiendo (va a ${ruta.a})`);
  const porNombre = new Map();
  for (const hallazgo of hallazgos) {
    porNombre.set(hallazgo.nombre, (porNombre.get(hallazgo.nombre) ?? 0) + 1);
  }
  if (hallazgos.length + rutasVivas.length === 0) {
    console.log(
      '✓ Ningún nombre de Don Poncho (de la tabla) fuera de docs/paridad-2 y scripts/paridad-2.',
    );
    return 0;
  }
  console.log(
    `\n✗ ${hallazgos.length} nombres y ${rutasVivas.length} rutas de Don Poncho sin traducir:`,
  );
  for (const [nombre, n] of [...porNombre].sort((a, b) => b[1] - a[1]))
    console.log(`    ${n} · ${nombre}`);
  return 1;
}

function existeEn(referencia, texto) {
  try {
    // `git grep -q` sale con 0 si encontró y con 1 si no: aquí el 1 llega como excepción.
    git(['grep', '-F', '-q', '-e', texto, referencia, '--', '.']);
    return true;
  } catch {
    // Un archivo que nadie nombra por su ruta (el guion de siembra): se mira si existe.
    try {
      git(['cat-file', '-e', `${referencia}:${texto}`]);
      return true;
    } catch {
      return false;
    }
  }
}

function comprobar() {
  let malos = 0;
  const pares = [...TABLA.seguros, ...TABLA.contexto];
  for (const par of pares) {
    const enDp = existeEn(TABLA.arboles.dp, par.de);
    const enMaestro =
      par.a === null || par.nuevo === true ? null : existeEn(TABLA.arboles.maestro, par.a);
    const dpOk = enDp;
    const maestroOk = enMaestro === null ? true : enMaestro;
    // Un nombre nuevo de DP (después de la PAR-1) puede no estar en el árbol viejo: sólo se exige
    // que esté en el de DP de hoy y que su par esté en el maestro.
    const marca = dpOk && maestroOk ? '✓' : '✗';
    if (marca === '✗') malos += 1;
    console.log(
      `${marca} ${par.de}  [DP ${dpOk ? 'sí' : 'NO'}]  →  ${par.a ?? '(sin par)'}  [maestro ${enMaestro === null ? '—' : enMaestro ? 'sí' : 'NO'}]`,
    );
  }
  console.log(
    `\n${pares.length - malos} de ${pares.length} pares comprobados contra los dos árboles.`,
  );
  return malos === 0 ? 0 : 1;
}

const modo = process.argv[2];
if (modo === '--aplicar') aplicar();
else if (modo === '--verificar') process.exit(verificar());
else if (modo === '--comprobar') process.exit(comprobar());
else {
  console.error('Uso: node scripts/paridad-2/nombres.mjs --aplicar | --verificar | --comprobar');
  process.exit(2);
}
