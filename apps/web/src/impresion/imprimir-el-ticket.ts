import { printDocument } from '../../heredado/lib/print.js';

/**
 * EL TICKET DE UNA VENTA, POR EL CAMINO ÚNICO (PAR-2.L6C).
 *
 * Todos los giros imprimen su ticket llamando a esto, que es `printDocument` en térmico: con la
 * app de escritorio o de Android y la impresora del aparato, sale directo —con las copias que
 * configuró el negocio, al ancho de su rollo (58 / 80) y con el papel a tu gusto—; sin ellas,
 * sale por el diálogo del navegador. El documento en pantalla (`.ticket-printable`) es el que
 * se manda: quien llama sólo tiene que tenerlo montado.
 *
 * `numeroVestido` es el número ya vestido con el prefijo del negocio.
 */
export function imprimirElTicket(numeroVestido: string): void {
  printDocument({ mode: 'thermal', title: `Ticket-${numeroVestido}` });
}
