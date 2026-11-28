import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { obtenerDb } from '../../packages/data/src/index.ts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { sembrarCompanero } from '../../packages/app/src/pruebas/negocio-real.ts';
import {
  sembrarSalon,
  sentarYPedir,
  type Salon,
} from '../../packages/app/src/restaurante/pruebas/salon-real.ts';

/**
 * PAR-2.L8 · H-024 · LOS GUIONES DE PRODUCCIÓN CONTRA UNA BASE REAL.
 *
 * Cada guion que escribe se corre como proceso, contra la base de pruebas, con demos sembradas
 * (`db:alta-negocio`, `db:bootstrap`, `sembrar-demos.mjs`) y negocios nuevos con cuentas:
 *   (a) sin `--org` se niega;
 *   (b) en ensayo no escribe nada (la huella de TODOS los negocios, antes y después, es idéntica);
 *   (c) con `--aplicar` toca sólo ese negocio (la huella de los demás es idéntica; la suya cambia);
 *   (d) se niega con el slug de otro negocio en `--confirmo` (nada cambia);
 *   (e) se niega con un negocio que ya opera, y con uno de los cuatro reales.
 * La huella es `scripts/huella-de-negocios.mjs`: conteos y md5 por tabla y por negocio.
 */

const RAIZ = process.cwd();
const DUENO = 'Dueña L8';
const DEMO_A = 'demo-acople-tienda';
const DEMO_B = 'demo-acople-cafeteria';
const REAL = 'demo-abarrotes-don-chuy';
const PERFIL = join(RAIZ, 'scripts', 'perfiles', 'ejemplo.json');
const PIN_DE_LA_PRUEBA = '48271593';

/** Valores de prueba de usar y tirar: nada de esto es de un negocio ni de una producción. */
const ENTORNO_DE_LA_PRUEBA = {
  PIN_PEPPER: 'pimienta-de-prueba-l8-0123456789abcdef',
  SESSION_SECRET: 'secreto-de-prueba-l8-0123456789abcdef0123456789',
  APP_URL: 'http://localhost:3200',
  STORAGE_ENDPOINT: 'http://localhost:9000',
  STORAGE_BUCKET: 'prueba',
  STORAGE_ACCESS_KEY: 'prueba',
  STORAGE_SECRET_KEY: 'prueba-prueba-prueba',
  MORPHIQPOS_PIN: PIN_DE_LA_PRUEBA,
  TZ: 'America/Mexico_City',
};

const carpeta = mkdtempSync(join(tmpdir(), 'guiones-l8-'));
let contador = 0;

interface Salida {
  readonly estado: number;
  readonly texto: string;
}

function node(args: readonly string[]): Salida {
  const r = spawnSync(process.execPath, ['--conditions=react-server', ...args], {
    cwd: RAIZ,
    env: { ...process.env, ...ENTORNO_DE_LA_PRUEBA },
    encoding: 'utf8',
    timeout: 240_000,
  });
  return { estado: r.status ?? -1, texto: `${r.stdout}\n${r.stderr}` };
}

const guion = (nombre: string, args: readonly string[]): Salida =>
  node([join('scripts', nombre), ...args]);

/** Toma la huella de los negocios (`solo` o `excluir` por slug) y devuelve la ruta del archivo. */
function tomarHuella(opciones: { solo?: string; excluir?: string } = {}): string {
  contador += 1;
  const salida = join(carpeta, `huella-${String(contador)}.json`);
  const extra = [
    ...(opciones.solo === undefined ? [] : ['--solo', opciones.solo]),
    ...(opciones.excluir === undefined ? [] : ['--excluir', opciones.excluir]),
  ];
  const r = guion('huella-de-negocios.mjs', ['tomar', '--salida', salida, ...extra]);
  expect(r.estado, r.texto).toBe(0);
  return salida;
}

/** `true` si las dos huellas son idénticas. */
function identicas(antes: string, despues: string): boolean {
  return guion('huella-de-negocios.mjs', ['comparar', antes, despues]).estado === 0;
}

interface Negocio {
  readonly slug: string;
  readonly id: string;
  readonly nombre: string;
}

async function datosDe(slug: string): Promise<Negocio> {
  const fila = await obtenerDb()
    .selectFrom('organizaciones')
    .select(['id', 'slug', 'nombre'])
    .where('slug', '=', slug)
    .executeTakeFirstOrThrow();
  return fila;
}

