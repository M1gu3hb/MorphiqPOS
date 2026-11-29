/**
 * La clave de la configuración que dice que un negocio es el ESPEJO de una presentación, y su
 * ÚNICA lectura. Es una hoja (no importa nada de la aplicación) para que la usen tanto la
 * presentación como el mantenimiento de plataforma sin ciclos: lo que cuenta como espejo para una
 * es lo que cuenta para la otra (PAR-2 H-032, R-5).
 */
export const CLAVE_DEL_ESPEJO = 'presentacion_espejo_de';

/** El negocio real del que este documento de configuración es espejo, o `null` si no lo es. */
export function espejoDe(valores: unknown): string | null {
  if (typeof valores !== 'object' || valores === null || Array.isArray(valores)) return null;
  const origen = (valores as Readonly<Record<string, unknown>>)[CLAVE_DEL_ESPEJO];
  return typeof origen === 'string' && origen !== '' ? origen : null;
}
