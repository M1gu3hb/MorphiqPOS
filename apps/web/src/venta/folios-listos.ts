/**
 * ¿Ya se sabe el prefijo del negocio? La configuración llega por una consulta y, mientras carga,
 * la pantalla trae la de omisión (sin prefijo): un papel que se arma en ese instante saldría con
 * los folios sin vestir. Sin dato de carga, o sin proveedor, se da por lista.
 */
export function foliosListos(
  contexto: { readonly isLoading?: boolean } | null | undefined,
): boolean {
  return contexto?.isLoading !== true;
}
