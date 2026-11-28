import 'server-only';

import { ErrorDominio, PAQUETES_MOSTRADOR } from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { repoOrdenes, repoVentaCatalogo } from '@morphiqpos/data';

import { exigirNoAgotados } from '../catalogo/agotado.ts';
import { definirComando, type ContextoComando } from '../definicion.ts';
import {
  entradaAgregarLinea,
  entradaCambiarCantidad,
  entradaCrearOrden,
  entradaQuitarLinea,
  entradaVaciarOrden,
} from './esquemas.ts';
import {
  guardarLosModificadores,
  instantaneaDeLasOpciones,
  prepararLasOpciones,
  textoDeLasOpciones,
  type EleccionPedida,
} from '../restaurante/opciones-de-la-linea.ts';
import { precioConLasOpciones } from '../restaurante/precio-de-las-opciones.ts';
import { valorarPresentacion } from './presentacion.ts';
import {
  bloquearLasOrdenes,
  descuentoVigenteDe,
  revaluarElDescuento,
  type DescuentoQuitado,
} from './revaluar-descuento.ts';
import { valorarLinea } from './valorar.ts';

/**
 * El carrito ES la orden en borrador (F1.1-A-06).
 *
 * Corrige P1-10. En la fuente el carrito vivía en el navegador y se convertía
 * en venta al cobrar: un fallo a media venta obligaba a rehacerla de memoria, y
 * el reintento duplicaba. Aquí cada línea se persiste al agregarse, así que
 * cerrar la pestaña y volver recupera exactamente lo que había.
 *
 * El índice parcial `ordenes_borrador_por_terminal` garantiza **un solo
 * borrador por terminal**: si hubiera dos, el cajero vería uno y cobraría el
 * otro.
 */

const ROLES_DE_VENTA = ['cajero', 'mesero', 'gerente', 'administrador', 'dueno'] as const;
/** Abre el carrito de esta terminal, o devuelve el que ya estaba abierto. */
export const crearOrden = definirComando<
  Transaccion,
  typeof entradaCrearOrden,
  { ordenId: string }
>({
  nombre: 'venta.crear_orden',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_VENTA],
  paquetes: PAQUETES_MOSTRADOR,
  entrada: entradaCrearOrden,
  async ejecutar(ctx) {
    const { organizacionId, sucursalId, terminalId, empleoId } = ctx.ambito;
    if (sucursalId === null || terminalId === null) {
      throw new ErrorDominio(
        'VENTA_SIN_TERMINAL',
        'Para vender hace falta una terminal dada de alta en una sucursal.',
      );
    }

    // Idempotencia natural: si ya hay borrador, se devuelve ese. Sin esto,
    // recargar la pantalla chocaría contra el índice parcial único.
    const existente = await ctx.paso('buscar_borrador', () =>
      repoOrdenes.borradorDeTerminal(ctx.tx, organizacionId, terminalId),
    );
    if (existente !== null) {
      ctx.auditar({ entidadId: existente.id, payload: { reutilizada: true } });
      return { ordenId: existente.id };
    }

    const ordenId = await ctx.paso('crear_borrador', () =>
      repoOrdenes.crearBorrador(ctx.tx, {
        organizacionId,
        sucursalId,
        terminalId,
        empleadoAtiendeId: empleoId,
        sesionCajaId: null,
      }),
    );

    ctx.auditar({ entidadId: ordenId, payload: { reutilizada: false } });
    return { ordenId };
  },
});

export const agregarLinea = definirComando<
  Transaccion,
  typeof entradaAgregarLinea,
  { lineaId: string; subtotalCentavos: string; descuentoQuitado?: DescuentoQuitado }
>({
  nombre: 'venta.agregar_linea',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_VENTA],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { ordenId: 'ordenes' },
  entrada: entradaAgregarLinea,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;

    const orden = await exigirBorrador(ctx.tx, organizacionId, entrada.ordenId);
    const puesta = await ejecutarAgregarLinea(ctx, orden.id, entrada);

    ctx.auditar({
      entidadId: orden.id,
      payload: {
        lineaId: puesta.lineaId,
        productoId: entrada.productoId,
        cantidad: puesta.cantidad,
        // A-04 · Lo que se quitó también queda en el rastro, como en los demás comandos.
        ...(puesta.descuentoQuitado === undefined
          ? {}
          : { descuentoQuitado: puesta.descuentoQuitado }),
      },
    });

    return {
      lineaId: puesta.lineaId,
      subtotalCentavos: puesta.subtotalCentavos,
      ...(puesta.descuentoQuitado === undefined
        ? {}
        : { descuentoQuitado: puesta.descuentoQuitado }),
    };
  },
});

