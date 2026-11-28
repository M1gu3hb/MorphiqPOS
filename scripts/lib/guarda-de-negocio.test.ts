import { describe, expect, it } from 'vitest';

import {
  CLASES_DE_NEGOCIO,
  clasificarNegocio,
  evaluarGuarda,
  leerBanderas,
  // @ts-expect-error el módulo es un .mjs sin tipos (como el resto de `scripts/lib`).
} from './guarda-de-negocio.mjs';

/**
 * PAR-2.L8 · H-024 · LA GUARDA ÚNICA DE LOS GUIONES QUE ESCRIBEN EN UNA BASE.
 *
 * En el maestro hay cuatro negocios reales y cinco demos en la misma base: un `--org` equivocado no
 * puede tocar a otro cliente. Esta guarda es pura (recibe el negocio ya leído de la base y las
 * listas de `packages/contracts/src/negocios`), así que se prueba sin base.
 */

interface Negocio {
  readonly id: string;
  readonly slug: string;
}
interface Listas {
  readonly DEMOS: readonly Negocio[];
  readonly NEGOCIOS_REALES: readonly Negocio[];
}
interface Banderas {
  org: string | null;
  aplicar: boolean;
  ensayo: boolean;
  confirmo: string[];
  negocioId: string | null;
  persona: string | null;
  entorno: string | null;
  ayuda: boolean;
  prohibidas: string[];
}
interface Guion {
  readonly nombre: string;
  readonly clases: readonly string[];
  readonly destruyeDinero?: boolean;
  readonly exigeNegocioId?: boolean;
}
type Veredicto = { ok: true; aplicar: boolean } | { ok: false; codigo: string; mensaje: string };

const leer = leerBanderas as (argv: string[]) => Banderas;
const clasificar = clasificarNegocio as (
  negocio: Negocio,
  listas: Listas,
) => { clase: string; incoherencia: string | null };
const evaluar = evaluarGuarda as (entrada: {
  guion: Guion;
  banderas: Banderas;
  negocio: Negocio | null;
  clase: string;
  incoherencia: string | null;
  opera: boolean;
}) => Veredicto;

const LISTAS: Listas = {
  DEMOS: [{ id: 'd1000000-0000-4000-8000-000000000001', slug: 'demo-acople-tienda' }],
  NEGOCIOS_REALES: [
    { id: 'aefc918b-5303-4ae7-a1b1-7c8e03105852', slug: 'mh-restaurante' },
    { id: '10000000-0000-4000-8000-000000000003', slug: 'demo-cafe-jacaranda' },
  ],
};
const ID_NUEVO = '99999999-0000-4000-8000-000000000009';

const DESTRUCTIVO: Guion = {
  nombre: 'dejar-en-ceros',
  clases: ['demo', 'nuevo'],
  destruyeDinero: true,
};
const SUAVE: Guion = { nombre: 'renombrar-aparatos', clases: ['demo', 'nuevo', 'real'] };

function veredicto(
  guion: Guion,
  argv: string[],
  negocio: Negocio | null,
  extra: { opera?: boolean } = {},
): Veredicto {
  const clasificado =
    negocio === null ? { clase: 'nuevo', incoherencia: null } : clasificar(negocio, LISTAS);
  return evaluar({
    guion,
    banderas: leer(argv),
    negocio,
    clase: clasificado.clase,
    incoherencia: clasificado.incoherencia,
    opera: extra.opera ?? false,
  });
}

const NUEVO: Negocio = { id: ID_NUEVO, slug: 'cliente-nuevo' };
const DEMO: Negocio = LISTAS.DEMOS[0]!;
const REAL: Negocio = LISTAS.NEGOCIOS_REALES[0]!;

describe('leerBanderas', () => {
  it('junta --confirmo repetido y deja --aplicar en falso por omisión', () => {
    const b = leer(['--org', 'a', '--confirmo', 'a', '--confirmo', 'a']);
    expect(b.org).toBe('a');
    expect(b.confirmo).toEqual(['a', 'a']);
    expect(b.aplicar).toBe(false);
  });

  it('un valor que parece otra bandera no se toma como valor', () => {
    expect(leer(['--org', '--aplicar']).org).toBeNull();
  });

  it('--ayuda se reconoce sin necesitar --org', () => {
    expect(leer(['--ayuda']).ayuda).toBe(true);
    expect(leer(['--org', 'a']).ayuda).toBe(false);
  });

  it('marca como prohibidas las banderas que ya no existen o que llevarían un PIN', () => {
    expect(leer(['--org', 'a', '--en-serio']).prohibidas).toEqual(['--en-serio']);
    expect(leer(['--org', 'a', '--pin', '1234']).prohibidas).toEqual(['--pin']);
  });
});

