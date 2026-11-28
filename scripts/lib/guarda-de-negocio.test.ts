import { describe, expect, it } from 'vitest';

import {
  CLASES_DE_NEGOCIO,
  clasificarNegocio,
  evaluarGuarda,
  leerBanderas,
  operaYa,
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
  readonly NEGOCIOS_EN_ARRANQUE: readonly Negocio[];
}
interface Declaracion {
  readonly declarado?: string | null;
  readonly baseLocal?: boolean;
}
interface Banderas {
  org: string | null;
  aplicar: boolean;
  ensayo: boolean;
  confirmo: string[];
  negocioId: string | null;
  persona: string | null;
  perfil: string | null;
  negocioEnArranque: string | null;
  repetidas: string[];
  entorno: string | null;
  ayuda: boolean;
  prohibidas: string[];
}
interface Guion {
  readonly nombre: string;
  readonly clases: readonly string[];
  readonly destruyeDinero?: boolean;
  readonly exigeNegocioId?: boolean;
  readonly exigeNegocioIdEnReal?: boolean;
}
type Veredicto = { ok: true; aplicar: boolean } | { ok: false; codigo: string; mensaje: string };

const leer = leerBanderas as (argv: string[]) => Banderas;
const clasificar = clasificarNegocio as (
  negocio: Negocio,
  listas: Listas,
  declaracion?: Declaracion,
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
  NEGOCIOS_EN_ARRANQUE: [{ id: '99999999-0000-4000-8000-000000000009', slug: 'cliente-nuevo' }],
};
const ID_NUEVO = '99999999-0000-4000-8000-000000000009';
const ID_SUELTO = '88888888-0000-4000-8000-000000000008';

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
  extra: { opera?: boolean } & Declaracion = {},
): Veredicto {
  const clasificado =
    negocio === null
      ? { clase: 'desconocido', incoherencia: null }
      : clasificar(negocio, LISTAS, extra);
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
/** Una organización que no está en ninguna lista: la que quedó de un cliente anterior, por ejemplo. */
const SUELTO: Negocio = { id: ID_SUELTO, slug: 'organizacion-vieja' };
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

  it('expone las clases, con la de lo que no se conoce', () => {
    expect([...(CLASES_DE_NEGOCIO as readonly string[])].sort()).toEqual([
      'demo',
      'desconocido',
      'nuevo',
      'real',
    ]);
  });

  it('H-031 · lo que no está en ninguna lista es DESCONOCIDO, no nuevo', () => {
    expect(clasificar(SUELTO, LISTAS).clase).toBe('desconocido');
    expect(clasificar(SUELTO, LISTAS, { baseLocal: true }).clase).toBe('desconocido');
  });

  it('H-031 · «nuevo» sólo si se declaró por ID en NEGOCIOS_EN_ARRANQUE', () => {
    expect(clasificar(NUEVO, LISTAS).clase).toBe('nuevo');
    const sinLista = { ...LISTAS, NEGOCIOS_EN_ARRANQUE: [] };
    expect(clasificar(NUEVO, sinLista).clase).toBe('desconocido');
  });

  it('H-031 · el ID declarado cuenta aunque cambien las mayúsculas', () => {
    const r = clasificar({ ...NUEVO, id: ID_NUEVO.toUpperCase() }, LISTAS);
    expect(r.clase).toBe('nuevo');
  });

  it('H-031 · --negocio-en-arranque <ID> lo vuelve nuevo sólo en una base local', () => {
    const local = clasificar(SUELTO, LISTAS, { declarado: ID_SUELTO, baseLocal: true });
    expect(local).toEqual({ clase: 'nuevo', incoherencia: null });
    const ajena = clasificar(SUELTO, LISTAS, { declarado: ID_SUELTO, baseLocal: false });
    expect(ajena.clase).not.toBe('nuevo');
    expect(ajena.incoherencia).toMatch(/base local/);
  });

  it('H-031 · --negocio-en-arranque con el ID de otro negocio no declara nada', () => {
    const r = clasificar(SUELTO, LISTAS, { declarado: ID_NUEVO, baseLocal: true });
    expect(r.clase).not.toBe('nuevo');
    expect(r.incoherencia).toMatch(/--negocio-en-arranque/);
  });

  it('H-031 · --negocio-en-arranque no vuelve «nuevo» a un real ni a una demo', () => {
    expect(clasificar(REAL, LISTAS, { declarado: REAL.id, baseLocal: true }).clase).toBe('real');
    expect(clasificar(DEMO, LISTAS, { declarado: DEMO.id, baseLocal: true }).clase).toBe('demo');
  });

  it('el ID y el slug de las listas se comparan sin importar mayúsculas (M10)', () => {
    const r = clasificar({ id: REAL.id.toUpperCase(), slug: REAL.slug.toUpperCase() }, LISTAS);
    expect(r).toEqual({ clase: 'real', incoherencia: null });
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
      clase: 'desconocido',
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

/** Las clases que declara cada uno de los siete guiones (se leen de sus `GUION`; aquí, sus formas). */
const LOS_SIETE: readonly Guion[] = [
  { nombre: 'configurar-produccion', clases: ['demo', 'nuevo'] },
  { nombre: 'dejar-en-ceros', clases: ['demo', 'nuevo'], destruyeDinero: true },
  { nombre: 'dia-cero', clases: ['demo', 'nuevo'], destruyeDinero: true },
  { nombre: 'limpiar-ventas-de-prueba', clases: ['demo', 'nuevo'], destruyeDinero: true },
  { nombre: 'marcar-plataforma', clases: ['demo', 'nuevo', 'real'], exigeNegocioIdEnReal: true },
  { nombre: 'operacion-real', clases: ['demo', 'nuevo', 'real'] },
  { nombre: 'renombrar-aparatos', clases: ['demo', 'nuevo', 'real'], exigeNegocioIdEnReal: true },
];

describe('H-031 · evaluarGuarda · un negocio desconocido se niega en los siete guiones', () => {
  it.each(LOS_SIETE)('$nombre · en ensayo', (guion) => {
    const v = veredicto(guion, ['--org', SUELTO.slug], SUELTO);
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_DESCONOCIDO' });
  });

  it.each(LOS_SIETE)('$nombre · aplicando con todo en regla', (guion) => {
    const completo = [
      '--org',
      SUELTO.slug,
      '--aplicar',
      '--confirmo',
      SUELTO.slug,
      '--negocio-id',
      SUELTO.id,
    ];
    const v = veredicto(guion, completo, SUELTO);
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_DESCONOCIDO' });
  });

  it('el mensaje dice cómo se declara', () => {
    const v = veredicto(LOS_SIETE[1]!, ['--org', SUELTO.slug], SUELTO);
    expect(v.ok).toBe(false);
    if (!v.ok) {
      expect(v.mensaje).toMatch(/NEGOCIOS_EN_ARRANQUE/);
      expect(v.mensaje).toMatch(/--negocio-en-arranque/);
      expect(v.mensaje).toContain(SUELTO.id);
    }
  });

  it('declarado en arranque y en base local, se sirve', () => {
    const v = veredicto(LOS_SIETE[1]!, ['--org', SUELTO.slug], SUELTO, {
      declarado: SUELTO.id,
      baseLocal: true,
    });
    expect(v).toEqual({ ok: true, aplicar: false });
  });

  it('declarado en arranque fuera de una base local, se niega por incoherente', () => {
    const v = veredicto(LOS_SIETE[1]!, ['--org', SUELTO.slug], SUELTO, {
      declarado: SUELTO.id,
      baseLocal: false,
    });
    expect(v).toMatchObject({ ok: false, codigo: 'NEGOCIO_INCOHERENTE' });
  });
});

describe('H-5 · lo que se escribe sobre un negocio real exige además --negocio-id', () => {
  const suave: Guion = {
    nombre: 'marcar-plataforma',
    clases: ['demo', 'nuevo', 'real'],
    exigeNegocioIdEnReal: true,
  };
  const sobreReal = ['--org', REAL.slug, '--aplicar', '--confirmo', REAL.slug];

  it('sobre un real, sin --negocio-id se niega', () => {
    expect(veredicto(suave, sobreReal, REAL)).toMatchObject({
      ok: false,
      codigo: 'FALTA_NEGOCIO_ID',
    });
  });

  it('sobre un real, con su --negocio-id se sirve', () => {
    expect(veredicto(suave, [...sobreReal, '--negocio-id', REAL.id], REAL)).toEqual({
      ok: true,
      aplicar: true,
    });
  });

  it('sobre un negocio que no es real no lo pide', () => {
    const nuevo = ['--org', NUEVO.slug, '--aplicar', '--confirmo', NUEVO.slug];
    expect(veredicto(suave, nuevo, NUEVO)).toEqual({ ok: true, aplicar: true });
  });
});

describe('H-8 · un parámetro repetido se rechaza', () => {
  it.each([
    ['--org', ['--org', 'a', '--org', 'b']],
    ['--org idéntico', ['--org', 'a', '--org', 'a']],
    ['--negocio-id', ['--org', 'a', '--negocio-id', ID_NUEVO, '--negocio-id', REAL.id]],
    ['--persona', ['--org', 'a', '--persona', 'X', '--persona', 'Y']],
    ['--perfil', ['--org', 'a', '--perfil', 'p.json', '--perfil', 'q.json']],
    [
      '--negocio-en-arranque',
      ['--org', 'a', '--negocio-en-arranque', ID_NUEVO, '--negocio-en-arranque', REAL.id],
    ],
  ])('%s', (nombre, argv) => {
    const banderas = leer(argv as string[]);
    expect(banderas.repetidas).toContain(String(nombre).split(' ')[0]!.replace('--', ''));
    const v = evaluar({
      guion: LOS_SIETE[1]!,
      banderas,
      negocio: NUEVO,
      clase: 'nuevo',
      incoherencia: null,
      opera: false,
    });
    expect(v).toMatchObject({ ok: false, codigo: 'PARAMETRO_REPETIDO' });
  });

  it('un --confirmo repetido y distinto se niega (el repetido idéntico se tolera)', () => {
    const base = ['--org', 'cliente-nuevo', '--aplicar'];
    expect(
      veredicto(SUAVE, [...base, '--confirmo', 'cliente-nuevo', '--confirmo', 'otro'], NUEVO),
    ).toMatchObject({ ok: false, codigo: 'CONFIRMO_NO_COINCIDE' });
    expect(
      veredicto(
        SUAVE,
        [...base, '--confirmo', 'cliente-nuevo', '--confirmo', 'cliente-nuevo'],
        NUEVO,
      ),
    ).toEqual({ ok: true, aplicar: true });
  });

  it('--negocio-en-arranque se lee como bandera', () => {
    expect(leer(['--org', 'a', '--negocio-en-arranque', ID_NUEVO]).negocioEnArranque).toBe(
      ID_NUEVO,
    );
    expect(leer(['--org', 'a']).negocioEnArranque).toBeNull();
  });
});

describe('M8 · --org vacío se rechaza en la decisión, no sólo porque la base no lo halle', () => {
  it('con un negocio ya leído y --org vacío, FALTA_ORG', () => {
    const v = evaluar({
      guion: SUAVE,
      banderas: leer(['--org', '']),
      negocio: NUEVO,
      clase: 'nuevo',
      incoherencia: null,
      opera: false,
    });
    expect(v).toMatchObject({ ok: false, codigo: 'FALTA_ORG' });
  });
});

describe('H4 · «ya opera» distingue el error de dominio de cualquier otro', () => {
  class ErrorDeDominioDePrueba extends Error {}
  const opera = operaYa as (
    exigirQueNoOpere: () => Promise<void>,
    claseDeDominio: new (...args: never[]) => Error,
  ) => Promise<boolean>;

  it('si la consulta no se niega, no opera', async () => {
    await expect(opera(() => Promise.resolve(), ErrorDeDominioDePrueba)).resolves.toBe(false);
  });

  it('si la consulta se niega con el error de dominio, opera', async () => {
    const niega = () => Promise.reject(new ErrorDeDominioDePrueba('ya opera'));
    await expect(opera(niega, ErrorDeDominioDePrueba)).resolves.toBe(true);
  });

  it('cualquier otro error (una caída, un permiso) se propaga con su mensaje: no es «ya opera»', async () => {
    const cae = () => Promise.reject(new Error('connection terminated'));
    await expect(opera(cae, ErrorDeDominioDePrueba)).rejects.toThrow('connection terminated');
  });
});

describe('PAR-2.L8 · segunda vuelta · B-11 y G18 · los demás parámetros con valor tampoco se repiten', () => {
  it.each([
    ['--desde', ['--org', 'a', '--desde', '2026-01-01', '--desde', '2026-02-01']],
    ['--ventas', ['--org', 'a', '--ventas', '3', '--ventas', '4']],
    ['--mesa', ['--org', 'a', '--mesa', '1', '--mesa', '2']],
    ['--motivo', ['--org', 'a', '--motivo', 'uno', '--motivo', 'otro']],
    ['--entorno', ['--org', 'a', '--entorno', 'a.env', '--entorno', 'b.env']],
  ])('%s repetido se niega', (nombre, argv) => {
    const banderas = leer(argv as string[]);
    expect(banderas.repetidas).toContain(String(nombre).replace('--', ''));
    const v = evaluar({
      guion: LOS_SIETE[1]!,
      banderas,
      negocio: NUEVO,
      clase: 'nuevo',
      incoherencia: null,
      opera: false,
    });
    expect(v).toMatchObject({ ok: false, codigo: 'PARAMETRO_REPETIDO' });
  });

  it('dicho una sola vez, cada uno pasa', () => {
    const banderas = leer([
      '--org',
      'a',
      '--desde',
      'x',
      '--ventas',
      '3',
      '--mesa',
      '1',
      '--motivo',
      'm',
    ]);
    expect(banderas.repetidas).toEqual([]);
  });
});

describe('PAR-2.L8 · segunda vuelta · G09 · el slug de una lista con el ID de otro es una incoherencia', () => {
  it('una organización con el slug de una demo pero otro ID no se clasifica como demo sin avisar', () => {
    const impostora: Negocio = { id: 'ffffffff-0000-4000-8000-000000000009', slug: DEMO.slug };
    const r = clasificar(impostora, LISTAS);
    expect(r.incoherencia).toMatch(/pero el ID no coincide/);
    expect(
      evaluar({
        guion: LOS_SIETE[1]!,
        banderas: leer(['--org', DEMO.slug, '--aplicar']),
        negocio: impostora,
        clase: r.clase,
        incoherencia: r.incoherencia,
        opera: false,
      }),
    ).toMatchObject({ ok: false });
  });

  it('lo mismo con el slug de un real y con el de un negocio en arranque de la lista', () => {
    const real = { id: 'ffffffff-0000-4000-8000-00000000000a', slug: REAL.slug };
    expect(clasificar(real, LISTAS).incoherencia).toMatch(/pero el ID no coincide/);
  });
});