/**
 * Poner UNA línea en una orden que ya se sabe borrador de este negocio. SIN auditar.
 *
 * Compartido por `venta.agregar_linea` —que recibe la orden— y por
 * `ferreteria.agregar_partida`, que la resuelve de la terminal porque la ficha de
 * la pieza no tiene ninguna en la mano: el mostradorista llega a ella desde la
 * búsqueda, con el cliente enfrente, y no por el carrito.
 *
 * Sin `ctx.auditar` a propósito: el rastro de un comando guarda sólo la PRIMERA
 * auditoría, y un cuerpo compartido que auditara le robaría el renglón al de fuera.
 *
 * La orden llega YA comprobada como borrador de la organización: comprobarla aquí
 * obligaría a releerla en el camino que acaba de crearla.
 */
export async function ejecutarAgregarLinea(
  ctx: ContextoComando<Transaccion>,
  ordenId: string,
  entrada: EntradaDeLinea,
): Promise<LineaPuesta> {
  // H-018 · Si la orden ya traía un descuento, la cuenta cambió: se vuelve a valorar (y a repartir).
  const antes = await descuentoVigenteDe(ctx.tx, ctx.ambito.organizacionId, ordenId);
  const puesta = await insertarLaLinea(ctx, ordenId, entrada);
  const { descuentoQuitado } = await revaluarElDescuento(ctx, ordenId, antes);
  return descuentoQuitado === null ? puesta : { ...puesta, descuentoQuitado };
}

/** Lo que se le pide a `ejecutarAgregarLinea`. */
interface EntradaDeLinea {
  readonly productoId: string;
  readonly cantidad: string;
  // Con `| undefined` explícito: `exactOptionalPropertyTypes` distingue «sin la
  // propiedad» de «la propiedad en undefined», y quien llama tiene la segunda.
  readonly unidad?: string | undefined;
  readonly presentacionId?: string | undefined;
  /** DP-14.6-3 · La elección de opciones del platillo (estructurada). */
  readonly opciones?: readonly EleccionPedida[] | undefined;
}

interface LineaPuesta {
  readonly lineaId: string;
  readonly subtotalCentavos: string;
  readonly cantidad: string;
  readonly descuentoQuitado?: DescuentoQuitado;
}

async function insertarLaLinea(
  ctx: ContextoComando<Transaccion>,
  ordenId: string,
  entrada: EntradaDeLinea,
): Promise<{ lineaId: string; subtotalCentavos: string; cantidad: string }> {
  const { organizacionId } = ctx.ambito;

  const producto = await ctx.paso('cargar_producto', () =>
    repoVentaCatalogo.productoParaVender(ctx.tx, organizacionId, entrada.productoId),
  );
  // Un producto de otra organización responde igual que uno inexistente:
  // distinguirlos permitiría sondear el catálogo ajeno con ids (TEN-01).
  if (producto === null) {
    throw new ErrorDominio('PRODUCTO_NO_ENCONTRADO', 'Ese producto no está disponible.');
  }
  // DP-15 · El agotado del día tampoco se vende en el mostrador.
  const marca = await ctx.paso('agotado_del_dia', () =>
    ctx.tx
      .selectFrom('productos')
      .select('agotado_hasta')
      .where('organizacion_id', '=', organizacionId)
      .where('id', '=', producto.id)
      .executeTakeFirst(),
  );
  exigirNoAgotados(
    [{ nombre: producto.nombre, agotadoHasta: marca?.agotado_hasta ?? null }],
    ctx.ahora,
  );

  if (entrada.presentacionId !== undefined) {
    return agregarPresentacion(ctx, ordenId, producto, entrada.presentacionId, entrada.cantidad);
  }

  const sinOpciones = valorarLinea(producto, entrada.cantidad, entrada.unidad);
  // DP-14.6-3 · Un platillo con un grupo obligatorio sin su elección no entra a la cuenta.
  const [elegidas = []] = await ctx.paso('opciones', () =>
    prepararLasOpciones(ctx.tx, organizacionId, [
      {
        productoId: producto.id,
        productoNombre: producto.nombre,
        notas: '',
        opciones: entrada.opciones ?? [],
      },
    ]),
  );
  // DP-16 · Y lo que cuestan las opciones, del catálogo, como en el mesero.
  const valorada = {
    ...sinOpciones,
    precio: precioConLasOpciones(
      producto.tipoVenta,
      sinOpciones.cantidad,
      sinOpciones.precio,
      elegidas,
    ),
  };
  const visual = await repoOrdenes.siguienteOrdenVisual(ctx.tx, organizacionId, ordenId);

  const lineaId = await ctx.paso('insertar_linea', () =>
    repoOrdenes.agregarLinea(ctx.tx, {
      organizacionId,
      ordenId,
      productoId: producto.id,
      productoNombre: producto.nombre,
      sku: producto.sku,
      codigoBarras: producto.codigoBarras,
      cantidad: valorada.cantidad,
      unidad: valorada.unidad,
      precioUnitarioCentavos: valorada.precio.precioUnitarioCentavos,
      costoUnitarioCentavos: producto.costoUnitarioCentavos,
      subtotalCentavos: valorada.precio.subtotalCentavos,
      totalCentavos: valorada.precio.subtotalCentavos,
      esMayoreo: valorada.precio.esMayoreo,
      tipoVenta: producto.tipoVenta,
      ordenVisual: visual,
    }),
  );

  if (elegidas.length > 0) {
    await ctx.paso('guardar_opciones', async () => {
      await guardarLosModificadores(ctx.tx, [{ lineaId, elegidas }]);
      // Además de la forma consultable, el texto en `notas`: lo que ya leen la cuenta, el ticket y
      // la reimpresión sin saber de opciones.
      await ctx.tx
        .updateTable('orden_lineas')
        .set({ opciones: instantaneaDeLasOpciones(elegidas), notas: textoDeLasOpciones(elegidas) })
        .where('organizacion_id', '=', organizacionId)
        .where('id', '=', lineaId)
        .execute();
    });
  }

  return {
    lineaId,
    subtotalCentavos: valorada.precio.subtotalCentavos.toString(),
    cantidad: valorada.cantidad,
  };
}

