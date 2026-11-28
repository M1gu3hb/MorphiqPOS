import 'server-only';

import { plantillaDeOrganizacion, PAQUETES_TODOS } from '@morphiqpos/contracts';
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
  if (typeof valores === 'object' && valores !== null && !Array.isArray(valores)) {
    const escrito = (valores as Record<string, unknown>)[CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN];
    if (typeof escrito === 'boolean') return escrito;
  }
  return plantillaDeOrganizacion(giro, paquete) === 'restaurante';
}

/**
 * La política vigente de un negocio, leída en la transacción del comando.
 *
 * Un negocio que no se encuentra (no debería pasar: el ámbito sale de la sesión) cae en la rama MÁS
 * RESTRICTIVA —el PIN siempre— y no en la permisiva.
 */
export async function descuentoSiemprePidePin(
  tx: Transaccion,
  organizacionId: string,
): Promise<boolean> {
  const negocio = await tx
    .selectFrom('organizaciones')
    .select(['giro', 'paquete'])
    .where('id', '=', organizacionId)
    .executeTakeFirst();
  if (negocio === undefined) return true;
  const fila = await tx
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', organizacionId)
    .executeTakeFirst();
  return descuentoSiemprePidePinEn(fila?.valores, negocio.giro, negocio.paquete);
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
