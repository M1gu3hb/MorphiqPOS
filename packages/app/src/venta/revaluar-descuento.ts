import 'server-only';

import { ROLES } from '@morphiqpos/contracts';
import { repoOrdenes, type Transaccion } from '@morphiqpos/data';
import { centavos, repartirPorPesos } from '@morphiqpos/domain/dinero';
import { puedeAutorizar } from '@morphiqpos/domain/venta';
import { sql } from 'kysely';

import type { ContextoComando } from '../definicion.ts';

import { cotizar } from './cotizar.ts';
import { topeDe } from './descuento.ts';

/**
 * H-018 · «SI LA CUENTA CAMBIA, EL DESCUENTO SE VUELVE A VALORAR» (decisión de la dirección).
 *
 * Un descuento se autoriza para UNA cuenta: $50 sobre $500 caben en el 10 % de la cajera; los mismos
 * $50 sobre una cuenta que se achicó a $84 son el 59 % y nadie los autorizó. Hasta H-018 las líneas
 * se podían editar después de descontar y el descuento absoluto se quedaba donde estaba (se cobraba
 * sin PIN). Ahora todo comando que cambia las líneas de una orden con descuento llama, en SU
 * transacción, a esta función —la única que decide— y ella:
 *
 *  1. se conserva sólo si sigue siendo MENOR que la venta y sigue cabiendo en lo que se autorizó:
 *     el tope de quien lo AUTORIZÓ (`autorizadoRol` de la auditoría del comando que lo aplicó; el
 *     mismo puesto que la fila de `autorizaciones_descuento`) o, si se aplicó libre, el tope del
 *     puesto de quien lo pidió (`pidioRol`) — `puedeAutorizar` sobre el subtotal NUEVO. Cuando se
 *     conserva, se vuelve a repartir entre las líneas de hoy con `repartirPorPesos` (totales exactos,
 *     el IVA sobre lo ya descontado, como `cotizar`);
 *  2. si ya no cabe, SE QUITA —las líneas vuelven a su importe— y el comando lo dice en su
 *     respuesta y en su auditoría (`descuentoQuitado`). NUNCA se «ajusta solo» a otro monto: un
 *     descuento nuevo pide su propia autorización.
 *
 * Qué monto es «el descuento vigente»: el que sumaban las líneas VIVAS ANTES del cambio
 * (`descuentoVigenteDe`, que el comando lee antes de tocar nada). Las líneas que el cambio quita se
 * llevan su parte; lo que se vuelve a valorar es el monto que se autorizó, no lo que sobró.
 *
 * Sin puesto que lo respalde (un descuento anterior a esta regla, sin `pidioRol` en su auditoría) se
 * quita: es lo seguro, y quien cobra lo vuelve a aplicar con su PIN.
 */

/** Los comandos que ponen un descuento en una orden: su auditoría dice quién lo respalda. */
export const COMANDOS_QUE_DESCUENTAN = [
  'venta.aplicar_descuento',
  'restaurante.descontar_cuenta',
  'ferreteria.crear_nota_mostrador',
  'cotizacion.convertir_en_nota',
] as const;

/** Lo que la pantalla enseña cuando el descuento se quitó. */
export const AVISO_DESCUENTO_QUITADO =
  'El descuento se quitó porque la cuenta cambió: vuelve a aplicarlo.';

export type PorqueSeQuito =
  'lleva_la_venta_entera' | 'ya_no_cabe_en_el_tope' | 'sin_quien_lo_respalde';

export interface DescuentoQuitado {
  /** Lo que se había descontado, en centavos. */
  readonly centavos: string;
  readonly porque: PorqueSeQuito;
  readonly aviso: string;
}

export interface Revaluacion {
  /** `null` si no había descuento, o si se conservó (repartido de nuevo). */
  readonly descuentoQuitado: DescuentoQuitado | null;
}

