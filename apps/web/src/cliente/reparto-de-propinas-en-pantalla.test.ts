import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PAQUETES, repartoDePropinasEn } from '@morphiqpos/contracts';
import { describe, expect, it } from 'vitest';

import { repartoDePropinasSeEnseña } from '../../heredado/utils/tipsUtils.js';

/**
 * PAR-2 · L9C (segunda vuelta) · «LIQUIDAR» SÓLO DONDE EL SERVIDOR LIQUIDA.
 *
 * `propinas.liquidar` y `propinas.guardar_esquema` sólo contestan al giro con esquema de reparto.
 * Cafetería y estética tienen propinas (se ven, se piden pendientes) pero no ese reparto: ahí la
 * pantalla no enseña el botón. Decide con la misma lista que el servidor (`repartoDePropinasEn`).
 */
describe('repartoDePropinasSeEnseña · lo mismo que el servidor', () => {
  for (const paquete of PAQUETES) {
    it(`${paquete}: ${repartoDePropinasEn(paquete) ? 'enseña' : 'no enseña'} Liquidar`, () => {
      expect(repartoDePropinasSeEnseña({ paquete_modo: paquete })).toBe(
        repartoDePropinasEn(paquete),
      );
    });
  }

  it('cafetería y estética no lo enseñan aunque tengan propinas', () => {
    expect(repartoDePropinasSeEnseña({ paquete_modo: 'cafeteria' })).toBe(false);
    expect(repartoDePropinasSeEnseña({ paquete_modo: 'estetica' })).toBe(false);
  });

  it('apagar las propinas apaga también el reparto', () => {
    expect(
      repartoDePropinasSeEnseña({ paquete_modo: 'restaurante', propinas_activas: false }),
    ).toBe(false);
  });

  it('mientras la configuración no ha llegado, lo estricto: no se enseña', () => {
    expect(repartoDePropinasSeEnseña(null)).toBe(false);
    expect(repartoDePropinasSeEnseña(undefined)).toBe(false);
  });
});

const RAIZ = fileURLToPath(new URL('../../heredado/components/', import.meta.url));
const sinComentarios = (t: string) =>
  t
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/^\s*\/\/.*$/gm, '');

describe('los tres botones «Liquidar» y su diálogo cuelgan de repartoDePropinasSeEnseña', () => {
  /** El hueco entre la compuerta y la etiqueta del botón, sin cruzar el cierre de otra compuerta. */
  const SIN_CERRAR = String.raw`(?:(?!\) : null\})[\s\S])*?`;
  const casos = [
    [
      'propinas/PropinasDashboardSection.jsx',
      new RegExp(
        String.raw`\{puedeRepartir \? \(\s*<Button` +
          SIN_CERRAR +
          String.raw`Liquidar\s*</Button>\s*\) : null\}`,
      ),
    ],
    [
      'propinas/PropinasRegistros.jsx',
      new RegExp(
        String.raw`\{puedeRepartir \? \(\s*<Button` +
          SIN_CERRAR +
          String.raw`Liquidar propinas\s*</Button>\s*\) : null\}`,
      ),
    ],
    [
      'caja/PropinasDelCorte.jsx',
      new RegExp(
        String.raw`!puedeRepartir \? null : m\.meseroId \? \(\s*<Button` +
          SIN_CERRAR +
          String.raw`Liquidar\s*</Button>`,
      ),
    ],
  ] as const;

  it.each(casos)('%s: el botón sólo se pinta si hay reparto', (archivo, compuerta) => {
    const texto = sinComentarios(readFileSync(join(RAIZ, archivo), 'utf8'));
    expect(texto).toMatch(/const puedeRepartir = repartoDePropinasSeEnseña\(config\)/);
    expect(texto).toMatch(compuerta);
  });

  it.each(casos)('%s: el diálogo de liquidar tampoco se monta sin reparto', (archivo) => {
    const texto = sinComentarios(readFileSync(join(RAIZ, archivo), 'utf8'));
    expect(texto).toMatch(
      /\{puedeRepartir \? \(\s*<LiquidarPropinasDialog[\s\S]*?\/>\s*\) : null\}/,
    );
  });
});
