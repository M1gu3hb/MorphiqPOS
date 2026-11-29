import 'server-only';

import {
  PAQUETES_OPERATIVOS,
  PAQUETES_TODOS,
  esGiro,
  esPlantilla,
  PAQUETES_HEREDADOS,
  plantillaDeOrganizacion,
  type Rol,
} from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { definirComando } from '../definicion.ts';
import { Rechazo } from '../fallos.ts';
import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import {
  MENSAJE_COMPRA_EN_EFECTIVO_SIN_CAJA,
  ROLES_QUE_REGISTRAN_COMPRAS,
  puedePagarDelCajon,
} from './quien-paga-del-cajon.ts';

/**
 * A-64 / H-014 · QUÉ PUESTOS PAGAN UNA COMPRA CON EL EFECTIVO DEL CAJÓN ES POLÍTICA DEL NEGOCIO.
 *
 * La gerencia (dueño, administrador, gerente) paga siempre del cajón. Si el ALMACÉN también puede es
 * la política `almacen_paga_del_cajon`; si el CAJERO puede, `cajero_paga_del_cajon` (enmienda de A-64,
 * L9E-2). Las dos se escriben en `configuracion.valores` (sin columna ni migración) y las cambia sólo
 * el dueño o el administrador, cada una con su comando y su auditoría (A-62). Mesero y cocina, nunca.
 *
 * Sin escribirla vale la de la PLANTILLA del negocio: en el restaurante, no (DP-D115: lo hace quien
 * lleva la caja); en ferretería, tienda, abarrotes, cafetería y estética, sí, como antes de la
 * paridad. Un giro o paquete que no se reconoce cae en lo estricto (no); un paquete heredado vale
 * por su plantilla efectiva, la misma que usa el gate. La regla se decide en el servidor, dentro de
 * la transacción del comando (R11); la pantalla sólo la refleja.
 *
 * Estas políticas NO abren comandos: el cajero sólo paga del cajón en los comandos de compra que su
 * puesto ya puede ejecutar (`roles` de cada comando, que no se tocan).
 */

export const CLAVE_ALMACEN_PAGA_DEL_CAJON = 'almacen_paga_del_cajon';
export const CLAVE_CAJERO_PAGA_DEL_CAJON = 'cajero_paga_del_cajon';

export function plantillaReconocida(giro: unknown, paquete: unknown): boolean {
  if (!esGiro(giro)) return false;
  if (paquete === undefined || paquete === null || paquete === '') return true;
  return esPlantilla(paquete) || (PAQUETES_HEREDADOS as readonly unknown[]).includes(paquete);
}

/** Lo escrito (un sí/no) manda; si no, la plantilla: el restaurante, no; los demás, sí. */
function interruptorEn(clave: string, valores: unknown, giro: unknown, paquete: unknown): boolean {
  if (typeof valores === 'object' && valores !== null && !Array.isArray(valores)) {
    const escrito = (valores as Record<string, unknown>)[clave];
    if (typeof escrito === 'boolean') return escrito;
  }
  return (
    plantillaReconocida(giro, paquete) && plantillaDeOrganizacion(giro, paquete) !== 'restaurante'
  );
}

/** ¿Puede el almacén pagar del cajón en ESTE negocio? Lo escrito (un sí/no) manda; si no, la plantilla. */
export function almacenPagaDelCajonEn(valores: unknown, giro: unknown, paquete: unknown): boolean {
  return interruptorEn(CLAVE_ALMACEN_PAGA_DEL_CAJON, valores, giro, paquete);
}

/** ¿Puede el cajero pagar del cajón en ESTE negocio? Mismo patrón y mismo valor por omisión. */
export function cajeroPagaDelCajonEn(valores: unknown, giro: unknown, paquete: unknown): boolean {
  return interruptorEn(CLAVE_CAJERO_PAGA_DEL_CAJON, valores, giro, paquete);
}

/** ¿Puede este puesto pagar una compra con el efectivo del cajón, en este negocio? */
export function puedePagarDelCajonEn(
  rol: Rol,
  valores: unknown,
  giro: unknown,
  paquete: unknown,
): boolean {
  if (puedePagarDelCajon(rol)) return true;
  if (rol === 'almacen') return almacenPagaDelCajonEn(valores, giro, paquete);
  if (rol === 'cajero') return cajeroPagaDelCajonEn(valores, giro, paquete);
  return false;
}

export interface PoliticaDelCajon {
  readonly almacenPaga: boolean;
  readonly cajeroPaga: boolean;
}

