import 'server-only';

import { sql, type Kysely } from 'kysely';

import type { Esquema } from '../../esquema.ts';

/**
 * Lecturas para el ticket (F1.1-A-12).
 *
 * Se leen los totales CONGELADOS de la orden, no se recalculan: un ticket
 * reimpreso seis meses después con el precio de hoy no es el mismo documento
 * que se le dio al cliente.
 */

/** La orden completa para el ticket: cabecera, lineas y pagos. */
export interface OrdenParaTicket {
  readonly id: string;
  readonly serie: string;
  readonly folio: bigint | null;
  readonly estado: string;
  readonly subtotalCentavos: bigint;
  readonly descuentoCentavos: bigint;
  readonly impuestosCentavos: bigint;
  readonly totalCentavos: bigint;
  readonly createdAt: Date;
  readonly cerradaEn: Date | null;
  readonly organizacionNombre: string;
  readonly sucursalNombre: string;
  /** DP-16 · `llevar` imprime «PARA LLEVAR · N · nombre». */
  readonly canal: string;
  readonly numeroPedido: number | null;
  readonly nombrePedido: string | null;
}

export async function ordenParaTicket(
  db: Kysely<Esquema>,
  organizacionId: string,
  ordenId: string,
): Promise<OrdenParaTicket | null> {
  const fila = await db
    .selectFrom('ordenes')
    .innerJoin('organizaciones', 'organizaciones.id', 'ordenes.organizacion_id')
    .innerJoin('sucursales', 'sucursales.id', 'ordenes.sucursal_id')
    .select([
      'ordenes.id as id',
      'ordenes.serie as serie',
      'ordenes.folio as folio',
      'ordenes.estado as estado',
      'ordenes.subtotal_centavos as subtotalCentavos',
      'ordenes.descuento_centavos as descuentoCentavos',
      'ordenes.impuestos_centavos as impuestosCentavos',
      'ordenes.total_centavos as totalCentavos',
      'ordenes.created_at as createdAt',
      'ordenes.cerrada_en as cerradaEn',
      'organizaciones.nombre as organizacionNombre',
      'sucursales.nombre as sucursalNombre',
      'ordenes.canal as canal',
      'ordenes.numero_pedido as numeroPedido',
      'ordenes.nombre_pedido as nombrePedido',
    ])
    .where('ordenes.organizacion_id', '=', organizacionId)
    .where('ordenes.id', '=', ordenId)
    .executeTakeFirst();

  return fila ?? null;
}

export interface PagoDeTicket {
  readonly metodo: string;
  readonly montoCentavos: bigint;
  /** DP-13.5 (QA2-005): la propina que vino con este pago; sin ella el cambio no cuadraba. */
  readonly propinaCentavos: bigint;
  readonly recibidoCentavos: bigint | null;
  readonly cambioCentavos: bigint;
}

export async function pagosDeOrden(
  db: Kysely<Esquema>,
  organizacionId: string,
  ordenId: string,
): Promise<PagoDeTicket[]> {
  return db
    .selectFrom('pagos')
    .select([
      'metodo',
      'monto_centavos as montoCentavos',
      'propina_centavos as propinaCentavos',
      'recibido_centavos as recibidoCentavos',
      'cambio_centavos as cambioCentavos',
    ])
    .where('organizacion_id', '=', organizacionId)
    .where('orden_id', '=', ordenId)
    .where('estado', '=', 'confirmado')
    .orderBy('created_at')
    .execute();
}

/** Cómo se vendió una línea: lo que el ticket necesita para decir «500 g» y no «500». */
export interface MedidaDeLinea {
  readonly lineaId: string;
  readonly tipoVenta: string;
  readonly cantidadVariable: string | null;
  readonly unidadVariable: string | null;
  readonly cantidadPorciones: string | null;
  readonly nombrePorcion: string | null;
}

/** Lo congelado de la medida de cada línea cobrada de la orden. Sólo lectura. */
export async function medidasDeLasLineas(
  db: Kysely<Esquema>,
  organizacionId: string,
  ordenId: string,
): Promise<MedidaDeLinea[]> {
  return db
    .selectFrom('orden_lineas')
    .select([
      'id as lineaId',
      'tipo_venta as tipoVenta',
      'cantidad_variable as cantidadVariable',
      'unidad_variable as unidadVariable',
      'cantidad_porciones as cantidadPorciones',
      'nombre_porcion as nombrePorcion',
    ])
    .where('organizacion_id', '=', organizacionId)
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
}

/**
 * El nombre de quien COBRÓ la orden (`empleado_cobra_id`), del mismo negocio. `null` si no hay
 * cobro. La vista no expone el PIN; el filtro por organización va en la orden y en el empleo.
 */
export async function cajeroDeLaOrden(
  db: Kysely<Esquema>,
  organizacionId: string,
  ordenId: string,
): Promise<string | null> {
  const { rows } = await sql<{ nombre: string }>`
    select ev.nombre
      from ordenes o
      join empleados_visibles ev
        on ev.id = o.empleado_cobra_id and ev.organizacion_id = o.organizacion_id
     where o.organizacion_id = ${organizacionId} and o.id = ${ordenId}
  `.execute(db);
  return rows[0]?.nombre ?? null;
}
