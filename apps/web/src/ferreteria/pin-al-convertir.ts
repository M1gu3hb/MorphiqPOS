import { ErrorApi } from '~/cliente/api';

/**
 * H-017 · Convertir una cotización con descuento sobre el tope.
 *
 * El servidor rechaza con `PUESTO_NO_OTORGABLE` y dice CUÁNTO hay que autorizar
 * (`datos.descuentoCentavos`): la pantalla pide el PIN de un supervisor por ESE monto —la firma lo
 * lleva exacto— y vuelve a convertir. Sin monto en la respuesta no se adivina uno: `null`.
 */
export function montoQuePideElPin(fallo: unknown): number | null {
  if (!(fallo instanceof ErrorApi)) return null;
  if (fallo.error.datos?.['regla'] !== 'PUESTO_NO_OTORGABLE') return null;
  const monto = fallo.error.datos['descuentoCentavos'];
  return typeof monto === 'number' && Number.isInteger(monto) && monto > 0 ? monto : null;
}
