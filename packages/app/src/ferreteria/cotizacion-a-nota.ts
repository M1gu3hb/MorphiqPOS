import 'server-only';

import { ErrorDominio, PAQUETES_MOSTRADOR } from '@morphiqpos/contracts';
import { repoOrdenes, repoVentaCatalogo, type Transaccion } from '@morphiqpos/data';
import { sigueVigente } from '@morphiqpos/domain/venta';
import { z } from 'zod';

import { definirComando } from '../definicion.ts';
import { cotizar } from '../venta/cotizar.ts';
import { descontarLaOrden } from '../venta/descuento-de-mostrador.ts';
import { valorarLinea } from '../venta/valorar.ts';
import { cargar as cargarCotizacion, ganarCotizacion } from './cotizacion.ts';
import { abrirNotaDeMostrador, type ResultadoNotaMostrador } from './nota-de-mostrador.ts';

/**
 * F-604 · LA COTIZACIÓN GANADA SE CONVIERTE EN VENTA: una nota en la caja con los precios
 * que se cotizaron (bloque D de la 2.4).
 *
 * La pantalla de cotización tenía «Convertir en venta o pedido» sin nada detrás, y
 * `cotizacion.convertir` pide una orden que ya exista: ningún camino llevaba lo cotizado a
 * la caja. Aquí se hace en UNA transacción, con las dos piezas que ya existían:
 *
 * 1 · `abrirNotaDeMostrador` —la misma con que el mostrador y el corte de material abren
 *     la suya—: orden cobrable, folio `N-…` y fila de nota, a nombre del cliente y la obra
 *     de la cotización;
 * 2 · las partidas al PRECIO COTIZADO, que es «lo que se honra mientras la cotización
 *     viva» (`cotizacion_lineas.precio_unitario_centavos`): el catálogo pudo subir desde
 *     entonces, y cobrar el de hoy sería cobrar otro número que el que el cliente aprobó;
 * 3 · `ganarCotizacion`: vigente, mandada y ganada con su orden, como siempre.
 *
 * La nota no cobra nada: la cobra la caja, como cualquier otra.
 *
 * ── H-017 · Una cotización es una propuesta; la nota es DINERO ───────────────
 * La cotización puede llevar el descuento que se negoció —el global (`descuento_centavos`) o un
 * precio por debajo del catálogo—, pero al volverse nota ese descuento pasa por la MISMA regla que
 * cualquier otro (`descontarLaOrden`, la del carrito y la nota del mostrador): bajo el tope de quien
 * la convierte, libre; por encima, la firma de un supervisor por ESE monto, de un solo uso; y con la
 * política «siempre», toda. Antes la cajera cotizaba al 80 % y la nota nacía descontada sin PIN.
 *
 * Las partidas entran a su importe de CATÁLOGO cuando lo cotizado es menor (la diferencia es parte
 * del descuento que se valora) y al cotizado cuando es mayor (lo que el cliente aprobó se honra). El
 * total de la nota es el cotizado, al centavo.
 */

const MOSTRADOR = ['cajero', 'gerente', 'administrador', 'dueno'] as const;

export const entradaConvertirEnNota = z.object({
  cotizacionId: z.uuid(),
  /** H-017 · La firma del supervisor, cuando el descuento pasa del tope de quien convierte. */
  autorizacion: z.string().min(20).max(2_000).optional(),
});

export const convertirCotizacionEnNota = definirComando<
  Transaccion,
  typeof entradaConvertirEnNota,
  ResultadoNotaMostrador
