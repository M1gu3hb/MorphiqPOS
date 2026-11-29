#!/usr/bin/env node
/**
 * PAR-2 · El MAPA: cada diferencia entre el maestro y POS Don Poncho, clasificada.
 *
 *   node scripts/paridad-2/mapa.mjs            escribe docs/paridad-2/MAPA.md y mapa-archivos.tsv
 *   node scripts/paridad-2/mapa.mjs --verificar  falla si lo escrito ya no coincide con lo calculado
 *
 * Necesita el remoto de sólo lectura con Don Poncho traído:
 *   git remote add donponcho <la URL del repositorio del cliente> && git fetch donponcho
 *
 * Compara cuatro árboles (`PUNTOS` en reglas.mjs): el origen (O), el punto de la PAR-1 (P), el
 * maestro (M) y Don Poncho (D). Por archivo:
 *
 *   sólo en M                          → MULTIGIRO DEL MAESTRO   (se queda)
 *   en M y D, D no lo tocó desde P     → MULTIGIRO DEL MAESTRO   (la variante del maestro se queda)
 *   D lo cambió desde P, M sigue en P  → GENÉRICO / RESTAURANTE  (entra limpio)   o DEL CLIENTE
 *   nuevo en D                         → GENÉRICO / RESTAURANTE  (entra)          o DEL CLIENTE
 *   los dos lo cambiaron desde P       → CHOQUE (con marcas, o fusión limpia que hay que revisar)
 *
 * R27: es un cálculo sobre git, no una opinión. Las funciones (la segunda mitad del MAPA) salen de
 * `funciones.json`, que sí está escrito a mano: aquí sólo se cruza contra los árboles.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { RAIZ, arbol as arbolConModo, exigirPunto, fusionar } from './lib.mjs';
import { PUNTOS, contenidoDe, reglaQueLaDejaFuera, reglaQueLaRegenera, zonaDe } from './reglas.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SALIDA = join(RAIZ, 'docs', 'paridad-2');
const VERIFICAR = process.argv.includes('--verificar');

/** ruta → blob, de un árbol entero. */
function arbol(commit) {
  return new Map([...arbolConModo(commit)].map(([ruta, { blob }]) => [ruta, blob]));
}

function clasificar(ruta, { o, p, m, d }, choques) {
  const fuera = reglaQueLaDejaFuera(ruta);
  const regenera = reglaQueLaRegenera(ruta);
  const contenido = contenidoDe(ruta);

  if (d === undefined) {
    return {
      clase: 'MULTIGIRO DEL MAESTRO',
      accion: 'se queda',
      nota: o ? 'Don Poncho lo quitó (DP-2) o lo borró' : 'nuevo del maestro después del origen',
    };
  }
  const dpLoToco = d !== p;
  if (!dpLoToco) {
    if (m === undefined) {
      return {
        clase: 'DEL CLIENTE',
        accion: 'no entra',
        nota: fuera?.por ?? 'anterior a la PAR-1, que ya decidió no portarlo',
      };
    }
    return {
      clase: 'MULTIGIRO DEL MAESTRO',
      accion: 'se queda',
      nota: 'la variante del maestro; Don Poncho no lo tocó después de la PAR-1',
    };
  }
  // De aquí en adelante, Don Poncho lo cambió o lo creó después de la PAR-1.
  if (fuera) return { clase: 'DEL CLIENTE', accion: 'no entra', nota: fuera.por };
  if (regenera) return { clase: contenido, accion: 'se regenera', nota: regenera.por };
  if (m === undefined && p === undefined)
    return { clase: contenido, accion: 'entra', nota: 'nuevo en Don Poncho' };
  if (m === p)
    return {
      clase: contenido,
      accion: 'entra',
      nota: 'el maestro sigue en la versión de la PAR-1',
    };
  const tipo = choques.get(ruta);
  if (tipo) return { clase: 'CHOQUE', accion: 'resolver', nota: `${tipo} · ${contenido}` };
  if (m === undefined)
    return { clase: 'CHOQUE', accion: 'resolver', nota: `modify/delete · ${contenido}` };
  return {
    clase: 'CHOQUE',
    accion: 'fusión limpia: revisar',
    nota: `los dos lo cambiaron · ${contenido}`,
  };
}

