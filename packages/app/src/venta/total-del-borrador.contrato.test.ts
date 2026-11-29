import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * H-036 · EL TOTAL GUARDADO DE UN BORRADOR DE MOSTRADOR.
 *
 * `ordenes.total_centavos` de un borrador sólo se anota al descontar o al cobrar; un cambio de líneas
 * lo deja viejo. Se revisaron los lectores del total guardado (ver `docs/paridad-2/lotes/LOTE-9.md`):
 * los reportes y el corte lo leen de órdenes cobradas, y el único que sirve el total de una venta que
 * nació borrador es el apartado y retomado de ventas (`suspender.ts`), que lo COTIZA desde las líneas
 * al apartarla y escribe ese total en el mismo UPDATE que la aparta. Esto ata esa propiedad.
 */

const RAIZ = join(__dirname, '..', '..', '..', '..');
const sinComentarios = (c: string): string =>
  c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const suspender = sinComentarios(
  readFileSync(join(RAIZ, 'packages/app/src/venta/suspender.ts'), 'utf8'),
);

describe('H-036 · una venta apartada sale con el total cotizado de sus líneas', () => {
  it('cotiza desde las líneas ANTES de escribir el apartado', () => {
    const cotiza = suspender.search(
      /cotizar\(\s*ctx\.tx,\s*organizacionId,\s*entrada\.ordenId\s*\)/,
    );
    const aparta = suspender.search(/estado:\s*'suspendida'/);
    expect(cotiza).toBeGreaterThan(-1);
    expect(aparta).toBeGreaterThan(cotiza);
  });

  it('el mismo UPDATE que la aparta anota el total cotizado', () => {
    const objeto = /\.set\(\{\s*estado:\s*'suspendida'([\s\S]*?)\}\)/.exec(suspender)?.[1] ?? '';
    expect(objeto).toMatch(/total_centavos:\s*totales\.totalCentavos/);
  });
});