/**
 * F-147 · LA CAJA SE VENDE COMO CAJA.
 *
 * La línea dice «1 caja (24 pz)», lleva el precio de la caja —casi nunca 24 veces el de la
 * pieza, y por eso se compra la caja— y descuenta 24 del inventario. El precio lo pone el
 * servidor desde la presentación; si la presentación no declara el suyo, se deriva del
 * factor, como en su comando de alta. El costo es el de la pieza por el factor: sin eso,
 * la utilidad de la caja saldría veinticuatro veces inflada.
 */
async function agregarPresentacion(
  ctx: ContextoComando<Transaccion>,
  ordenId: string,
  producto: repoVentaCatalogo.ProductoParaVender,
  presentacionId: string,
  cantidad: string,
): Promise<{ lineaId: string; subtotalCentavos: string; cantidad: string }> {
  const { organizacionId } = ctx.ambito;
  const presentacion = await ctx.paso('cargar_presentacion', () =>
    ctx.tx
      .selectFrom('producto_presentaciones')
      .select(['id', 'nombre', 'factor', 'precio_venta_centavos', 'codigo_barras'])
      .where('organizacion_id', '=', organizacionId)
      .where('id', '=', presentacionId)
      .where('producto_id', '=', producto.id)
      .where('activa', '=', true)
      .executeTakeFirst(),
  );
  if (presentacion === undefined) {
    throw new ErrorDominio('PRODUCTO_NO_ENCONTRADO', 'Esa presentación no está disponible.');
  }

  const valorada = valorarPresentacion(
    producto,
    {
      nombre: presentacion.nombre,
      factor: presentacion.factor,
      precioVentaCentavos: presentacion.precio_venta_centavos,
    },
    cantidad,
  );
  const visual = await repoOrdenes.siguienteOrdenVisual(ctx.tx, organizacionId, ordenId);

  const lineaId = await ctx.paso('insertar_linea', () =>
    repoOrdenes.agregarLinea(ctx.tx, {
      organizacionId,
      ordenId,
      productoId: producto.id,
      productoNombre: valorada.nombre,
      sku: producto.sku,
      codigoBarras: presentacion.codigo_barras ?? producto.codigoBarras,
      cantidad,
      unidad: valorada.unidad,
      precioUnitarioCentavos: valorada.precioUnitarioCentavos,
      costoUnitarioCentavos: valorada.costoUnitarioCentavos,
      subtotalCentavos: valorada.subtotalCentavos,
      totalCentavos: valorada.subtotalCentavos,
      esMayoreo: false,
      tipoVenta: producto.tipoVenta,
      ordenVisual: visual,
      cantidadBaseConsumo: valorada.cantidadBaseConsumo,
    }),
  );

  return { lineaId, subtotalCentavos: valorada.subtotalCentavos.toString(), cantidad };
}

