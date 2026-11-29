import 'server-only';

import type { Transaccion } from '@morphiqpos/data';

/**
 * Lo que toda política del negocio (A-62) necesita leer dentro de la transacción del comando: el
 * giro y el paquete (para el valor por omisión según la plantilla) y el documento de configuración
 * (donde el dueño escribe su elección). `null` si el negocio no se encuentra: cada política decide
 * entonces lo estricto.
 */
export interface DocumentoDelNegocio {
  readonly giro: unknown;
  readonly paquete: unknown;
  readonly valores: Readonly<Record<string, unknown>>;
}

export function comoDocumento(valores: unknown): Readonly<Record<string, unknown>> {
  return typeof valores === 'object' && valores !== null && !Array.isArray(valores)
    ? (valores as Record<string, unknown>)
    : {};
}

export async function leerDocumentoDelNegocio(
  tx: Transaccion,
  organizacionId: string,
): Promise<DocumentoDelNegocio | null> {
  const negocio = await tx
    .selectFrom('organizaciones')
    .select(['giro', 'paquete'])
    .where('id', '=', organizacionId)
    .executeTakeFirst();
  if (negocio === undefined) return null;
  const fila = await tx
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', organizacionId)
    .executeTakeFirst();
  return { giro: negocio.giro, paquete: negocio.paquete, valores: comoDocumento(fila?.valores) };
}
