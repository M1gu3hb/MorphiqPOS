/**
 * EL TICKET DEL SERVIDOR, CON LA FORMA QUE `PreCuentaTicket` YA PINTA (PAR-2.L6C).
 *
 * Es el armado que hacía el POS del restaurante, movido aquí SIN cambiar un renglón para que
 * todos los giros impriman el mismo papel con los mismos importes: los CONGELADOS de la orden
 * (`venta.ticket`), no un recálculo. Reimprimir con el precio de hoy no reproduce el documento
 * que se le dio al cliente. El folio lo asigna el servidor.
 *
 * Es un papel de DINERO (PAR-2.L6D): lleva cada renglón que el servidor manda —subtotal,
 * descuento, impuestos, propina y total— y no calcula nada por su cuenta. `totalesDelPapel` los
 * ordena y el papel SUMA: subtotal − descuento (+ IVA si no va incluido) + propina = TOTAL.
 */

/** Lo que contesta `venta.ticket` (los importes llegan como cadena de centavos). */
export interface TicketDelServidor {
  readonly serie?: string | null;
  readonly folio?: string | null;
  readonly emitidoEn?: string;
  readonly subtotalCentavos?: string;
  readonly descuentoCentavos?: string;
  readonly impuestosCentavos?: string;
  readonly totalCentavos?: string;
  readonly propinaCentavos?: string;
  readonly lineas?: readonly {
    readonly nombre?: string;
    readonly cantidad?: string;
    readonly unidad?: string;
    readonly precioUnitarioCentavos?: string;
    readonly importeCentavos?: string;
    readonly opciones?: string;
    // PAR-2.L6D · Sólo lectura: cómo se vendió la línea (a granel, por porción…).
    readonly tipoVenta?: string;
    readonly cantidadVariable?: string | null;
    readonly unidadVariable?: string | null;
    readonly cantidadPorciones?: string | null;
    readonly nombrePorcion?: string | null;
  }[];
  // PAR-2.L6D · Sólo lectura: quién cobró, la propina como porcentaje y el pedido para llevar.
  readonly cajeroNombre?: string | null;
  readonly propinaPorcentaje?: number;
  readonly paraLlevar?: {
    readonly numero?: number | null;
    readonly nombre?: string | null;
  } | null;
  readonly pagos?: readonly {
    readonly metodo?: string;
    readonly montoCentavos?: string;
    readonly propinaCentavos?: string;
    readonly recibidoCentavos?: string | null;
    readonly cambioCentavos?: string;
  }[];
}

/** Lo que se cobró, en centavos enteros: la propina y el cambio que se dio. */
export interface CobroDelTicket {
  readonly propinaCentavos: number;
  readonly cambioCentavos: number;
}

/** Una línea del carrito cobrado, para completar los rótulos de una línea variable. */
export interface LineaDelCarrito {
  readonly tipo_venta?: string;
  readonly cantidad_variable?: unknown;
  readonly unidad_variable?: unknown;
  readonly cantidad_porciones?: unknown;
  readonly nombre_porcion?: unknown;
}

export interface PropinaDelTicket {
  readonly propina_porcentaje?: number;
  readonly propina_tipo?: string;
}

/** Centavos del servidor (llegan como cadena) a los pesos que la interfaz pinta. */
const centavosAPesos = (valor: unknown): number => (Number(valor) || 0) / 100;

/**
 * El cobro de un ticket que se lee DESPUÉS (otro giro, otra pantalla): la propina y el cambio
 * salen del propio ticket del servidor.
 */
export function cobroDelTicket(ticket: TicketDelServidor): CobroDelTicket {
  const pagos = ticket.pagos ?? [];
  return {
    propinaCentavos: Number(ticket.propinaCentavos) || 0,
    cambioCentavos: pagos.reduce((suma, p) => suma + (Number(p.cambioCentavos) || 0), 0),
  };
}

