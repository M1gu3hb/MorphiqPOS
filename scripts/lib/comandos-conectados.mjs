/**
 * LOS COMANDOS QUE ESCRIBEN Y LO QUE LOS CONECTA (PAR-2 · L10B · H-033, E-5): la lectura que hace
 * `verify:acople` del árbol, separada de su script para poder probarla sobre un árbol de juguete.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function entradasDe(carpeta) {
  try {
    return readdirSync(carpeta, { withFileTypes: true });
  } catch {
    return [];
  }
}

/** Después de estos caracteres un `/` abre una expresión regular, no una división. */
const ANTES_DE_REGEX = new Set([
  '(',
  ',',
  '=',
  ':',
  '[',
  '!',
  '&',
  '|',
  '?',
  '{',
  '}',
  ';',
  '+',
  '-',
  '*',
  '%',
  '<',
  '>',
  '~',
  '^',
]);

/**
 * Recorre el texto separando comentarios, cadenas y código. Con `quitarCadenas` el contenido de
 * `'…'`, `"…"` y de lo literal de una plantilla se vacía (las comillas quedan; lo de `${…}` es
 * código y se conserva). Los comentarios se vuelven un espacio. Reconoce expresiones regulares para
 * que una comilla dentro de una no abra una cadena.
 */
function limpiar(texto, quitarCadenas) {
  let salida = '';
  const plantillas = []; // llaves abiertas dentro de cada `${`
  let i = 0;
  let ultimo = '';
  const n = texto.length;
  while (i < n) {
    const c = texto[i];
    const d = texto[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && texto[i] !== '\n') i += 1;
      salida += ' ';
      continue;
    }
    if (c === '/' && d === '*') {
      const fin = texto.indexOf('*/', i + 2);
      i = fin === -1 ? n : fin + 2;
      salida += ' ';
      continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && texto[j] !== c && texto[j] !== '\n') j += texto[j] === '\\' ? 2 : 1;
      salida += quitarCadenas ? `${c}${c}` : texto.slice(i, j + 1);
      i = j + 1;
      ultimo = c;
      continue;
    }
    if (c === '`') {
      const r = recorrerPlantilla(texto, i, quitarCadenas, plantillas);
      salida += r.salida;
      i = r.i;
      ultimo = '`';
      continue;
    }
    if (c === '/' && (ultimo === '' || ANTES_DE_REGEX.has(ultimo))) {
      let j = i + 1;
      let enClase = false;
      while (j < n && texto[j] !== '\n') {
        if (texto[j] === '\\') j += 2;
        else if (texto[j] === '[') {
          enClase = true;
          j += 1;
        } else if (texto[j] === ']') {
          enClase = false;
          j += 1;
        } else if (texto[j] === '/' && !enClase) break;
        else j += 1;
      }
      salida += quitarCadenas ? '/ /' : texto.slice(i, j + 1);
      i = j + 1;
      ultimo = '/';
      continue;
    }
    if (plantillas.length > 0 && c === '{') plantillas[plantillas.length - 1] += 1;
    if (plantillas.length > 0 && c === '}') {
      if (plantillas[plantillas.length - 1] === 0) {
        plantillas.pop();
        const r = recorrerPlantilla(texto, i, quitarCadenas, plantillas, true);
        salida += r.salida;
        i = r.i;
        ultimo = '`';
        continue;
      }
      plantillas[plantillas.length - 1] -= 1;
    }
    salida += c;
    if (!/\s/.test(c)) ultimo = c;
    i += 1;
  }
  return salida;
}

/** Lo literal de una plantilla, desde la comilla (o la `}` que la reanuda) hasta `${` o su cierre. */
function recorrerPlantilla(texto, inicio, quitarCadenas, plantillas, reanuda = false) {
  const n = texto.length;
  let j = inicio + 1;
  while (j < n && texto[j] !== '`' && !(texto[j] === '$' && texto[j + 1] === '{')) {
    j += texto[j] === '\\' ? 2 : 1;
  }
  const literal = texto.slice(inicio + 1, j);
  const abre = reanuda ? '' : '`';
  if (texto[j] === '$') {
    plantillas.push(0);
    return { salida: `${abre}${quitarCadenas ? '' : literal}\${`, i: j + 2 };
  }
  return { salida: `${abre}${quitarCadenas ? '' : literal}\``, i: j + 1 };
}