/**
 * Vaciar un borrador.
 *
 * ── El defecto que esto arregla (C.10 de la 2.4) ─────────────────────────────
 * Cada terminal tiene UN borrador y `venta.crear_orden` lo reutiliza. El cobro de
 * mostrador lo crea, le mete las líneas y cobra; si el cobro fallaba —el total cambió,
 * el crédito del fiado dijo que no— las líneas se quedaban en el borrador, y el
 * siguiente intento las volvía a meter ENCIMA: el total ya nunca cuadraba con el de la
 * pantalla y la terminal no podía volver a cobrar. En el mostrador la venta vive en la
 * pantalla hasta que se cobra: lo que quedó en el borrador es resto de un intento.
 */
export const vaciarOrden = definirComando<
  Transaccion,
  typeof entradaVaciarOrden,
  { quitadas: number }
>({
  nombre: 'venta.vaciar_orden',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_VENTA],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { ordenId: 'ordenes' },
  entrada: entradaVaciarOrden,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    await exigirBorrador(ctx.tx, organizacionId, entrada.ordenId);

    const resultado = await ctx.paso('vaciar', () =>
      ctx.tx
        .deleteFrom('orden_lineas')
        .where('organizacion_id', '=', organizacionId)
        .where('orden_id', '=', entrada.ordenId)
        .executeTakeFirst(),
    );
    const quitadas = Number(resultado.numDeletedRows);

    ctx.auditar({ entidadId: entrada.ordenId, payload: { quitadas } });
    return { quitadas };
  },
});

export const quitarLinea = definirComando<
  Transaccion,
  typeof entradaQuitarLinea,
  { quitada: true; descuentoQuitado?: DescuentoQuitado }
>({
  nombre: 'venta.quitar_linea',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_VENTA],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { ordenId: 'ordenes', lineaId: 'orden_lineas' },
  entrada: entradaQuitarLinea,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    await exigirBorrador(ctx.tx, organizacionId, entrada.ordenId);
    // H-018 · Lo que valía el descuento ANTES de quitar: si la cuenta se achica, se vuelve a valorar.
    const antes = await descuentoVigenteDe(ctx.tx, organizacionId, entrada.ordenId);

    const borradas = await ctx.paso('quitar_linea', () =>
      repoOrdenes.quitarLinea(ctx.tx, organizacionId, entrada.ordenId, entrada.lineaId),
    );
    // Cero filas = la línea no era de esta orden ni de esta organización.
    if (borradas === 0) {
      throw new ErrorDominio('LINEA_NO_ENCONTRADA', 'Esa línea ya no está en la venta.');
    }

    const { descuentoQuitado } = await revaluarElDescuento(ctx, entrada.ordenId, antes);

    ctx.auditar({
      entidadId: entrada.ordenId,
      payload: {
        lineaId: entrada.lineaId,
        ...(descuentoQuitado === null ? {} : { descuentoQuitado }),
      },
    });
    return { quitada: true as const, ...(descuentoQuitado === null ? {} : { descuentoQuitado }) };
  },
});

export const cambiarCantidad = definirComando<
  Transaccion,
  typeof entradaCambiarCantidad,
  { subtotalCentavos: string; descuentoQuitado?: DescuentoQuitado }
