/**
 * DP-15.1 (DP-D92) y PAR-2.L8 (H-030) · A QUÉ BASE ENTRA UN GUION, Y CÓMO LEE.
 *
 * La app entra a la base por el pooler de transacción (Supavisor, puerto 6543): una conexión del
 * servidor la usan muchos clientes, uno tras otro. Lo que un guion deje pegado en ella —un `SET` de
 * sesión, una transacción que no se cerró— lo hereda la siguiente petición de la app. Así, el 08 y
 * el 09-11, unos guiones de revisión con `set default_transaction_read_only = on` dejaron al
 * limitador y al carrito del portal fallando con `25006` (DP-D91, DP-D92).
 *
 * Por eso un guion que toca una base:
 * 1. entra SÓLO a una base de la lista POSITIVA: la local (cualquier puerto menos el 6543) o el
 *    proyecto del maestro por la conexión directa o la de sesión (5432). Todo lo demás se niega
 *    ANTES de conectar, con un mensaje que dice qué se permite;
 * 2. no entra jamás a un proyecto de otro cliente, ni para leer (`PROYECTOS_AJENOS`), escrito como
 *    se escriba;
 * 3. lee la cadena como la lee el driver (`pg-connection-string`, la misma librería de `pg`), no con
 *    `URL`: en la consulta, `?port=` y `?host=` mandan sobre la URL, y la guarda tiene que ver el
 *    host y el puerto RESULTANTES. Cualquier parámetro fuera de una lista blanca corta se niega;
 * 4. lee dentro de UNA transacción `read only` y la cierra con `rollback` en un `finally`.
 *
 * Este es el ÚNICO módulo que decide a qué base se entra: todo guion que abre una conexión pasa por
 * `exigirBaseQueSePuedeTocar`.
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PROYECTO_DEL_MAESTRO,
  PROYECTOS_AJENOS,
} from '../../packages/contracts/src/negocios/index.ts';

/** El puerto del pooler de transacción de Supabase: el de la app, nunca el de un guion. */
export const PUERTO_DEL_POOLER_DE_TRANSACCION = '6543';

/** El puerto de la conexión directa y de la de sesión de Supabase. */
const PUERTO_DE_SESION = '5432';

/** Lo único que la consulta de la cadena puede traer. Todo lo demás cambia el destino o lee archivos. */
const PARAMETROS_ADMITIDOS = new Set(['sslmode', 'application_name']);

/** Variables de entorno que el driver (o libpq) usaría para encaminar la conexión. */
const VARIABLES_QUE_ENCAMINAN = ['PGOPTIONS', 'PGSERVICE', 'PGHOSTADDR'];

const ANFITRIONES_LOCALES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

/** El pooler de sesión de Supabase: `aws-<n>-<región>.pooler.supabase.com`. */
const POOLER_DE_SUPABASE = /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/;

const QUE_SE_PERMITE =
  'sólo se toca la base local (127.0.0.1, localhost o ::1, en cualquier puerto menos el 6543 del ' +
  `pooler de la app) o el proyecto del maestro (${PROYECTO_DEL_MAESTRO}) por la conexión directa ` +
  `(db.<proyecto>.supabase.co:${PUERTO_DE_SESION}) o la de sesión (usuario postgres.<proyecto>, ` +
  `puerto ${PUERTO_DE_SESION}).`;

/**
 * El `parse` de `pg-connection-string` que usa el driver: la misma librería, la misma versión (la
 * que `pg` resuelve desde `packages/data`), no una copia ni otro intérprete de URL.
 */
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const requerirDesdeData = createRequire(join(RAIZ, 'packages', 'data', 'package.json'));
const { parse: leerCadenaComoElDriver } = createRequire(requerirDesdeData.resolve('pg'))(
  'pg-connection-string',
);

/** Decodifica `%xx` hasta que ya no cambie; `null` si la codificación está rota (falla cerrado). */
function decodificar(texto) {
  let actual = texto;
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    let siguiente;
    try {
      siguiente = decodeURIComponent(actual);
    } catch {
      return null;
    }
    if (siguiente === actual) return actual;
    actual = siguiente;
  }
  return null;
}

/**
 * ¿El texto nombra ese proyecto? También con `%xx` (aun doble) o en mayúsculas: el driver decodifica
 * el usuario antes de conectar. Lo que no se puede leer cuenta como que sí: falla cerrado.
 *
 * @param {string} cadena
 * @param {string} ref
 */
