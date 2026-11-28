import { describe, expect, it } from 'vitest';

import { folioDelTurno } from './folio-del-turno.ts';

const CON_PREFIJO = { folios: { prefijo: 'ZZ' } };

describe('R1 · el folio del turno en el historial de cafetería', () => {
  it('sin prefijo dice lo que decía en paridad-2: el número a secas, aunque el puente traiga la serie', () => {
    expect(folioDelTurno({ serie: 'CC', folio: '12' }, null)).toBe('12');
    expect(folioDelTurno({ serie: 'CC', folio: '12' }, { folios: { prefijo: null } })).toBe('12');
    expect(folioDelTurno({ serie: 'CC', folio: '12' }, { folios: { prefijo: '' } })).toBe('12');
    expect(folioDelTurno({ folio: '12' }, null)).toBe('12');
    expect(folioDelTurno({ serie: 'CC', folio: null }, null)).toBe('');
  });

  it('con prefijo el turno se lee como corte del negocio', () => {
    expect(folioDelTurno({ serie: 'CC', folio: '12' }, CON_PREFIJO)).toBe('ZZC-0012');
  });
});