export function ventaDelTicket(
  ticket: TicketDelServidor | null | undefined,
  cobro: CobroDelTicket | null | undefined,
  numeroVestido: string,
  propina: PropinaDelTicket | null | undefined,
  cajero: { readonly nombre?: string } | null | undefined,
  ordenId?: string,
): Record<string, unknown> {
  const pagos = ticket?.pagos ?? [];
  const metodo = pagos[0]?.metodo ?? '';
  // Cada método imprime lo SUYO: su monto más la propina que ESE pago cobró (`pagos[i]`). Este
  // ticket siempre ha enseñado en «Efectivo» lo que el cliente entregó, propina incluida.
  const cobradoPor = (m: string): number =>
    centavosAPesos(
      pagos
        .filter((p) => p.metodo === m)
        .reduce((s, p) => s + (Number(p.montoCentavos) || 0) + (Number(p.propinaCentavos) || 0), 0),
    );

  return {
    // El id de la orden: el papel lo lleva en `data-orden-id` y con él se registra su salida y la
    // reimpresión sale marcada (sin él, cada clic salía como original).
    ...(ordenId === undefined ? {} : { id: ordenId }),
    folio: numeroVestido,
    fecha_cierre: ticket?.emitidoEn,
    estado: 'pagada',
    subtotal: centavosAPesos(ticket?.subtotalCentavos ?? ticket?.totalCentavos),
    descuentos: centavosAPesos(ticket?.descuentoCentavos),
    impuestos: centavosAPesos(ticket?.impuestosCentavos),
    total: centavosAPesos(ticket?.totalCentavos),
    metodo_pago: metodo,
    monto_efectivo: cobradoPor('efectivo'),
    monto_tarjeta: cobradoPor('tarjeta'),
    monto_transferencia: cobradoPor('transferencia'),
    cambio: centavosAPesos(cobro?.cambioCentavos),
    propina_monto: centavosAPesos(cobro?.propinaCentavos),
    // La pantalla que eligió la propina manda; si no la trae (otro giro), el servidor.
    propina_porcentaje:
      Number(propina?.propina_porcentaje) || Number(ticket?.propinaPorcentaje) || 0,
    propina_tipo: textoOPor(propina?.propina_tipo, 'sin_propina'),
    usuario_cajero_nombre: cajero?.nombre ?? ticket?.cajeroNombre ?? undefined,
    ...(ticket?.paraLlevar
      ? {
          canal: 'llevar',
          numero_pedido: ticket.paraLlevar.numero,
          nombre_pedido: ticket.paraLlevar.nombre,
        }
      : {}),
  };
}

/**
 * Las líneas del ticket, con los rótulos de una línea variable.
 *
 * `venta.ticket` devuelve los importes congelados pero no `tipo_venta`, y sin él
 * `formatearCantidadVariable` imprimiría «500×» donde hoy dice «500 g ×». Se completan desde el
 * carrito que se acaba de cobrar: las dos listas salen de `orden_lineas` ordenadas por
 * `orden_visual`, así que el índice casa. Sin carrito (otro giro) las líneas van sin completar.
 */
export function detallesDelTicket(
  ticket: TicketDelServidor | null | undefined,
  carrito: readonly LineaDelCarrito[] | null | undefined,
): Record<string, unknown>[] {
  const lineas = ticket?.lineas ?? [];
  return lineas.map((l, i) => {
    const item = carrito?.[i] ?? medidaDelServidor(l);
    return {
      producto_nombre: l.nombre,
      cantidad: Number(l.cantidad) || 0,
      precio_unitario_snapshot: centavosAPesos(l.precioUnitarioCentavos),
      subtotal: centavosAPesos(l.importeCentavos),
      // DP-16 · Las opciones, ya con su precio («Extras: Queso (+$15.00)»), como las dice el servidor.
      opciones_texto: textoOPor(l.opciones, ''),
      ...(item?.tipo_venta
        ? {
            tipo_venta_snapshot: item.tipo_venta,
            cantidad_variable_snapshot: item.cantidad_variable,
            unidad_variable_snapshot: item.unidad_variable,
            cantidad_porciones_snapshot: item.cantidad_porciones,
            nombre_porcion_snapshot: item.nombre_porcion,
          }
        : {}),
    };
  });
}

/** Las unidades de medida con que se vende a granel (`UNIDADES_VARIABLE` del heredado). */
const UNIDADES_A_GRANEL = new Set(['g', 'kg', 'ml', 'l']);

/**
 * La medida de una línea, como la congeló el servidor: a granel («500 g»), por porción
 * («2 shots») o, si sólo trae su unidad de medida (0.5 kg), esa cantidad en esa unidad. Una pieza
 * no lleva rótulo. Sólo lectura: el importe no se toca.
 */
function medidaDelServidor(
  l: NonNullable<TicketDelServidor['lineas']>[number],
): LineaDelCarrito | undefined {
  if (l.tipoVenta === 'variable_medida' || l.tipoVenta === 'porcion_contenedor') {
    return {
      tipo_venta: l.tipoVenta,
      cantidad_variable: l.cantidadVariable,
      unidad_variable: l.unidadVariable,
      cantidad_porciones: l.cantidadPorciones,
      nombre_porcion: l.nombrePorcion,
    };
  }
  if (UNIDADES_A_GRANEL.has(l.unidad ?? '')) {
    return {
      tipo_venta: 'variable_medida',
      cantidad_variable: Number(l.cantidad) || 0,
      unidad_variable: l.unidad,
    };
  }
  return undefined;
}

/** El texto, o lo de siempre si viene vacío (`''` cuenta como vacío, igual que antes). */
function textoOPor(texto: string | undefined, porOmision: string): string {
  return texto === undefined || texto === '' ? porOmision : texto;
}