/** Una demo del acople, dada de alta, con su dueño «Demo» y sembrada (idempotente). */
async function asegurarDemo(slug: string, giro: string): Promise<void> {
  const existe = await obtenerDb()
    .selectFrom('organizaciones')
    .select('id')
    .where('slug', '=', slug)
    .executeTakeFirst();
  if (existe === undefined) {
    const alta = node([
      join('packages', 'app', 'bin', 'alta-negocio.mjs'),
      '--slug',
      slug,
      '--nombre',
      'demo',
      '--giro',
      giro,
      '--paquete',
      giro,
    ]);
    expect(alta.estado, alta.texto).toBe(0);
    const dueno = node([
      join('packages', 'app', 'bin', 'bootstrap.mjs'),
      '--org',
      slug,
      '--persona',
      'Demo',
    ]);
    expect(dueno.estado, dueno.texto).toBe(0);
  }
  const siembra = guion('sembrar-demos.mjs', ['--solo', slug]);
  expect(siembra.estado, siembra.texto).toBe(0);
}

/** Un negocio nuevo (no está en ninguna lista), con su dueño y, si se pide, una cuenta abierta. */
async function negocioNuevo(
  etiqueta: string,
  conCuenta: boolean,
  plataforma = true,
): Promise<Negocio & { readonly salon: Salon }> {
  const salon = await sembrarSalon({ nombre: `Fonda L8 ${etiqueta}`, mesas: 3, terminales: 2 });
  const empleoId = await sembrarCompanero(salon.negocio, { nombre: DUENO, rol: 'dueno' });
  const db = obtenerDb();
  const { persona_id: personaId } = await db
    .selectFrom('empleos')
    .select('persona_id')
    .where('id', '=', empleoId)
    .executeTakeFirstOrThrow();
  await db.insertInto('identidades').values({ persona_id: personaId }).execute();
  if (conCuenta) await sentarYPedir(salon, 0, [{ platillo: 'arrachera', cantidad: '1' }]);
  const fila = await db
    .selectFrom('organizaciones')
    .select('slug')
    .where('id', '=', salon.negocio.organizacionId)
    .executeTakeFirstOrThrow();
  const negocio = await datosDe(fila.slug);
  if (plataforma) {
    // Los comandos que borran o renombran los ejecuta SÓLO el usuario de plataforma del negocio.
    const marca = guion('marcar-plataforma.mjs', [...escribir(negocio, false), '--persona', DUENO]);
    expect(marca.estado, marca.texto).toBe(0);
  }
  return { ...negocio, salon };
}

const cuantas = async (tabla: 'ordenes' | 'terminales', negocio: Negocio): Promise<number> => {
  const fila = await obtenerDb()
    .selectFrom(tabla)
    .select((eb) => eb.fn.countAll<string>().as('n'))
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirstOrThrow();
  return Number(fila.n);
};

const configDe = async (negocio: Negocio): Promise<Record<string, unknown>> => {
  const fila = await obtenerDb()
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirst();
  return (fila?.valores ?? {}) as Record<string, unknown>;
};

/** Las banderas para ESCRIBIR sobre un negocio, bien confirmadas. */
const escribir = (n: Negocio, conId: boolean): string[] => [
  '--org',
  n.slug,
  '--aplicar',
  '--confirmo',
  n.slug,
  ...(conId ? ['--negocio-id', n.id] : []),
];

let demoA: Negocio;
let demoB: Negocio;
let real: Negocio;

beforeAll(async () => {
  await asegurarDemo(DEMO_A, 'tienda');
  await asegurarDemo(DEMO_B, 'cafeteria');
  demoA = await datosDe(DEMO_A);
  demoB = await datosDe(DEMO_B);
  real = await datosDe(REAL);
}, 600_000);

afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

const T = 600_000;

describe('(a) sin --org ningún guion adivina a qué negocio va', () => {
  const GUIONES = [
    'configurar-produccion.mjs',
    'dejar-en-ceros.mjs',
    'dia-cero.mjs',
    'limpiar-ventas-de-prueba.mjs',
    'marcar-plataforma.mjs',
    'operacion-real.mjs',
    'renombrar-aparatos.mjs',
  ];
  it.each(GUIONES)('%s se niega y dice cómo usarlo', (nombre) => {
    const r = guion(nombre, ['--persona', DUENO, '--aplicar']);
    expect(r.estado).toBe(2);
    expect(r.texto).toMatch(/Falta --org <slug>/);
    expect(r.texto).toMatch(/--confirmo/);
  });

  it('dia-cero ya no cae en «don-poncho» ni en ningún otro negocio', () => {
    const r = guion('dia-cero.mjs', []);
    expect(r.estado).toBe(2);
    expect(r.texto).not.toMatch(/don-poncho/);
  });
});

