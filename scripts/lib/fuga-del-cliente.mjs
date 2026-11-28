/**
 * LA FUGA DEL CLIENTE (PAR-2 · lote 10): el analizador de la puerta `verify:fuga`.
 *
 * El maestro es de TODOS los negocios; la marca, la carta, la organización y la infraestructura de
 * uno de ellos (el restaurante que nació del maestro y trabajó un mes más) no pueden viajar en su
 * código como valor fijo ni como valor por omisión. Esta pieza sólo ANALIZA: recibe una lista de
 * archivos con su texto y devuelve lo que encontró. La puerta (`scripts/verificar-fuga-del-cliente.mjs`)
 * es la que lee el árbol.
 *
 * LAS EXPRESIONES SE ARMAN DE MODO QUE ESTE ARCHIVO NO SE ENCUENTRE A SÍ MISMO: cada letra «o» de
 * un nombre va entre corchetes. La clase `[o]` casa con «o» en el texto que se analiza, y en este
 * código fuente el nombre nunca aparece seguido.
 *
 * Se cuentan COINCIDENCIAS (no líneas), sobre el texto normalizado (sin acentos ni mayúsculas, con
 * cualquier separador entre las dos palabras del nombre) y también sobre el nombre del archivo.
 * LÍMITES CONOCIDOS: una cadena partida en dos literales o armada en ejecución, el nombre en base64
 * y las siglas armadas letra a letra no se pueden ver sin ejecutar el código.
 *
 * Las excepciones se declaran UNA POR ARCHIVO Y POR REGLA, con su número exacto de coincidencias y
 * su motivo (`scripts/fuga-del-cliente.excepciones.json`), y la prueba fija el TOTAL y la SUMA como máximos
 * escritos a mano. Ni por carpeta ni con comodines: una
 * excepción que cubre de más deja de ser una excepción, y una que ya no hace falta (porque el
 * archivo se limpió) también falla, para que la lista sólo pueda encogerse.
 */

/**
 * LOS DOCUMENTOS HISTÓRICOS declarados: la lista CORTA Y EXPLÍCITA de lo que nombra al cliente por
 * oficio y crece con cada decisión. No se cuentan: se declaran, cada uno con su porqué.
 *
 *   · `reglas: 'todas'`: ni se mira (la historia de la paridad cita sus URLs, sus colores y sus
 *     carpetas tal cual, porque cuenta de dónde salió cada cosa).
 *   · `reglas: [ids]`: exento sólo de esas reglas; el resto (una URL, un proyecto de Supabase) sí
 *     se vigila.
 *
 * Para que un documento entre aquí hay que tocar este archivo y su prueba, a propósito.
 */
export const HISTORICOS = [
  {
    ruta: /^docs\/paridad-2\//,
    reglas: 'todas',
    porque:
      'La historia de la PAR-2: nombra al cliente y sus datos porque cuenta de dónde salió cada decisión.',
  },
  {
    ruta: /^docs\/adr\/0002-/,
    reglas: 'todas',
    porque:
      'El ADR 0002 decide la ruta de la paridad con el restaurante del cliente: lo nombra por oficio.',
  },
  {
    ruta: /^ORIGEN-PAR2\.md$/,
    reglas: 'todas',
    porque:
      'El origen de la PAR-2: de qué estado del cliente y del maestro se partió, con sus nombres.',
  },
  {
    ruta: /^scripts\/paridad-2\//,
    reglas: 'todas',
    porque:
      'Las herramientas de la comparación con el restaurante del cliente; son la historia de la PAR-2.',
  },
  {
    // La lista de excepciones nombra, por fuerza, la ruta de cada archivo exceptuado (y algunas
    // rutas llevan el nombre del cliente). Es el único archivo exento por su ruta exacta.
    ruta: /^scripts\/fuga-del-cliente\.excepciones\.json$/,
    reglas: 'todas',
    porque: 'Nombra la ruta de cada archivo exceptuado, y algunas llevan el nombre del cliente.',
  },
  {
    ruta: /^DECISIONES\.md$/,
    reglas: ['FUGA-01', 'FUGA-02'],
    porque:
      'El registro de decisiones de la paridad: nombra al cliente por oficio y crece con cada decisión.',
  },
  {
    ruta: /^docs\/paridad\//,
    reglas: ['FUGA-01', 'FUGA-02'],
    porque: 'La comparación de la PAR-1 con el restaurante del cliente: lo nombra por oficio.',
  },
  {
    ruta: /^docs\/reports\/023-/,
    reglas: ['FUGA-01', 'FUGA-02'],
    porque: 'El informe de cierre de la PAR-1 (paridad con el cliente): lo nombra por oficio.',
  },
];

