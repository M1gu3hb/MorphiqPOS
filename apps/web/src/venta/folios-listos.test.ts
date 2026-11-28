import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { foliosListos } from './folios-listos.ts';

describe('R4 · el papel espera a que llegue la configuración del negocio', () => {
  it('mientras la configuración carga, el prefijo aún no se sabe', () => {
    expect(foliosListos({ isLoading: true })).toBe(false);
  });

  it('cargada, sin proveedor o sin dato de carga, se puede armar', () => {
    expect(foliosListos({ isLoading: false })).toBe(true);
    expect(foliosListos({})).toBe(true);
    expect(foliosListos(undefined)).toBe(true);
  });

  it('CorteEnPdf no pide ni arma la hoja antes de que estén listos los folios', () => {
    const fuente = readFileSync(
      fileURLToPath(new URL('../corte/CorteEnPdf.tsx', import.meta.url)),
      'utf8',
    );
    const efecto = fuente.slice(fuente.indexOf('useEffect(() => {'));
    const guarda = efecto.indexOf('if (!listos) return');
    expect(guarda).toBeGreaterThan(-1);
    expect(guarda).toBeLessThan(efecto.indexOf('/api/caja/hoja-del-corte'));
    expect(efecto).toMatch(/\[sesionCajaId, listos\]/);
  });
});