/** La política vigente de un negocio, leída en la transacción del comando. No se encuentra: lo estricto. */
export async function politicaDelCajon(
  tx: Transaccion,
  organizacionId: string,
): Promise<PoliticaDelCajon> {
  const negocio = await tx
    .selectFrom('organizaciones')
    .select(['giro', 'paquete'])
    .where('id', '=', organizacionId)
    .executeTakeFirst();
  if (negocio === undefined) return { almacenPaga: false, cajeroPaga: false };
  const fila = await tx
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', organizacionId)
    .executeTakeFirst();
  return {
    almacenPaga: almacenPagaDelCajonEn(fila?.valores, negocio.giro, negocio.paquete),
    cajeroPaga: cajeroPagaDelCajonEn(fila?.valores, negocio.giro, negocio.paquete),
  };
}

/**
 * Una compra en efectivo sale del cajón: si el puesto no puede pagar así en este negocio, `SIN_PERMISO`
 * (403) y no se escribe nada. Pagar del cajón sigue exigiendo caja abierta, aguas abajo.
 */
export async function exigirQuePuedaPagarDelCajon(
  tx: Transaccion,
  organizacionId: string,
  rol: Rol,
): Promise<void> {
  if (puedePagarDelCajon(rol)) return;
  const politica = await politicaDelCajon(tx, organizacionId);
  if (rol === 'almacen' && politica.almacenPaga) return;
  if (rol === 'cajero' && politica.cajeroPaga) return;
  throw new Rechazo('SIN_PERMISO', 'denegado', {
    codigo: 'SIN_PERMISO',
    mensaje: MENSAJE_COMPRA_EN_EFECTIVO_SIN_CAJA,
  });
}

export const entradaPoliticaDelCajon = z.strictObject({});

/** Lo que la pantalla de compras pregunta para ofrecer (o no) «Efectivo» a este puesto. */
export const leerPoliticaDelCajon = definirComando<
  Transaccion,
  typeof entradaPoliticaDelCajon,
  PoliticaDelCajon
>({
  nombre: 'compras.politica_del_cajon',
  entidad: 'configuracion',
  escribe: false,
  roles: ROLES_QUE_REGISTRAN_COMPRAS,
  paquetes: PAQUETES_OPERATIVOS,
  entrada: entradaPoliticaDelCajon,
  async ejecutar(ctx) {
    return ctx.paso('leer', () => politicaDelCajon(ctx.tx, ctx.ambito.organizacionId));
  },
});

export const entradaFijarAlmacenPagaDelCajon = z.object({ paga: z.boolean() });
export const entradaFijarCajeroPagaDelCajon = z.object({ paga: z.boolean() });

/** Sólo el dueño o el administrador, como el resto de las políticas del negocio. */
const QUIEN_DECIDE = ['dueno', 'administrador'] as const;

export const fijarAlmacenPagaDelCajon = definirComando<
  Transaccion,
  typeof entradaFijarAlmacenPagaDelCajon,
  { readonly paga: boolean }
>({
  nombre: 'configuracion.almacen_paga_del_cajon',
  entidad: 'configuracion',
  escribe: true,
  roles: [...QUIEN_DECIDE],
  paquetes: PAQUETES_TODOS,
  entrada: entradaFijarAlmacenPagaDelCajon,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const antes = await ctx.paso(
      'leer',
      async () => (await politicaDelCajon(ctx.tx, organizacionId)).almacenPaga,
    );
    await ctx.paso('guardar', () =>
      guardarConfiguracionParcial(
        ctx.tx,
        organizacionId,
        { [CLAVE_ALMACEN_PAGA_DEL_CAJON]: entrada.paga },
        { desdeComando: true },
      ),
    );
    ctx.auditar({ entidadId: null, payload: { antes, despues: entrada.paga } });
    return { paga: entrada.paga };
  },
});

/** Enmienda de A-64 (L9E-2): el mismo patrón exacto, para el cajero. */
export const fijarCajeroPagaDelCajon = definirComando<
  Transaccion,
  typeof entradaFijarCajeroPagaDelCajon,
  { readonly paga: boolean }
>({
  nombre: 'configuracion.cajero_paga_del_cajon',
  entidad: 'configuracion',
  escribe: true,
  roles: [...QUIEN_DECIDE],
  paquetes: PAQUETES_TODOS,
  entrada: entradaFijarCajeroPagaDelCajon,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const antes = await ctx.paso(
      'leer',
      async () => (await politicaDelCajon(ctx.tx, organizacionId)).cajeroPaga,
    );
    await ctx.paso('guardar', () =>
      guardarConfiguracionParcial(
        ctx.tx,
        organizacionId,
        { [CLAVE_CAJERO_PAGA_DEL_CAJON]: entrada.paga },
        { desdeComando: true },
      ),
    );
    ctx.auditar({ entidadId: null, payload: { antes, despues: entrada.paga } });
    return { paga: entrada.paga };
  },
});
