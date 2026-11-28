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
  /** Los puestos que respaldan el descuento que se conservó (vacío si no hay descuento o se quitó). */
  readonly respaldo: readonly string[];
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

/**
 * Las filas de auditoría que dicen quién respalda el descuento de una cuenta: las de los comandos que
 * lo APLICAN y las de los que lo HEREDAN al juntar o repartir cuentas (`respaldoDelDescuento`).
 */
export const COMANDOS_QUE_HEREDAN_EL_RESPALDO = [
  'restaurante.unir_mesas',
  'restaurante.agregar_a_la_union',
  'restaurante.dividir_cuenta',
] as const;

/** La llave de la auditoría de un comando que reparte respaldos: `{ [ordenId]: [puestos] }`. */
export const LLAVE_DEL_RESPALDO = 'respaldoDelDescuento';

/** Lo que un comando que junta o reparte descuentos anota en su auditoría para la cuenta resultante. */
export function respaldoParaLaAuditoria(
  ordenId: string | null,
  respaldo: readonly string[],
): { readonly respaldoDelDescuento?: Readonly<Record<string, readonly string[]>> } {
  if (ordenId === null || respaldo.length === 0) return {};
  return { [LLAVE_DEL_RESPALDO]: { [ordenId]: respaldo } };
}

function comoRespaldo(valor: unknown): readonly (string | null)[] | null {
  if (!Array.isArray(valor)) return null;
  return valor.map((p: unknown) => (typeof p === 'string' ? p : null));
}

/**
 * Los puestos que respaldan el descuento de CADA orden (una lista por orden): la de la fila de auditoría
 * MÁS RECIENTE entre «un comando que descuenta esa orden» y «un comando que le heredó respaldo». Un
 * descuento nuevo es la fila más reciente y reemplaza la lista. Sin fila: `[null]` (sin respaldo).
 */
export async function puestosQueRespaldan(
  tx: Transaccion,
  organizacionId: string,
  ordenIds: readonly string[],
): Promise<readonly (readonly (string | null)[])[]> {
  if (ordenIds.length === 0) return [];
  const filas = await tx
    .selectFrom('auditoria')
    .select(['accion', 'entidad_id', 'payload'])
    .where('organizacion_id', '=', organizacionId)
    .where((eb) =>
      eb.or([
        eb.and([
          eb('accion', 'in', [...COMANDOS_QUE_DESCUENTAN]),
          eb.or([
            eb('entidad_id', 'in', [...ordenIds]),
            sql<boolean>`payload ->> 'ordenId' in (${sql.join(ordenIds)})`,
          ]),
        ]),
        eb.and([
          eb('accion', 'in', [...COMANDOS_QUE_HEREDAN_EL_RESPALDO]),
          sql<boolean>`jsonb_exists_any(payload::jsonb -> ${sql.lit(LLAVE_DEL_RESPALDO)}, array[${sql.join(ordenIds)}]::text[])`,
        ]),
      ]),
    )
    .orderBy('id', 'desc')
    .execute();
  return ordenIds.map((id) => {
    for (const fila of filas) {
      const p = fila.payload as Record<string, unknown> | null;
      if ((COMANDOS_QUE_HEREDAN_EL_RESPALDO as readonly string[]).includes(fila.accion)) {
        const heredado = comoRespaldo(
          (p?.[LLAVE_DEL_RESPALDO] as Record<string, unknown> | undefined)?.[id],
        );
        // B-02 · Una herencia VACÍA no respalda nada: es «sin respaldo», no «ninguno que revisar».
        if (heredado !== null) return heredado.length === 0 ? [null] : heredado;
        continue;
      }
      if (fila.entidad_id !== id && p?.['ordenId'] !== id) continue;
      const rol = p?.['autorizadoRol'] ?? p?.['pidioRol'];
      return [typeof rol === 'string' ? rol : null];
    }
    return [null];
  });
}

/**
 * Los puestos que respaldan lo descontado en varias cuentas que se funden o se reparten: la UNIÓN de
 * sus respaldos, sin repetir. Si una cuenta no tiene respaldo, `null` va en la lista (el descuento no
 * se conserva). Se lee antes de mover las líneas.
 */
