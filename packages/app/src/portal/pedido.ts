import 'server-only';

import { ErrorDominio, PAQUETES_PORTAL } from '@morphiqpos/contracts';
import type { repoVentaCatalogo } from '@morphiqpos/data';

import { cotizar } from '../venta/cotizar.ts';
import {
  guardarLosModificadores,
  instantaneaDeLasOpciones,
  prepararLasOpciones,
} from '../restaurante/opciones-de-la-linea.ts';
import {
  precioConLasOpciones,
  type OpcionConPrecio,
} from '../restaurante/precio-de-las-opciones.ts';
import { definirComandoPublico, type ContextoPortal } from './definicion-publica.ts';
import { enviarACocina, type ItemParaCocina } from './estaciones.ts';
import { moverMesaDelPortal } from './escrituras.ts';
import { entradaEnviarPedido } from './esquemas.ts';
import { exigirPedidosDesdeElTelefono } from './mesa.ts';
import { exigirNoAgotados } from '../catalogo/agotado.ts';
import { cargarProductosDelMenu, valorarParaPedido, type ProductoDelMenu } from './productos.ts';

/**
 * `portal.enviar_pedido` — lo que corrige D-17 de verdad (E7-3).
 *
 * ── EL PRECIO LO PONE EL SERVIDOR ─────────────────────────────────────────
 * `enviarPedidoQR` (qrPedidoFlow.js:271-300) toma `item.precio_venta` del
 * carrito del navegador y lo escribe en `DetalleVenta`, con su costo, su
 * utilidad y su margen calculados ahí mismo. Quien sepa abrir las herramientas
 * del navegador se pone la comida a un peso.
 *
 * Aquí el comensal manda `productoId` y `cantidad`. Nada más: el esquema es
 * estricto y una propiedad `precio` **rechaza la petición entera**. El importe
 * sale de `valorarLinea`, que es EXACTAMENTE la misma función que usa la venta
 * de mostrador. Si un día cambia la regla de precio, cambia en los dos sitios a
 * la vez porque es un solo sitio.
 *
 * ── Lo que este comando NO hace ───────────────────────────────────────────
 * No descuenta inventario. La regla 5 de `F1-01` §3 es explícita —el stock se
 * descuenta SÓLO al cobrar— y está declarada en el propio `qrPedidoFlow.js`.
 * Enviar a cocina no mueve almacén.
 */

export interface ResultadoPedido {
  readonly ventaId: string;
  readonly lineas: number;
  readonly comandas: number;
  /** Calculado en el servidor sobre las líneas ya persistidas. */
  readonly totalCentavos: string;
}

/** Con la cuenta pedida o cerrada ya no se agregan productos. */
const ESTADOS_SIN_AGREGAR: readonly string[] = ['cuenta_solicitada', 'pagada', 'cancelada'];

const ESTADOS_ACTIVOS = [
  'borrador',
  'confirmada',
  'en_preparacion',
  'lista',
  'cuenta_solicitada',
] as const;

export const enviarPedidoDesdeQR = definirComandoPublico<
  typeof entradaEnviarPedido,
  ResultadoPedido
>({
  nombre: 'portal.enviar_pedido',
  entidad: 'orden',
  accion: 'enviar_pedido',
  paquetes: PAQUETES_PORTAL,
  entrada: entradaEnviarPedido,
  async ejecutar(ctx, entrada) {
    exigirPedidosDesdeElTelefono(ctx);
    // DP-12.2: el pedido directo (sin carrito) también respeta quién manda a cocina.
    if (ctx.banderas.quienEnvia !== 'comensales') {
      throw new ErrorDominio(
        'QR_SOLO_EL_MESERO_ENVIA',
        'Tu mesero confirma el pedido y lo manda a cocina: llámalo para confirmar.',
      );
    }

    const orden = await ctx.paso('cargar_venta', () => ordenAbiertaDeLaMesa(ctx));
    const resultado = await pedirEnLaMesa(ctx, orden, entrada.items, entrada.notaGeneral);

    ctx.auditar({
      entidadId: orden.id,
      payload: {
        lineas: resultado.lineas,
        comandas: resultado.comandas,
        totalCentavos: resultado.totalCentavos,
      },
    });
    return resultado;
  },
});

