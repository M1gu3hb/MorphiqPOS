import 'server-only';

import {
  esGiro,
  esPlantilla,
  PAQUETES_HEREDADOS,
  PAQUETES_TODOS,
  plantillaDeOrganizacion,
} from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { definirComando } from '../definicion.ts';
import { guardarConfiguracionParcial } from '../puente/configuracion.ts';

/**
 * LA POLÍTICA DE DESCUENTO DE CADA NEGOCIO (H-006, decisión de la dirección en PAR-2).
 *
 * «Todo descuento, aunque sea de $1, exige el PIN de un supervisor» (DP-D61, DP-14.2) es una
 * POLÍTICA del negocio, no una ley del sistema. Don Poncho la quiere así; la tienda, la cafetería, la
 * ferretería y la estética descuentan hasta el tope de su puesto y sólo por encima piden el PIN
 * (F-205, D-28 de la 2.4), y a ellas la regla de Don Poncho les rechazaba todo descuento.
 *
 * Vive en `configuracion.valores` (sin columna, sin migración), bajo el mismo candado que
 * «permitir descuentos» (`descuentos-permitidos.ts`) y se escribe sólo con su propio comando: el
 * dueño o el administrador, con su entrada en la auditoría (antes y después).
 *
 * Sin escribir, vale la de la PLANTILLA del negocio (`plantillaDeOrganizacion`, la misma que decide
 * qué módulos tiene): el restaurante, sí; los demás, no. Nadie cambia de comportamiento sin pedirlo.
 */

export const CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN = 'descuento_siempre_pide_pin';

/**
 * La política de UN negocio, como función pura: lo que escribió en su documento de configuración
 * o, si no escribió un sí/no, lo que vale para su plantilla. Algo que no es un booleano se ignora.
 * `giro` y `paquete` son las dos columnas de `organizaciones`, tal cual llegan de la base.
 */
export function descuentoSiemprePidePinEn(
  valores: unknown,
  giro: unknown,
  paquete: unknown,
): boolean {
  return politicaDeDescuentoEn(valores, giro, paquete).siemprePidePin;
}

/**
 * H-019 · Las DOS cosas que la política del negocio dice, resueltas por esta única función:
 *
 *   · `siemprePidePin`: ¿todo descuento, aunque sea de $1, pide el PIN de un supervisor? Lo escrito
 *     (sólo un sí/no) manda; si no, vale sólo en la plantilla restaurante.
 *   · `firmaAtadaALaCuenta`: ¿la firma del supervisor tiene que traer la cuenta? NO se configura. En
 *     el restaurante la cuenta existe antes de pedir el PIN (la regla de Don Poncho: la firma es de
 *     ESA cuenta); en el mostrador la orden nace DESPUÉS del PIN, así que su diálogo firma sin cuenta.
 *
 * Un giro o un paquete que no se reconoce cae en lo estricto en las dos (el PIN siempre y la firma
 * atada), no en la plantilla permisiva que `plantillaDeOrganizacion` usa para lo demás. Una excepción
 * deliberada: lo que el negocio escribió en `siemprePidePin` manda aun si su plantilla es irreconocible,
 * porque es una decisión suya y no un dato roto.
 */
export interface PoliticaDeDescuento {
  readonly siemprePidePin: boolean;
  readonly firmaAtadaALaCuenta: boolean;
}

/** Lo más restrictivo: lo que vale cuando no se sabe de qué negocio se trata. */
export const POLITICA_ESTRICTA: PoliticaDeDescuento = {
  siemprePidePin: true,
  firmaAtadaALaCuenta: true,
};

/** `true` si el giro y el paquete guardados son valores que el sistema conoce (o heredados, D-01). */
function plantillaReconocida(giro: unknown, paquete: unknown): boolean {
  if (!esGiro(giro)) return false;
  if (paquete === undefined || paquete === null || paquete === '') return true;
  return esPlantilla(paquete) || (PAQUETES_HEREDADOS as readonly unknown[]).includes(paquete);
}

export function politicaDeDescuentoEn(
  valores: unknown,
  giro: unknown,
  paquete: unknown,
): PoliticaDeDescuento {
  const reconocida = plantillaReconocida(giro, paquete);
  const esRestaurante = reconocida && plantillaDeOrganizacion(giro, paquete) === 'restaurante';
  const firmaAtadaALaCuenta = !reconocida || esRestaurante;
  if (typeof valores === 'object' && valores !== null && !Array.isArray(valores)) {
    const escrito = (valores as Record<string, unknown>)[CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN];
    if (typeof escrito === 'boolean') return { siemprePidePin: escrito, firmaAtadaALaCuenta };
  }
  return { siemprePidePin: !reconocida || esRestaurante, firmaAtadaALaCuenta };
}

/**
 * La política vigente de un negocio, leída en la transacción del comando.
 *
 * Un negocio que no se encuentra (no debería pasar: el ámbito sale de la sesión) cae en la rama MÁS
 * RESTRICTIVA —el PIN siempre y la firma atada a la cuenta— y no en la permisiva.
 */
export async function politicaDeDescuento(
  tx: Transaccion,
  organizacionId: string,
): Promise<PoliticaDeDescuento> {
  const negocio = await tx
    .selectFrom('organizaciones')
    .select(['giro', 'paquete'])
    .where('id', '=', organizacionId)
    .executeTakeFirst();
  if (negocio === undefined) return POLITICA_ESTRICTA;
  const fila = await tx
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', organizacionId)
    .executeTakeFirst();
  return politicaDeDescuentoEn(fila?.valores, negocio.giro, negocio.paquete);
}

/** Sólo la primera pregunta: ¿todo descuento pide el PIN? */
export async function descuentoSiemprePidePin(
  tx: Transaccion,
  organizacionId: string,
): Promise<boolean> {
  return (await politicaDeDescuento(tx, organizacionId)).siemprePidePin;
}

export const entradaFijarDescuentoSiemprePidePin = z.object({ siempre: z.boolean() });

/** Sólo el dueño o el administrador: la misma puerta que «permitir descuentos». */
const QUIEN_DECIDE = ['dueno', 'administrador'] as const;

export const fijarDescuentoSiemprePidePin = definirComando<
  Transaccion,
  typeof entradaFijarDescuentoSiemprePidePin,
  { readonly siempre: boolean }
>({
  nombre: 'configuracion.descuento_siempre_pide_pin',
  entidad: 'configuracion',
  escribe: true,
  roles: [...QUIEN_DECIDE],
  paquetes: PAQUETES_TODOS,
  entrada: entradaFijarDescuentoSiemprePidePin,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const antes = await ctx.paso('leer', () => descuentoSiemprePidePin(ctx.tx, organizacionId));
    // El guardado parcial toma el documento con candado y lo escribe entero.
    await ctx.paso('guardar', () =>
      guardarConfiguracionParcial(
        ctx.tx,
        organizacionId,
        { [CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN]: entrada.siempre },
        { desdeComando: true },
      ),
    );
    ctx.auditar({ entidadId: null, payload: { antes, despues: entrada.siempre } });
    return { siempre: entrada.siempre };
  },
});
