import 'server-only';

/** Los comandos de venta (F1.1-A-06, A-07, A-09, A-12). */

export { agregarLinea, cambiarCantidad, crearOrden, quitarLinea, vaciarOrden } from './carrito.ts';
export { entradaTotalizar, totalizarBorrador } from './totalizar.ts';
export {
  entradaMasVendidos,
  masVendidos,
  type ProductoMasVendido,
  type ResultadoMasVendidos,
} from './mas-vendidos.ts';

export {
  devolverPedido,
  entradaDevolverPedido,
  type DineroPorMetodo,
  type ResultadoDevolucion,
} from './devolucion.ts';
export {
  buscarCatalogo,
  estadoDeVenta,
  ticketDeOrden,
  type EstadoVenta,
  type ProductoEnRejilla,
  type TicketImpreso,
} from './consultas.ts';
export { cobrarOrden, type ResultadoCobro } from './cobrar.ts';
export { repartirPagos, type PagoEntrante, type PagoValidado } from './pagos.ts';
export { cotizar, IMPUESTO_POR_OMISION, type Cotizacion, type LineaCotizada } from './cotizar.ts';

export {
  CLAVE_DESCUENTOS_PERMITIDOS,
  descuentosPermitidosEn,
  entradaPermitirDescuentos,
  permitirDescuentos,
} from './descuentos-permitidos.ts';

export {
  CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN,
  descuentoSiemprePidePinEn,
  entradaFijarDescuentoSiemprePidePin,
  fijarDescuentoSiemprePidePin,
} from './politica-de-descuento.ts';

export {
  cancelarApartada,
  entradaCancelarApartada,
  entradaRetomar,
  entradaSuspender,
  entradaSuspendidas,
  retomarVenta,
  suspenderVenta,
  ventasEnEspera,
  type ResultadoCancelacionApartada,
  type ResultadoEnEspera,
  type ResultadoRetomada,
  type ResultadoSuspension,
  type VentaEnEspera,
} from './suspender.ts';

export {
  aplicarDescuento,
  entradaAplicarDescuento,
  entradaTopeDeDescuento,
  topeDeDescuento,
  type QuienAutoriza,
  type ResultadoDescuentoDeMostrador,
  type ResultadoTopeDeDescuento,
} from './descuento-de-mostrador.ts';

export {
  devolverVenta,
  entradaDevolverVenta,
  entradaVentaParaDevolver,
  ventaParaDevolver,
  type LineaDevuelta,
  type LineaParaDevolver,
  type ResultadoDevolucionDeVenta,
  type VentaParaDevolver,
} from './devolucion-de-venta.ts';
export {
  descuentoAutorizadoComando,
  entradaDescuentoAutorizado,
  type DescuentoAutorizado,
} from './descuento-autorizado.ts';
export {
  entradaTopesDeLosPuestos,
  topesDeLosPuestos,
  type TopeDelPuesto,
} from './topes-de-los-puestos.ts';

// DP-20 · Cada ticket que sale queda registrado; desde el segundo dice «REIMPRESIÓN».
export { registrarImpresion, type ResultadoRegistrarImpresion } from './impresion-del-ticket.ts';