/** Lo que pide el comensal de un producto: nunca su precio. */
export interface ItemPedido {
  readonly productoId: string;
  readonly cantidad: string;
  readonly notas: string;
}

/**
 * Pide en la mesa: las líneas con el precio del CATÁLOGO, los totales de la cuenta entera, una
 * comanda por estación y la mesa en «pedido enviado». La usan el pedido de siempre y el envío
 * del carrito compartido (DP-9.5). `orden` llega ya leída CON CANDADO.
 */
export async function pedirEnLaMesa(
  ctx: ContextoPortal,
  orden: OrdenAbierta,
  items: readonly ItemPedido[],
  notaGeneral: string,
  /** El menú que quien llama ya leyó en esta transacción (el envío del carrito lo filtra con él). */
  menu?: ReadonlyMap<string, ProductoDelMenu>,
): Promise<ResultadoPedido> {
  const productos =
    menu ??
    (await ctx.paso('cargar_menu', () =>
      cargarProductosDelMenu(
        ctx.tx,
        ctx.ambito.organizacionId,
        items.map((i) => i.productoId),
      ),
    ));
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
  const productos = await ctx.paso('cargar_menu', () =>
    cargarProductosDelMenu(
      ctx.tx,
      ctx.ambito.organizacionId,
      items.map((i) => i.productoId),
    ),
  );
=======

  // Un producto de otra organización, archivado, u oculto del menú digital responde igual que uno
  // inexistente, y ANTES de mirar sus opciones: si no, un grupo obligatorio de un platillo oculto
  // contestaría otra cosa y dejaría sondear el catálogo con identificadores (revisión del PR #9).
  if (items.some((item) => !productos.has(item.productoId))) {
    throw new ErrorDominio(
      'PRODUCTO_NO_ENCONTRADO',
      'Uno de los productos ya no está disponible. Actualiza el menú y vuelve a intentar.',
    );
  }
  // DP-15 · Y ninguno agotado del día (el envío del carrito ya los apartó; esto cubre lo demás).
  exigirNoAgotados(
    items.flatMap((item) => {
      const producto = productos.get(item.productoId);
      return producto === undefined ? [] : [producto];
    }),
    ctx.ahora,
  );

  // DP-14.6-3 · Un platillo con un grupo obligatorio sin su elección no sale a cocina: el portal lo
  // pliega en la nota («Grupo: opción») y el servidor la lee; sin eso, se rechaza.
  const elegidas = await ctx.paso('opciones', () =>
    prepararLasOpciones(
      ctx.tx,
      ctx.ambito.organizacionId,
      items.map((item) => ({
        productoId: item.productoId,
        productoNombre: productos.get(item.productoId)?.nombre ?? '',
        notas: item.notas,
      })),
    ),
  );
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba

  const visual = await siguienteOrdenVisual(ctx, orden.id);
  const paraCocina: ItemParaCocina[] = [];

  let indice = 0;
  for (const item of items) {
    indice += 1;
    const producto = productos.get(item.productoId);
    // Un producto de otra organización, archivado, u oculto del menú digital
    // responde igual que uno inexistente: distinguirlos dejaría sondear el
    // catálogo ajeno con identificadores.
    if (producto === undefined) {
      throw new ErrorDominio(
        'PRODUCTO_NO_ENCONTRADO',
        'Uno de los productos ya no está disponible. Actualiza el menú y vuelve a intentar.',
      );
    }

    const suyas = elegidas[indice - 1] ?? [];
    const lineaId = await ctx.paso(`insertar_linea_${indice.toString()}`, () =>
      insertarLinea(ctx, orden.id, producto, item, visual + indice, suyas),
    );

    await ctx.paso(`guardar_opciones_${indice.toString()}`, async () => {
      await guardarLosModificadores(ctx.tx, [{ lineaId, elegidas: suyas }]);
      const instantanea = instantaneaDeLasOpciones(suyas);
      if (instantanea === null) return;
      await ctx.tx
        .updateTable('orden_lineas')
        .set({ opciones: instantanea })
        .where('organizacion_id', '=', ctx.ambito.organizacionId)
        .where('id', '=', lineaId)
        .execute();
    });

    paraCocina.push({
      ordenLineaId: lineaId,
      productoId: producto.id,
      productoNombre: producto.nombre,
      cantidad: item.cantidad,
      notas: item.notas,
      tipoVenta: producto.tipoVenta,
      categoriaId: producto.categoriaId,
      areaPreparacion: producto.areaPreparacion,
    });
  }

  // Los totales se recalculan sobre TODAS las líneas ya persistidas, no sobre
  // las que acaban de entrar: la mesa pudo pedir dos veces y el total es el
  // de la cuenta entera. Es la misma `cotizar` del cobro.
  const { totales } = await ctx.paso('recalcular_totales', () =>
    cotizar(ctx.tx, ctx.ambito.organizacionId, orden.id),
  );

  await ctx.paso('confirmar_venta', () =>
    ctx.tx
      .updateTable('ordenes')
      .set({
        estado: 'confirmada',
        subtotal_centavos: totales.subtotalCentavos,
        descuento_centavos: totales.descuentoCentavos,
        impuestos_centavos: totales.impuestosCentavos,
        total_centavos: totales.totalCentavos,
        costo_total_centavos: totales.costoTotalCentavos,
        utilidad_centavos: totales.utilidadCentavos,
        margen_bp: totales.margenBp,
        version: orden.version + 1,
        updated_at: ctx.ahora,
      })
      .where('organizacion_id', '=', ctx.ambito.organizacionId)
      .where('id', '=', orden.id)
      .execute(),
  );

  const comandas = await ctx.paso('enviar_a_cocina', () =>
    enviarACocina(
      ctx,
      {
        ordenId: orden.id,
        notasAlergias: orden.notas_alergias,
        celebracionEspecial: orden.celebracion_especial,
        tipoCelebracion: orden.tipo_celebracion,
        notas: notaGeneral,
      },
      paraCocina,
    ),
  );

  await ctx.paso('marcar_mesa', () =>
    moverMesaDelPortal(ctx.tx, {
      organizacionId: ctx.ambito.organizacionId,
      sucursalId: ctx.ambito.sucursalId,
      mesaId: ctx.ambito.mesaId,
      estadoAnterior: ctx.ambito.estadoMesa,
      estado: 'pedido_enviado',
      ahora: ctx.ahora,
    }),
  );

  return {
    ventaId: orden.id,
    lineas: paraCocina.length,
    comandas,
    totalCentavos: totales.totalCentavos.toString(),
  };
}

