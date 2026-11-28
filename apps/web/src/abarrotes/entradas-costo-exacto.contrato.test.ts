import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { sinComentarios } from '../configuracion/inventario/escanear.ts';

/**
 * PAR-2 · H-022 · EL CABLEADO DE «ENTRADAS» CON EL COSTO EXACTO.
 *
 * `aviso-de-costo.test.ts` prueba la cuenta; esta prueba ata que la pantalla le entregue el
 * costo anterior SIN tocarlo: tal cual lo sirve el puente (`costoAnteriorDelInsumo`) o el
 * sugerido (`costoAnteriorDelSugerido`) y que el aviso salga de `avisoDeCosto`. Un costo
 * multiplicado por 100 —o cambiado por `null`— pasaba con todo en verde porque la pantalla
 * no se puede montar en una prueba de unidad. Se lee el CÓDIGO (sin comentarios).
 */
const CODIGO = sinComentarios(
  readFileSync(fileURLToPath(new URL('./Entradas.tsx', import.meta.url)), 'utf8'),
);

/** Las líneas de código del archivo, sin sangría. */
const LINEAS = CODIGO.split('\n').map((linea) => linea.trim());

describe('Entradas entrega el costo anterior sin tocarlo', () => {
  it('el insumo del catálogo pasa por costoAnteriorDelInsumo, tal cual', () => {
    expect(LINEAS).toContain(
      'costoAnteriorDmc: costoAnteriorDelInsumo(insumo.costo_por_unidad_base),',
    );
  });

  it('el renglón del sugerido pasa por costoAnteriorDelSugerido, tal cual', () => {
    expect(CODIGO).toMatch(
      /costoAnteriorDmc:\s*costoAnteriorDelSugerido\(\s*renglon\.costoUnitarioCentavos,\s*renglon\.costoExactoDmc,?\s*\)/,
    );
  });

  it('el aviso de cada renglón sale de avisoDeCosto con el renglón entero', () => {
    expect(LINEAS).toContain('aviso: avisoDeCosto(linea),');
  });

  it('la pantalla no lleva su propia cuenta del aviso', () => {
    expect(CODIGO).not.toMatch(/SUBIDA_QUE_AVISA|subida\s*=|costoAnteriorCentavos/);
  });
});
