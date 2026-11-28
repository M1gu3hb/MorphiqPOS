import { folioVisible, type ConFolios } from '@morphiqpos/domain/venta';
import { describe, expect, it } from 'vitest';

import { folioDelTurno } from '../cafeteria/folio-del-turno.ts';

/**
 * A-65 · R1 · REGLA: sin prefijo, cada pantalla y papel que el lote tocó pinta EXACTAMENTE lo que
 * pintaba en `paridad-2`. Cada fila es un sitio: cómo lo decía antes (`antes`) y cómo lo dice hoy
 * (`hoy`, con los mismos argumentos que usa el sitio).
 */
const SIN_PREFIJO: readonly (ConFolios | null)[] = [
  null,
  {},
  { folios: null },
  { folios: {} },
  { folios: { prefijo: null } },
  { folios: { prefijo: '' } },
  { folios: { prefijo: 'x' } },
];

interface Sitio {
  readonly sitio: string;
  readonly antes: string;
  readonly hoy: (config: ConFolios | null) => string;
}

const SITIOS: readonly Sitio[] = [
  {
    sitio: 'ticket de la caja de ferretería',
    antes: 'A-12',
    hoy: (c) => folioVisible('A', '12', c),
  },
  { sitio: 'nota de ferretería', antes: 'NOT-7', hoy: (c) => folioVisible(null, 'NOT-7', c) },
  {
    sitio: 'cotización de ferretería',
    antes: 'COT-31',
    hoy: (c) => folioVisible(null, 'COT-31', c),
  },
  {
    sitio: 'remisión de ferretería',
    antes: 'REM-114',
    hoy: (c) => folioVisible(null, 'REM-114', c),
  },
  {
    sitio: 'corte de abarrotes (histórico)',
    antes: 'CC-3',
    hoy: (c) => folioVisible('CC', '3', c),
  },
  {
    sitio: 'turno de cafetería (historial)',
    antes: '12',
    hoy: (c) => folioDelTurno({ serie: 'CC', folio: '12' }, c),
  },
  {
    sitio: 'turno de cafetería sin serie',
    antes: '12',
    hoy: (c) => folioDelTurno({ folio: '12' }, c),
  },
  {
    sitio: 'cierre de turno de cafetería',
    antes: 'CC-12',
    hoy: (c) => folioVisible('CC', '12', c),
  },
  { sitio: 'cobro de estética', antes: 'A-5', hoy: (c) => folioVisible(null, 'A-5', c) },
  { sitio: 'corte de mostrador (turno)', antes: 'CC-2', hoy: (c) => folioVisible(null, 'CC-2', c) },
  { sitio: 'corte de salón', antes: 'CC-9', hoy: (c) => folioVisible(null, 'CC-9', c) },
];

describe('A-65 · sin prefijo nada cambia (una fila por pantalla o papel tocado)', () => {
  for (const { sitio, antes, hoy } of SITIOS) {
    it(`${sitio}: sigue diciendo «${antes}»`, () => {
      for (const config of SIN_PREFIJO) {
        expect(hoy(config), JSON.stringify(config)).toBe(antes);
      }
    });
  }
});