/**
 * A-01 · EL CANDADO DE LA ORDEN. Todo comando que cambia las líneas de una orden, que le aplica un
 * descuento o que la cobra toma primero la fila de la orden `for update`, dentro de su transacción:
 * leer el descuento vigente, cambiar las líneas y revaluar quedan atómicos. Sin él, dos comandos
 * simultáneos leían el mismo «antes» y se pisaban (un 90 % con la firma de un 30 %, y se cobró).
 *
 * Con varias órdenes (unir, agregar a la unión) se toman TODAS en una sola consulta, en orden de id:
 * dos comandos que cruzan las mismas cuentas las piden en el mismo orden y no se interbloquean.
 * Bajo `read committed` cada lectura posterior ya ve lo que el comando anterior confirmó.
 */
export async function bloquearLasOrdenes(
  tx: Transaccion,
  organizacionId: string,
  ordenIds: readonly (string | null)[],
): Promise<void> {
  const ids = [...new Set(ordenIds.filter((id): id is string => id !== null))].sort();
  if (ids.length === 0) return;
  await tx
    .selectFrom('ordenes')
    .select('id')
    .where('organizacion_id', '=', organizacionId)
    .where('id', 'in', ids)
    .orderBy('id')
    .forUpdate()
    .execute();
}

/**
 * Lo que suman los descuentos de las líneas VIVAS de la orden: léelo ANTES de cambiar las líneas.
 * Toma el candado de la orden (`bloquearLasOrdenes`): lo leído sigue valiendo hasta que el comando acaba.
 */
export async function descuentoVigenteDe(
  tx: Transaccion,
  organizacionId: string,
  ordenId: string,
): Promise<bigint> {
  await bloquearLasOrdenes(tx, organizacionId, [ordenId]);
  const lineas = await tx
    .selectFrom('orden_lineas')
    .select('descuento_centavos')
    .where('organizacion_id', '=', organizacionId)
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  return lineas.reduce((suma, l) => suma + l.descuento_centavos, 0n);
}

/**
 * Los descuentos de varias cuentas que van a fundirse en una (unir mesas): cuánto suman y de cuáles
 * vienen. Se lee ANTES de mover las líneas; `revaluarElDescuento` recibe las dos cosas.
 */
export async function descuentoDeLasCuentas(
  tx: Transaccion,
  organizacionId: string,
  ordenIds: readonly (string | null)[],
): Promise<{ readonly antes: bigint; readonly desde: readonly string[] }> {
  await bloquearLasOrdenes(tx, organizacionId, ordenIds);
  const desde: string[] = [];
  let antes = 0n;
  for (const id of new Set(ordenIds)) {
    if (id === null) continue;
    const descuento = await descuentoVigenteDe(tx, organizacionId, id);
    if (descuento <= 0n) continue;
    antes += descuento;
    desde.push(id);
  }
  return { antes, desde };
}

/** El puesto que respalda el descuento de cada orden: el de la última vez que se aplicó. */
async function puestosQueRespaldan(
  tx: Transaccion,
  organizacionId: string,
  ordenIds: readonly string[],
): Promise<readonly (string | null)[]> {
  const filas = await tx
    .selectFrom('auditoria')
    .select(['entidad_id', 'payload'])
    .where('organizacion_id', '=', organizacionId)
    .where('accion', 'in', [...COMANDOS_QUE_DESCUENTAN])
    .where((eb) =>
      eb.or([
        eb('entidad_id', 'in', [...ordenIds]),
        sql<boolean>`payload ->> 'ordenId' in (${sql.join(ordenIds)})`,
      ]),
    )
    .orderBy('id', 'desc')
    .execute();
  return ordenIds.map((id) => {
    for (const fila of filas) {
      const p = fila.payload as Record<string, unknown> | null;
      if (fila.entidad_id !== id && p?.['ordenId'] !== id) continue;
      const rol = p?.['autorizadoRol'] ?? p?.['pidioRol'];
      return typeof rol === 'string' ? rol : null;
    }
    return null;
  });
}

