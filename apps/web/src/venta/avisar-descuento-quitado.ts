import { toast } from 'sonner';

import { avisoDelDescuentoQuitado } from './descuento-quitado.ts';

/**
 * PAR-2 · H-029 · EL AVISO DE «EL DESCUENTO SE QUITÓ» QUE NO SE PIERDE.
 *
 * Es el ÚNICO sitio donde una pantalla le dice a quien cobra que el servidor quitó el descuento de
 * la cuenta (`descuentoQuitado.aviso`, ver `descuento-quitado.ts`). Lo dice con el texto del
 * servidor y se queda hasta que se cierra: un aviso de tres segundos se pierde mientras el cajero
 * mira el teclado, y el cobro saldría sin el descuento que el cliente espera.
 *
 * Accesible sin inventar nada: sonner pinta cada aviso dentro de una región viva (`role="status"`),
 * no roba el foco (nada que atrape el teclado), lleva icono y texto además del color, y se cierra
 * con su botón (`closeButton`). No usa CSS nuevo: el modo compatible no cambia.
 */

export const ID_DEL_AVISO_DE_DESCUENTO_QUITADO = 'descuento-quitado';

export interface OpcionesDelAviso {
  readonly id: string;
  readonly duration: number;
  readonly closeButton: true;
}

export type Avisar = (texto: string, opciones: OpcionesDelAviso) => unknown;

const avisarConSonner: Avisar = (texto, opciones) => toast.warning(texto, opciones);

/** Avisa si la respuesta trae un descuento quitado. Devuelve si avisó. */
export function avisarSiSeQuitoElDescuento(
  respuesta: unknown,
  avisar: Avisar = avisarConSonner,
): boolean {
  const aviso = avisoDelDescuentoQuitado(respuesta);
  if (aviso === null) return false;
  avisar(aviso, {
    id: ID_DEL_AVISO_DE_DESCUENTO_QUITADO,
    duration: Number.POSITIVE_INFINITY,
    closeButton: true,
  });
  return true;
}
