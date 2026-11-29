import { avisarSiSeQuitoElDescuento, type Avisar } from './avisar-descuento-quitado.ts';

/**
 * PAR-2 · H-050 · EL DESCUENTO QUE YA NO CABE EN LA VENTA SE QUITA, Y SE DICE.
 *
 * En el mostrador de tienda el descuento es estado de la pantalla: nunca llega al servidor como una
 * orden con descuento, así que no hay nada que el servidor «quite». Si la venta baja hasta igualarlo
 * (o pasarlo), se dejaba de aplicar en silencio y reaparecía si la venta volvía a subir. Aquí se
 * borra el estado y se avisa con el mismo ayudante que el servidor usa para «descuento quitado»
 * (`avisarSiSeQuitoElDescuento`): un descuento nuevo pide su propia autorización (A-63).
 *
 * Una venta vacía (se vació o se canceló) descarta el descuento sin avisar: no hay qué decirle a nadie.
 * Devuelve si quitó el descuento.
 */
export const AVISO_DEL_DESCUENTO_QUE_YA_NO_CABE =
  'Se quitó el descuento: la venta bajó y ya no lo cubre. Si lo necesitas, vuelve a aplicarlo.';

export function quitarElDescuentoQueYaNoCabe(
  descuento: { readonly centavos: number } | null,
  ventaCentavos: number,
  hayLineas: boolean,
  quitar: () => void,
  avisar?: Avisar,
): boolean {
  if (descuento === null) return false;
  if (hayLineas && descuento.centavos < ventaCentavos) return false;
  quitar();
  if (hayLineas) {
    avisarSiSeQuitoElDescuento(
      { descuentoQuitado: { aviso: AVISO_DEL_DESCUENTO_QUE_YA_NO_CABE } },
      avisar,
    );
  }
  return true;
}
