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
 * Las excepciones se declaran UNA POR ARCHIVO Y POR REGLA, con su número exacto de coincidencias y
 * su motivo (`scripts/fuga-del-cliente.excepciones.json`). Ni por carpeta ni con comodines: una
 * excepción que cubre de más deja de ser una excepción, y una que ya no hace falta (porque el
 * archivo se limpió) también falla, para que la lista sólo pueda encogerse.
 */

/** Lo que nunca se mira: la historia de la paridad, que por definición nombra al cliente. */
export const EXENTOS_DE_RAIZ = [
  /^docs\/paridad-2\//,
  /^docs\/adr\/0002/,
  /^ORIGEN-PAR2\.md$/,
  /^scripts\/paridad-2\//,
  // La lista de excepciones nombra, por fuerza, la ruta de cada archivo exceptuado (y algunas
  // rutas llevan el nombre del cliente). Es el único archivo exento por su ruta exacta.
  /^scripts\/fuga-del-cliente\.excepciones\.json$/,
];

const EXTENSIONES_DE_CODIGO = /\.(?:ts|tsx|js|jsx|mjs|cjs|mts|cts|css)$/;

/** ¿Es código que llega a producción (no prueba, no QA, no utilería de pruebas)? */
export function esDeProduccion(ruta) {
  if (!EXTENSIONES_DE_CODIGO.test(ruta)) return false;
  if (!/^(?:apps|packages|scripts)\//.test(ruta)) return false;
  if (/\.(?:test|spec)\.[a-z]+$/.test(ruta)) return false;
  if (/(?:^|\/)(?:pruebas|qa|qa-final|__pruebas__|__tests__)\//.test(ruta)) return false;
  if (/(?:^|\/)pruebas\.[a-z]+$/.test(ruta)) return false;
  return true;
}

const NOMBRE = 'd[o]n[ _-]?p[o]nch[o]';

/**
 * Las reglas. `alcance`: `todo` (todo archivo versionado) o `produccion` (sólo `esDeProduccion`).
 * Todas son banderas `u`; `g` se agrega al contar.
 */
export const REGLAS = [
  {
    id: 'FUGA-01',
    nombre: 'el nombre del cliente',
    alcance: 'todo',
    regex: new RegExp(`\\b${NOMBRE}\\b|d[o]np[o]nch[o]|\\bD[O]N_P[O]NCH[O]\\b`, 'iu'),
  },
  {
    id: 'FUGA-02',
    nombre: 'su razón social y su lugar',
    alcance: 'todo',
    regex: /La Tradiciona[l]|Tradicional Barbac[o]a|Atem[o]ay[a]|X[o]chimilc[o]/u,
  },
  {
    id: 'FUGA-03',
    nombre: 'platillos de su carta como valor fijo',
    alcance: 'produccion',
    soloCodigo: true,
    regex:
      /(['"`])[^'"`\n]*(?<![\p{L}])(?:[Bb]arbac[o]a|[Cc][o]nsom[eé]|[Pp]ulque|[Mm]ixi[o]te|[Aa]rrachera|[Cc]abeza preparada)(?![\p{L}])[^'"`\n]*\1/u,
  },
  {
    id: 'FUGA-04',
    nombre: 'su prefijo de folio como literal',
    alcance: 'produccion',
    soloCodigo: true,
    regex: /['"`]DPC?['"`]|['"`][^'"`\n]*\bDPC?-0?\d{3,5}\b[^'"`\n]*['"`]/u,
  },
  {
    id: 'FUGA-05',
    nombre: 'su organización, su proyecto de Supabase y sus URLs',
    alcance: 'todo',
    regex: new RegExp(
      `mqlcusx[w][a-z0-9]*|617ec3a[d]-cdc5-46d4|p[o]s-d[o]n-p[o]nch[o]|d[o]np[o]nch[o]\\.mx`,
      'iu',
    ),
  },
  {
    id: 'FUGA-06',
    nombre: 'su marca visual',
    alcance: 'todo',
    regex: new RegExp(
      `#83653[f]|#ac8a5[f]|#16161[4]|/marca/d[o]n-p[o]nch[o]|d[o]n-p[o]nch[o]\\.(?:css|svg|png)|data-estil[o]=["']d[o]n-p[o]nch[o]|['"]d[o]n-p[o]nch[o]['"]`,
      'iu',
    ),
  },
];

/** ¿La línea es sólo un comentario (de código, de CSS o de HTML)? */
export function esLineaDeComentario(linea) {
  return /^\s*(?:\/\/|\/\*|\*|<!--|\{\/\*)/.test(linea);
}

/**
 * Cuenta las líneas de `texto` que casan con la regla (una línea con dos coincidencias cuenta una).
 * Con `soloCodigo` las líneas de comentario no cuentan: un ejemplo de formato escrito en un
 * comentario no es un valor fijo.
 */
export function contarLineas(texto, regex, soloCodigo = false) {
  let cuenta = 0;
  for (const linea of texto.split('\n')) {
    if (soloCodigo && esLineaDeComentario(linea)) continue;
    if (regex.test(linea)) cuenta += 1;
  }
  return cuenta;
}

/**
 * Analiza `archivos` ({ ruta, texto }) contra las reglas y devuelve las coincidencias por
 * archivo y regla: `{ ruta, regla, cuenta, ejemplo }`.
 */
export function analizar(archivos, reglas = REGLAS) {
  const hallazgos = [];
  for (const { ruta, texto } of archivos) {
    if (EXENTOS_DE_RAIZ.some((exento) => exento.test(ruta))) continue;
    for (const regla of reglas) {
      if (regla.alcance === 'produccion' && !esDeProduccion(ruta)) continue;
      const cuenta = contarLineas(texto, regla.regex, regla.soloCodigo === true);
      if (cuenta === 0) continue;
      const ejemplo = texto
        .split('\n')
        .find(
          (linea) =>
            regla.regex.test(linea) && !(regla.soloCodigo === true && esLineaDeComentario(linea)),
        );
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
    if (typeof excepcion.porque !== 'string' || excepcion.porque.trim().length < 30) {
      fallos.push(
        `la excepción de ${excepcion.archivo} · ${excepcion.regla} no dice por qué (30 caracteres como mínimo)`,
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