describe('clasificarNegocio', () => {
  it('reconoce una demo, un real y uno nuevo por ID', () => {
    expect(clasificar(DEMO, LISTAS).clase).toBe('demo');
    expect(clasificar(REAL, LISTAS).clase).toBe('real');
    expect(clasificar(NUEVO, LISTAS).clase).toBe('nuevo');
  });

  it('un real con slug `demo-` sigue siendo real (el prefijo no decide)', () => {
    const jacaranda = LISTAS.NEGOCIOS_REALES[1]!;
    expect(clasificar(jacaranda, LISTAS).clase).toBe('real');
  });

  it('el slug de un real con el ID de otro es incoherente y se trata como real', () => {
    const r = clasificar({ id: ID_NUEVO, slug: 'mh-restaurante' }, LISTAS);
    expect(r.clase).toBe('real');
    expect(r.incoherencia).toMatch(/mh-restaurante/);
  });

  it('el ID de un real con otro slug (renombrado) es incoherente y se trata como real', () => {
    const r = clasificar({ id: REAL.id, slug: 'otro-nombre' }, LISTAS);
    expect(r.clase).toBe('real');
    expect(r.incoherencia).not.toBeNull();
  });

  it('expone las tres clases', () => {
    expect([...(CLASES_DE_NEGOCIO as readonly string[])].sort()).toEqual(['demo', 'nuevo', 'real']);
  });
});

describe('evaluarGuarda · sin --org', () => {
  it('se niega y dice cómo se usa', () => {
    const v = veredicto(SUAVE, [], null);
    expect(v).toMatchObject({ ok: false, codigo: 'FALTA_ORG' });
    expect(v.ok ? '' : v.mensaje).toMatch(/--org <slug>/);
  });
});

describe('evaluarGuarda · el modo', () => {
  it('sin --aplicar es ensayo', () => {
    expect(veredicto(SUAVE, ['--org', 'cliente-nuevo'], NUEVO)).toEqual({
      ok: true,
      aplicar: false,
    });
  });

  it('--aplicar sin --confirmo se niega', () => {
    const v = veredicto(SUAVE, ['--org', 'cliente-nuevo', '--aplicar'], NUEVO);
    expect(v).toMatchObject({ ok: false, codigo: 'FALTA_CONFIRMO' });
  });

  it('--aplicar con --confirmo de OTRO slug se niega', () => {
    const v = veredicto(
      SUAVE,
      ['--org', 'cliente-nuevo', '--aplicar', '--confirmo', 'otro'],
      NUEVO,
    );
    expect(v).toMatchObject({ ok: false, codigo: 'CONFIRMO_NO_COINCIDE' });
  });

  it('un --confirmo bueno y otro malo juntos se niegan (todos tienen que ser idénticos)', () => {
    const v = veredicto(
      SUAVE,
      ['--org', 'cliente-nuevo', '--aplicar', '--confirmo', 'cliente-nuevo', '--confirmo', 'x'],
      NUEVO,
    );
    expect(v).toMatchObject({ ok: false, codigo: 'CONFIRMO_NO_COINCIDE' });
  });

  it('--aplicar con su --confirmo idéntico escribe', () => {
    const v = veredicto(
      SUAVE,
      ['--org', 'cliente-nuevo', '--aplicar', '--confirmo', 'cliente-nuevo'],
      NUEVO,
    );
    expect(v).toEqual({ ok: true, aplicar: true });
  });

  it('--ensayo con --aplicar se niega (no se sabe qué se quiso)', () => {
    const v = veredicto(
      SUAVE,
      ['--org', 'cliente-nuevo', '--aplicar', '--ensayo', '--confirmo', 'cliente-nuevo'],
      NUEVO,
    );
    expect(v).toMatchObject({ ok: false, codigo: 'ENSAYO_Y_APLICAR' });
  });

  it('una bandera prohibida se niega aunque todo lo demás cuadre', () => {
    const v = veredicto(SUAVE, ['--org', 'cliente-nuevo', '--en-serio'], NUEVO);
    expect(v).toMatchObject({ ok: false, codigo: 'BANDERA_PROHIBIDA' });
  });
});