/** El reparto exacto del descuento entre las líneas, con los totales recalculados y anotados. */
export async function repartirElDescuento(
  ctx: ContextoComando<Transaccion>,
  ordenId: string,
  descuento: bigint,
): Promise<{ readonly totalCentavos: bigint }> {
  const { organizacionId } = ctx.ambito;
  const lineas = await ctx.paso('leer_lineas_para_repartir', () =>
    repoOrdenes.lineasDeOrden(ctx.tx, organizacionId, ordenId),
  );
  const partes = repartirPorPesos(
    centavos(descuento),
    lineas.map((l) => Number(l.subtotalCentavos)),
  );
  await ctx.paso('repartir', async () => {
    for (const [i, linea] of lineas.entries()) {
      const parte = BigInt(partes[i] ?? 0n);
      await ctx.tx
        .updateTable('orden_lineas')
        .set({
          descuento_centavos: parte,
          total_centavos: linea.subtotalCentavos - parte,
          updated_at: ctx.ahora,
        })
        .where('organizacion_id', '=', organizacionId)
        .where('orden_id', '=', ordenId)
        .where('id', '=', linea.id)
        .execute();
    }
  });
  const { totales } = await ctx.paso('recalcular', () => cotizar(ctx.tx, organizacionId, ordenId));
  await ctx.paso('anotar_totales', () =>
    repoOrdenes.anotarTotales(ctx.tx, organizacionId, ordenId, totales),
  );
  return { totalCentavos: totales.totalCentavos };
}

/**
 * Vuelve a valorar el descuento de la orden después de que cambiaron sus líneas.
 *
 * @param antes lo que `descuentoVigenteDe` dio ANTES del cambio; 0 = no había descuento, no hace nada.
 * @param desde las órdenes cuyas autorizaciones respaldan ese monto: la propia, salvo cuando las
 *   líneas vienen de otras (unir cuentas, dividir una): entonces el monto tiene que caber en TODAS.
 */
export async function revaluarElDescuento(
  ctx: ContextoComando<Transaccion>,
  ordenId: string,
  antes: bigint,
  desde: readonly string[] = [ordenId],
): Promise<Revaluacion> {
  if (antes <= 0n) return { descuentoQuitado: null };
  const { organizacionId } = ctx.ambito;

  const lineas = await ctx.paso('leer_lineas_a_revaluar', () =>
    repoOrdenes.lineasDeOrden(ctx.tx, organizacionId, ordenId),
  );
  // Sin líneas no hay nada que descontar: el descuento se fue con ellas.
  if (lineas.length === 0) return { descuentoQuitado: null };
  const base = lineas.reduce((suma, l) => suma + l.subtotalCentavos, 0n);

  const porque = await ctx.paso('valorar_el_descuento', () =>
    motivoParaQuitar(ctx, antes, base, desde),
  );
  if (porque === null) {
    await repartirElDescuento(ctx, ordenId, antes);
    return { descuentoQuitado: null };
  }
  await repartirElDescuento(ctx, ordenId, 0n);
  return {
    descuentoQuitado: { centavos: antes.toString(), porque, aviso: AVISO_DESCUENTO_QUITADO },
  };
}

/** `null` si el descuento se conserva; si no, por qué se quita. */
async function motivoParaQuitar(
  ctx: ContextoComando<Transaccion>,
  descuento: bigint,
  base: bigint,
  desde: readonly string[],
): Promise<PorqueSeQuito | null> {
  if (descuento >= base) return 'lleva_la_venta_entera';
  const puestos = await puestosQueRespaldan(ctx.tx, ctx.ambito.organizacionId, desde);
  for (const puesto of puestos) {
    if (puesto === null || !(ROLES as readonly string[]).includes(puesto)) {
      return 'sin_quien_lo_respalde';
    }
    if (!puedeAutorizar(descuento, base, await topeDe(ctx, puesto))) {
      return 'ya_no_cabe_en_el_tope';
    }
  }
  return null;
}