export function nombraAlProyecto(cadena, ref) {
  const crudo = cadena.toLocaleLowerCase('en-US');
  const decodificado = decodificar(cadena);
  return (
    decodificado === null ||
    decodificado.toLocaleLowerCase('en-US').includes(ref) ||
    crudo.includes(ref)
  );
}

/**
 * Los nombres de los parámetros de la consulta, tal como los ve el driver (`URLSearchParams` sobre lo
 * que sigue al primer `?`, sin el fragmento).
 *
 * @param {string} cadena
 */
function parametrosDeLaConsulta(cadena) {
  const inicio = cadena.indexOf('?');
  if (inicio === -1) return [];
  const consulta = cadena.slice(inicio + 1).split('#')[0] ?? '';
  return [...new URLSearchParams(consulta).keys()];
}

/**
 * Interpreta la cadena como lo hace el driver y devuelve el destino RESULTANTE (host, puerto, usuario
 * y base), con la caída al entorno (`PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE`) que el driver aplica
 * cuando la cadena no lo trae. No decide nada: sólo lanza si la cadena no se puede leer o trae algo
 * que cambiaría el destino (parámetros fuera de la lista blanca, variables que encaminan).
 *
 * @param {string | undefined} cadena
 * @param {Readonly<Record<string, string | undefined>>} entorno
 */
function destinoResultante(cadena, entorno) {
  const texto = cadena ?? '';
  if (texto.trim() === '') throw new Error('La cadena de conexión falta.');
  if (!/^postgres(?:ql)?:\/\//i.test(texto)) {
    throw new Error(`La cadena de conexión falta o no es una URL postgres://…: ${QUE_SE_PERMITE}`);
  }
  const sobrantes = parametrosDeLaConsulta(texto).filter((p) => !PARAMETROS_ADMITIDOS.has(p));
  if (sobrantes.length > 0) {
    throw new Error(
      `La cadena trae parámetros que cambian a dónde entra el driver o qué lee (${sobrantes.join(', ')}): ` +
        `sólo se admiten ${[...PARAMETROS_ADMITIDOS].join(' y ')}. La base se dice en la URL, no en la consulta.`,
    );
  }
  const encaminan = VARIABLES_QUE_ENCAMINAN.filter((v) => (entorno[v] ?? '') !== '');
  if (encaminan.length > 0) {
    throw new Error(
      `${encaminan.join(', ')} está puesta en el entorno y puede cambiar a dónde entra la conexión ` +
        '(parámetro de entorno): quítala para correr un guion.',
    );
  }
  let config;
  try {
    config = leerCadenaComoElDriver(texto);
  } catch {
    throw new Error('La cadena de conexión no se pudo leer (ilegible).');
  }
  const host = (config.host || entorno['PGHOST'] || '').toLocaleLowerCase('en-US');
  const puertoTexto = String(config.port || entorno['PGPORT'] || PUERTO_DE_SESION);
  if (host === '') {
    throw new Error(`La cadena no trae host: ${QUE_SE_PERMITE}`);
  }
  if (!/^\d{1,5}$/.test(puertoTexto)) {
    throw new Error(`El puerto «${puertoTexto}» no es un número: ${QUE_SE_PERMITE}`);
  }
  const usuario = String(config.user || entorno['PGUSER'] || '');
  const baseDeDatos = String(config.database || entorno['PGDATABASE'] || usuario);
  const port = String(Number.parseInt(puertoTexto, 10));
  const destino = { host, port, usuario, baseDeDatos, etiqueta: `${host}:${port}/${baseDeDatos}` };
  // La cadena trae la contraseña: no sale en `JSON.stringify` ni en `console.log` del destino.
  Object.defineProperty(destino, 'cadena', { value: texto, enumerable: false });
  return destino;
}

/** El mismo destino con su origen; `cadena` sigue sin enumerarse. */
function conOrigen(destino, origen) {
  const con = { ...destino, origen };
  Object.defineProperty(con, 'cadena', { value: destino.cadena, enumerable: false });
  return con;
}

function exigirQueNoEsElPooler(destino) {
  if (destino.port === PUERTO_DEL_POOLER_DE_TRANSACCION) {
    throw new Error(
      'Esta cadena entra por el pooler de transacción (6543), el de la app. Un guion lee por la ' +
        'conexión directa o la de sesión (5432): lo que deje pegado en el pooler lo hereda la app ' +
        `(DP-D92). Aquí ${QUE_SE_PERMITE}`,
    );
  }
}

/**
 * El destino resultante de una cadena que un guion puede usar; si entra por el pooler de transacción
 * (el puerto que de verdad usaría el driver, no el que dice la URL), lanza.
 *
 * @param {string | undefined} cadena
 * @param {Readonly<Record<string, string | undefined>>} [entorno]
 */