describe('evaluarGuarda · quién es el negocio', () => {
  it('un negocio real se niega en un guion que borra dinero, también en ensayo', () => {
    const v = veredicto(DESTRUCTIVO, ['--org', 'mh-restaurante'], REAL);
    expect(v).toMatchObject({ ok: false, codigo: 'CLASE_NO_PERMITIDA' });
  });

  it('un negocio real con slug `demo-` se niega igual', () => {
    const jacaranda = LISTAS.NEGOCIOS_REALES[1]!;
    const v = veredicto(DESTRUCTIVO, ['--org', 'demo-cafe-jacaranda'], jacaranda);
    expect(v).toMatchObject({ ok: false, codigo: 'CLASE_NO_PERMITIDA' });
  });

  it('un guion para negocios reales se niega con una demo (y al revés)', () => {
    const soloReales: Guion = { nombre: 'x', clases: ['real'] };
    expect(veredicto(soloReales, ['--org', DEMO.slug], DEMO)).toMatchObject({
      ok: false,
      codigo: 'CLASE_NO_PERMITIDA',
    });
    const soloDemos: Guion = { nombre: 'y', clases: ['demo'] };
    expect(veredicto(soloDemos, ['--org', REAL.slug], REAL)).toMatchObject({
      ok: false,
      codigo: 'CLASE_NO_PERMITIDA',
    });
  });

  it('un negocio incoherente (slug de uno, ID de otro) se niega siempre', () => {
    const raro = { id: ID_NUEVO, slug: 'mh-restaurante' };
    const v = veredicto(SUAVE, ['--org', 'mh-restaurante'], raro);
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_INCOHERENTE' });
  });

  it('un slug que no existe en la base se niega', () => {
    const v = evaluar({
      guion: SUAVE,
      banderas: leer(['--org', 'no-existe']),
      negocio: null,
      clase: 'nuevo',
      incoherencia: null,
      opera: false,
    });
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_NO_EXISTE' });
  });
});

describe('evaluarGuarda · lo que borra dinero', () => {
  const base = ['--org', 'cliente-nuevo', '--aplicar', '--confirmo', 'cliente-nuevo'];

  it('exige --negocio-id al aplicar', () => {
    expect(veredicto(DESTRUCTIVO, base, NUEVO)).toMatchObject({
      ok: false,
      codigo: 'FALTA_NEGOCIO_ID',
    });
  });

  it('se niega con el --negocio-id de otro negocio', () => {
    const v = veredicto(DESTRUCTIVO, [...base, '--negocio-id', REAL.id], NUEVO);
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_ID_NO_COINCIDE' });
  });

  it('con el --negocio-id correcto escribe (sin importar mayúsculas)', () => {
    const v = veredicto(DESTRUCTIVO, [...base, '--negocio-id', ID_NUEVO.toUpperCase()], NUEVO);
    expect(v).toEqual({ ok: true, aplicar: true });
  });

  it('en ensayo no hace falta --negocio-id', () => {
    expect(veredicto(DESTRUCTIVO, ['--org', 'cliente-nuevo'], NUEVO)).toEqual({
      ok: true,
      aplicar: false,
    });
  });

  it('un negocio que ya opera se niega con todo en regla, también en ensayo', () => {
    const completo = [...base, '--negocio-id', ID_NUEVO];
    expect(veredicto(DESTRUCTIVO, completo, NUEVO, { opera: true })).toMatchObject({
      ok: false,
      codigo: 'YA_OPERA',
    });
    expect(
      veredicto(DESTRUCTIVO, ['--org', 'cliente-nuevo'], NUEVO, { opera: true }),
    ).toMatchObject({ ok: false, codigo: 'YA_OPERA' });
  });

  it('un guion que no borra dinero no mira si opera', () => {
    expect(veredicto(SUAVE, ['--org', 'cliente-nuevo'], NUEVO, { opera: true })).toEqual({
      ok: true,
      aplicar: false,
    });
  });

  it('exigeNegocioId lo pide sin que el guion borre dinero (quitar el bloqueo)', () => {
    const quitar: Guion = { nombre: 'operacion-real', clases: ['nuevo'], exigeNegocioId: true };
    expect(veredicto(quitar, base, NUEVO)).toMatchObject({ ok: false, codigo: 'FALTA_NEGOCIO_ID' });
  });
});
