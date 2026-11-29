/**
 * EL AVISO DE «SUBIÓ EL COSTO», EN ENTEROS.
 *
 * El costo de un insumo se guarda exacto, en diezmilésimas de centavo (`costo_exacto_dmc`,
 * migración 195): la leche a 2.4 ¢ el ml vale 24 000. Comparar la compra contra ese costo
 * REDONDEADO al centavo (2 ¢) enseñaba «subió 20 %» con la leche comprada al mismo precio.
 *
 * Aquí todo es `bigint`: lo que cuesta ahora una unidad base es una fracción
 * (`N / D` diezmilésimas) que se compara con el costo de antes SIN dividir; se redondea una
 * sola vez, al enseñar.
 */

import { diezmilesimasDelPuente } from '~/cliente/dinero-del-puente';

/** El importe de la nota: pesos con a lo más dos decimales. */
export const IMPORTE_CON_FORMA = /^\d{1,7}(?:[.,]\d{1,2})?$/;
/** Una cantidad: hasta cuatro decimales, la misma forma que exige guardar. */
export const CANTIDAD_CON_FORMA = /^\d{1,6}(?:[.,]\d{1,4})?$/;

/** Cuánto subió para que avise: 5 %, es decir 1/20. */
const SUBIDA_QUE_AVISA_ENTRE = 20n;
const DIEZMILESIMAS_POR_CENTAVO = 10_000n;
/** Escala de las cantidades tecleadas: cuatro decimales. */
const ESCALA_DE_CANTIDAD = 10_000n;

/**
 * El costo anterior de un insumo del catálogo: los pesos del puente (`0.024` = 2.4 ¢) a
 * diezmilésimas de centavo, SIN pasar por centavos enteros. Sin costo (no lo ve) es `null`.
 */
export function costoAnteriorDelInsumo(pesos: number | null | undefined): bigint | null {
  return diezmilesimasDelPuente(pesos);
}

/**
 * El costo anterior de un renglón del sugerido: el comando sirve centavos enteros en texto
 * (`bigint` en la base); se pasan a diezmilésimas. Si llega el exacto (diezmilésimas) se usa tal
 * cual. Lo que no es un entero es `null`.
 */
export function costoAnteriorDelSugerido(texto: string, exactoDmc?: string): bigint | null {
  // El comando sirve también el costo exacto (`costoExactoDmc`, H-020): contra él se compara. Un
  // servidor que aún no lo manda deja el de centavos, como antes.
  if (exactoDmc !== undefined && /^\d+$/.test(exactoDmc)) return BigInt(exactoDmc);
  if (!/^\d+$/.test(texto)) return null;
  return BigInt(texto) * DIEZMILESIMAS_POR_CENTAVO;
}

/** Lo que el aviso necesita de un renglón de la nota. */
export interface RenglonParaElAviso {
  readonly nombre: string;
  readonly cantidad: string;
  readonly equivalencia: string;
  readonly costoTotal: string;
  /** Lo que costaba una unidad base antes, en diezmilésimas de centavo; `null` si no se sabe. */
  readonly costoAnteriorDmc: bigint | null;
  /** A cuánto se vende una unidad base hoy, en centavos; `null` si no hay producto. */
  readonly precioVentaCentavos: number | null;
}

/** El aviso que evita perder dinero: cuánto subió y, si se sabe, a cuánto venderlo. */
export interface AvisoDeCosto {
  readonly nombre: string;
  readonly subidaPct: string;
  /** Por unidad base, antes y ahora, redondeados al centavo UNA vez. */
  readonly anteriorCentavos: number;
  readonly nuevoCentavos: number;
  /** `null` sin precio de venta: sin él no hay margen que conservar. */
  readonly precioSugeridoCentavos: number | null;
}

/** Los centavos de un importe tecleado; `null` si no tiene la forma. */
export function centavosDelImporte(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (limpio === '' || !IMPORTE_CON_FORMA.test(limpio)) return null;
  const [enteros = '0', decimales = ''] = limpio.split('.');
  return Number(enteros) * 100 + Number(decimales.padEnd(2, '0'));
}

/** Una cantidad tecleada, en diezmilésimas (cuatro decimales); `null` si no tiene la forma. */
function cantidadEscalada(texto: string): bigint | null {
  if (!CANTIDAD_CON_FORMA.test(texto)) return null;
  const [enteros = '0', decimales = ''] = texto.replace(',', '.').split('.');
  return BigInt(enteros) * ESCALA_DE_CANTIDAD + BigInt(decimales.padEnd(4, '0'));
}

/** División entera redondeando el medio hacia arriba; los dos son positivos. */
function entreRedondeado(numerador: bigint, divisor: bigint): bigint {
  return (2n * numerador + divisor) / (2n * divisor);
}

/** División entera hacia arriba; los dos son positivos. */
function entreHaciaArriba(numerador: bigint, divisor: bigint): bigint {
  return (numerador + divisor - 1n) / divisor;
}

/** Una cifra con un decimal, de décimas enteras: 250n es «25.0». */
function conUnDecimal(decimas: bigint): string {
  return `${String(decimas / 10n)}.${String(decimas % 10n)}`;
}

/**
 * Cuánto subió el costo por unidad y, si se sabe el precio, a cuánto vender.
 *
 * El margen se conserva: si vendía al 50 % sobre costo, se sugiere el mismo 50 % sobre el
 * costo nuevo. Sin precio de venta no hay margen que conservar. Las unidades son las de
 * «Entran» (cantidad × equivalencia); un renglón a medio teclear no da aviso.
 */
export function avisoDeCosto(renglon: RenglonParaElAviso): AvisoDeCosto | null {
  const anterior = renglon.costoAnteriorDmc;
  if (anterior === null || anterior <= 0n) return null;
  const costoTotal = centavosDelImporte(renglon.costoTotal);
  const cantidad = cantidadEscalada(renglon.cantidad);
  const equivalencia = cantidadEscalada(renglon.equivalencia);
  if (costoTotal === null || cantidad === null || equivalencia === null) return null;
  // Unidades que entran = unidades / 10^8; cero no se divide.
  const unidades = cantidad * equivalencia;
  if (unidades <= 0n) return null;

  // Costo nuevo por unidad base, en diezmilésimas: `numerador / unidades`.
  const numerador =
    BigInt(costoTotal) * DIEZMILESIMAS_POR_CENTAVO * ESCALA_DE_CANTIDAD * ESCALA_DE_CANTIDAD;
  const anteriorEscalado = anterior * unidades;
  const aumento = numerador - anteriorEscalado;
  if (aumento * SUBIDA_QUE_AVISA_ENTRE < anteriorEscalado) return null;

  const precio = renglon.precioVentaCentavos;
  const decimas = entreRedondeado(aumento * 1000n, anteriorEscalado);
  return {
    nombre: renglon.nombre,
    subidaPct: conUnDecimal(decimas),
    anteriorCentavos: Number(entreRedondeado(anterior, DIEZMILESIMAS_POR_CENTAVO)),
    nuevoCentavos: Number(entreRedondeado(numerador, unidades * DIEZMILESIMAS_POR_CENTAVO)),
    precioSugeridoCentavos:
      precio === null || precio <= 0
        ? null
        : Number(entreHaciaArriba(BigInt(precio) * numerador, anteriorEscalado * 100n)) * 100,
  };
}