>({
  nombre: 'venta.cambiar_cantidad',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_VENTA],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { ordenId: 'ordenes', lineaId: 'orden_lineas' },
  entrada: entradaCambiarCantidad,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    await exigirBorrador(ctx.tx, organizacionId, entrada.ordenId);
    // H-018 · Lo que valía el descuento ANTES del cambio: si la cuenta se achica, se vuelve a valorar.
    const antes = await descuentoVigenteDe(ctx.tx, organizacionId, entrada.ordenId);

    const lineas = await repoOrdenes.lineasDeOrden(ctx.tx, organizacionId, entrada.ordenId);
    const linea = lineas.find((l) => l.id === entrada.lineaId);
    const productoId = linea?.productoId ?? null;
    if (linea === undefined || productoId === null) {
      throw new ErrorDominio('LINEA_NO_ENCONTRADA', 'Esa línea ya no está en la venta.');
    }
    // Una presentación (F-147) no se revalúa desde el catálogo: saldría al precio de la
    // pieza. Se quita y se vuelve a agregar con su cantidad.
    if (linea.cantidadBaseConsumo !== null) {
      throw new ErrorDominio(
        'ORDEN_NO_EDITABLE',
        'Esa línea es una presentación: quítala y vuelve a agregarla con la cantidad nueva.',
      );
    }

    // Se revalúa desde el catálogo, no se reescala el subtotal guardado: el
    // mayoreo cambia el precio unitario al cruzar su mínimo, y multiplicar el
    // subtotal viejo por la razón de cantidades se saltaría ese salto.
    const producto = await ctx.paso('cargar_producto', () =>
      repoVentaCatalogo.productoParaVender(ctx.tx, organizacionId, productoId),
    );
    if (producto === null) {
      throw new ErrorDominio('PRODUCTO_NO_ENCONTRADO', 'Ese producto ya no está disponible.');
    }

    // DP-16 · Con lo que cuestan las opciones que ya trae la línea (firmado, de su instantánea).
    const opciones = await ctx.paso('cargar_opciones', () =>
      ctx.tx
        .selectFrom('orden_linea_modificadores')
        .select('delta_precio_centavos as deltaCentavos')
        .where('orden_linea_id', '=', entrada.lineaId)
        .execute(),
    );
    const sinOpciones = valorarLinea(producto, entrada.cantidad, linea.unidad);
    const valorada = {
      ...sinOpciones,
      precio: precioConLasOpciones(
        producto.tipoVenta,
        sinOpciones.cantidad,
        sinOpciones.precio,
        opciones,
      ),
    };

    await ctx.paso('actualizar_linea', () =>
      repoOrdenes.actualizarImportesDeLinea(ctx.tx, organizacionId, entrada.lineaId, {
        cantidad: valorada.cantidad,
        subtotalCentavos: valorada.precio.subtotalCentavos,
        totalCentavos: valorada.precio.subtotalCentavos,
        precioUnitarioCentavos: valorada.precio.precioUnitarioCentavos,
        esMayoreo: valorada.precio.esMayoreo,
      }),
    );

    const { descuentoQuitado } = await revaluarElDescuento(ctx, entrada.ordenId, antes);

    ctx.auditar({
      entidadId: entrada.ordenId,
      payload: {
        lineaId: entrada.lineaId,
        cantidad: valorada.cantidad,
        ...(descuentoQuitado === null ? {} : { descuentoQuitado }),
      },
    });

    return {
      subtotalCentavos: valorada.precio.subtotalCentavos.toString(),
      ...(descuentoQuitado === null ? {} : { descuentoQuitado }),
    };
  },
});

/** Carga la orden y exige que siga siendo un borrador. */
export async function exigirBorrador(
  tx: Transaccion,
  organizacionId: string,
  ordenId: string,
): Promise<repoOrdenes.OrdenBorrador> {
  // A-01 · El candado de la orden ANTES de leerla: el estado que se comprueba es el que dejó el
  // comando que iba delante (si un cobro simultáneo la dejó cobrada, éste ya no la edita).
  await bloquearLasOrdenes(tx, organizacionId, [ordenId]);
  const orden = await repoOrdenes.ordenPorId(tx, organizacionId, ordenId);
  if (orden === null) {
    throw new ErrorDominio('ORDEN_NO_ENCONTRADA', 'Esa venta ya no existe.');
  }
  // R14: los estados cambian por transición declarada. Tocar las líneas de una
  // orden ya cobrada alteraría un ticket impreso y un arqueo cerrado.
  //
  // 'borrador' a secas es lo correcto AQUÍ y no un descuido: estos comandos son
  // el carril de MOSTRADOR, donde el carrito ES la orden y no sale de 'borrador'
  // hasta que se cobra. Una cuenta de mesa que ya pasó por cocina no se edita
  // por aquí —añadir un plato es `restaurante.enviar_pedido`, que sí admite
  // 'confirmada', y quitarlo dejaría huérfano su `comanda_items`—; lo que se
  // hace con ella es cobrarla o cancelarla entera con `restaurante.cancelar_orden`.
  if (orden.estado !== 'borrador') {
    throw new ErrorDominio(
      'ORDEN_NO_EDITABLE',
      'Esa venta ya se cobró o se canceló; no se puede modificar.',
      { estado: orden.estado },
    );
  }
  return orden;
}
