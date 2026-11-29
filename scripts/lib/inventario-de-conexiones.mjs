/**
 * PAR-2.L8C · L8C-10 · EL ANALIZADOR DEL INVENTARIO DE CONEXIONES.
 *
 * Antes el inventario sólo preguntaba «¿el archivo menciona la guarda?». Eso deja pasar un guion que
 * llama a la guarda DESPUÉS de conectar, o con otra cadena, o que sólo la nombra en una cadena de
 * texto. Aquí se comprueba, sobre el código SIN comentarios, que:
 *
 * 1. si el archivo abre una conexión (cliente o pool propios, el cliente de `@morphiqpos/data`, o una
 *    herramienta de base de datos lanzada con `spawn`/`execFile`: `psql`, `pg_dump`, `supabase`),
 * 2. una guarda de la base se LLAMA antes de la primera de ellas, y
 * 3. la guarda recibe LA MISMA cadena que se usa para conectar (la del entorno, si la conexión la
 *    lee sola; si no, el mismo identificador reaparece después de la guarda).
 *
 * Es una comprobación estática razonable, no un intérprete: lo que no pueda decidir, lo niega.
 */

/** El código sin comentarios de bloque ni de línea (los comentarios cuentan su historia). */
export function sinComentarios(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, (bloque) => bloque.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((linea) => linea.replace(/^\s*\/\/.*$/, ''))
    .join('\n');
}

