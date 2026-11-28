import {
  UNIDADES_DEL_PUENTE,
  type CampoDeDinero,
  type EntidadConDinero,
} from './unidades-del-puente';

/**
 * LOS PESOS DEL PUENTE, DE VUELTA A CENTAVOS.
 *
 * El puente (`packages/app/src/puente/tipos.ts`, `haciaEl`) entrega en PESOS todo campo
 * con `conversion: 'dinero'`, aunque se llame `precio_centavos` o `saldo_documento_centavos`:
 * es la forma que esperaban las pantallas heredadas. Las del sistema hablan en centavos
 * —`<Dinero centavos>`, los comandos— y cada una lo resolvía a su manera; cinco no lo
 * resolvían y pintaban $180.00 donde el cliente debía $18,000.00.
 *
 * Contando dígitos y no con `Math.round(pesos * 100)`: la regla del dinero del proyecto
 * (`00-LEEME-PRIMERO` §5) no admite multiplicar coma flotante. Un valor del puente es un
 * entero de centavos dividido entre 100, y su texto más corto nunca lleva más de dos
 * decimales.
 *
 * `null` —el campo no vino, o no es un número— se devuelve como `null`: la pantalla decide
 * si eso es cero o «—». Convertirlo aquí en cero escondería una lectura rota.
 */
export function centavosDelPuente(pesos: number | string | null | undefined): number | null {
  if (pesos === null || pesos === undefined) return null;
  const numero = typeof pesos === 'string' ? Number(pesos) : pesos;
  if (!Number.isFinite(numero)) return null;
  const [entero = '0', decimal = '00'] = Math.abs(numero).toFixed(2).split('.');
  const centavos = Number(entero) * 100 + Number(decimal);
  return numero < 0 ? -centavos : centavos;
}

/** Diezmilésimas de centavo en un peso: la escala de `costo_exacto_dmc` (migración 195). */
const DIEZMILESIMAS_POR_PESO = 1_000_000;
/** Diezmilésimas de centavo en un centavo. */
const DIEZMILESIMAS_POR_CENTAVO = 10_000;
const MEDIO_CENTAVO_EN_DIEZMILESIMAS = 5000;

/**
 * El COSTO EXACTO de un insumo (`conversion: 'dinero_fino'`) de vuelta a diezmilésimas de centavo.
 *
 * El puente lo sirve en pesos con todos sus decimales (2.4 ¢ el ml de leche llega como 0.024) y
 * la base lo guarda así: `costo_exacto_dmc = 24 000`. A diferencia de `centavosDe`, no pasa por
 * centavos enteros: sería volver al error que la migración 195 cerró (la leche valiendo 2 ¢ en
 * lugar de 2.4 ¢). Un valor del puente nunca lleva más de seis decimales, así que el redondeo
 * sólo quita el ruido de la coma flotante.
 */
export function diezmilesimasDelPuente(pesos: number | string | null | undefined): bigint | null {
  if (pesos === null || pesos === undefined) return null;
  const numero = typeof pesos === 'string' ? Number(pesos) : pesos;
  if (!Number.isFinite(numero)) return null;
  return BigInt(Math.round(numero * DIEZMILESIMAS_POR_PESO));
}

/**
 * El costo exacto de un insumo, redondeado al centavo con la regla de la base
 * (`costo_unitario_centavos = (costo_exacto_dmc + 5000) / 10000`: medio centavo hacia arriba).
 * Es lo que la pantalla leía como centavos antes de que existiera el exacto: en un costo de
 * centavos enteros da lo mismo que `centavosDelPuente`.
 */
export function centavosDelCostoFino(pesos: number | string | null | undefined): number | null {
  const exacto = diezmilesimasDelPuente(pesos);
  if (exacto === null) return null;
  const mitad = BigInt(MEDIO_CENTAVO_EN_DIEZMILESIMAS);
  const por = BigInt(DIEZMILESIMAS_POR_CENTAVO);
  // División hacia abajo también en negativos, como el `floor` de la base; un costo no es negativo.
  const cociente = (exacto + mitad) / por;
  const redondeado = (exacto + mitad) % por < 0n ? cociente - 1n : cociente;
  return Number(redondeado);
}

