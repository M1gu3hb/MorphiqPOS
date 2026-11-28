import 'server-only';

import { ErrorDominio, PAQUETES_TODOS, type Ambito } from '@morphiqpos/contracts';
import { obtenerDb, type Transaccion } from '@morphiqpos/data';
import { sql } from 'kysely';
import { z } from 'zod';

import { definirComando } from '../comando.ts';
import {
  leerDocumentoConCandado,
  type DocumentoDeConfiguracion,
} from '../configuracion/documento-con-candado.ts';
import { Rechazo } from '../fallos.ts';
import { espejoDe } from '../presentacion/espejo-de.ts';

/**
 * EL USUARIO DE PLATAFORMA (DP-12.1, decisión de Miguel del 1-11-2026).
 *
 * «Miguel · Morphiq» entra con un empleo de DUEÑO, igual que el dueño del restaurante: los siete
 * roles de `empleos.rol` los fija un `check` de la base y uno nuevo pediría una migración. Lo que
 * lo distingue es una marca en `configuracion.valores.plataforma` con los empleos de plataforma
 * del negocio:
 *
 *   · NO se lee ni se escribe por el camino genérico de Configuración (`NUNCA_SALEN` en
 *     `puente/configuracion.ts`): el dueño no se la puede poner.
 *   · La escribe `mantenimiento.marcar_plataforma`, que marca el empleo DE QUIEN LO EJECUTA y no
 *     tiene ruta HTTP (un contrato lo vigila): sólo lo corre un guion del servidor con acceso a la
 *     base (`scripts/marcar-plataforma.mjs`), que es por definición de plataforma. La quita o la
 *     pasa a otro `mantenimiento.quitar_plataforma` (`plataforma-cambios.ts`), también sin ruta
 *     HTTP y sólo para quien ya es de plataforma.
 *   · Viaja con las filas del negocio en la mudanza (Fase B y C) sin configurar nada más.
 *   · DP-13.3b: sólo vale para un empleo ACTIVO. Desactivar un empleo le quita la marca en la misma
 *     transacción, y aunque la marca siguiera escrita (SQL suelto, una importación) la lectura y
 *     la exigencia fallan cerradas con un empleo inactivo.
 *
 * Los cinco comandos de mantenimiento que borran en masa la exigen además del rol (`exigirPlataforma`),
 * y la sesión la dice (`es_plataforma`) para que las pantallas sólo enseñen sus botones a quien sí.
 */
export const CLAVE_DE_PLATAFORMA = 'plataforma';

/** Cuántos empleos de plataforma caben: más y la marca entera dejaría de leerse (falla cerrada). */
export const MAXIMO_DE_PLATAFORMA = 20;

const PLATAFORMA = z.object({ empleos: z.array(z.uuid()).max(MAXIMO_DE_PLATAFORMA) });

/** Los empleos de plataforma de un documento de configuración; cualquier otra forma, ninguno. */
export function empleosDePlataforma(valores: unknown): readonly string[] {
  if (typeof valores !== 'object' || valores === null || Array.isArray(valores)) return [];
  const leido = PLATAFORMA.safeParse((valores as Record<string, unknown>)[CLAVE_DE_PLATAFORMA]);
  return leido.success ? leido.data.empleos : [];
}

/**
 * ¿Este documento de configuración es el de un espejo de presentación? Es LA MISMA lectura que usa
 * la presentación (`espejoDe`): lo que es espejo para una lo es para la otra.
 */
function esDeUnEspejo(valores: unknown): boolean {
  return espejoDe(valores) !== null;
}

/** Lo que se sabe de un empleo en una sola lectura: si está activo y la configuración de su negocio. */
interface EstadoDelEmpleo {
  readonly activo: boolean;
  readonly valores: unknown;
}

async function leerEstadoDelEmpleo(
  db: Transaccion | ReturnType<typeof obtenerDb>,
  organizacionId: string,
  empleoId: string,
): Promise<EstadoDelEmpleo | null> {
  const fila = await db
    .selectFrom('empleos as e')
    .leftJoin('configuracion as c', 'c.organizacion_id', 'e.organizacion_id')
    .select(['e.activo as activo', 'c.valores as valores'])
    .where('e.id', '=', empleoId)
    .where('e.organizacion_id', '=', organizacionId)
    .executeTakeFirst();
  return fila === undefined ? null : { activo: fila.activo === true, valores: fila.valores };
}

/** ¿El empleo está marcado en el documento Y activo? (sin mirar si el negocio es un espejo) */
function estaMarcadoYActivo(estado: EstadoDelEmpleo | null, empleoId: string): boolean {
  return estado !== null && estado.activo && empleosDePlataforma(estado.valores).includes(empleoId);
}

/**
 * ¿Este empleo es de plataforma HOY? Marcado en el documento Y activo, en una sola lectura, y en un
 * negocio que no sea el espejo de una presentación (PAR-2 H-032: el espejo copia las filas del
 * negocio, y con ellas la marca del empleo gemelo; no por eso el espejo es de plataforma).
 * Un empleo que no existe en este negocio, o está desactivado, no lo es.
 */
async function esDePlataformaVigente(
  db: Transaccion | ReturnType<typeof obtenerDb>,
  organizacionId: string,
  empleoId: string,
): Promise<boolean> {
  const estado = await leerEstadoDelEmpleo(db, organizacionId, empleoId);
  return estaMarcadoYActivo(estado, empleoId) && !esDeUnEspejo(estado?.valores);
}

/** ¿Este empleo es de plataforma en este negocio? Para la sesión (fuera de transacción). */
export function leerEsDePlataforma(organizacionId: string, empleoId: string): Promise<boolean> {
  return esDePlataformaVigente(obtenerDb(), organizacionId, empleoId);
}

