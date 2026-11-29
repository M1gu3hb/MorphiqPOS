/**
 * Una consulta de sólo lectura contra la base viva, por conexión directa.
 *
 * ── Por qué existe ──────────────────────────────────────────────────────────
 * `verificar-esquema-aplicado.mjs` y `verificar-rls.mjs` hablaban con la base
 * de UNA sola manera: lanzando `supabase db query` por `spawnSync`. Eso ata dos
 * puertas del proyecto a que en la máquina haya un ejecutable concreto del CLI
 * de Supabase, y en la máquina donde se hizo el acople no lo hay. Una puerta
 * que no se puede ejecutar no protege nada.
 *
 * Esto NO relaja ninguna comprobación: es el mismo SQL, contra la misma base,
 * leído del mismo catálogo. Cambia el transporte, no el contrato.
 *
 * ── Por qué el rol de la aplicación basta ───────────────────────────────────
 * Las dos consultas leen `pg_catalog`, que es legible por cualquier rol. Que
 * `morphiqpos_app` no pueda hacer DDL es deliberado y no estorba aquí: mirar
 * si una tabla tiene RLS forzada no requiere poder cambiarla. Al contrario —
 * que la puerta corra con el rol MENOS privilegiado es mejor, porque es el rol
 * que la aplicación usa de verdad.
 *
 * ── Lo que este archivo NO hace ─────────────────────────────────────────────
 * No escribe. No abre transacciones. No acepta parámetros interpolados: el SQL
 * llega entero desde quien llama, que siempre es un script del repositorio con
 * una consulta escrita a mano. Aquí nunca entra texto de un usuario.
 */
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

import { tlsPara } from '../tls.ts';

import {
  exigirBaseQueSePuedeTocar,
  exigirConexionDirecta,
  PUERTO_DEL_POOLER_DE_TRANSACCION,
  type EntornoDeConexion,
} from './base-permitida.ts';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

/**
 * Lee el `.env` de la raíz sin depender de dotenv.
 *
 * Los scripts de verificación se ejecutan con el cwd en la raíz, pero no
 * siempre: `turbo` y `pnpm --filter` lo cambian. Resolver la ruta desde este
 * archivo hace que dé igual desde dónde se invoque.
 */