function tabla(encabezados, filas) {
  const linea = (celdas) => `| ${celdas.join(' | ')} |`;
  return [linea(encabezados), linea(encabezados.map(() => '---')), ...filas.map(linea)].join('\n');
}

function contar(elementos, clave) {
  const cuenta = new Map();
  for (const e of elementos) cuenta.set(clave(e), (cuenta.get(clave(e)) ?? 0) + 1);
  return [...cuenta.entries()].sort(
    (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])),
  );
}

// ── cálculo ──────────────────────────────────────────────────────────────────────────────────
const commits = Object.fromEntries(Object.keys(PUNTOS).map((n) => [n, exigirPunto(n)]));
const O = arbol(commits.origen);
const P = arbol(commits.par1);
const M = arbol(commits.maestro);
const D = arbol(commits.cliente);
const { choques } = fusionar(commits.par1, commits.maestro, commits.cliente);

const filas = [];
for (const ruta of new Set([...M.keys(), ...D.keys()])) {
  const blobs = { o: O.get(ruta), p: P.get(ruta), m: M.get(ruta), d: D.get(ruta) };
  if (blobs.m === blobs.d) continue; // idénticos: no es una diferencia
  filas.push({ ruta, zona: zonaDe(ruta), ...clasificar(ruta, blobs, choques) });
}
// Lo que Don Poncho borró después de la PAR-1 y el maestro conserva: hay que decidirlo a mano.
for (const fila of filas) {
  if (D.has(fila.ruta) || !P.has(fila.ruta)) continue;
  fila.accion =
    M.get(fila.ruta) === P.get(fila.ruta)
      ? 'decidir: Don Poncho lo borró'
      : 'decidir: Don Poncho lo borró y el maestro lo cambió';
}
filas.sort((a, b) => a.ruta.localeCompare(b.ruta));

const migraciones = [...D.keys()]
  .filter((r) => /^packages\/data\/src\/migraciones\/sql\/\d+_.*\.sql$/.test(r) && !M.has(r))
  .sort()
  .map((r) => ({
    ruta: r,
    numero: Number(/\/(\d+)_/.exec(r)[1]),
    blob: D.get(r),
    enPar1: P.has(r),
  }));

// ── funciones (escritas a mano en funciones.json, cruzadas aquí contra los árboles) ────────────
const rutaFunciones = join(AQUI, 'funciones.json');
const funciones = existsSync(rutaFunciones)
  ? JSON.parse(readFileSync(rutaFunciones, 'utf8')).funciones
  : [];
const porRuta = new Map(filas.map((f) => [f.ruta, f]));
function cruzar(funcion) {
  const prefijos = funcion.rutas ?? [];
  const empareja = (ruta) =>
    prefijos.some((pre) => ruta === pre || ruta.startsWith(pre.endsWith('/') ? pre : `${pre}`));
  const enDp = [...D.keys()].filter(empareja);
  const enMaestro = [...M.keys()].filter(empareja);
  const pendientes = enDp.map((r) => porRuta.get(r)).filter((f) => f && f.accion !== 'se queda');
  const pruebas = enDp.filter((r) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(r)).length;
  return {
    enDp: enDp.length,
    enMaestro: enMaestro.length,
    porTraer: pendientes.length,
    choques: pendientes.filter((f) => f.clase === 'CHOQUE').length,
    pruebas,
  };
}

// ── escritura ────────────────────────────────────────────────────────────────────────────────
const corto = (sha) => sha.slice(0, 7);
const lista = (rutas) => rutas.map((r) => `- \`${r}\``).join('\n');
const deClase = (clase) => filas.filter((f) => f.clase === clase);
const conMarcas = filas.filter((f) => f.clase === 'CHOQUE' && f.accion === 'resolver');
const limpias = filas.filter((f) => f.accion === 'fusión limpia: revisar');
const borradas = filas.filter((f) => f.accion.startsWith('decidir'));
const entran = filas.filter((f) => f.accion === 'entra');