const SOLO_DE_PLATAFORMA = {
  codigo: 'SIN_PERMISO',
  mensaje: 'Esto sólo lo hace el usuario de plataforma de Morphiq.',
} as const;

/** El rechazo de una sesión delegada o de un espejo: dice el motivo, no el genérico. */
const SESION_AJENA_A_LA_PLATAFORMA = {
  codigo: 'SIN_PERMISO',
  mensaje:
    'El mantenimiento de plataforma no se hace desde una sesión delegada ni desde el espejo de la presentación.',
} as const;

/**
 * PAR-2 H-032 (R11) · La plataforma sólo actúa en su sesión directa: una sesión DELEGADA (el dueño
 * general trabajando en un negocio, `ambito.presentador`) no es de plataforma aunque el empleo en
 * que trabaja tenga la marca. Sale de la sesión que armó el servidor, nunca de la entrada.
 */
function exigirSesionDirecta(ambito: Ambito): void {
  if (ambito.presentador !== undefined) {
    throw new Rechazo('SIN_PERMISO', 'denegado', SESION_AJENA_A_LA_PLATAFORMA);
  }
}

/** Un espejo de presentación nunca es de plataforma, ni para marcarse ni para operar. */
function exigirQueNoSeaEspejo(valores: unknown): void {
  if (esDeUnEspejo(valores)) {
    throw new Rechazo('SIN_PERMISO', 'denegado', SESION_AJENA_A_LA_PLATAFORMA);
  }
}

/**
 * Dentro de la transacción del comando, antes de leer o borrar nada: si quien llama no es de
 * plataforma —o lo es pero en una sesión delegada o en un espejo de presentación—, 403
 * `SIN_PERMISO` con su rastro de «denegado», como un rol que no alcanza. ES EL ÚNICO SITIO donde
 * se decide: todos los comandos de plataforma pasan por aquí.
 */
export async function exigirPlataforma(tx: Transaccion, ambito: Ambito): Promise<void> {
  exigirSesionDirecta(ambito);
  const estado = await leerEstadoDelEmpleo(tx, ambito.organizacionId, ambito.empleoId);
  if (!estaMarcadoYActivo(estado, ambito.empleoId)) {
    throw new Rechazo('SIN_PERMISO', 'denegado', SOLO_DE_PLATAFORMA);
  }
  exigirQueNoSeaEspejo(estado?.valores);
}

/**
 * Escribe la lista de plataforma SIN tocar ninguna otra clave del documento (`valores || …`).
 * `documento` es el que se leyó con candado (`leerDocumentoConCandado`): quien llama ya tiene la
 * fila tomada, así que la lista que recibe parte de lo último que se confirmó.
 */
export async function guardarEmpleosDePlataforma(
  tx: Transaccion,
  organizacionId: string,
  documento: DocumentoDeConfiguracion | undefined,
  empleos: readonly string[],
  ahora: Date,
): Promise<void> {
  if (empleos.length > MAXIMO_DE_PLATAFORMA) {
    throw new ErrorDominio(
      'CONFIGURACION_INVALIDA',
      `Caben ${String(MAXIMO_DE_PLATAFORMA)} usuarios de plataforma como máximo.`,
    );
  }
  const marca = JSON.stringify({ empleos });
  if (documento === undefined) {
    await tx
      .insertInto('configuracion')
      .values({
        organizacion_id: organizacionId,
        valores: sql`jsonb_build_object(${CLAVE_DE_PLATAFORMA}::text, ${marca}::jsonb)`,
        version: 1,
      })
      .execute();
    return;
  }
  await tx
    .updateTable('configuracion')
    .set({
      valores: sql`configuracion.valores || jsonb_build_object(${CLAVE_DE_PLATAFORMA}::text, ${marca}::jsonb)`,
      version: sql`configuracion.version + 1`,
      updated_at: ahora,
    })
    .where('id', '=', documento.id)
    .execute();
}

export interface ResultadoMarcarPlataforma {
  readonly empleoId: string;
  readonly yaLoEra: boolean;
}

/**
 * `mantenimiento.marcar_plataforma`: el empleo de QUIEN LO EJECUTA queda como de plataforma.
 * Idempotente (dos veces, la misma lista) y con candado sobre la fila de configuración, como el
 * guardado de siempre. SIN RUTA HTTP: un dueño que pudiera llamarlo se marcaría a sí mismo.
 */
export const marcarPlataforma = definirComando<
  Transaccion,
  z.ZodObject<Record<string, never>>,
  ResultadoMarcarPlataforma
>({
  nombre: 'mantenimiento.marcar_plataforma',
  entidad: 'organizacion',
  escribe: true,
  roles: ['dueno'],
  paquetes: PAQUETES_TODOS,
  entrada: z.object({}),
  async ejecutar(ctx) {
    exigirSesionDirecta(ctx.ambito);
    const { organizacionId, empleoId } = ctx.ambito;
    const actual = await leerDocumentoConCandado(ctx.tx, organizacionId);
    exigirQueNoSeaEspejo(actual?.valores);
    const empleos = empleosDePlataforma(actual?.valores ?? null);
    const yaLoEra = empleos.includes(empleoId);
    if (!yaLoEra) {
      await ctx.paso('marcar', () =>
        guardarEmpleosDePlataforma(
          ctx.tx,
          organizacionId,
          actual,
          [...empleos, empleoId],
          ctx.ahora,
        ),
      );
    }
    ctx.auditar({ entidadId: organizacionId, payload: { empleoId, yaLoEra } });
    return { empleoId, yaLoEra };
  },
});
