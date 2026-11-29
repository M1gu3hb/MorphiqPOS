import { describe, expect, it } from 'vitest';

import { costoEnCanal, type InsumoDisponible, type LineaDeReceta } from './receta-de-barra.ts';
import { variantesDeLaReceta, type OpcionDeLaBebida } from './variantes-de-receta.ts';

/**
 * PAR-2 · H-021 · EL COSTO DE LA RECETA SE SUMA EXACTO Y SE REDONDEA UNA VEZ.
 *
 * Los importes llegan del puente EN PESOS y con sus sub-centavos (2.4 ¢ = 0.024). Cuatro líneas de
 * 2.4 ¢ cuestan 9.6 ¢ = 10 ¢; redondeando cada línea daban 8 ¢ (−20 %). La receta base y la
 * tabla de variantes tienen que decir el MISMO número para la misma receta.
 */

/** Una línea de `cantidad` unidades base a `pesosPorUnidad`, con su costo como lo calcula el puente. */
function linea(
  id: string,
  pesosPorUnidad: number,
  cantidad: number,
  cambios: Partial<LineaDeReceta> = {},
): LineaDeReceta {
  return {
    id,
    ingrediente_id: `ins-${id}`,
    ingrediente_nombre: id,
    cantidad_convertida_unidad_base: cantidad,
    unidad: 'ml',
    // Lo que sirve el puente: el importe SIN redondear al centavo (a 1e-8 de peso).
    costo_linea_calculado: Math.round(pesosPorUnidad * cantidad * 1e8) / 1e8,
    costo_unitario_base_snapshot: pesosPorUnidad,
    merma_porcentaje: 0,
    aplica_canal: null,
    sustituible_por_grupo_id: 'g-leche',
    ...cambios,
  };
}

const CUATRO_DE_2_4: readonly LineaDeReceta[] = ['a', 'b', 'c', 'd'].map((id) =>
  linea(id, 0.024, 1),
);
const DOS_DE_2_5: readonly LineaDeReceta[] = ['a', 'b'].map((id) => linea(id, 0.025, 1));
const UNA_DE_4_5: readonly LineaDeReceta[] = [linea('a', 0.045, 1)];
const LATTE: readonly LineaDeReceta[] = [
  linea('cafe', 0.4, 18, { unidad: 'g' }),
  linea('leche', 0.03, 180),
  linea('vaso', 3, 1, {
    unidad: 'pieza',
    aplica_canal: ['llevar'],
    sustituible_por_grupo_id: null,
  }),
];

/**
 * La opción que «no cambia nada»: sustituye la primera línea por ella misma. La tabla sólo
 * enseña los grupos que cambian la receta; ésta le da un grupo cuyo costo debe ser el de la base.
 */
function laTablaDice(lineas: readonly LineaDeReceta[], canal: 'aqui' | 'llevar'): number | null {
  const [primera, ...resto] = lineas;
  if (primera === undefined) return null;
  const declaradas = [primera, ...resto.map((l) => ({ ...l, sustituible_por_grupo_id: null }))];
  const opcion: OpcionDeLaBebida = {
    id: 'o-igual',
    producto_id: 'p',
    grupo: 'Leche',
    grupo_id: 'g-leche',
    nombre: 'Igual',
    delta_precio_centavos: 0,
    insumo_sustituto_id: primera.ingrediente_id,
    factor_cantidad: 1,
  };
  const insumos: readonly InsumoDisponible[] = [
    {
      id: primera.ingrediente_id,
      nombre: primera.ingrediente_id,
      unidad_base: primera.unidad,
      costo_por_unidad_base: primera.costo_unitario_base_snapshot ?? null,
    },
  ];
  const fila = variantesDeLaReceta(declaradas, [opcion], insumos, 6500)[0];
  return fila?.[canal].centavos ?? null;
}

describe('el costo de la receta base suma exacto y redondea una vez', () => {
  it('cuatro líneas de 2.4 ¢ cuestan 10 ¢, no 8', () => {
    expect(costoEnCanal(CUATRO_DE_2_4, 'aqui')).toEqual({ centavos: 10, sinCosto: 0 });
  });

  it('dos líneas de 2.5 ¢ cuestan 5 ¢, no 6', () => {
    expect(costoEnCanal(DOS_DE_2_5, 'aqui').centavos).toBe(5);
  });

  it('una línea de 4.5 ¢ cuesta 5 ¢ (medio centavo hacia arriba, como la base)', () => {
    expect(costoEnCanal(UNA_DE_4_5, 'aqui').centavos).toBe(5);
  });

  it('con costos de centavos enteros da lo de siempre: el latte, 1260 ¢ aquí y 1560 ¢ para llevar', () => {
    expect(costoEnCanal(LATTE, 'aqui').centavos).toBe(1260);
    expect(costoEnCanal(LATTE, 'llevar').centavos).toBe(1560);
  });

  it('una línea sin costo se cuenta aparte y no se vuelve cero', () => {
    const sinCosto = linea('x', 0.024, 1, { costo_linea_calculado: null });
    expect(costoEnCanal([...CUATRO_DE_2_4, sinCosto], 'aqui')).toEqual({
      centavos: 10,
      sinCosto: 1,
    });
  });
});

describe('la receta base y la tabla de variantes dicen el MISMO número', () => {
  const RECETAS = [
    ['cuatro de 2.4 ¢', CUATRO_DE_2_4],
    ['dos de 2.5 ¢', DOS_DE_2_5],
    ['una de 4.5 ¢', UNA_DE_4_5],
    ['el latte', LATTE],
  ] as const;

  it.each(RECETAS)('%s', (_nombre, lineas) => {
    expect(laTablaDice(lineas, 'aqui')).toBe(costoEnCanal(lineas, 'aqui').centavos);
    expect(laTablaDice(lineas, 'llevar')).toBe(costoEnCanal(lineas, 'llevar').centavos);
  });
});
