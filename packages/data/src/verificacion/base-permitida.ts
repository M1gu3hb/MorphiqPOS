/**
 * PAR-2.L8 · H-030 y H-038 · A QUÉ BASE ENTRA UN GUION: LA ÚNICA IMPLEMENTACIÓN.
 *
 * Todo lo que abre una conexión desde un guion, una verificación o la QA local decide a dónde va
 * AQUÍ, antes de conectar (`scripts/lib/lectura-segura.mjs`, `consulta-directa.ts`, `bin/migrar.mjs`
 * y el candado de la QA local lo usan; ninguno tiene su propia lectura de la cadena).
 *
 * La regla, de una vez:
 * 1. La cadena se lee como la lee el driver (`pg-connection-string`, la misma librería de `pg`), no
 *    con `URL`: en la consulta, `?port=` y `?host=` mandan sobre la URL, y la guarda tiene que ver el
 *    host y el puerto RESULTANTES. Cualquier parámetro fuera de una lista blanca corta se niega.
 * 2. Lista POSITIVA: la base local (cualquier puerto menos el 6543 del pooler de la app) o el proyecto
 *    del maestro por la conexión directa o la de sesión (5432). Todo lo demás se niega.
 * 3. Los proyectos de otro cliente no se tocan ni para leer, escritos como se escriban.
 * 4. El TLS hacia el maestro lo fija el código (`tlsPara`), no la cadena: ahí `sslmode` se niega.
 * 5. Un mensaje de error NUNCA repite texto de la cadena (puede llevar la contraseña).
 */
import { createRequire } from 'node:module';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

/** El puerto del pooler de transacción de Supabase: el de la app, nunca el de un guion. */
export const PUERTO_DEL_POOLER_DE_TRANSACCION = '6543';

/** El puerto de la conexión directa y de la de sesión de Supabase. */
const PUERTO_DE_SESION = '5432';

/** Lo único que la consulta de la cadena puede traer. Todo lo demás cambia el destino o lee archivos. */
const PARAMETROS_ADMITIDOS: ReadonlySet<string> = new Set(['sslmode', 'application_name']);

/**
 * Los únicos nombres de parámetro que un mensaje puede repetir. Cualquier otro —que bien puede ser
 * un pedazo de contraseña con un `?` sin codificar— se dice «(otro parámetro)».
 */
const NOMBRES_QUE_SE_PUEDEN_DECIR: ReadonlySet<string> = new Set([
  'host',
  'port',
  'hostaddr',
  'service',
  'options',
  'ssl',
  'sslcert',
  'sslkey',
  'sslrootcert',
  'sslcrl',
  'sslcompression',
  'sslsni',
  'sslpassword',
]);

const OTRO_PARAMETRO = '(otro parámetro)';

/** Variables de entorno que el driver (o libpq) usaría para encaminar la conexión. */
const VARIABLES_QUE_ENCAMINAN: readonly string[] = ['PGOPTIONS', 'PGSERVICE', 'PGHOSTADDR'];

const ANFITRIONES_LOCALES: ReadonlySet<string> = new Set([
  '127.0.0.1',
  'localhost',
  '::1',
  '[::1]',
]);

/** El pooler de sesión de Supabase: `aws-<n>-<región>.pooler.supabase.com`. */
const POOLER_DE_SUPABASE = /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/;

/** PAR-2.L8C · L8E-1 · `<rol>.<ref del maestro>`: el inquilino lo decide el sufijo, el rol es de letras, dígitos y `_`. */
const ROL_DEL_MAESTRO = new RegExp(String.raw`^[a-z_][a-z0-9_]*\.${PROYECTO_DEL_MAESTRO}$`);
const esRolDelMaestro = (usuario: string): boolean => ROL_DEL_MAESTRO.test(usuario);

export const QUE_SE_PERMITE =
  'sólo se toca la base local (127.0.0.1, localhost o ::1, en cualquier puerto menos el 6543 del ' +
  `pooler de la app) o el proyecto del maestro (${PROYECTO_DEL_MAESTRO}) por la conexión directa ` +
  `(db.<proyecto>.supabase.co:${PUERTO_DE_SESION}) o la de sesión (usuario <rol>.<proyecto>, ` +
  `puerto ${PUERTO_DE_SESION}).`;

export type EntornoDeConexion = Readonly<Record<string, string | undefined>>;