/**
 * EL ÚNICO CAMINO de un importe del puente a centavos (bloque C.2 de la 2.4).
 *
 * La unidad la decide la `conversion` del campo en el mapa —`'dinero'` llega en pesos,
 * los `'entero'` de centavos llegan en centavos—, NUNCA el nombre: 22 campos se llaman
 * `_centavos` y llegan en pesos. `CitaEnCurso` pintaba una cita de $350.00 como $3.50 por
 * fiarse del nombre (C.1).
 *
 * La entidad y el campo van escritos a propósito: TypeScript sólo acepta un campo de
 * dinero de ESA entidad (`unidades-del-puente.ts`, generado del mapa), y
 * `pnpm verify:unidades` exige que toda lectura de un campo de dinero de una fila del
 * puente pase por aquí.
 */
export function centavosDe<E extends EntidadConDinero>(
  entidad: E,
  campo: CampoDeDinero<E>,
  valor: unknown,
): number | null;
/**
 * Lo mismo, pero SIN redondear: el importe en cienmillonésimas de peso (`1e-8`, la precisión
 * con la que el puente sirve un costo de línea de receta), como `bigint`. Para SUMAR varias
 * líneas con sub-centavos y redondear UNA vez al final (`redondearACentavos`): redondear cada
 * línea hacía que cuatro de 2.4 ¢ sumaran 8 ¢ en lugar de 10 ¢.
 */
export function centavosDe<E extends EntidadConDinero>(
  entidad: E,
  campo: CampoDeDinero<E>,
  valor: unknown,
  escala: typeof EN_CIENMILLONESIMAS,
): bigint | null;
export function centavosDe<E extends EntidadConDinero>(
  entidad: E,
  campo: CampoDeDinero<E>,
  valor: unknown,
  escala?: typeof EN_CIENMILLONESIMAS,
): number | bigint | null {
  const unidades: Readonly<Record<string, 'pesos' | 'centavos'>> = UNIDADES_DEL_PUENTE[entidad];
  const unidad = unidades[campo];
  if (valor === null || valor === undefined) return null;
  if (escala !== undefined) {
    const numero = typeof valor === 'bigint' ? Number(valor) : Number(valor);
    if (!Number.isFinite(numero)) return null;
    return unidad === 'pesos'
      ? BigInt(Math.round(numero * CIENMILLONESIMAS_POR_PESO))
      : BigInt(Math.trunc(numero)) * CIENMILLONESIMAS_POR_CENTAVO;
  }
  if (unidad === 'pesos') {
    return typeof valor === 'number' || typeof valor === 'string' ? centavosDelPuente(valor) : null;
  }
  const numero = typeof valor === 'bigint' ? Number(valor) : Number(valor);
  return Number.isFinite(numero) ? Math.trunc(numero) : null;
}

/** La escala sin redondear de `centavosDe`: cienmillonésimas de peso. */
export const EN_CIENMILLONESIMAS = 'cienmillonesimas';
const CIENMILLONESIMAS_POR_PESO = 100_000_000;
/** Cienmillonésimas de peso en un centavo. */
export const CIENMILLONESIMAS_POR_CENTAVO = 1_000_000n;

/**
 * Una suma en cienmillonésimas de peso, a centavos: medio centavo hacia arriba, la regla de la
 * base (`(dmc + 5000) / 10000`). Se redondea UNA vez, sobre el total.
 */
export function redondearACentavos(cienmillonesimas: bigint): number {
  const mitad = CIENMILLONESIMAS_POR_CENTAVO / 2n;
  const cociente = (cienmillonesimas + mitad) / CIENMILLONESIMAS_POR_CENTAVO;
  // División hacia abajo también en negativos, como el `floor` de la base.
  const sobra = (cienmillonesimas + mitad) % CIENMILLONESIMAS_POR_CENTAVO;
  return Number(sobra < 0n ? cociente - 1n : cociente);
}

/**
 * Y de vuelta, para ESCRIBIR un importe en un campo del puente: pesos si el campo es
 * `'dinero'`, centavos si no. Contando dígitos, sin multiplicar coma flotante.
 */
export function valorDelPuente<E extends EntidadConDinero>(
  entidad: E,
  campo: CampoDeDinero<E>,
  centavos: number,
): number {
  const unidades: Readonly<Record<string, 'pesos' | 'centavos'>> = UNIDADES_DEL_PUENTE[entidad];
  if (unidades[campo] !== 'pesos') return Math.trunc(centavos);
  const signo = centavos < 0 ? '-' : '';
  const absoluto = Math.abs(Math.trunc(centavos));
  return Number(
    `${signo}${String(Math.floor(absoluto / 100))}.${String(absoluto % 100).padStart(2, '0')}`,
  );
}