export function leerDelEntorno(
  clave: string,
  proceso: EntornoDeConexion,
  raiz: string,
): string | undefined {
  const delProceso = proceso[clave];
  // L8F-3: definida y vacía = «ausente a propósito» (como `dotenv`): no se busca en el archivo.
  if (delProceso !== undefined) return delProceso === '' ? undefined : delProceso;

  for (const nombre of ['.env.local', '.env']) {
    const ruta = join(raiz, nombre);
    if (!existsSync(ruta)) continue;
    for (const linea of readFileSync(ruta, 'utf8').split(/\r?\n/)) {
      const limpia = linea.trim();
      if (limpia.length === 0 || limpia.startsWith('#')) continue;
      const corte = limpia.indexOf('=');
      if (corte === -1) continue;
      if (limpia.slice(0, corte).trim() !== clave) continue;
      const valor = limpia
        .slice(corte + 1)
        .trim()
        .replace(/^["']|["']$/g, '');
      if (valor !== '') return valor;
    }
  }
  return undefined;
}

const entorno = (clave: string): string | undefined => leerDelEntorno(clave, process.env, RAIZ);

/** El proyecto de la base compartida de la Fase A (MorphiqPOS). */
export const PROYECTO_DE_LA_FASE_A = 'wyqmzhliurwyxuyxznpb';

/**
 * El proyecto de Supabase contra el que se verifica (DP-10.5). Las puertas se niegan a mirar
 * otro —una que aprueba mirando la base equivocada es peor que no tenerla—, pero ya no lo tienen
 * clavado: el día de la mudanza, `MORPHIQPOS_PROYECTO_VERIFICADO` dice el nuevo. Sin ella, el de
 * la Fase A.
 */
export function proyectoVerificado(): string {
  const valor = entorno('MORPHIQPOS_PROYECTO_VERIFICADO')?.trim() ?? '';
  if (valor === '') return PROYECTO_DE_LA_FASE_A;
  if (!/^[a-z0-9]{20}$/.test(valor)) {
    throw new Error(
      `MORPHIQPOS_PROYECTO_VERIFICADO es «${valor}»: tiene que ser la referencia de un proyecto ` +
        'de Supabase (20 letras minúsculas y números).',
    );
  }
  // L8D-2: la CLI se lanza con `--project-ref <valor>`: ni un proyecto de otro cliente ni ninguno que
  // no sea el del maestro (la guarda de conexión tampoco admite otro).
  if (PROYECTOS_AJENOS.includes(valor)) {
    throw new Error(
      'MORPHIQPOS_PROYECTO_VERIFICADO es un proyecto de otro cliente: ese proyecto no se toca ni para leer.',
    );
  }
  if (valor !== PROYECTO_DEL_MAESTRO) {
    throw new Error('MORPHIQPOS_PROYECTO_VERIFICADO no es el del maestro.');
  }
  return valor;
}

/** La cadena de conexión que usan las verificaciones, o `undefined` si no hay. */
export function cadenaDeVerificacion(): string | undefined {
  return entorno('MORPHIQPOS_DB_VERIFICACION') ?? entorno('DATABASE_URL');
}

/**
 * Comprueba que la conexión apunta al proyecto esperado ANTES de consultar.
 *
 * `verificar-rls.mjs` clava la referencia `wyqmzhliurwyxuyxznpb` a propósito:
 * una puerta que aprueba mirando la base equivocada es peor que no tenerla.
 * Al cambiar de transporte había que conservar ese cerrojo, y aquí está: la
 * referencia del proyecto viaja en el nombre de usuario del pooler de Supabase
 * (`<rol>.<ref>`) y en el host de la conexión directa (`db.<ref>.supabase.co`).
 */
export function referenciaDeLaCadena(cadena: string): string | undefined {
  let url: URL;
  try {
    url = new URL(cadena);
  } catch {
    return undefined;
  }

  const porUsuario = /\.([a-z0-9]{20})$/.exec(decodeURIComponent(url.username));
  if (porUsuario !== null) return porUsuario[1];

  const porHost = /^db\.([a-z0-9]{20})\.supabase\.co$/.exec(url.hostname);
  if (porHost !== null) return porHost[1];

  return undefined;
}

/**
 * PAR-2.L8C · L8C-4 · El proyecto AL QUE ENTRA una cadena, decidido por el destino RESULTANTE de la
 * guarda (`origen === 'maestro'`), no por el sufijo del usuario: un usuario `x.<ref>` con host local
 * entra a una base local. `undefined` si no es el maestro o si la guarda no la admite.
 */
export function proyectoAlQueEntra(cadena: string): string | undefined {
  try {
    return exigirBaseQueSePuedeTocar(cadena).origen === 'maestro'
      ? PROYECTO_DEL_MAESTRO
      : undefined;
  } catch {
    // La guarda no admite la cadena (ilegible, ajena, pooler…): no es «el maestro».
    return undefined;
  }
}

export interface OpcionesConsulta {
  /** Referencia de proyecto que la cadena DEBE tener. Si no coincide, lanza. */
  readonly proyectoEsperado?: string;
}

/**
 * Ejecuta `sql` y devuelve las filas. Cierra la conexión pase lo que pase.
 *
 * Devuelve la misma forma que `supabase db query --output-format json`
 * —`{ rows: [...] }`— para que quien lo use no tenga que saber de dónde vino.
 */
export async function consultarViva(
  sql: string,
  opciones: OpcionesConsulta = {},
): Promise<{ readonly rows: readonly Record<string, unknown>[] }> {
  const cadena = cadenaDeVerificacion();
  if (cadena === undefined) {
    throw new Error(
      'No hay conexión de verificación: define MORPHIQPOS_DB_VERIFICACION o DATABASE_URL.',
    );
  }

  const esperado = opciones.proyectoEsperado;
  if (esperado !== undefined) {
    const real = proyectoAlQueEntra(cadena);
    if (real !== esperado) {
      throw new Error(
        `Verificación cancelada: la cadena apunta a ${real ?? 'un destino irreconocible'} ` +
          `y debía apuntar a ${esperado}.`,
      );
    }
  }

  return consultarEn(cadena, sql);
}

/**
 * Lo mismo, contra una cadena que llega por argumento.
 *
 * `verificar-entorno.mjs` la necesita porque su base NO es la de la aplicación:
 * es un Postgres 17 ajeno donde se comprueba que el esquema completo aplica
 * (A-27). El transporte y el TLS son los mismos; lo único que cambia es a dónde
 * apunta, y eso es justamente el punto de esa puerta.
 *
 * Vive aquí, y no en el script, porque `pg` es una dependencia de este paquete:
 * un script de `scripts/` no puede resolverlo, y duplicar el TLS a mano sería la
 * manera de que un día uno de los dos lo baje sin que nadie lo note.
 */
/**
 * PAR-2.L8 · B-3 · Las dos funciones de abajo son las de `base-permitida.ts`, la ÚNICA lectura de la
 * cadena de conexión (la del driver, no `new URL()`): una verificación entra por la misma lista
 * positiva que un guion, y `?port=`, `PGPORT` o `?host=` no la burlan.
 */
export { PUERTO_DEL_POOLER_DE_TRANSACCION };

/** Lanza si la cadena entra por el pooler de transacción (6543), el de la app (DP-D92). */
export function exigirQueNoSeaElPooler(
  cadena: string,
  entorno: EntornoDeConexion = process.env,
): void {
  exigirConexionDirecta(cadena, entorno);
}

export async function consultarEn(
  cadena: string,
  sql: string,
  valores: readonly unknown[] = [],
): Promise<{ readonly rows: readonly Record<string, unknown>[] }> {
  // La base se decide ANTES de abrir nada: la lista positiva, los proyectos ajenos y el pooler.
  const destino = exigirBaseQueSePuedeTocar(cadena);
  // El TLS sale de `tlsPara`, el MISMO que usa la aplicación: raíz de Supabase
  // fijada y `rejectUnauthorized: true`. Que esta conexión sólo lea catálogo no
  // es excusa para bajarlo — por ese canal viaja también la contraseña de la
  // base, y un canal cifrado pero sin autenticar se lo entrega a cualquiera que
  // esté en la ruta.
  const cliente = new pg.Client({
    connectionString: destino.cadena,
    ssl: tlsPara(destino.cadena),
    statement_timeout: 60_000,
  });

  await cliente.connect();
  try {
    const resultado = await cliente.query(sql, [...valores]);
    return { rows: resultado.rows as readonly Record<string, unknown>[] };
  } finally {
    await cliente.end();
  }
}
