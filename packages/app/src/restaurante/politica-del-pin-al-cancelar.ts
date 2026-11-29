import 'server-only';

import { PAQUETES_TODOS, plantillaDeOrganizacion } from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { plantillaReconocida } from '../compras/politica-del-cajon.ts';
import { definirComando } from '../definicion.ts';
import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import { comoDocumento, leerDocumentoDelNegocio } from './politica-del-negocio.ts';

/**
 * PO-01 · EL CAJERO CANCELA CON EL PIN DE UN GERENTE es política del negocio (A-62).
 *
 * Llegó con la paridad como regla fija: el cajero quita lo ya enviado y cancela una cuenta SIEMPRE
 * con el PIN de un gerente, administrador o dueño. Ahora es `cajero_cancela_con_pin_de_gerente`,
 * escrita en `configuracion.valores` (sin columna ni migración) y cambiada sólo por el dueño o el
 * administrador, con su comando y su auditoría.
 *
 * Sin escribirla vale la de la PLANTILLA: restaurante, sí (como llegó); los demás giros, no, como
 * antes de la paridad (la caja cancelaba sin PIN). Un giro o paquete que no se reconoce cae en lo
 * estricto (sí). Apagarla NO abre nada al mesero, la cocina ni el almacén: siguen sin cancelar. La
 * gerencia nunca pide PIN.
 */

export const CLAVE_CAJERO_CANCELA_CON_PIN = 'cajero_cancela_con_pin_de_gerente';

/** ¿Pide el PIN de un gerente la caja que cancela, en ESTE negocio? Lo escrito manda; si no, la plantilla. */
export function cajeroCancelaConPinEn(valores: unknown, giro: unknown, paquete: unknown): boolean {
  const escrito = comoDocumento(valores)[CLAVE_CAJERO_CANCELA_CON_PIN];
  if (typeof escrito === 'boolean') return escrito;
  if (!plantillaReconocida(giro, paquete)) return true;
  return plantillaDeOrganizacion(giro, paquete) === 'restaurante';
}

/** La política vigente, leída en la transacción del comando. Negocio que no se encuentra: lo estricto. */
export async function leerCajeroCancelaConPin(
  tx: Transaccion,
  organizacionId: string,
): Promise<boolean> {
  const negocio = await leerDocumentoDelNegocio(tx, organizacionId);
  if (negocio === null) return true;
  return cajeroCancelaConPinEn(negocio.valores, negocio.giro, negocio.paquete);
}

export const entradaFijarCajeroCancelaConPin = z.object({ pide: z.boolean() });

/** Sólo el dueño o el administrador, como el resto de las políticas del negocio. */
const QUIEN_DECIDE = ['dueno', 'administrador'] as const;

export const fijarCajeroCancelaConPin = definirComando<
  Transaccion,
  typeof entradaFijarCajeroCancelaConPin,
  { readonly pide: boolean }
>({
  nombre: 'configuracion.cajero_cancela_con_pin',
  entidad: 'configuracion',
  escribe: true,
  roles: [...QUIEN_DECIDE],
  paquetes: PAQUETES_TODOS,
  entrada: entradaFijarCajeroCancelaConPin,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const antes = await ctx.paso('leer', () => leerCajeroCancelaConPin(ctx.tx, organizacionId));
    await ctx.paso('guardar', () =>
      guardarConfiguracionParcial(
        ctx.tx,
        organizacionId,
        { [CLAVE_CAJERO_CANCELA_CON_PIN]: entrada.pide },
        { desdeComando: true },
      ),
    );
    ctx.auditar({ entidadId: null, payload: { antes, despues: entrada.pide } });
    return { pide: entrada.pide };
  },
});