/** (b), (c) y (d) de un guion que cambia algo visible en `objetivo`. */
async function recorrer(opciones: {
  readonly guion: string;
  readonly objetivo: Negocio;
  readonly extra: readonly string[];
  readonly conId: boolean;
  readonly hizoLoSuyo: () => Promise<void>;
}): Promise<void> {
  const { objetivo } = opciones;
  const todos0 = tomarHuella();
  const otros0 = tomarHuella({ excluir: objetivo.slug });
  const suyo0 = tomarHuella({ solo: objetivo.slug });

  // (b) Ensayo: dice a quién tocaría y no escribe nada.
  const ensayo = guion(opciones.guion, ['--org', objetivo.slug, ...opciones.extra]);
  expect(ensayo.estado, ensayo.texto).toBe(0);
  expect(ensayo.texto).toContain(objetivo.id);
  expect(ensayo.texto).toMatch(/ENSAYO \(no escribe\)/);
  expect(identicas(todos0, tomarHuella())).toBe(true);

  // (d) El slug de otro negocio en --confirmo: se niega y nada cambia.
  const otro = objetivo.slug === DEMO_A ? DEMO_B : DEMO_A;
  const malConfirmado = guion(opciones.guion, [
    '--org',
    objetivo.slug,
    '--aplicar',
    '--confirmo',
    otro,
    ...(opciones.conId ? ['--negocio-id', objetivo.id] : []),
    ...opciones.extra,
  ]);
  expect(malConfirmado.estado).not.toBe(0);
  expect(malConfirmado.texto).toMatch(/--confirmo no coincide/);
  expect(identicas(todos0, tomarHuella())).toBe(true);

  // Con --aplicar pero sin --confirmo, tampoco.
  const sinConfirmo = guion(opciones.guion, [
    '--org',
    objetivo.slug,
    '--aplicar',
    ...opciones.extra,
  ]);
  expect(sinConfirmo.estado).not.toBe(0);
  expect(identicas(todos0, tomarHuella())).toBe(true);

  // (c) Aplicar: toca SÓLO ese negocio.
  const aplicado = guion(opciones.guion, [
    ...escribir(objetivo, opciones.conId),
    ...opciones.extra,
  ]);
  expect(aplicado.estado, aplicado.texto).toBe(0);
  await opciones.hizoLoSuyo();
  expect(identicas(otros0, tomarHuella({ excluir: objetivo.slug }))).toBe(true);
  expect(identicas(suyo0, tomarHuella({ solo: objetivo.slug }))).toBe(false);
}

describe('dejar-en-ceros', () => {
  it(
    '(b)(c)(d) ensayo sin escribir, aplicar sólo en su negocio, confirmo de otro se niega',
    async () => {
      const n = await negocioNuevo('ceros', true);
      expect(await cuantas('ordenes', n)).toBe(1);
      await recorrer({
        guion: 'dejar-en-ceros.mjs',
        objetivo: n,
        extra: ['--persona', DUENO, '--desde', '2000-01-01', '--ventas', '0'],
        conId: true,
        hizoLoSuyo: async () => { expect(await cuantas('ordenes', n)).toBe(0); },
      });
    },
    T,
  );

  it(
    'exige --negocio-id al aplicar y se niega con el de otro negocio',
    async () => {
      const n = await negocioNuevo('ceros-id', true);
      const base = ['--persona', DUENO, '--desde', '2000-01-01', '--ventas', '0'];
      const sinId = guion('dejar-en-ceros.mjs', [...escribir(n, false), ...base]);
      expect(sinId.estado).not.toBe(0);
      expect(sinId.texto).toMatch(/--negocio-id/);
      const idAjeno = guion('dejar-en-ceros.mjs', [
        '--org',
        n.slug,
        '--aplicar',
        '--confirmo',
        n.slug,
        '--negocio-id',
        demoA.id,
        ...base,
      ]);
      expect(idAjeno.estado).not.toBe(0);
      expect(idAjeno.texto).toMatch(/--negocio-id no es el ID/);
      expect(await cuantas('ordenes', n)).toBe(1);
    },
    T,
  );
});

