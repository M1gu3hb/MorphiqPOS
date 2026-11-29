import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import {
  AVISO_DEL_DESCUENTO_QUE_YA_NO_CABE,
  quitarElDescuentoQueYaNoCabe,
} from './descuento-que-ya-no-cabe.ts';

/**
 * PAR-2 · H-050 · EL DESCUENTO DEL MOSTRADOR DE TIENDA NO SE APAGA EN SILENCIO NI REAPARECE SOLO.
 *
 * En `abarrotes/Cobrar.tsx` el descuento es estado de la pantalla. Si la venta baja hasta igualarlo,
 * se dejaba de aplicar sin decirlo y, si la venta volvía a subir, reaparecía. Ahora, cuando ya no
 * cabe, se QUITA (el estado se borra) y se avisa con el aviso de «descuento quitado».
 */
const DESCUENTO = { centavos: 2_000 } as const;

describe('quitarElDescuentoQueYaNoCabe', () => {
  it('con la venta por encima del descuento: no quita ni avisa', () => {
    const quitar = vi.fn();
    const avisar = vi.fn();
    expect(quitarElDescuentoQueYaNoCabe(DESCUENTO, 2_001, true, quitar, avisar)).toBe(false);
    expect(quitar).not.toHaveBeenCalled();
    expect(avisar).not.toHaveBeenCalled();
  });

  it.each([2_000, 1_500])(
    'con la venta en %i (iguala o baja del descuento): lo quita y avisa',
    (venta) => {
      const quitar = vi.fn();
      const avisar = vi.fn();
      expect(quitarElDescuentoQueYaNoCabe(DESCUENTO, venta, true, quitar, avisar)).toBe(true);
      expect(quitar).toHaveBeenCalledTimes(1);
      expect(avisar).toHaveBeenCalledWith(AVISO_DEL_DESCUENTO_QUE_YA_NO_CABE);
    },
  );

  it('sin descuento no hace nada', () => {
    const quitar = vi.fn();
    const avisar = vi.fn();
    expect(quitarElDescuentoQueYaNoCabe(null, 0, true, quitar, avisar)).toBe(false);
    expect(quitar).not.toHaveBeenCalled();
    expect(avisar).not.toHaveBeenCalled();
  });

  it('con la venta vacía (se vació o se canceló) se descarta sin avisar: no hay qué decirle a nadie', () => {
    const quitar = vi.fn();
    const avisar = vi.fn();
    expect(quitarElDescuentoQueYaNoCabe(DESCUENTO, 0, false, quitar, avisar)).toBe(true);
    expect(quitar).toHaveBeenCalledTimes(1);
    expect(avisar).not.toHaveBeenCalled();
  });
});

describe('el mostrador de tienda usa el ayudante', () => {
  const fuente = readFileSync(resolve(__dirname, '../abarrotes/Cobrar.tsx'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

  it('lo llama desde un efecto que depende del descuento y del total, y borra el estado', () => {
    expect(fuente).toMatch(
      /useEffect\(\(\)\s*=>\s*\{\s*quitarElDescuentoQueYaNoCabe\(\s*descuento\s*,\s*sinDescuento\s*,\s*lineas\.length\s*>\s*0\s*,\s*\(\)\s*=>\s*\{?\s*setDescuento\(null\)/,
    );
  });
});
