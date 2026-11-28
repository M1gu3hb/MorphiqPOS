/**
 * H-018 · El aviso de «el descuento se quitó porque la cuenta cambió: vuelve a aplicarlo».
 *
 * Cuando un comando cambia las líneas de una cuenta con descuento y el descuento ya no cabe en lo que
 * se autorizó, el SERVIDOR lo quita y lo dice en su respuesta (`descuentoQuitado.aviso`). La pantalla
 * sólo enseña ese texto: no calcula nada ni inventa uno.
 */
export function avisoDelDescuentoQuitado(respuesta: unknown): string | null {
  if (typeof respuesta !== 'object' || respuesta === null) return null;
  const quitado = (respuesta as { readonly descuentoQuitado?: unknown }).descuentoQuitado;
  if (typeof quitado !== 'object' || quitado === null) return null;
  const aviso = (quitado as { readonly aviso?: unknown }).aviso;
  return typeof aviso === 'string' && aviso !== '' ? aviso : null;
}