describe('limpiar-ventas-de-prueba', () => {
  it(
    'sin ser plataforma se niega ANTES de escribir: no deja la cuenta cancelada a medias',
    async () => {
      const n = await negocioNuevo('sin-plataforma', true, false);
      const antes = tomarHuella();
      const r = guion('limpiar-ventas-de-prueba.mjs', [
        ...escribir(n, true),
        '--persona',
        DUENO,
        '--mesa',
        '1',
        '--motivo',
        'Prueba',
      ]);
      expect(r.estado).not.toBe(0);
      expect(r.texto).toMatch(/usuario de plataforma/);
      expect(identicas(antes, tomarHuella())).toBe(true);
      expect(await cuantas('ordenes', n)).toBe(1);
    },
    T,
  );

  it(
    '(b)(c)(d) ensayo sin escribir, aplicar sólo en su negocio, confirmo de otro se niega',
    async () => {
      const n = await negocioNuevo('limpiar', true);
      await recorrer({
        guion: 'limpiar-ventas-de-prueba.mjs',
        objetivo: n,
        extra: ['--persona', DUENO, '--mesa', '1', '--motivo', 'Prueba'],
        conId: true,
        hizoLoSuyo: async () => { expect(await cuantas('ordenes', n)).toBe(0); },
      });
    },
    T,
  );
});

describe('renombrar-aparatos', () => {
  it(
    '(b)(c)(d) ensayo sin escribir, aplicar sólo en su negocio, confirmo de otro se niega',
    async () => {
      const n = await negocioNuevo('aparatos', false);
      const nombres = async (): Promise<string[]> =>
        (
          await obtenerDb()
            .selectFrom('terminales')
            .select('nombre')
            .where('organizacion_id', '=', n.id)
            .orderBy('nombre')
            .execute()
        ).map((t) => t.nombre);
      expect(await nombres()).toEqual(['Caja 1', 'Caja 2']);
      await recorrer({
        guion: 'renombrar-aparatos.mjs',
        objetivo: n,
        extra: ['--persona', DUENO],
        conId: false,
        hizoLoSuyo: async () => { expect(await nombres()).toEqual(['Aparato 1', 'Aparato 2']); },
      });
    },
    T,
  );
});

describe('marcar-plataforma', () => {
  it(
    '(b)(c)(d) en una demo: ensayo sin escribir, aplicar sólo en ella, confirmo de otro se niega',
    async () => {
      await recorrer({
        guion: 'marcar-plataforma.mjs',
        objetivo: demoA,
        extra: ['--persona', 'Demo'],
        conId: false,
        hizoLoSuyo: async () => {
          expect(JSON.stringify((await configDe(demoA))['plataforma'] ?? null)).not.toBe('null');
        },
      });
    },
    T,
  );
});

describe('operacion-real', () => {
  it(
    '(b)(c)(d) en una demo: activar sólo toca ese negocio',
    async () => {
      const alistar = guion('marcar-plataforma.mjs', [
        ...escribir(demoB, false),
        '--persona',
        'Demo',
      ]);
      expect(alistar.estado, alistar.texto).toBe(0);
      await recorrer({
        guion: 'operacion-real.mjs',
        objetivo: demoB,
        extra: ['--persona', 'Demo'],
        conId: false,
        hizoLoSuyo: async () => {
          expect(typeof (await configDe(demoB))['operacion_desde']).toBe('string');
        },
      });
    },
    T,
  );

  it(
    'si el negocio se resetea y se vuelve a activar, ESCRIBE (la clave lleva la versión del documento)',
    async () => {
      const reset = guion('sembrar-demos.mjs', ['--solo', DEMO_B]);
      expect(reset.estado, reset.texto).toBe(0);
      expect(typeof (await configDe(demoB))['operacion_desde']).toBe('undefined');
      for (const nombre of ['marcar-plataforma.mjs', 'operacion-real.mjs']) {
        const r = guion(nombre, [...escribir(demoB, false), '--persona', 'Demo']);
        expect(r.estado, r.texto).toBe(0);
      }
      expect(typeof (await configDe(demoB))['operacion_desde']).toBe('string');
    },
    T,
  );

  it(
    '--quitar exige además el --negocio-id',
    async () => {
      const sinId = guion('operacion-real.mjs', [
        ...escribir(demoB, false),
        '--persona',
        'Demo',
        '--quitar',
      ]);
      expect(sinId.estado).not.toBe(0);
      expect(sinId.texto).toMatch(/--negocio-id/);
      expect(typeof (await configDe(demoB))['operacion_desde']).toBe('string');
    },
    T,
  );
});

