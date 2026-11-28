import { publicarAviso } from './aviso-de-descuento-quitado.ts';
import { avisoDelDescuentoQuitado } from './descuento-quitado.ts';

/**
 * PAR-2 · H-029 · EL AVISO DE «EL DESCUENTO SE QUITÓ» QUE NO SE PIERDE.
 *
 * Es el ÚNICO sitio donde una pantalla le dice a quien cobra que el servidor quitó el descuento de
 * la cuenta (`descuentoQuitado.aviso`, ver `descuento-quitado.ts`). Lo dice con el texto del
 * servidor y se queda mientras aplique: un aviso de tres segundos se pierde mientras el cajero mira
 * el teclado, y el cobro saldría sin el descuento que el cliente espera.
 *
 * Cómo se anuncia (L6A-06..09): NO es un toast de sonner —su región es `aria-live="polite"` y sin
 * rol— sino `AvisoDeDescuentoQuitado.tsx`, una alerta asertiva (`role="alert"`) montada una vez en
 * los proveedores, fuera de cualquier diálogo, sin robar el foco. Se quita solo cuando ya no aplica
 * (`aviso-de-descuento-quitado.ts`). Sin CSS nuevo: el modo compatible no cambia.
 */
export type Avisar = (texto: string) => void;

/** Avisa si la respuesta trae un descuento quitado. Devuelve si avisó. */
export function avisarSiSeQuitoElDescuento(
  respuesta: unknown,
  avisar: Avisar = publicarAviso,
): boolean {
  const aviso = avisoDelDescuentoQuitado(respuesta);
  if (aviso === null) return false;
  avisar(aviso);
  return true;
}