const EXTENSIONES_DE_CODIGO = /\.(?:ts|tsx|js|jsx|mjs|cjs|mts|cts|css)$/;
const ES_DE_PRUEBA =
  /(?:^|\/)(?:pruebas|qa|qa-final|__pruebas__|__tests__)\/|\.(?:test|spec)\.[a-z]+$|(?:^|\/)pruebas\.[a-z]+$/;
/** Las migraciones aplicadas están fijadas por su hash en el ledger: no se reescriben para limpiarlas. */
const MIGRACION_FIJA = /^packages\/data\/src\/migraciones\/sql\/[^/]+\.sql$/;

/** ¿Es código que llega a producción (no prueba, no QA, no utilería de pruebas)? */
export function esDeProduccion(ruta) {
  if (!EXTENSIONES_DE_CODIGO.test(ruta)) return false;
  if (!/^(?:apps|packages|scripts)\//.test(ruta)) return false;
  return !ES_DE_PRUEBA.test(ruta);
}

/**
 * La superficie que llega a un negocio o a la infraestructura: el código de producción, el flujo
 * de CI (`.github/`), lo que se sirve tal cual (`apps/web/public/`), el SQL que no es una
 * migración ya fijada y los JSON de la aplicación (`apps/`, `packages/`, `infra/`).
 */
export function esSuperficieVigilada(ruta) {
  if (esDeProduccion(ruta)) return true;
  if (/^\.github\//.test(ruta)) return true;
  if (/^apps\/web\/public\//.test(ruta)) return true;
  if (MIGRACION_FIJA.test(ruta) || ES_DE_PRUEBA.test(ruta)) return false;
  if (/\.sql$/.test(ruta)) return /^(?:apps|packages|scripts|infra)\//.test(ruta);
  // Los JSON de `scripts/` son datos de las puertas (prosa de sus motivos), no de la aplicación.
  return /\.json$/.test(ruta) && /^(?:apps|packages|infra)\//.test(ruta);
}

/**
 * El texto como se compara el NOMBRE: sin escapes `\uXXXX`, sin acentos ni marcas combinantes,
 * con los espacios raros (espacio duro, de ancho especial) vueltos espacio, sin caracteres de
 * ancho cero y en minúsculas.
 */
export function normalizar(texto) {
  return texto
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .normalize('NFKD')
    .replace(/[\p{M}\u00ad\u200b-\u200f\u2060\ufeff]/gu, '')
    .toLowerCase();
}

/** Lo que puede ir ENTRE las dos palabras del nombre: espacios de cualquier clase, `.`, `_`, guiones. */
const SEP = String.raw`[\s._‐-―-]`;

/**
 * Las reglas. `alcance`: `todo` (todo archivo versionado) o `superficie` (`esSuperficieVigilada`).
 * `normaliza`: la regla se escribe en minúsculas y sin acentos y se compara con el texto
 * `normalizar`. `enNombre`: el nombre del archivo y de sus carpetas también cuenta.
 * Todas son banderas `u`; `g` se agrega al contar.
 */
export const REGLAS = [
  {
    id: 'FUGA-01',
    nombre: 'el nombre del cliente',
    alcance: 'todo',
    normaliza: true,
    enNombre: true,
    // Con separador, el borde izquierdo evita que el final de otra palabra se lea como el nombre;
    // pegadas valen en cualquier posición (un prefijo cualquiera no la salva). Sin borde derecho:
    // el nombre con una letra más sigue siendo el nombre.
    regex: new RegExp(`(?<![a-z])d[o]n${SEP}*p[o]nch[o]|d[o]np[o]nch[o]`, 'iu'),
  },
  {
    id: 'FUGA-02',
    nombre: 'su razón social y su lugar',
    alcance: 'todo',
    regex: /La\s+Tradiciona[l]|Tradicional\s+Barbac[o]a|Atem[o]ay[a]|Atem[o]yac|X[o]chimilc[o]/u,
  },
  {
    id: 'FUGA-03',
    nombre: 'platillos de su carta como valor fijo',
    alcance: 'superficie',
    soloCodigo: true,
    regex:
      /(['"`])[^'"`\n]*(?<![\p{L}])(?:[Bb]arbac[o]a|[Cc][o]nsom[eé]|[Pp]ulque|[Mm]ixi[o]te|[Aa]rrachera|[Cc]abeza preparada)(?![\p{L}])[^'"`\n]*\1/u,
  },
  {
    id: 'FUGA-04',
    nombre: 'su prefijo de folio como literal',
    alcance: 'superficie',
    soloCodigo: true,
    regex: /['"`]DPC?['"`]|['"`][^'"`\n]*\bDPC?-(?:0?\d{3,5}\b|\$\{)[^'"`\n]*['"`]/iu,
  },
  {
    id: 'FUGA-05',
    nombre: 'su organización, su proyecto de Supabase y sus URLs',
    alcance: 'todo',
    normaliza: true,
    enNombre: true,
    regex: new RegExp(
      `mqlcusx[w][a-z0-9]*|617ec3a[d]-cdc5-46d4|p[o]s-d[o]n-p[o]nch[o]|d[o]np[o]nch[o]\\.mx`,
      'iu',
    ),
  },
  {
    id: 'FUGA-06',
    nombre: 'su marca visual',
    alcance: 'todo',
    normaliza: true,
    enNombre: true,
    regex: new RegExp(
      `#83653[f]|#ac8a5[f]|#16161[4]|/marca/d[o]n-p[o]nch[o]|d[o]n-p[o]nch[o]\\.(?:css|svg|png)|data-estil[o]=["']d[o]n-p[o]nch[o]|['"]d[o]n-p[o]nch[o]['"]|rgba?\\(\\s*131\\s*,\\s*101\\s*,\\s*63\\b|rgba?\\(\\s*172\\s*,\\s*138\\s*,\\s*95\\b`,
      'iu',
    ),
  },
];

/** ¿La línea es sólo un comentario (de código, de CSS o de HTML)? */
export function esLineaDeComentario(linea) {
  return /^\s*(?:\/\/|\/\*|\*|<!--|\{\/\*)/.test(linea);
}

const GLOBALES = new WeakMap();

function enGlobal(regla) {
  let global = GLOBALES.get(regla);
  if (global === undefined) {
    global = new RegExp(regla.regex.source, `${regla.regex.flags.replace('g', '')}g`);
    GLOBALES.set(regla, global);
  }
  return global;
}

function lineasDeCodigo(texto, regla) {
  const base = regla.normaliza === true ? normalizar(texto) : texto;
  const lineas = base.split('\n');
  return regla.soloCodigo === true ? lineas.filter((l) => !esLineaDeComentario(l)) : lineas;
}

/**
 * Cuenta las COINCIDENCIAS de `regla` en `texto` (no las líneas: tres nombres en una línea son tres).
 * Con `soloCodigo` las líneas de comentario no cuentan: un ejemplo de formato escrito en un
 * comentario no es un valor fijo.
 */
export function contarCoincidencias(texto, regla) {
  const global = enGlobal(regla);
  let cuenta = 0;
  for (const linea of lineasDeCodigo(texto, regla)) cuenta += (linea.match(global) ?? []).length;
  return cuenta;
}

function reglasExentas(ruta) {
  const historico = HISTORICOS.find((h) => h.ruta.test(ruta));
  if (historico === undefined) return [];
  return historico.reglas === 'todas' ? 'todas' : historico.reglas;
}

function aplicaAlcance(regla, ruta) {
  return regla.alcance !== 'superficie' || esSuperficieVigilada(ruta);
}

/**
 * Analiza `archivos` ({ ruta, texto }) contra las reglas y devuelve las coincidencias por
 * archivo y regla: `{ ruta, regla, cuenta, ejemplo }`. Cuentan el contenido y, en las reglas
 * `enNombre`, el nombre del archivo y de sus carpetas.
 */
export function analizar(archivos, reglas = REGLAS) {
  const hallazgos = [];
  for (const { ruta, texto } of archivos) {
    const exentas = reglasExentas(ruta);
    if (exentas === 'todas') continue;
    const rutaNormal = normalizar(ruta);
    for (const regla of reglas) {
      if (exentas.includes(regla.id) || !aplicaAlcance(regla, ruta)) continue;
      const delTexto = contarCoincidencias(texto, regla);
      const delNombre =
        regla.enNombre === true ? (rutaNormal.match(enGlobal(regla)) ?? []).length : 0;
      const cuenta = delTexto + delNombre;
      if (cuenta === 0) continue;
      const global = enGlobal(regla);
      const lineasOriginales = texto.split('\n');
      const lineasVistas = lineasDeCodigo(texto, regla);
      const indice = lineasVistas.findIndex((linea) => {
        global.lastIndex = 0;
        return global.test(linea);
      });
      // Con `soloCodigo` se filtran líneas: el ejemplo se busca en las vistas, no por posición.
      const ejemplo =
        delTexto > 0 && indice >= 0
          ? (regla.normaliza === true ? lineasOriginales : lineasVistas)[indice]
          : ruta;
      hallazgos.push({
        ruta,
        regla: regla.id,
        cuenta,
        ejemplo: (ejemplo ?? '').trim().slice(0, 140),
      });
    }
  }
  return hallazgos;
}

/** Un motivo de verdad: 30 caracteres como mínimo y por lo menos cuatro palabras (no «aaaa…»). */
function esUnMotivo(porque) {
  if (typeof porque !== 'string' || porque.trim().length < 30) return false;
  return porque.trim().split(/\s+/).length >= 4;
}

/**
 * Cruza los hallazgos con las excepciones y devuelve los fallos, en texto.
 *
 * Una excepción es `{ archivo, regla, maximo, porque }`: `porque` de al menos 30 caracteres;
 * `maximo` es el número EXACTO de líneas que casan (ni una más, ni una menos).
 */
export function juzgar(hallazgos, excepciones) {
  const fallos = [];
  const porClave = new Map();
  for (const excepcion of excepciones) {
    const clave = `${excepcion.archivo}\u0000${excepcion.regla}`;
    if (porClave.has(clave)) {
      fallos.push(`excepción duplicada: ${excepcion.archivo} · ${excepcion.regla}`);
    }
    porClave.set(clave, excepcion);
    if (!esUnMotivo(excepcion.porque)) {
      fallos.push(
        `la excepción de ${excepcion.archivo} · ${excepcion.regla} no dice por qué (30 caracteres y cuatro palabras como mínimo)`,
      );
    }
    if (!Number.isInteger(excepcion.maximo) || excepcion.maximo < 1) {
      fallos.push(
        `la excepción de ${excepcion.archivo} · ${excepcion.regla} no fija su número exacto`,
      );
    }
    if (/[*?]/.test(excepcion.archivo) || excepcion.archivo.endsWith('/')) {
      fallos.push(
        `la excepción «${excepcion.archivo}» es una carpeta o un comodín: va un archivo por entrada`,
      );
    }
  }
  const vistas = new Set();
  for (const h of hallazgos) {
    const clave = `${h.ruta}\u0000${h.regla}`;
    vistas.add(clave);
    const excepcion = porClave.get(clave);
    if (excepcion === undefined) {
      fallos.push(
        `${h.ruta} · ${h.regla}: ${h.cuenta} línea(s) con datos del cliente, p. ej. «${h.ejemplo}»`,
      );
    } else if (h.cuenta !== excepcion.maximo) {
      fallos.push(
        `${h.ruta} · ${h.regla}: la excepción dice ${String(excepcion.maximo)} y hay ${h.cuenta}` +
          (h.cuenta > excepcion.maximo
            ? ' (creció: es una fuga nueva)'
            : ' (bajó: baja el máximo)'),
      );
    }
  }
  for (const excepcion of excepciones) {
    if (!vistas.has(`${excepcion.archivo}\u0000${excepcion.regla}`)) {
      fallos.push(
        `sobra la excepción de ${excepcion.archivo} · ${excepcion.regla}: el archivo ya no tiene nada que exceptuar`,
      );
    }
  }
  return fallos;
}