export function exigirConexionDirecta(cadena, entorno = process.env) {
  const destino = destinoResultante(cadena, entorno);
  exigirQueNoEsElPooler(destino);
  return destino;
}

/**
 * Corre `leer` dentro de una transacción de sólo lectura y la cierra con `rollback` siempre.
 *
 * @template T
 * @param {{ query: (texto: string) => Promise<unknown> }} cliente  un `pg.Client` ya conectado.
 * @param {(cliente: any) => Promise<T>} leer
 * @param {{ aislamiento?: 'read committed' | 'repeatable read' }} [opciones]
 * @returns {Promise<T>}
 */
export async function leerEnSoloLectura(cliente, leer, opciones = {}) {
  const aislamiento = opciones.aislamiento ?? 'repeatable read';
  await cliente.query(`begin transaction isolation level ${aislamiento} read only`);
  try {
    return await leer(cliente);
  } finally {
    // Sólo se leyó: `rollback` cierra igual que `commit`. Si ni él contesta, se dice y se sigue;
    // quien llama cierra la conexión, y con ella cualquier cosa que quedara abierta.
    await cliente.query('rollback').catch((error) => {
      console.error(`  (rollback: ${String(error)})`);
    });
  }
}

/** El texto de cada pieza del destino en la que podría esconderse el nombre de un proyecto. */
function piezasDelDestino(destino, entorno) {
  return [
    destino.host,
    destino.usuario,
    destino.baseDeDatos,
    ...['PGHOST', 'PGUSER', 'PGDATABASE', 'PGOPTIONS'].map((v) => entorno[v] ?? ''),
  ];
}

function proyectoAjenoEn(texto) {
  return PROYECTOS_AJENOS.find((ref) => nombraAlProyecto(texto, ref));
}

function negarProyectoAjeno() {
  return new Error(
    'La cadena apunta a un proyecto de otro cliente (o no se puede leer): ese proyecto no se toca ni ' +
      'para leer.',
  );
}

/**
 * PAR-2.L8 · H-030 · LA BASE QUE UN GUION PUEDE TOCAR, para leer o para escribir. Lista POSITIVA:
 * la local (cualquier puerto menos el 6543) o el proyecto del maestro por la conexión directa o la
 * de sesión. Lo demás se niega antes de abrir una conexión, y los proyectos de otro cliente además
 * por nombre, donde sea que aparezcan.
 *
 * Devuelve el destino RESULTANTE, el que el driver va a usar: `{ host, port, usuario, baseDeDatos,
 * etiqueta, origen }`, y `cadena` (no enumerable: lleva la contraseña). La `etiqueta` es
 * `host:puerto/base` y no lleva credenciales: es lo que el guion imprime como «Base».
 *
 * @param {string | undefined} cadena
 * @param {Readonly<Record<string, string | undefined>>} [entorno]  por omisión, `process.env`.
 * @returns {{ host: string, port: string, usuario: string, baseDeDatos: string, etiqueta: string, origen: 'local' | 'maestro', cadena: string }}
 */
export function exigirBaseQueSePuedeTocar(cadena, entorno = process.env) {
  const texto = cadena ?? '';
  // 1. Por nombre, sobre lo que se escribió: da el mensaje claro y no deja pasar ni una cadena ilegible.
  if (proyectoAjenoEn(texto) !== undefined) throw negarProyectoAjeno();
  // 2. Lo que el driver va a usar de verdad.
  const destino = destinoResultante(texto, entorno);
  // 3. Y por nombre otra vez, sobre cada pieza resultante (también la que llega por el entorno).
  if (piezasDelDestino(destino, entorno).some((pieza) => proyectoAjenoEn(pieza) !== undefined)) {
    throw negarProyectoAjeno();
  }
  exigirQueNoEsElPooler(destino);
  // 4. La lista positiva.
  const usuario = destino.usuario.toLocaleLowerCase('en-US');
  const delMaestro =
    destino.port === PUERTO_DE_SESION &&
    (destino.host === `db.${PROYECTO_DEL_MAESTRO}.supabase.co` ||
      (POOLER_DE_SUPABASE.test(destino.host) && usuario === `postgres.${PROYECTO_DEL_MAESTRO}`));
  if (ANFITRIONES_LOCALES.has(destino.host)) return conOrigen(destino, 'local');
  if (delMaestro) return conOrigen(destino, 'maestro');
  throw new Error(
    `La base ${destino.etiqueta} no está en la lista de las que un guion toca: ${QUE_SE_PERMITE}`,
  );
}