export interface OrdenAbierta {
  readonly id: string;
  readonly estado: string;
  readonly version: number;
  readonly notas_alergias: string | null;
  readonly celebracion_especial: boolean;
  readonly tipo_celebracion: string | null;
  /** Desde cuándo está abierta la cuenta: el carrito compartido sólo cuenta lo de después. */
  readonly created_at: Date;
}

export async function ordenAbiertaDeLaMesa(ctx: ContextoPortal): Promise<OrdenAbierta> {
  // CON CANDADO, como la lee el cobro de la caja. Sin él, dos teléfonos de la misma mesa
  // pedían a la vez, cada uno recalculaba el total sin ver los renglones del otro, y el
  // último en confirmar dejaba un total al que le faltaba lo del primero; y un pedido que
  // cruzaba con «pedir la cuenta» devolvía la orden a `confirmada` DESPUÉS de la cuenta. Con
  // él, el segundo espera al primero, ve lo que dejó y —si ya se pidió la cuenta— se le dice.
  const orden = await ctx.tx
    .selectFrom('ordenes')
    .select([
      'id',
      'estado',
      'version',
      'notas_alergias',
      'celebracion_especial',
      'tipo_celebracion',
      'created_at',
    ])
    .where('organizacion_id', '=', ctx.ambito.organizacionId)
    .where('mesa_id', '=', ctx.ambito.mesaId)
    .where('estado', 'in', ESTADOS_ACTIVOS)
    .forUpdate()
    .executeTakeFirst();

  if (orden === undefined) {
    throw new ErrorDominio('ORDEN_NO_ENCONTRADA', 'Abre la mesa antes de pedir.');
  }
  if (ESTADOS_SIN_AGREGAR.includes(orden.estado)) {
    throw new ErrorDominio(
      'ORDEN_NO_EDITABLE',
      'La cuenta ya fue solicitada para esta mesa. Llama al mesero si necesitas algo más.',
      { estado: orden.estado },
    );
  }
  return orden;
}

