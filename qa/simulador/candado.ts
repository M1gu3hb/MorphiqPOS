/**
 * EL CANDADO DEL SIMULADOR: los bots, el reloj de QA y el servidor del simulador sólo corren contra
 * una COPIA en esta máquina. PRODUCCIÓN NO SE USA PARA PROBAR.
 *
 * Aborta (lanza) si la URL de la app no es local (el dominio de producción de MorphiqPOS o
 * cualquier otro dominio), si la base no es local, si nombra un proyecto de Supabase real (los de
 * `PROYECTOS_INTOCABLES` y los que el entorno agregue), si su nombre no empieza con `qa_`, o si el proceso
 * corre en Vercel. Lo usan el lanzador de los bots, el servidor del simulador y el reloj (en el
 * servidor y en la base): ninguna de esas piezas arranca sin pasar por aquí.
 */

import { PROYECTOS_INTOCABLES } from '../../packages/contracts/src/negocios/index.ts';
import {
  exigirBaseQueSePuedeTocar,
  interpretarDestino,
  errorDeCadenaIlegible,
  nombraAlProyecto,
  sePuedeDecodificar,
} from '../../packages/data/src/verificacion/base-permitida.ts';

/** Lo que el entorno agrega a una lista del candado: valores separados por comas, en minúsculas. */
function delEntorno(nombre: string): readonly string[] {
  return (process.env[nombre] ?? '')
    .split(',')
    .map((valor) => valor.trim().toLowerCase())
    .filter((valor) => valor !== '');
}

/**
 * Los dominios de producción conocidos. Cualquier dominio no local ya se rechaza; éstos, por nombre.
 * Los de los clientes se agregan en `MORPHIQ_QA_DOMINIOS_REALES`: no se copian al repositorio.
 */
export const DOMINIOS_DE_PRODUCCION: readonly string[] = [
  'morphiqpos.vercel.app',
  ...delEntorno('MORPHIQ_QA_DOMINIOS_REALES'),
];

/**
 * Los proyectos de Supabase reales: los intocables del producto (la lista es la de
 * `@morphiqpos/contracts`) y los que el entorno agregue en `MORPHIQ_QA_PROYECTOS_REALES`.
 */
export const PROYECTOS_REALES: readonly string[] = [
  ...PROYECTOS_INTOCABLES,
  ...delEntorno('MORPHIQ_QA_PROYECTOS_REALES'),
];

const ANFITRIONES_LOCALES: ReadonlySet<string> = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
  '::1',
]);

export interface DestinoDelSimulador {
  /** La URL de la app que van a usar los bots (o la del servidor del simulador). */
  readonly appUrl?: string | undefined;
  /** La cadena de la base a la que apunta el servidor o el guion. */
  readonly databaseUrl?: string | undefined;
  /** El entorno del proceso (`process.env`). */
  readonly entorno?: Readonly<Record<string, string | undefined>>;
}

function url(texto: string, que: string): URL {
  try {
    return new URL(texto);
  } catch {
    throw new Error(`Candado del simulador: ${que} no es una URL.`);
  }
}

/**
 * El proyecto real que la cadena nombra, escrito como se escriba: en mayúsculas o con `%xx` (el
 * driver decodifica el usuario). Es la misma función que usan los guiones; una codificación rota no se
 * puede leer y cuenta como que sí (falla cerrado).
 */
function nombraUnProyectoReal(texto: string): string | undefined {
  return PROYECTOS_REALES.find((ref) => nombraAlProyecto(texto, ref));
}

/**
 * La base: la MISMA lista positiva que los guiones (`base-permitida.ts`, la cadena leída como la lee
 * el driver), y además LOCAL y de QA. `?host=`, `?port=`, `?options=`, `PGHOST` y el pooler se niegan
 * ahí; el simulador no admite ni el maestro: `copia.ts` hace `create database` y `create role`.
 */
function exigirBaseLocalDeQa(
  cadena: string,
  entorno: Readonly<Record<string, string | undefined>>,
): void {
  if (!/^postgres(?:ql)?:\/\//i.test(cadena)) {
    throw new Error('Candado del simulador: la cadena de la base no es una URL postgres://…');
  }
  const dicho = (error: unknown): string =>
    error instanceof Error ? error.message : String(error);
  let leido: ReturnType<typeof interpretarDestino>;
  try {
    leido = interpretarDestino(cadena, entorno);
  } catch (error) {
    throw new Error(`Candado del simulador: la base no se acepta (${dicho(error)})`, {
      cause: error,
    });
  }
  if (!ANFITRIONES_LOCALES.has(leido.host)) {
    throw new Error(`Candado del simulador: la base está en ${leido.host}, no en esta máquina.`);
  }
  let destino: ReturnType<typeof exigirBaseQueSePuedeTocar>;
  try {
    destino = exigirBaseQueSePuedeTocar(cadena, entorno);
  } catch (error) {
    throw new Error(`Candado del simulador: la base no se acepta (${dicho(error)})`, {
      cause: error,
    });
  }
  if (destino.origen !== 'local') {
    throw new Error(`Candado del simulador: la base está en ${destino.host}, no en esta máquina.`);
  }
  if (!destino.baseDeDatos.startsWith('qa_')) {
    throw new Error(
      `Candado del simulador: la base «${destino.baseDeDatos}» no es una copia de QA (qa_…).`,
    );
  }
}

/** Lanza si algo del destino no es la copia local. No devuelve nada: o pasa o aborta. */
export function exigirCopiaLocal(destino: DestinoDelSimulador): void {
  const entorno = destino.entorno ?? {};
  if ((entorno['VERCEL'] ?? '') !== '' || (entorno['VERCEL_ENV'] ?? '') !== '') {
    throw new Error(
      'Candado del simulador: este proceso corre en Vercel. El simulador sólo corre en la laptop.',
    );
  }
  if (destino.appUrl !== undefined) {
    const app = url(destino.appUrl, 'la URL de la app');
    if (DOMINIOS_DE_PRODUCCION.includes(app.hostname.toLowerCase())) {
      throw new Error(
        `Candado del simulador: ${app.hostname} es PRODUCCIÓN. Los bots corren contra una copia.`,
      );
    }
    if (!ANFITRIONES_LOCALES.has(app.hostname.toLowerCase())) {
      throw new Error(
        `Candado del simulador: ${app.hostname} no es esta máquina. Los bots sólo usan la app local.`,
      );
    }
  }
  if (destino.databaseUrl !== undefined) {
    if (!sePuedeDecodificar(destino.databaseUrl)) {
      throw new Error(`Candado del simulador: ${errorDeCadenaIlegible().message}`);
    }
    const real = nombraUnProyectoReal(destino.databaseUrl);
    if (real !== undefined) {
      throw new Error(
        `Candado del simulador: la base nombra el proyecto real ${real}. Sólo una copia local.`,
      );
    }
    exigirBaseLocalDeQa(destino.databaseUrl, entorno);
  }
}