>({
  nombre: 'cotizacion.convertir_en_nota',
  entidad: 'cotizacion',
  escribe: true,
  roles: [...MOSTRADOR],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { cotizacionId: 'cotizaciones' },
  entrada: entradaConvertirEnNota,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const cotizacion = await cargarCotizacion(ctx, entrada.cotizacionId);
    // Antes de abrir nada: una nota que nace de una cotización que no se puede ganar se
    // quedaría en la caja como una venta que nadie aprobó.
    if (!['enviada', 'aprobada'].includes(cotizacion.estado)) {
      throw new ErrorDominio(
        'CONFIGURACION_CONFLICTO',
        'Sólo se convierte lo que se mandó: esa cotización está cerrada o es un borrador.',
        { estado: cotizacion.estado },
      );
    }
    if (!sigueVigente(cotizacion.vence_el, ctx.ahora)) {
      throw new ErrorDominio(
        'CONFIGURACION_CONFLICTO',
        'Esa cotización venció: convertirla es cerrar en pérdida la venta que se celebró.',
      );
    }

    const lineas = await ctx.paso('leer_partidas', () =>
      ctx.tx
        .selectFrom('cotizacion_lineas')
        .select([
          'producto_id',
          'descripcion',
          'cantidad',
          'unidad',
          'precio_unitario_centavos',
          'total_centavos',
          'orden_visual',
        ])
        .where('organizacion_id', '=', organizacionId)
        .where('cotizacion_id', '=', entrada.cotizacionId)
        .orderBy('orden_visual')
        .execute(),
    );
    if (lineas.length === 0) {
      throw new ErrorDominio('ORDEN_VACIA', 'Esa cotización no tiene partidas que vender.');
    }

    const { ordenId, notaId, folio } = await abrirNotaDeMostrador(ctx, {
      clienteId: cotizacion.cliente_id,
      obraId: cotizacion.obra_id,
      nombreLibre: cotizacion.nombre_libre ?? undefined,
      telefono: cotizacion.telefono_libre ?? undefined,
    });

    // El descuento global de la cotización, si lo llevó.
    const global = await ctx.paso('leer_descuento', () =>
      ctx.tx
        .selectFrom('cotizaciones')
        .select(['descuento_centavos'])
        .where('organizacion_id', '=', organizacionId)
        .where('id', '=', entrada.cotizacionId)
        .executeTakeFirst(),
    );

    // Lo que se vuelve dinero: cada partida a su importe de catálogo si lo cotizado es menor (esa
    // diferencia es descuento) o al cotizado si es mayor. Todo el descuento se valora junto, abajo.
    let rebaja = 0n;
    for (const [indice, linea] of lineas.entries()) {
      const productoId = linea.producto_id;
      const producto =
        productoId === null
          ? null
          : await ctx.paso(`cargar_material_${String(indice)}`, () =>
              repoVentaCatalogo.productoParaVender(ctx.tx, organizacionId, productoId),
            );
      // Una partida escrita a mano —«flete», «mano de obra»— se cotiza y no se vende por
      // aquí: la caja cobra material del catálogo, que es lo que sale del almacén.
      if (producto === null) {
        throw new ErrorDominio(
          'PRODUCTO_NO_ENCONTRADO',
          `La partida «${linea.descripcion}» no es un material del catálogo: dala de alta o quítala de la cotización antes de convertirla.`,
        );
      }
      const delCatalogo = valorarLinea(producto, linea.cantidad, linea.unidad).precio;
      const bajoElCatalogo = delCatalogo.subtotalCentavos > linea.total_centavos;
      const importe = bajoElCatalogo ? delCatalogo.subtotalCentavos : linea.total_centavos;
      if (bajoElCatalogo) rebaja += delCatalogo.subtotalCentavos - linea.total_centavos;
      await ctx.paso(`insertar_partida_${String(indice)}`, () =>
        repoOrdenes.agregarLinea(ctx.tx, {
          organizacionId,
          ordenId,
          productoId: producto.id,
          productoNombre: producto.nombre,
          sku: producto.sku,
          codigoBarras: producto.codigoBarras,
          cantidad: linea.cantidad,
          unidad: linea.unidad,
          precioUnitarioCentavos: bajoElCatalogo
            ? delCatalogo.precioUnitarioCentavos
            : linea.precio_unitario_centavos,
          costoUnitarioCentavos: producto.costoUnitarioCentavos,
          subtotalCentavos: importe,
          totalCentavos: importe,
          esMayoreo: false,
          tipoVenta: producto.tipoVenta,
          ordenVisual: indice + 1,
        }),
      );
    }

    // H-017 · EL DESCUENTO, con la regla de todos: el tope de quien convierte, la política del
    // negocio y la firma por ESE monto (`descontarLaOrden`). Si pasa, la nota nace descontada.
    const descuentoTotal = (global?.descuento_centavos ?? 0n) + rebaja;
    // `descontarLaOrden` recibe el monto como `number`: arriba de 2^53 perdería centavos sin avisar.
    if (descuentoTotal > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new ErrorDominio(
        'CONFIGURACION_INVALIDA',
        'El descuento de esa cotización es demasiado grande para convertirla en nota: revísala.',
      );
    }
    const descuento =
      descuentoTotal === 0n
        ? null
        : await descontarLaOrden(ctx, ordenId, {
            descuentoCentavos: Number(descuentoTotal),
            motivo: `Descuento de la cotización ${cotizacion.folio}`,
            autorizacion: entrada.autorizacion,
          });

    // El total con la cuenta del cobro, escrito en la orden: la caja lo lee de ahí.
    const { totales } = await ctx.paso('cotizar', () => cotizar(ctx.tx, organizacionId, ordenId));
    await ctx.paso('anotar_totales', () =>
      repoOrdenes.anotarTotales(ctx.tx, organizacionId, ordenId, totales),
    );

    await ganarCotizacion(ctx, entrada.cotizacionId, ordenId);

    ctx.auditar({
      entidadId: entrada.cotizacionId,
      payload: {
        ordenId,
        notaId,
        folio,
        cotizacion: cotizacion.folio,
        totalCentavos: totales.totalCentavos.toString(),
        ...(descuento === null
          ? {}
          : {
              descuentoCentavos: descuento.descuentoCentavos.toString(),
              // Lo que leen el corte y el cobro de un descuento, y el NONCE gastado:
              // `gastarLaAutorizacion` lo busca aquí para que la firma no sirva dos veces.
              motivo: `Descuento de la cotización ${cotizacion.folio}`,
              autorizadoPor: descuento.autorizadoPor,
              autorizadoRol: descuento.autorizadoRol,
              autorizacion: descuento.autorizacion,
              pidioRol: descuento.pidioRol,
            }),
      },
    });
    return {
      ordenId,
      notaId,
      folio,
      partidas: lineas.length,
      totalCentavos: totales.totalCentavos.toString(),
    };
  },
});