const GUARDAS = [
  /\bexigirBaseQueSePuedeTocar\s*\(/g,
  /\bexigirBaseDesechable\s*\(/g,
  /\bexigirProyectoVinculadoDelMaestro\s*\(/g,
  /\bexigirCopiaLocal\s*\(/g,
];

/** Las que ya abren la conexión DENTRO de la guarda: un solo paso, no hace falta orden. */
const DELEGADAS = /\b(consultarViva|consultarEn)\s*\(/;

const CONEXION_EXPLICITA =
  /new Client\(|new Pool\(|new pg\.Client\(|new pg\.Pool\(|\bpostgres\((?!\?)|new Kysely\(/g;
const CONEXION_IMPLICITA =
  /\bobtenerDb\(|\bobtenerPool\(|\bconTransaccion\(|\bcomprobarConexion\(|\bprepararPrimerAcceso\(|\bejecutor\.(?:migrar|migrarVinculado|emitirTanda)\(/g;
const LANZA_UN_PROCESO =
  /(?<![\w.])(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(|\b(?:child_process|cp|childProcess)\.(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(/g;
const HERRAMIENTA_DE_BASE = /\b(?:psql|pg_dump|pg_restore|supabase)(?:\.exe)?\b/i;

function primeraCoincidencia(codigo, expresion) {
  expresion.lastIndex = 0;
  const m = expresion.exec(codigo);
  return m === null ? -1 : m.index;
}

/** El primer argumento de la llamada cuyo paréntesis de apertura está en `posicion`. */
function primerArgumento(codigo, posicion) {
  let profundidad = 0;
  const inicio = posicion + 1;
  for (let i = posicion; i < codigo.length; i += 1) {
    const c = codigo[i];
    if (c === '(' || c === '[' || c === '{') profundidad += 1;
    else if (c === ')' || c === ']' || c === '}') {
      profundidad -= 1;
      if (profundidad === 0) return { texto: codigo.slice(inicio, i).trim(), fin: i + 1 };
    } else if (c === ',' && profundidad === 1) {
      return { texto: codigo.slice(inicio, i).trim(), fin: i + 1 };
    }
  }
  return { texto: '', fin: posicion + 1 };
}

const normalizar = (texto) =>
  texto.replace(/\s+/g, '').replace(/\bprocess\.env\.(\w+)/g, "process.env['$1']");

/**
 * La cadena que recibe la guarda llamada en `posicion` (normalizada), dónde termina la llamada y la variable
 * que recibe su resultado (`const destino = exigir…(…)`). `exigirCopiaLocal({ databaseUrl: X })` da `X`.
 */
function cadenaDeLaGuarda(codigo, posicion) {
  const parentesis = codigo.indexOf('(', posicion);
  const argumento = primerArgumento(codigo, parentesis);
  let texto = argumento.texto;
  const objeto = /databaseUrl\s*:\s*([^,}]+)/.exec(texto);
  if (objeto !== null) texto = objeto[1];
  const antes = codigo.slice(Math.max(0, posicion - 80), posicion);
  const resultado = /(\w+)\s*=\s*(?:await\s+)?$/.exec(antes)?.[1] ?? '';
  // Un identificador que es un alias de la variable de entorno (`const url = process.env['DATABASE_URL']`).
  const nombre = texto.trim();
  const alias = /^\w+$/.test(nombre)
    ? new RegExp(
        String.raw`(?:const|let)\s+${nombre}\s*=\s*(process\.env(?:\.\w+|\['\w+'\]))`,
      ).exec(codigo)?.[1]
    : undefined;
  return {
    texto: normalizar(texto),
    fin: argumento.fin,
    resultado,
    delEntorno: alias === undefined ? '' : normalizar(alias),
  };
}

/**
 * Analiza el código de UN archivo.
 * @returns {{ abre: boolean, ok: boolean, razon: string }}
 */
function analizarBase(fuente) {
  const codigo = sinComentarios(fuente);
  const explicita = primeraCoincidencia(codigo, CONEXION_EXPLICITA);
  const implicita = primeraCoincidencia(codigo, CONEXION_IMPLICITA);
  const proceso =
    HERRAMIENTA_DE_BASE.test(codigo) && primeraCoincidencia(codigo, LANZA_UN_PROCESO) !== -1
      ? primeraCoincidencia(codigo, LANZA_UN_PROCESO)
      : -1;
  const candidatas = [explicita, implicita, proceso].filter((i) => i !== -1);
  const delegada = DELEGADAS.test(codigo);

  if (candidatas.length === 0) {
    return { abre: delegada, ok: true, razon: '' };
  }
  const primera = Math.min(...candidatas);

  const guardas = GUARDAS.flatMap((expresion) => {
    expresion.lastIndex = 0;
    return [...codigo.matchAll(expresion)].map((m) => m.index);
  }).sort((a, b) => a - b);
  if (guardas.length === 0) {
    return {
      abre: true,
      ok: false,
      razon: 'abre una conexión y no llama a ninguna guarda de la base',
    };
  }
  if (!guardas.some((posicion) => posicion < primera)) {
    return {
      abre: true,
      ok: false,
      razon: 'la guarda de la base se llama DESPUÉS de abrir la conexión',
    };
  }

  // Cada tipo de conexión que el archivo abre tiene que estar cubierto por una guarda llamada ANTES
  // de la primera de ese tipo y con SU cadena.
  const cubierta = (posicionDeLaConexion, comoLaLee) =>
    guardas
      .filter((posicion) => posicion < posicionDeLaConexion)
      .map((posicion) => cadenaDeLaGuarda(codigo, posicion))
      .filter((cadena) => cadena.texto !== '')
      .some((cadena) => comoLaLee(cadena, normalizar(codigo.slice(cadena.fin))));

  // El cliente de la aplicación lee `DATABASE_URL`: la guarda recibe ésa, o la cadena que el guion
  // deja puesta en `DATABASE_URL`.
  const leeElEntorno = (cadena, resto) =>
    /process\.env\['DATABASE_URL'\]/.test(cadena.texto + cadena.delEntorno) ||
    new RegExp(`DATABASE_URL(?:']|)[:=]${escapar(cadena.texto)}`).test(resto);
  // Un cliente o una herramienta propios: el MISMO texto reaparece, ya fuera de la guarda, en lo que
  // conecta; o se conecta con la cadena que la guarda devolvió (`destino.cadena`).
  const mismaCadena = (cadena, resto) =>
    resto.includes(cadena.texto) ||
    (cadena.resultado !== '' && resto.includes(`${cadena.resultado}.cadena`));

  const cubre =
    (implicita === -1 || cubierta(implicita, leeElEntorno)) &&
    (explicita === -1 || cubierta(explicita, mismaCadena)) &&
    (proceso === -1 || cubierta(proceso, mismaCadena));
  if (cubre) return { abre: true, ok: true, razon: '' };
  return {
    abre: true,
    ok: false,
    razon: 'la guarda recibe una cadena distinta de la que se usa para conectar',
  };
}

const PETICION = /(?<![\w.])fetch\s*\(/;
const HABLA_CON_SUPABASE =
  /SUPABASE_URL|SERVICE_ROLE|\/rest\/v1|\/auth\/v1|\/storage\/v1|supabase\.co|api\.supabase\.com/;
const GUARDA_REST = /\bexigirUrlRestPermitida\s*\(/g;

const FUNCION_NOMBRADA = /(?:async\s+)?function\s+(\w+)\s*\(/g;

/**
 * Los nombres con los que el guion guarda el resultado de la guarda llamada en `posicion`: el suyo y, si
 * la guarda vive dentro de una función con nombre (`guardarLaUrlRest`), el de quien guarda lo que ella
 * devuelve (`const destinoRest = guardarLaUrlRest(…)`).
 */
function nombresDelResultado(codigo, posicion) {
  const propio = cadenaDeLaGuarda(codigo, posicion).resultado;
  const envolvente = funcionQueContiene(codigo, posicion);
  const delEnvoltorio =
    envolvente === undefined
      ? []
      : [
          ...codigo.matchAll(
            new RegExp(String.raw`(\w+)\s*=\s*(?:await\s+)?${envolvente}\s*\(`, 'g'),
          ),
        ].map((m) => m[1]);
  return [propio, ...delEnvoltorio].filter((nombre) => nombre !== '');
}

/** El nombre de la función con nombre que precede a `posicion` (la más cercana), o `undefined`. */
function funcionQueContiene(codigo, posicion) {
  return [...codigo.slice(0, posicion).matchAll(FUNCION_NOMBRADA)].at(-1)?.[1];
}

/**
 * PAR-2.L8C · L8F-6 · CADA petición usa lo que la guarda devolvió (`<resultado>.base`), no sólo una.
 * Un `fetch` suelto lo lleva en su propia llamada. Un `fetch` dentro de una función con nombre recibe la
 * URL como primer argumento: TODAS las llamadas a esa función pasan `<resultado>.base`, o pasan su propio
 * primer parámetro y entonces lo mismo se exige de TODAS las llamadas de la función que las contiene.
 */
function todasLasPeticionesUsanLaGuardada(codigo, resultados) {
  const usos = resultados.map((nombre) => `${nombre}.base`);
  const argumentoValido = (texto) => usos.some((uso) => texto.includes(uso));
  const primerParametro = (nombre) => {
    const m = new RegExp(String.raw`function\s+${nombre}\s*\(\s*(\w+)`).exec(codigo);
    return m?.[1] ?? '';
  };
  const llamadasA = (nombre) =>
    [...codigo.matchAll(new RegExp(String.raw`(?<![\w.])(?<!function\s)${nombre}\s*\(`, 'g'))].map(
      (m) => codigo.indexOf('(', m.index),
    );

  const funcionValida = (nombre, visitadas) => {
    if (visitadas.has(nombre)) return false;
    const parametro = primerParametro(nombre);
    return llamadasA(nombre).every((parentesis) => {
      const argumento = primerArgumento(codigo, parentesis).texto;
      if (argumentoValido(argumento)) return true;
      const contenedora = funcionQueContiene(codigo, parentesis);
      if (contenedora === undefined || parametro === '' || argumento !== parametro) return false;
      // El argumento es el primer parámetro de la función que contiene la llamada: se sube un nivel.
      return primerParametro(contenedora) === argumento
        ? funcionValida(contenedora, new Set([...visitadas, nombre]))
        : false;
    });
  };

  const peticiones = [...codigo.matchAll(new RegExp(PETICION.source, 'g'))].map((m) => m.index);
  return peticiones.every((posicion) => {
    const envolvente = funcionQueContiene(codigo, posicion);
    if (envolvente === undefined) {
      const parentesis = codigo.indexOf('(', posicion);
      return argumentoValido(codigo.slice(parentesis, cierreDe(codigo, parentesis, parentesis)));
    }
    return funcionValida(envolvente, new Set());
  });
}

/**
 * PAR-2.L8C · L8E-2 · Las peticiones HTTP a la API REST o de administración de Supabase: si el archivo
 * hace `fetch` y habla de Supabase, `exigirUrlRestPermitida` se llama ANTES de la primera petición y la
 * URL que se usa es la que la guarda devolvió (`<resultado>.base`).
 */
function analizarPeticionesRest(fuente) {
  const codigo = sinComentarios(fuente);
  const peticion = primeraCoincidencia(codigo, PETICION);
  if (peticion === -1 || !HABLA_CON_SUPABASE.test(codigo))
    return { abre: false, ok: true, razon: '' };
  const guardas = [...codigo.matchAll(GUARDA_REST)].map((m) => m.index);
  if (guardas.length === 0) {
    return {
      abre: true,
      ok: false,
      razon: 'hace peticiones a la API de Supabase y no llama a exigirUrlRestPermitida',
    };
  }
  const antes = guardas.filter((posicion) => posicion < peticion);
  if (antes.length === 0) {
    return {
      abre: true,
      ok: false,
      razon: 'la guarda de la URL de la API de Supabase se llama DESPUÉS de la primera petición',
    };
  }
  const resultados = antes.flatMap((posicion) => nombresDelResultado(codigo, posicion));
  if (!todasLasPeticionesUsanLaGuardada(codigo, resultados)) {
    return {
      abre: true,
      ok: false,
      razon: 'la URL de las peticiones no es la que la guarda devolvió (`resultado.base`)',
    };
  }
  return { abre: true, ok: true, razon: '' };
}

const CREA_UN_ALMACEN = /(?<![\w.])(?:crearAlmacenArchivos|new S3Client)\s*\(/g;
const GUARDA_ALMACEN = /\bexigirAlmacenPermitido\s*\(/g;

/**
 * PAR-2.L8C · L8F-1 · El almacén de archivos: cada vez que el archivo crea un cliente de almacenamiento
 * (`crearAlmacenArchivos(`, `new S3Client(`), `exigirAlmacenPermitido` se llamó ANTES (la primera
 * creación) y los argumentos de CADA creación usan `<resultado>.endpoint` de una guarda anterior, sin
 * leer `STORAGE_ENDPOINT` crudo.
 */
function analizarAlmacen(fuente) {
  const codigo = sinComentarios(fuente);
  const creaciones = [...codigo.matchAll(CREA_UN_ALMACEN)].map((m) => m.index);
  if (creaciones.length === 0) return { abre: false, ok: true, razon: '' };
  const guardas = [...codigo.matchAll(GUARDA_ALMACEN)].map((m) => m.index);
  if (guardas.length === 0) {
    return {
      abre: true,
      ok: false,
      razon: 'crea un cliente del almacén de archivos y no llama a exigirAlmacenPermitido',
    };
  }
  if (!guardas.some((posicion) => posicion < creaciones[0])) {
    return {
      abre: true,
      ok: false,
      razon: 'la guarda del almacén de archivos se llama DESPUÉS de crear el cliente',
    };
  }
  const resultados = guardas
    .map((posicion) => cadenaDeLaGuarda(codigo, posicion).resultado)
    .filter((nombre) => nombre !== '');
  const todasUsanLaGuardada = creaciones.every((posicion) => {
    const parentesis = codigo.indexOf('(', posicion);
    const { fin } = primerArgumento(codigo, parentesis);
    const llamada = normalizar(codigo.slice(parentesis, cierreDe(codigo, parentesis, fin)));
    return (
      !/STORAGE_ENDPOINT/.test(llamada) &&
      resultados.some((nombre) => llamada.includes(`${nombre}.endpoint`))
    );
  });
  if (!todasUsanLaGuardada) {
    return {
      abre: true,
      ok: false,
      razon:
        'el cliente del almacén no se crea con el endpoint que la guarda devolvió (`resultado.endpoint`)',
    };
  }
  return { abre: true, ok: true, razon: '' };
}

/** La posición del paréntesis que cierra la llamada abierta en `parentesis`. */
function cierreDe(codigo, parentesis, minimo) {
  let profundidad = 0;
  for (let i = parentesis; i < codigo.length; i += 1) {
    const c = codigo[i];
    if (c === '(' || c === '[' || c === '{') profundidad += 1;
    else if (c === ')' || c === ']' || c === '}') {
      profundidad -= 1;
      if (profundidad === 0) return Math.max(i + 1, minimo);
    }
  }
  return codigo.length;
}

/**
 * Analiza el código de UN archivo.
 * @returns {{ abre: boolean, ok: boolean, razon: string }}
 */
export function analizarConexiones(fuente) {
  const base = analizarBase(fuente);
  const rest = analizarPeticionesRest(fuente);
  const almacen = analizarAlmacen(fuente);
  if (base.abre && !base.ok) return base;
  if (rest.abre && !rest.ok) return rest;
  if (almacen.abre && !almacen.ok) return almacen;
  return { abre: base.abre || rest.abre || almacen.abre, ok: true, razon: '' };
}

const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