const secciones = [
  '# PAR-2 · MAPA de diferencias entre el maestro y POS Don Poncho',
  '',
  '> **Generado** por `node scripts/paridad-2/mapa.mjs`. No se edita a mano: se cambian las reglas',
  '> (`scripts/paridad-2/reglas.mjs`) o las funciones (`scripts/paridad-2/funciones.json`) y se vuelve a',
  '> generar. El detalle por archivo está en `mapa-archivos.tsv`.',
  '',
  tabla(
    ['Punto', 'Commit', 'Qué es'],
    [
      ['Origen', `\`${corto(commits.origen)}\``, 'donde POS Don Poncho nació del maestro'],
      [
        'PAR-1',
        `\`${corto(commits.par1)}\``,
        'hasta donde la PAR-1 ya trajo Don Poncho; **la base de la fusión**',
      ],
      ['Maestro', `\`${corto(commits.maestro)}\``, '`main` de MorphiqPOS al empezar'],
      ['Don Poncho', `\`${corto(commits.cliente)}\``, '`main` del repositorio del cliente (DP-25)'],
    ],
  ),
  '',
  `Archivos distintos entre el maestro y Don Poncho: **${filas.length}**.`,
  '',
  '## 1 · Resumen por clase',
  '',
  tabla(
    ['Clase', 'Qué se hace', 'Archivos'],
    contar(filas, (f) => `${f.clase}\u0000${f.accion}`).map(([k, n]) => [
      ...k.split('\u0000'),
      String(n),
    ]),
  ),
  '',
  '- **GENÉRICO** y **RESTAURANTE**: lo que entra. Genérico sirve a cualquier giro; restaurante es del giro.',
  '- **DEL CLIENTE**: no entra (su marca, su menú, sus documentos, sus guiones).',
  '- **MULTIGIRO DEL MAESTRO**: lo que Don Poncho quitó o nunca tuvo, y la variante del maestro de lo que comparten. Se queda.',
  '- **CHOQUE**: los dos lo cambiaron después de la PAR-1. «resolver» lleva marcas de git; «fusión limpia» la resolvió git sola y hay que revisarla.',
  '',
  '## 2 · Lo que entra, por zona',
  '',
  tabla(
    ['Zona', 'Genérico', 'Restaurante', 'Total'],
    contar(entran, (f) => f.zona).map(([zona, n]) => {
      const r = entran.filter((f) => f.zona === zona && f.clase === 'RESTAURANTE').length;
      return [`\`${zona}\``, String(n - r), String(r), String(n)];
    }),
  ),
  '',
  '## 3 · Migraciones que Don Poncho tiene y el maestro no',
  '',
  tabla(
    ['Número', 'Archivo', 'Blob', 'Nota'],
    migraciones.map((mig) => [
      String(mig.numero),
      `\`${mig.ruta.split('/').pop()}\``,
      `\`${corto(mig.blob)}\``,
      mig.enPar1 ? 'anterior a la PAR-1, que decidió no traerla' : 'nueva después de la PAR-1',
    ]),
  ),
  '',
  `## 4 · Choques con marcas (${conMarcas.length})`,
  '',
  tabla(
    ['Zona', 'Archivos', 'Tipos'],
    contar(conMarcas, (f) => f.zona).map(([zona, n]) => [
      `\`${zona}\``,
      String(n),
      contar(
        conMarcas.filter((f) => f.zona === zona),
        (f) => f.nota.split(' · ')[0],
      )
        .map(([t, c]) => `${t} ${c}`)
        .join(', '),
    ]),
  ),
  '',
  '<details><summary>La lista</summary>',
  '',
  conMarcas.map((f) => `- \`${f.ruta}\` — ${f.nota}`).join('\n'),
  '',
  '</details>',
  '',
  `## 5 · Fusiones limpias que hay que revisar (${limpias.length})`,
  '',
  'Los dos lados cambiaron el archivo después de la PAR-1 y git los fusionó sin marcas. Compila o no,',
  'puede estar mal: es la lista del revisor.',
  '',
  tabla(
    ['Zona', 'Archivos'],
    contar(limpias, (f) => f.zona).map(([zona, n]) => [`\`${zona}\``, String(n)]),
  ),
  '',
  '<details><summary>La lista</summary>',
  '',
  lista(limpias.map((f) => f.ruta)),
  '',
  '</details>',
  '',
  `## 6 · Lo que Don Poncho borró después de la PAR-1 y el maestro conserva (${borradas.length})`,
  '',
  borradas.length ? borradas.map((f) => `- \`${f.ruta}\` — ${f.accion}`).join('\n') : 'Nada.',
  '',
  `## 7 · Del cliente: no entra (${deClase('DEL CLIENTE').length})`,
  '',
  tabla(
    ['Por qué', 'Archivos'],
    contar(deClase('DEL CLIENTE'), (f) => f.nota).map(([k, n]) => [k, String(n)]),
  ),
  '',
  `## 8 · Multigiro del maestro: se queda (${deClase('MULTIGIRO DEL MAESTRO').length})`,
  '',
  tabla(
    ['Por qué', 'Archivos'],
    contar(deClase('MULTIGIRO DEL MAESTRO'), (f) => f.nota).map(([k, n]) => [k, String(n)]),
  ),
  '',
  tabla(
    ['Zona (las 25 mayores)', 'Archivos'],
    contar(deClase('MULTIGIRO DEL MAESTRO'), (f) => f.zona)
      .slice(0, 25)
      .map(([zona, n]) => [`\`${zona}\``, String(n)]),
  ),
  '',
  '## 9 · Por función',
  '',
  funciones.length
    ? tabla(
        [
          'Función',
          'Etapa',
          'Clase',
          'Giros',
          'Archivos en Don Poncho',
          'En el maestro',
          'Por traer',
          'Choques',
          'Pruebas',
          'Migraciones',
        ],
        funciones.map((f) => {
          const c = cruzar(f);
          return [
            `**${f.nombre}**<br>${(f.rutas ?? []).map((r) => `\`${r}\``).join(' ')}`,
            f.etapa ?? '',
            f.clase ?? '',
            (f.giros ?? []).join(', '),
            String(c.enDp),
            String(c.enMaestro),
            String(c.porTraer),
            String(c.choques),
            String(c.pruebas),
            (f.migraciones ?? []).join(', '),
          ];
        }),
      )
    : 'Pendiente: falta `scripts/paridad-2/funciones.json`.',
  '',
];

const md = `${secciones.join('\n')}\n`;
const tsv = `${['ruta', 'zona', 'clase', 'accion', 'nota'].join('\t')}\n${filas
  .map((f) => [f.ruta, f.zona, f.clase, f.accion, f.nota].join('\t'))
  .join('\n')}\n`;

async function conFormato(texto, archivo) {
  const prettier = await import('prettier');
  const opciones = (await prettier.resolveConfig(archivo)) ?? {};
  return prettier.format(texto, { ...opciones, filepath: archivo });
}

const rutaMd = join(SALIDA, 'MAPA.md');
const rutaTsv = join(SALIDA, 'mapa-archivos.tsv');
const mdFinal = await conFormato(md, rutaMd);

if (VERIFICAR) {
  const igual = (ruta, texto) =>
    existsSync(ruta) && readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n') === texto;
  if (!igual(rutaMd, mdFinal) || !igual(rutaTsv, tsv)) {
    console.error('✗ docs/paridad-2/MAPA.md o mapa-archivos.tsv no coinciden con lo calculado.');
    console.error('  Corre: node scripts/paridad-2/mapa.mjs');
    process.exit(1);
  }
  console.log('✓ MAPA al día.');
} else {
  mkdirSync(SALIDA, { recursive: true });
  writeFileSync(rutaMd, mdFinal, 'utf8');
  writeFileSync(rutaTsv, tsv, 'utf8');
  console.log(`✓ MAPA: ${filas.length} archivos distintos.`);
  for (const [k, n] of contar(filas, (f) => `${f.clase} · ${f.accion}`))
    console.log(`   ${String(n).padStart(5)}  ${k}`);
  console.log(`   migraciones por traer: ${migraciones.map((m) => m.numero).join(', ')}`);
}