/** El texto sin comentarios (las cadenas se conservan: de ahí se leen las rutas de los imports). */
export function quitarComentarios(texto) {
  return limpiar(texto, false);
}

/** El texto sin comentarios y sin el contenido de las cadenas: sólo queda código. */
export function quitarComentariosYCadenas(texto) {
  return limpiar(texto, true);
}

const IMPORTACION = /\bimport\s+(type\s+)?([^;'"]*?)\s*from\s*(['"])[^'"\n]*\3\s*;?/g;

/**
 * Los nombres (originales, no alias) que el archivo IMPORTA de otro y USA en su código: no cuentan
 * los `import type`, los que sólo aparecen en un comentario o en una cadena, ni los importados que
 * nadie usa.
 */
export function nombresImportadosYUsados(texto) {
  const sinComentarios = quitarComentarios(texto);
  const codigo = quitarComentariosYCadenas(texto).replace(IMPORTACION, ' ');
  const usados = new Set();
  for (const m of sinComentarios.matchAll(IMPORTACION)) {
    if (m[1] !== undefined) continue;
    const llaves = /\{([^}]*)\}/.exec(m[2]);
    if (llaves === null) continue;
    for (const parte of llaves[1].split(',')) {
      const especificador = parte.trim();
      if (especificador === '' || /^type\s/.test(especificador)) continue;
      const [original, local = original] = especificador.split(/\s+as\s+/);
      if (new RegExp(`(?<![\\w$])${local.replace(/\$/g, '\\$')}(?![\\w$])`).test(codigo)) {
        usados.add(original);
      }
    }
  }
  return usados;
}

export function leerComandosYRutas(raiz) {
  const comandos = new Map();
  const pila = [join(raiz, 'packages', 'app', 'src')];
  while (pila.length > 0) {
    const actual = pila.pop();
    for (const entrada of entradasDe(actual)) {
      const ruta = join(actual, entrada.name);
      if (entrada.isDirectory()) {
        if (entrada.name !== 'node_modules' && entrada.name !== 'pruebas') pila.push(ruta);
        continue;
      }
      if (!entrada.name.endsWith('.ts') || entrada.name.includes('.test.')) continue;
      const contenido = readFileSync(ruta, 'utf8');
      for (const bloque of contenido.split(/^export const /m).slice(1)) {
        const nombre = /^(\w+) = definirComando</.exec(bloque)?.[1];
        if (nombre === undefined) continue;
        if (!/^\s*escribe: true,/m.test(bloque)) continue;
        comandos.set(nombre, ruta);
      }
    }
  }
  const importados = new Set();
  const ayudantesDeRuta = new Set();
  const pilaRutas = [join(raiz, 'apps', 'web', 'app')];
  while (pilaRutas.length > 0) {
    const actual = pilaRutas.pop();
    for (const entrada of entradasDe(actual)) {
      const ruta = join(actual, entrada.name);
      if (entrada.isDirectory()) {
        pilaRutas.push(ruta);
        continue;
      }
      if (entrada.name !== 'route.ts') continue;
      const texto = readFileSync(ruta, 'utf8');
      // Sólo código: un comentario o una cadena de la ruta no la conectan con nada.
      for (const m of quitarComentariosYCadenas(texto).matchAll(/[A-Za-z_$][A-Za-z0-9_$]*/g)) {
        importados.add(m[0]);
      }
      for (const m of quitarComentarios(texto).matchAll(
        /(?:\bfrom\s*|\bimport\s*\(\s*)['"]~\/servidor\/([A-Za-z0-9_-]+)['"]/g,
      )) {
        ayudantesDeRuta.add(m[1]);
      }
    }
  }
  for (const nombre of ayudantesDeRuta) {
    const archivo = join(raiz, 'apps', 'web', 'src', 'servidor', `${nombre}.ts`);
    if (!existsSync(archivo)) continue;
    // Lo que el ayudante IMPORTA y USA en código: nombrarlo en un comentario no lo conecta.
    for (const nombreImportado of nombresImportadosYUsados(readFileSync(archivo, 'utf8'))) {
      importados.add(nombreImportado);
    }
  }
  return { comandos, importados };
}
