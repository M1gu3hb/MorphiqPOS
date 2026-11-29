import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * H-017 · LA PANTALLA DE LA COTIZACIÓN PIDE EL PIN AL CONVERTIR, atada al uso.
 *
 * Contratos estáticos sobre el código SIN comentarios y recortado a la función o al bloque que
 * importa. Cada uno se validó mutando el archivo real (ver `docs/paridad-2/lotes/H-017-H-018.md`).
 */

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const cotizacion = sinComentarios(readFileSync(join(__dirname, 'Cotizacion.tsx'), 'utf8'));

const convertir = cotizacion.slice(
  cotizacion.indexOf('function convertir('),
  cotizacion.indexOf('function marcarPerdida('),
);
const pin = cotizacion.slice(
  cotizacion.indexOf('<PinDeSupervisor'),
  cotizacion.indexOf('/>', cotizacion.indexOf('<PinDeSupervisor')),
);

describe('convertir la cotización en la pantalla', () => {
  it('lleva la autorización del supervisor al comando cuando la hay', () => {
    expect(convertir).toMatch(
      /invocarComando[^;]*'\/api\/cotizacion\/convertir',\s*\{[^}]*autorizacion/,
    );
  });

  it('si el servidor rechaza por el tope, abre el PIN con el monto que ÉL dijo (no uno calculado aquí)', () => {
    expect(convertir).toMatch(/const monto = montoQuePideElPin\(fallo\);\s*if \(monto !== null\)/);
    expect(convertir).toMatch(/setPinParaConvertir\(monto\)/);
  });

  it('el PIN se pide para un descuento, por ESE monto, y al autorizar vuelve a convertir con la firma', () => {
    expect(pin).toMatch(/para="descuento"/);
    expect(pin).toMatch(/montoCentavos=\{pinParaConvertir\}/);
    expect(pin).toMatch(/convertir\(\w+\.token\)/);
  });

  it('el PIN sólo se enseña mientras hay un monto que autorizar', () => {
    expect(cotizacion).toMatch(/pinParaConvertir !== null &&/);
  });
});