export async function respaldoDeLasCuentas(
  tx: Transaccion,
  organizacionId: string,
  ordenIds: readonly string[],
): Promise<readonly (string | null)[]> {
  const listas = await puestosQueRespaldan(tx, organizacionId, ordenIds);
  return [...new Set(listas.flat())];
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
  if (antes <= 0n) return { descuentoQuitado: null, respaldo: [] };
  const { organizacionId } = ctx.ambito;

  const lineas = await ctx.paso('leer_lineas_a_revaluar', () =>
    repoOrdenes.lineasDeOrden(ctx.tx, organizacionId, ordenId),
  );
  // Sin líneas no hay nada que descontar: el descuento se fue con ellas.
  if (lineas.length === 0) return { descuentoQuitado: null, respaldo: [] };
  const base = lineas.reduce((suma, l) => suma + l.subtotalCentavos, 0n);

  const { porque, respaldo } = await ctx.paso('valorar_el_descuento', () =>
    valorarElDescuento(ctx, antes, base, desde),
  );
  if (porque === null) {
    await repartirElDescuento(ctx, ordenId, antes);
    return { descuentoQuitado: null, respaldo };
  }
  await repartirElDescuento(ctx, ordenId, 0n);
  return {
    descuentoQuitado: { centavos: antes.toString(), porque, aviso: AVISO_DESCUENTO_QUITADO },
    respaldo: [],
  };
}

/** `porque` es `null` si el descuento se conserva (y `respaldo` los puestos que lo respaldan). */
async function valorarElDescuento(
  ctx: ContextoComando<Transaccion>,
  descuento: bigint,
  base: bigint,
  desde: readonly string[],
): Promise<{ readonly porque: PorqueSeQuito | null; readonly respaldo: readonly string[] }> {
  if (descuento >= base) return { porque: 'lleva_la_venta_entera', respaldo: [] };
  // El respaldo de la cuenta es una LISTA de puestos y el descuento cabe en el tope de TODOS.
  const puestos = (await puestosQueRespaldan(ctx.tx, ctx.ambito.organizacionId, desde)).flat();
  // B-02 · Falla cerrado: sin NINGÚN puesto que lo respalde, el descuento no se conserva.
  if (puestos.length === 0) return { porque: 'sin_quien_lo_respalde', respaldo: [] };
  const respaldo: string[] = [];
  for (const puesto of puestos) {
    if (puesto === null || !(ROLES as readonly string[]).includes(puesto)) {
      return { porque: 'sin_quien_lo_respalde', respaldo: [] };
    }
    if (!puedeAutorizar(descuento, base, await topeDe(ctx, puesto))) {
      return { porque: 'ya_no_cabe_en_el_tope', respaldo: [] };
    }
    if (!respaldo.includes(puesto)) respaldo.push(puesto);
  }
  return { porque: null, respaldo };
}

/**
 * Al dividir una cuenta: cada parte que se queda con descuento hereda el respaldo de la madre. Va a la
 * auditoría del comando como `{ [parteId]: [puestos] }`; sin respaldo válido en la madre, no se anota
 * nada y la parte no conserva el descuento al primer cambio (se quita, como cualquier descuento sin dueño).
 */
export async function respaldoDeLasPartes(
  tx: Transaccion,
  organizacionId: string,
  madreId: string,
  parteIds: readonly string[],
): Promise<Readonly<Record<string, readonly string[]>>> {
  const delaMadre = await respaldoDeLasCuentas(tx, organizacionId, [madreId]);
  const puestos = delaMadre.filter((p): p is string => p !== null);
  if (puestos.length === 0 || puestos.length !== delaMadre.length) return {};
  const conDescuento: string[] = [];
  for (const id of parteIds) {
    if ((await descuentoVigenteDe(tx, organizacionId, id)) > 0n) conDescuento.push(id);
  }
  return Object.fromEntries(conDescuento.map((id) => [id, puestos]));
}