export interface DestinoDeBase {
  readonly host: string;
  readonly port: string;
  readonly usuario: string;
  readonly baseDeDatos: string;
  /** `host:puerto/base`: sin credenciales. Es lo que un guion imprime como «Base». */
  readonly etiqueta: string;
  /** La cadena original, con la contraseña: NO se enumera (ni `JSON.stringify` ni `console.log`). */
  readonly cadena: string;
}

export interface DestinoPermitido extends DestinoDeBase {
  readonly origen: 'local' | 'maestro';
}

interface ConfiguracionLeida {
  readonly host?: string | null;
  readonly port?: string | number | null;
  readonly user?: string | null;
  readonly database?: string | null;
  readonly password?: string | null;
}

/**
 * El `parse` de `pg-connection-string` que usa el driver: la misma librería, la misma versión (la
 * que `pg` resuelve desde este paquete), no una copia ni otro intérprete de URL.
 */
const requerirDesdeAqui = createRequire(import.meta.url);
const leerCadenaComoElDriver = (
  createRequire(requerirDesdeAqui.resolve('pg'))('pg-connection-string') as {
    parse: (cadena: string) => ConfiguracionLeida;
  }
).parse;

/** El primer valor que no esté vacío (el driver trata '' como ausente), o ''. */
function conValor(...valores: readonly (string | number | null | undefined)[]): string {
  for (const valor of valores) {
    if (valor !== null && valor !== undefined && String(valor) !== '') return String(valor);
  }
  return '';
}