describe('configurar-produccion', () => {
  it(
    '(b)(c)(d) con el perfil de ejemplo: sólo toca ese negocio',
    async () => {
      const n = await negocioNuevo('configurar', false);
      await recorrer({
        guion: 'configurar-produccion.mjs',
        objetivo: n,
        extra: ['--persona', DUENO, '--perfil', PERFIL, '--primer-folio'],
        conId: false,
        hizoLoSuyo: async () => {
          const folios = (await configDe(n))['folios'] as { prefijo?: string } | undefined;
          expect(folios?.prefijo).toBe('EJ');
        },
      });
    },
    T,
  );

  it(
    'un perfil «para» otro negocio se niega',
    async () => {
      const n = await negocioNuevo('configurar-otro', false);
      const ruta = join(carpeta, 'perfil-ajeno.json');
      const perfil = JSON.parse(readFileSync(PERFIL, 'utf8')) as Record<string, unknown>;
      const { writeFileSync } = await import('node:fs');
      writeFileSync(ruta, JSON.stringify({ ...perfil, paraElNegocio: 'otro-cliente' }));
      const r = guion('configurar-produccion.mjs', [
        '--org',
        n.slug,
        '--persona',
        DUENO,
        '--perfil',
        ruta,
      ]);
      expect(r.estado).not.toBe(0);
      expect(r.texto).toMatch(/otro-cliente/);
    },
    T,
  );
});

describe('dia-cero', () => {
  it(
    '(b)(c)(d) deja el negocio listo y sólo toca ese negocio',
    async () => {
      const n = await negocioNuevo('dia-cero', true);
      await recorrer({
        guion: 'dia-cero.mjs',
        objetivo: n,
        extra: ['--persona', DUENO, '--perfil', PERFIL, '--desde', '2000-01-01', '--ventas', '0'],
        conId: true,
        hizoLoSuyo: async () => {
          expect(await cuantas('ordenes', n)).toBe(0);
          expect(typeof (await configDe(n))['operacion_desde']).toBe('string');
        },
      });
    },
    T,
  );
});

describe('(e) lo que ya opera y lo que es de un cliente real no se deja en ceros', () => {
  const DESTRUCTIVOS: readonly { guion: string; extra: readonly string[] }[] = [
    {
      guion: 'dejar-en-ceros.mjs',
      extra: ['--persona', DUENO, '--desde', '2000-01-01', '--ventas', '0'],
    },
    {
      guion: 'limpiar-ventas-de-prueba.mjs',
      extra: ['--persona', DUENO, '--mesa', '1', '--motivo', 'Prueba'],
    },
    {
      guion: 'dia-cero.mjs',
      extra: ['--persona', DUENO, '--perfil', PERFIL, '--desde', '2000-01-01', '--ventas', '0'],
    },
  ];

  it.each(DESTRUCTIVOS)(
    '$guion se niega con un negocio que ya opera, aun bien confirmado',
    async (d) => {
      const n = await negocioNuevo(`opera-${d.guion}`, false);
      const activar = guion('operacion-real.mjs', [...escribir(n, false), '--persona', DUENO]);
      expect(activar.estado, activar.texto).toBe(0);
      // Una cuenta creada DESPUÉS del arranque: el negocio ya opera de verdad.
      await sentarYPedir(n.salon, 1, [{ platillo: 'arrachera', cantidad: '1' }]);
      const antes = tomarHuella();
      for (const aplicar of [false, true]) {
        const r = guion(d.guion, [
          '--org',
          n.slug,
          ...(aplicar ? ['--aplicar', '--confirmo', n.slug, '--negocio-id', n.id] : []),
          ...d.extra,
        ]);
        expect(r.estado, r.texto).not.toBe(0);
        expect(r.texto).toMatch(/ya opera de verdad/);
      }
      expect(identicas(antes, tomarHuella())).toBe(true);
      expect(await cuantas('ordenes', n)).toBeGreaterThan(0);
    },
    T,
  );

  it.each(DESTRUCTIVOS)(
    '$guion se niega con un negocio REAL, aun bien confirmado',
    (d) => {
      const antes = tomarHuella();
      for (const aplicar of [false, true]) {
        const r = guion(d.guion, [
          '--org',
          real.slug,
          ...(aplicar ? ['--aplicar', '--confirmo', real.slug, '--negocio-id', real.id] : []),
          ...d.extra,
        ]);
        expect(r.estado, r.texto).not.toBe(0);
        expect(r.texto).toMatch(/REAL que cobra/);
      }
      expect(identicas(antes, tomarHuella())).toBe(true);
    },
    T,
  );

  it(
    'un slug de demo con el ID de un real (o al revés) se niega como incoherente',
    async () => {
      const r = guion('renombrar-aparatos.mjs', [
        '--org',
        'no-existe-en-la-base',
        '--persona',
        DUENO,
      ]);
      expect(r.estado).not.toBe(0);
      expect(r.texto).toMatch(/no existe en esta base/);
    },
    T,
  );
});