async function siguienteOrdenVisual(ctx: ContextoPortal, ordenId: string): Promise<number> {
  const fila = await ctx.tx
    .selectFrom('orden_lineas')
    .select((eb) => eb.fn.max('orden_visual').as('maximo'))
    .where('organizacion_id', '=', ctx.ambito.organizacionId)
    .where('orden_id', '=', ordenId)
    .executeTakeFirst();

  return fila?.maximo ?? 0;
}

/**
 * Escribe la línea con el precio del CATÁLOGO.
 *
 * `valorarLinea` traduce la fila de `productos` al contrato del dominio y
 * aplica la regla del tipo de venta: precio fijo por cantidad, variable por
 * medida con sus mínimos e incrementos, o porción de contenedor. Es la misma
 * traducción que usa el mostrador, así que un capuchino cuesta lo mismo si lo
 * pide el mesero o si lo pide el comensal desde su teléfono.
 */
async function insertarLinea(
  ctx: ContextoPortal,
  ordenId: string,
  producto: ProductoDelMenu,
  item: { readonly cantidad: string; readonly notas: string },
  ordenVisual: number,
  opciones: readonly OpcionConPrecio[],
): Promise<string> {
  const paraPrecio: repoVentaCatalogo.ProductoParaVender = producto.paraVender;
  const sinOpciones = valorarParaPedido(paraPrecio, item.cantidad);
  // DP-16 · Las opciones con precio suman al renglón, del catálogo, como en el mesero.
  const valorada = {
    ...sinOpciones,
    precio: precioConLasOpciones(
      paraPrecio.tipoVenta,
      sinOpciones.cantidad,
      sinOpciones.precio,
      opciones,
    ),
  };

  const fila = await ctx.tx
    .insertInto('orden_lineas')
    .values({
      organizacion_id: ctx.ambito.organizacionId,
      orden_id: ordenId,
      producto_id: producto.id,
      producto_nombre: producto.nombre,
      sku: paraPrecio.sku,
      codigo_barras: paraPrecio.codigoBarras,
      cantidad: valorada.cantidad,
      unidad: valorada.unidad,
      precio_unitario_centavos: valorada.precio.precioUnitarioCentavos,
      costo_unitario_centavos: paraPrecio.costoUnitarioCentavos,
      subtotal_centavos: valorada.precio.subtotalCentavos,
      total_centavos: valorada.precio.subtotalCentavos,
      es_mayoreo: valorada.precio.esMayoreo,
      tipo_venta: paraPrecio.tipoVenta,
      notas: item.notas === '' ? null : item.notas,
      orden_visual: ordenVisual,
      estado_preparacion: 'pendiente',
      // Instantánea fiel: la columna admite los cuatro valores del producto
      // (`cocina`, `barra`, `ambos`, `ninguno`). Colapsarla aquí perdería el
      // dato justo cuando alguien reimprima el ticket seis meses después.
      area_preparacion_snapshot: producto.areaPreparacion,
    })
    .returning('id')
    .executeTakeFirstOrThrow();

  return fila.id;
}