/** Decodifica `%xx` hasta que ya no cambie; `null` si la codificación está rota (falla cerrado). */
function decodificar(texto: string): string | null {
  let actual = texto;
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    let siguiente: string;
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
 * PAR-2.L8C · L8C-7 · Una cadena que no se puede leer casi siempre es una contraseña con `%`, `#`,
 * `?` o `/` sin codificar. El mensaje lo dice así y NO repite nada de la cadena (puede llevar la
 * contraseña), ni habla de «otro cliente».
 */
export function errorDeCadenaIlegible(): Error {
  return new Error(
    'La cadena no se pudo leer: codifica la contraseña (los % # ? / de la contraseña van como ' +
      '%25 %23 %3F %2F).',
  );
}

/** ¿La cadena se puede decodificar (sus `%xx` están bien formados)? */
export function sePuedeDecodificar(cadena: string): boolean {
  return decodificar(cadena) !== null;
}

/**
 * ¿El texto nombra ese proyecto? También con `%xx` (aun doble) o en mayúsculas: el driver decodifica
 * el usuario antes de conectar. Lo que no se puede leer cuenta como que sí: falla cerrado.
 */
export function nombraAlProyecto(cadena: string, ref: string): boolean {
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
 */
function parametrosDeLaConsulta(cadena: string): string[] {
  const inicio = cadena.indexOf('?');
  if (inicio === -1) return [];
  const consulta = cadena.slice(inicio + 1).split('#')[0] ?? '';
  return [...new URLSearchParams(consulta).keys()];
}

/** Lo que un mensaje puede decir de un parámetro: su nombre si es de la lista conocida; si no, nada. */
function nombreParaDecir(parametro: string): string {
  return NOMBRES_QUE_SE_PUEDEN_DECIR.has(parametro) ? parametro : OTRO_PARAMETRO;
}

function conCadenaOculta<T extends Omit<DestinoDeBase, 'cadena'>>(
  destino: T,
  cadena: string,
): T & { readonly cadena: string } {
  Object.defineProperty(destino, 'cadena', { value: cadena, enumerable: false });
  return destino as T & { readonly cadena: string };
}

/**
 * Interpreta la cadena como lo hace el driver y devuelve el destino RESULTANTE (host, puerto, usuario
 * y base), con la caída al entorno (`PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE`) que el driver aplica
 * cuando la cadena no lo trae. No decide nada: sólo lanza si la cadena no se puede leer o trae algo
 * que cambiaría el destino (parámetros fuera de la lista blanca, variables que encaminan).
 */
export function interpretarDestino(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): DestinoDeBase {
  const texto = cadena ?? '';
  if (texto.trim() === '') throw new Error('La cadena de conexión falta.');
  if (!/^postgres(?:ql)?:\/\//i.test(texto)) {
    throw new Error(`La cadena de conexión falta o no es una URL postgres://…: ${QUE_SE_PERMITE}`);
  }
  // Una `@` DESPUÉS del primer `?` o `#`: la contraseña traía un `?` o un `#` sin codificar.
  const trasElCorte = /[?#]/.exec(texto);
  if (
    !sePuedeDecodificar(texto) ||
    (trasElCorte !== null && texto.slice(trasElCorte.index).includes('@'))
  ) {
    throw errorDeCadenaIlegible();
  }
  // L8D-3: el driver y libpq leen distinto una autoridad con más de un `@`: se niega, no se adivina.
  const autoridad = /^[^:]+:\/\/([^/?#]*)/.exec(texto)?.[1] ?? '';
  if (autoridad.split('@').length > 2) {
    throw new Error(
      'La cadena trae más de un @ antes del host: el @ de la contraseña va codificado como %40.',
    );
  }
  const sobrantes = parametrosDeLaConsulta(texto).filter((p) => !PARAMETROS_ADMITIDOS.has(p));
  if (sobrantes.length > 0) {
    const dichos = [...new Set(sobrantes.map(nombreParaDecir))];
    throw new Error(
      `La cadena trae parámetros que cambian a dónde entra el driver o qué lee (${dichos.join(', ')}): ` +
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
  let config: ConfiguracionLeida;
  try {
    config = leerCadenaComoElDriver(texto);
  } catch {
    throw errorDeCadenaIlegible();
  }
  const host = conValor(config.host, entorno['PGHOST']).toLocaleLowerCase('en-US');
  const puertoTexto = conValor(config.port, entorno['PGPORT']) || PUERTO_DE_SESION;
  if (host === '') {
    throw new Error(`La cadena no trae host: ${QUE_SE_PERMITE}`);
  }
  if (!/^\d{1,5}$/.test(puertoTexto)) {
    throw new Error(`El puerto «${puertoTexto}» no es un número: ${QUE_SE_PERMITE}`);
  }
  const usuario = conValor(config.user, entorno['PGUSER']);
  const baseDeDatos = conValor(config.database, entorno['PGDATABASE']) || usuario;
  const port = String(Number.parseInt(puertoTexto, 10));
  const destino = { host, port, usuario, baseDeDatos, etiqueta: `${host}:${port}/${baseDeDatos}` };
  // La cadena trae la contraseña: no sale en `JSON.stringify` ni en `console.log` del destino.
  return conCadenaOculta(destino, texto);
}

/**
 * PAR-2.L8C · L8D-7 · Lo que un registro puede decir de una base: `host:puerto/base`, sin usuario ni
 * contraseña. No enmascara nada a mano; si la cadena no se puede leer, no dice nada de ella.
 */
export function etiquetaDeBase(cadena: string | undefined): string {
  try {
    return interpretarDestino(cadena).etiqueta;
  } catch {
    // Una cadena que no se puede interpretar no se repite: puede llevar la contraseña.
    return '(cadena ilegible)';
  }
}

/**
 * PAR-2.L8C · L8D-3 · Las variables que `psql` (libpq) necesita, armadas desde el destino YA
 * interpretado por la guarda (el del driver), no desde la cadena: así libpq no la vuelve a leer a su
 * manera. La contraseña sale decodificada, como la usa el driver.
 */
export function entornoDeLibpq(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): Readonly<Record<string, string>> {
  const destino = interpretarDestino(cadena, entorno);
  const contrasena = conValor(leerCadenaComoElDriver(destino.cadena).password);
  return {
    PGHOST: destino.host,
    PGPORT: destino.port,
    PGUSER: destino.usuario,
    PGDATABASE: destino.baseDeDatos,
    ...(contrasena === '' ? {} : { PGPASSWORD: contrasena }),
  };
}

function exigirQueNoEsElPooler(destino: DestinoDeBase): void {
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
 * (el puerto que de verdad usaría el driver, no el que dice la URL), lanza. No mira la lista positiva.
 */
export function exigirConexionDirecta(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): DestinoDeBase {
  const destino = interpretarDestino(cadena, entorno);
  exigirQueNoEsElPooler(destino);
  return destino;
}

/** El texto de cada pieza del destino en la que podría esconderse el nombre de un proyecto. */
function piezasDelDestino(destino: DestinoDeBase, entorno: EntornoDeConexion): string[] {
  return [
    destino.host,
    destino.usuario,
    destino.baseDeDatos,
    ...['PGHOST', 'PGUSER', 'PGDATABASE', 'PGOPTIONS'].map((v) => entorno[v] ?? ''),
  ];
}

function proyectoAjenoEn(texto: string): string | undefined {
  return PROYECTOS_AJENOS.find((ref) => nombraAlProyecto(texto, ref));
}

function negarProyectoAjeno(): Error {
  return new Error(
    'La cadena apunta a un proyecto de otro cliente: ese proyecto no se toca ni para leer.',
  );
}

/**
 * LA BASE QUE UN GUION PUEDE TOCAR, para leer o para escribir. Lista POSITIVA: la local (cualquier
 * puerto menos el 6543) o el proyecto del maestro por la conexión directa o la de sesión. Lo demás se
 * niega antes de abrir una conexión, y los proyectos de otro cliente además por nombre, donde sea que
 * aparezcan. Hacia el maestro, `sslmode` se niega: el TLS lo fija el código, no la cadena.
 *
 * Devuelve el destino RESULTANTE, el que el driver va a usar, con su `origen`.
 */
export function exigirBaseQueSePuedeTocar(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): DestinoPermitido {
  const texto = cadena ?? '';
  if (!sePuedeDecodificar(texto)) throw errorDeCadenaIlegible();
  // 1. Por nombre, sobre lo que se escribió: da el mensaje claro y no deja pasar ni una cadena ilegible.
  if (proyectoAjenoEn(texto) !== undefined) throw negarProyectoAjeno();
  // 2. Lo que el driver va a usar de verdad.
  const destino = interpretarDestino(texto, entorno);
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
      (POOLER_DE_SUPABASE.test(destino.host) && esRolDelMaestro(usuario)));
  if (ANFITRIONES_LOCALES.has(destino.host)) return conOrigen(destino, 'local');
  if (delMaestro) {
    // 5. El TLS hacia el maestro lo fija el código: `sslmode=disable` mandaría la clave en claro.
    if (parametrosDeLaConsulta(texto).includes('sslmode')) {
      throw new Error(
        'sslmode no se admite hacia el maestro: el TLS (con la raíz de Supabase fijada) lo pone el ' +
          'código, no la cadena. Quita sslmode de la cadena.',
      );
    }
    return conOrigen(destino, 'maestro');
  }
  throw new Error(
    `La base ${destino.etiqueta} no está en la lista de las que un guion toca: ${QUE_SE_PERMITE}`,
  );
}

/**
 * PAR-2.L8C · L8D-1 · «Es la base del maestro» se decide por el DESTINO RESULTANTE de la guarda, no
 * por el sufijo del usuario (`x.<ref>` con host local entra a una base local). Para todo guion que
 * escribe o migra por la CLI vinculada: lo que lee tiene que ser de la misma base que se migrará.
 */
export function exigirQueEsLaBaseDelMaestro(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): DestinoPermitido {
  const destino = exigirBaseQueSePuedeTocar(cadena, entorno);
  if (destino.origen !== 'maestro') {
    throw new Error(
      `La cadena no entra al proyecto del maestro (entra a ${destino.etiqueta}): lo que se lee tiene ` +
        'que ser de la MISMA base que se va a migrar.',
    );
  }
  return destino;
}

/** El destino resultante tiene que ser una base LOCAL (un ensayo en una base desechable). */
export function exigirQueEsLaBaseLocal(
  cadena: string | undefined,
  entorno: EntornoDeConexion = process.env,
): DestinoPermitido {
  const destino = exigirBaseQueSePuedeTocar(cadena, entorno);
  if (destino.origen !== 'local') {
    throw new Error(`La cadena no es una base local (entra a ${destino.etiqueta}).`);
  }
  return destino;
}

/** El mismo destino con su origen; `cadena` sigue sin enumerarse. */
function conOrigen(destino: DestinoDeBase, origen: 'local' | 'maestro'): DestinoPermitido {
  return conCadenaOculta({ ...destino, origen }, destino.cadena);
}

/** PAR-2.L8C · L8E-2 · Una URL REST local: `http(s)://127.0.0.1|localhost|[::1]` con puerto opcional. */
const URL_REST_LOCAL = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/;

export interface DestinoRestPermitido {
  readonly origen: 'local' | 'maestro';
  /** El ref del proyecto del maestro; `undefined` si la URL es un Supabase local. */
  readonly proyecto: string | undefined;
  /** El origen exacto (`https://<ref>.supabase.co`), sin ruta ni credenciales. */
  readonly base: string;
  /** Lo que un guion imprime antes de leer: `<ref>.supabase.co` o `host:puerto` local. */
  readonly etiqueta: string;
}

/**
 * PAR-2.L8C · L8E-2 · LA URL DE LA API REST / DE ADMINISTRACIÓN DE SUPABASE QUE UN GUION PUEDE USAR,
 * la gemela de `exigirBaseQueSePuedeTocar` para todo lo que habla con `service_role` por HTTP: sólo
 * `https://<ref del maestro>.supabase.co` (host exacto, sin puerto, sin credenciales, sin ruta) o un
 * Supabase local. Los `PROYECTOS_AJENOS` se niegan por nombre, escritos como se escriban. Se niega ANTES
 * de cualquier petición y ningún mensaje repite texto de la URL.
 */
export function exigirUrlRestPermitida(url: string | undefined): DestinoRestPermitido {
  const texto = (url ?? '').trim();
  if (texto === '') throw new Error('La URL de Supabase falta.');
  const partes = /^(https?):\/\/([^/?#]*)(.*)$/is.exec(texto);
  if (partes === null) throw new Error('La URL de Supabase no es una URL http(s)://…');
  if (proyectoAjenoEn(texto) !== undefined) throw negarProyectoAjeno();
  const esquema = (partes[1] ?? '').toLocaleLowerCase('en-US');
  const autoridad = (partes[2] ?? '').toLocaleLowerCase('en-US');
  const resto = partes[3] ?? '';
  if (resto !== '' && resto !== '/') {
    throw new Error('La URL de Supabase va sin ruta ni consulta: sólo el origen del proyecto.');
  }
  if (URL_REST_LOCAL.test(autoridad)) {
    return {
      origen: 'local',
      proyecto: undefined,
      base: `${esquema}://${autoridad}`,
      etiqueta: autoridad,
    };
  }
  if (/[:@\\]/.test(autoridad)) {
    throw new Error(
      'La URL de Supabase no admite puerto ni credenciales: el host tiene que ser exacto.',
    );
  }
  if (autoridad !== `${PROYECTO_DEL_MAESTRO}.supabase.co`) {
    throw new Error(
      `La URL de Supabase no está en la lista de las que un guion toca: ${QUE_SE_PERMITE}`,
    );
  }
  if (esquema !== 'https') throw new Error('La URL del maestro va por https.');
  return {
    origen: 'maestro',
    proyecto: PROYECTO_DEL_MAESTRO,
    base: `https://${autoridad}`,
    etiqueta: autoridad,
  };
}

/**
 * PAR-2.L8C · L8F-1 y L8F-5 · Lo que se lee o escribe por otra puerta (el almacén de archivos, la API
 * REST) tiene que ser del MISMO proyecto que la base ya aprobada: maestro con maestro, local con local.
 * Si no, se niega diciendo los dos (sin credenciales).
 */
export function exigirMismoProyectoQueLaBase(
  nombre: string,
  otro: Pick<DestinoRestPermitido, 'origen' | 'etiqueta'>,
  base: Pick<DestinoPermitido, 'origen' | 'etiqueta'>,
): void {
  if (otro.origen === base.origen) return;
  const quien = (origen: 'local' | 'maestro'): string =>
    origen === 'maestro' ? 'del maestro' : 'local';
  throw new Error(
    `${nombre} es ${quien(otro.origen)} (${otro.etiqueta}) y la base es ${quien(base.origen)} ` +
      `(${base.etiqueta}): tienen que ser del mismo proyecto.`,
  );
}

export interface DestinoDeAlmacenPermitido {
  readonly origen: 'local' | 'maestro';
  /** El ref del proyecto del maestro; `undefined` si el almacén es local. */
  readonly proyecto: string | undefined;
  /** El endpoint exacto que se usa para conectar (origen y ruta normalizados, sin barra final). */
  readonly endpoint: string;
  /** Lo que un guion imprime antes de leer o escribir: `<ref>.supabase.co` o `host:puerto` local. */
  readonly etiqueta: string;
}

/** La ruta de un almacén del maestro: la API de Almacenamiento o su endpoint S3. */
const RUTA_DE_ALMACEN_DEL_MAESTRO = /^(?:\/storage\/v1(?:\/s3)?)?\/?$/;

/** PAR-2.L8C · L8F-1 · El host de un almacén del maestro: `<ref>.supabase.co` o `<ref>.storage.supabase.co`. */
const ANFITRIONES_DE_ALMACEN_DEL_MAESTRO: ReadonlySet<string> = new Set([
  `${PROYECTO_DEL_MAESTRO}.supabase.co`,
  `${PROYECTO_DEL_MAESTRO}.storage.supabase.co`,
]);

/**
 * PAR-2.L8C · L8F-1 · EL ALMACÉN DE ARCHIVOS (`STORAGE_ENDPOINT`) QUE UN GUION PUEDE LEER O ESCRIBIR,
 * la gemela de `exigirUrlRestPermitida` para el bucket: sólo `https://<ref del maestro>.supabase.co` (o
 * `.storage.supabase.co`, con su ruta de almacenamiento) o un almacén local; los `PROYECTOS_AJENOS` se
 * niegan por nombre. Además tiene que ser del MISMO proyecto que la base ya aprobada (`base`): maestro
 * con maestro, local con local; si no, se niega diciendo los dos. Se llama ANTES de cualquier petición y
 * ningún mensaje repite texto del endpoint.
 */
export function exigirAlmacenPermitido(
  endpoint: string | undefined,
  base: Pick<DestinoPermitido, 'origen' | 'etiqueta'>,
): DestinoDeAlmacenPermitido {
  const texto = (endpoint ?? '').trim();
  if (texto === '') throw new Error('El endpoint del almacén de archivos falta.');
  const partes = /^(https?):\/\/([^/?#]*)(.*)$/is.exec(texto);
  if (partes === null) throw new Error('El endpoint del almacén no es una URL http(s)://…');
  if (proyectoAjenoEn(texto) !== undefined) throw negarProyectoAjeno();
  const esquema = (partes[1] ?? '').toLocaleLowerCase('en-US');
  const autoridad = (partes[2] ?? '').toLocaleLowerCase('en-US');
  const resto = partes[3] ?? '';
  if (/[?#]/.test(resto)) {
    throw new Error('El endpoint del almacén va sin consulta ni fragmento: sólo origen y ruta.');
  }
  const ruta = resto.replace(/\/+$/, '');
  let destino: DestinoDeAlmacenPermitido;
  if (URL_REST_LOCAL.test(autoridad)) {
    destino = {
      origen: 'local',
      proyecto: undefined,
      endpoint: `${esquema}://${autoridad}${ruta}`,
      etiqueta: autoridad,
    };
  } else {
    if (/[:@\\]/.test(autoridad)) {
      throw new Error(
        'El endpoint del almacén no admite puerto ni credenciales: el host tiene que ser exacto.',
      );
    }
    if (!ANFITRIONES_DE_ALMACEN_DEL_MAESTRO.has(autoridad)) {
      throw new Error(
        `El endpoint del almacén no está en la lista de los que un guion toca: ${QUE_SE_PERMITE}`,
      );
    }
    if (esquema !== 'https') throw new Error('El almacén del maestro va por https.');
    if (!RUTA_DE_ALMACEN_DEL_MAESTRO.test(resto)) {
      throw new Error('El almacén del maestro tiene otra ruta que /storage/v1: no se toca.');
    }
    destino = {
      origen: 'maestro',
      proyecto: PROYECTO_DEL_MAESTRO,
      endpoint: `https://${autoridad}${ruta}`,
      etiqueta: autoridad,
    };
  }
  exigirMismoProyectoQueLaBase('El almacén de archivos', destino, base);
  return destino;
}

/**
 * El proyecto vinculado del CLI de Supabase (`MORPHIQPOS_SUPABASE_PROJECT_REF`): tiene que ser el del
 * maestro. Devuelve su ref; lanza con cualquier otro (sin repetirlo: viene del entorno).
 */
export function exigirProyectoVinculadoDelMaestro(ref: string): string {
  if (ref.trim().toLocaleLowerCase('en-US') !== PROYECTO_DEL_MAESTRO) {
    throw new Error(
      'MORPHIQPOS_SUPABASE_PROJECT_REF no es el del maestro: las migraciones y los tipos sólo van a ' +
        'la base local o al proyecto del maestro.',
    );
  }
  return PROYECTO_DEL_MAESTRO;
}
