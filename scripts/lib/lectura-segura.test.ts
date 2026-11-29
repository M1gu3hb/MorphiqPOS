import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  PROYECTO_DEL_MAESTRO,
  PROYECTOS_AJENOS,
} from '../../packages/contracts/src/negocios/index.ts';

import {
  exigirBaseQueSePuedeTocar,
  exigirConexionDirecta,
  leerEnSoloLectura,
} from './lectura-segura.mjs';

/** DP-15.1 (DP-D92) · Los guiones que leen una base real no tocan el pooler de la app. */

function clienteDePrueba(falla: string | null = null) {
  const enviadas: string[] = [];
  return {
    enviadas,
    query(texto: string): Promise<unknown> {
      enviadas.push(texto);
      if (falla !== null && texto.startsWith(falla)) return Promise.reject(new Error(falla));
      return Promise.resolve({ rows: [] });
    },
  };
}

describe('exigirConexionDirecta', () => {
  it('rechaza la cadena del pooler de transacción (6543)', () => {
    expect(() =>
      exigirConexionDirecta(
        'postgresql://app.ref:x@aws-0-us-east-2.pooler.supabase.com:6543/postgres',
      ),
    ).toThrow(/6543/);
  });

  it('acepta la de sesión (5432), la directa y la local', () => {
    expect(
      exigirConexionDirecta(
        'postgresql://postgres.ref:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
      ).port,
    ).toBe('5432');
    expect(
      exigirConexionDirecta('postgresql://postgres:x@db.ref.supabase.co:5432/postgres').host,
    ).toBe('db.ref.supabase.co');
    expect(exigirConexionDirecta('postgres://u:p@localhost:5436/pruebas').port).toBe('5436');
  });

  it('una cadena que falta o no es URL no pasa', () => {
    expect(() => exigirConexionDirecta(undefined)).toThrow(/falta/);
    expect(() => exigirConexionDirecta('no es una url')).toThrow(/falta/);
  });
});

describe('leerEnSoloLectura', () => {
  it('abre read only, lee y cierra con rollback', async () => {
    const cliente = clienteDePrueba();
    const leido = await leerEnSoloLectura(cliente, async (c) => {
      await c.query('select 1');
      return 'ok';
    });
    expect(leido).toBe('ok');
    expect(cliente.enviadas).toEqual([
      'begin transaction isolation level repeatable read read only',
      'select 1',
      'rollback',
    ]);
  });

  it('si la lectura falla, igual cierra con rollback y el error sube', async () => {
    const cliente = clienteDePrueba('select');
    await expect(
      leerEnSoloLectura(cliente, async (c) => {
        await c.query('select roto');
      }),
    ).rejects.toThrow('select');
    expect(cliente.enviadas.at(-1)).toBe('rollback');
  });
});

describe('los guiones del repo que leen una base real', () => {
  const GUIONES = ['exportar-negocio.mjs', 'huella-de-negocios.mjs', 'importar-negocio.mjs'];

  it.each(GUIONES)(
    '%s exige la base segura (directa y no Confetti) y no hace SET de sesión',
    (guion) => {
      const texto = readFileSync(new URL(`../${guion}`, import.meta.url), 'utf8');
      expect(texto).toContain('exigirBaseQueSePuedeTocar(');
      expect(texto).not.toMatch(/\bset\s+(?!local\b)(session\s+)?[a-z_]+\s*(=|to)\s/i);
    },
  );

  // La huella del maestro reparte el trabajo: el guion se conecta y `lib/huella.mjs` lee.
  it.each(['exportar-negocio.mjs', 'lib/huella.mjs'])('%s lee con leerEnSoloLectura', (guion) => {
    const texto = readFileSync(new URL(`../${guion}`, import.meta.url), 'utf8');
    expect(texto).toContain('leerEnSoloLectura(');
  });
});

/**
 * PAR-2.L8 · H-030 · LA GUARDA DE LA BASE ES POSITIVA.
 *
 * Sólo se toca la base local o el proyecto del maestro (conexión directa o de sesión). Todo lo demás
 * se niega ANTES de conectar. Los proyectos ajenos se niegan además por nombre, donde sea que
 * aparezcan: usuario, host, opciones, en mayúsculas o con `%xx`. La cadena se interpreta como lo
 * hace el driver (`pg-connection-string`), no con `URL`: un `?port=` o un `?host=` mandan sobre el
 * destino de la URL y la guarda tiene que verlo.
 */
const [CONFETTI = '', OTRO_CLIENTE = ''] = PROYECTOS_AJENOS;
const MAESTRO = PROYECTO_DEL_MAESTRO;
const SIN_ENTORNO: Readonly<Record<string, string | undefined>> = {};

/** `%xx` en la primera letra del ref y el resto en mayúsculas. */
const escondido = (ref: string): string =>
  ref.replace(/^./, (c) => `%${c.charCodeAt(0).toString(16)}`).toUpperCase();

describe('exigirBaseQueSePuedeTocar · lo que se permite', () => {
  it.each([
    ['la local por 127.0.0.1', 'postgres://u:p@127.0.0.1:55433/par2_l8', '127.0.0.1', '55433'],
    [
      'la de la CI (localhost:5433)',
      'postgres://u:p@localhost:5433/morphiqpos_pruebas',
      'localhost',
      '5433',
    ],
    ['la local por ::1', 'postgres://u:p@[::1]:5432/x', '[::1]', '5432'],
    [
      'la del maestro por la conexión directa',
      `postgresql://postgres:x@db.${MAESTRO}.supabase.co:5432/postgres`,
      `db.${MAESTRO}.supabase.co`,
      '5432',
    ],
    [
      'la del maestro por la de sesión',
      `postgresql://postgres.${MAESTRO}:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres`,
      'aws-0-us-east-2.pooler.supabase.com',
      '5432',
    ],
    [
      'la local con sslmode y application_name (lo único que admite la consulta)',
      'postgres://u:p@127.0.0.1:5432/x?sslmode=disable&application_name=guion',
      '127.0.0.1',
      '5432',
    ],
  ])('acepta %s', (_que, cadena, host, puerto) => {
    const destino = exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO);
    expect(destino.host).toBe(host);
    expect(destino.port).toBe(puerto);
  });

  it('una contraseña con %xx legítimo no estorba (sólo la codificación rota falla cerrado)', () => {
    const destino = exigirBaseQueSePuedeTocar('postgres://u:p%40ss@127.0.0.1:5432/x', SIN_ENTORNO);
    expect(destino.etiqueta).toBe('127.0.0.1:5432/x');
  });

  it('dice la base resultante, sin credenciales', () => {
    const destino = exigirBaseQueSePuedeTocar(
      'postgres://yo:secreta@127.0.0.1:55433/par2_l8',
      SIN_ENTORNO,
    );
    expect(destino.etiqueta).toBe('127.0.0.1:55433/par2_l8');
    expect(JSON.stringify(destino)).not.toContain('secreta');
  });

  it('dice si es local o del maestro', () => {
    expect(exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:5432/x', SIN_ENTORNO).origen).toBe(
      'local',
    );
    expect(
      exigirBaseQueSePuedeTocar(
        `postgres://postgres:x@db.${MAESTRO}.supabase.co:5432/postgres`,
        SIN_ENTORNO,
      ).origen,
    ).toBe('maestro');
  });
});

describe('exigirBaseQueSePuedeTocar · los proyectos que no se tocan ni para leer', () => {
  const casos = (ref: string): readonly (readonly [string, string])[] => [
    [
      'en el usuario de sesión',
      `postgres://postgres.${ref}:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres`,
    ],
    ['en el host directo', `postgres://postgres:x@db.${ref}.supabase.co:5432/postgres`],
    [
      'en un host con otro sufijo (nunca llegaría a conectar)',
      `postgres://postgres:x@db.${ref}.supabase.co.invalid:5432/postgres`,
    ],
    ['en mayúsculas', `postgres://postgres.${ref.toUpperCase()}:x@h.invalid:5432/postgres`],
    ['codificado con %xx', `postgres://postgres.${escondido(ref)}:x@h.invalid:5432/postgres`],
    ['en las opciones', `postgres://postgres:x@127.0.0.1:5432/postgres?options=project%3D${ref}`],
    ['en el nombre de la base', `postgres://postgres:x@127.0.0.1:5432/${ref}`],
  ];

  it.each(casos(OTRO_CLIENTE))('niega al proyecto del cliente %s', (_donde, cadena) => {
    expect(() => exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO)).toThrow(/no se toca ni para leer/);
  });

  it.each(casos(CONFETTI))('niega a Confetti %s', (_donde, cadena) => {
    expect(() => exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO)).toThrow(/no se toca ni para leer/);
  });

  it('el nombre codificado DOS veces tampoco se esconde', () => {
    const doble = OTRO_CLIENTE.replace(/^./, (c) => `%25${c.charCodeAt(0).toString(16)}`);
    expect(() =>
      exigirBaseQueSePuedeTocar(
        `postgres://postgres.${doble}:x@h.invalid:5432/postgres`,
        SIN_ENTORNO,
      ),
    ).toThrow(/no se toca ni para leer/);
  });

  it('una codificación rota falla cerrado y dice que no se pudo leer (no «otro cliente»)', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgresql://u:p%ZZ@localhost:5432/x', SIN_ENTORNO),
    ).toThrow(/no se pudo leer: codifica la contraseña/);
  });

  it('también lo que llega por el entorno: PGUSER con el proyecto', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://127.0.0.1:5432/x', {
        PGUSER: `postgres.${OTRO_CLIENTE}`,
      }),
    ).toThrow(/no se toca ni para leer/);
  });
});

describe('exigirBaseQueSePuedeTocar · se niega todo lo que no está en la lista', () => {
  const NO = /sólo se toca|no se toca/;

  it.each([
    [
      'el pooler de transacción (6543)',
      'postgres://u:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres',
    ],
    ['el pooler de transacción en la base local', 'postgres://u:p@127.0.0.1:6543/x'],
    ['el 6543 con ceros a la izquierda', 'postgres://u:p@127.0.0.1:06543/x'],
    [
      'un host inventado de Supabase',
      'postgres://postgres:x@db.zzzzzzzzzzzzzzzzzzzz.supabase.co:5432/postgres',
    ],
    [
      'un pooler con el usuario de otro proyecto',
      'postgres://postgres.zzzzzzzzzzzzzzzzzzzz:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
    ],
    [
      'el pooler con el usuario sin proyecto',
      'postgres://postgres:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
    ],
    [
      'el del maestro por un puerto que no es el 5432',
      `postgres://postgres:x@db.${MAESTRO}.supabase.co:5433/postgres`,
    ],
    ['un host cualquiera', 'postgres://u:p@h.invalid:5432/x'],
    [
      'el usuario del maestro en un host que no es el pooler de Supabase',
      `postgres://postgres.${MAESTRO}:x@servidor.invalid:5432/postgres`,
    ],
    ['un host que sólo empieza como uno local', 'postgres://u:p@127.0.0.1.invalid:5432/x'],
    ['un socket de unix', 'postgres://u:p@%2Fvar%2Frun%2Fpostgresql:5432/x'],
    ['una cadena sin host', 'postgres:///x'],
    ['una cadena en forma de pares clave=valor', 'host=h.invalid port=5432 dbname=x'],
  ])('niega %s', (_que, cadena) => {
    expect(() => exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO)).toThrow(NO);
  });

  it('niega la cadena vacía y la que falta, diciendo que falta', () => {
    expect(() => exigirBaseQueSePuedeTocar('', SIN_ENTORNO)).toThrow(/falta/);
    expect(() => exigirBaseQueSePuedeTocar(undefined, SIN_ENTORNO)).toThrow(/falta/);
  });

  it('el mensaje dice qué sí se permite', () => {
    expect(() => exigirBaseQueSePuedeTocar('postgres://u:p@h.invalid:5432/x', SIN_ENTORNO)).toThrow(
      /127\.0\.0\.1[\s\S]*localhost[\s\S]*6543[\s\S]*db\.<proyecto>\.supabase\.co/,
    );
  });
});

describe('exigirBaseQueSePuedeTocar · los parámetros de la consulta mandan sobre la URL', () => {
  const BASE = 'postgres://u:p@127.0.0.1:5432/par2_l8';

  it.each([
    ['?port=6543 (el driver entraría por el pooler)', `${BASE}?port=6543`],
    ['?port=55433 (el driver entraría por otro puerto)', `${BASE}?port=55433`],
    ['?host= (el driver entraría por otro host)', 'postgres://u:p@h.invalid:5432/x?host=127.0.0.1'],
    ['?hostaddr=', `${BASE}?hostaddr=10.0.0.1`],
    ['?service=', `${BASE}?service=otro`],
    ['?options=', `${BASE}?options=-c%20search_path%3Dx`],
    ['?user=', `${BASE}?user=postgres`],
    ['?password=', `${BASE}?password=x`],
    ['?database=', `${BASE}?database=otra`],
    ['?sslcert= (el driver leería un archivo)', `${BASE}?sslcert=/etc/passwd`],
    ['un parámetro cualquiera', `${BASE}?lo_que_sea=1`],
    ['un ?port= detrás de un ?sslmode= válido', `${BASE}?sslmode=disable&port=6543`],
    ['?PORT= en mayúsculas', `${BASE}?PORT=6543`],
  ])('niega %s', (_que, cadena) => {
    expect(() => exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO)).toThrow(
      /parámetro|no se toca|sólo se toca/,
    );
  });
});

describe('exigirBaseQueSePuedeTocar · las variables PG* del entorno', () => {
  it.each([
    ['PGHOST sin host en la cadena', 'postgres:///x', { PGHOST: 'h.invalid' }],
    [
      'PGPORT sin puerto en la cadena (el driver usaría el del entorno)',
      'postgres://u:p@127.0.0.1/x',
      { PGPORT: '6543' },
    ],
    [
      'PGOPTIONS (puede llevar el proyecto al que enruta el pooler)',
      'postgres://u:p@127.0.0.1:5432/x',
      { PGOPTIONS: 'reference=otro' },
    ],
    ['PGSERVICE', 'postgres://u:p@127.0.0.1:5432/x', { PGSERVICE: 'otro' }],
    ['PGHOSTADDR', 'postgres://u:p@127.0.0.1:5432/x', { PGHOSTADDR: '10.0.0.1' }],
  ])('niega con %s', (_que, cadena, entorno) => {
    expect(() => exigirBaseQueSePuedeTocar(cadena, entorno)).toThrow();
  });

  it('un PGHOST que cae en la lista sí vale si la cadena no trae host', () => {
    const destino = exigirBaseQueSePuedeTocar('postgres:///x', { PGHOST: '127.0.0.1' });
    expect(destino.host).toBe('127.0.0.1');
  });

  it('un PGPORT que cae en la lista sí vale si la cadena no trae puerto', () => {
    expect(exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1/x', { PGPORT: '55433' }).port).toBe(
      '55433',
    );
  });

  it('con la cadena completa, PGHOST y PGPORT no la cambian', () => {
    const destino = exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/x', {
      PGHOST: 'h.invalid',
      PGPORT: '6543',
    });
    expect(destino.etiqueta).toBe('127.0.0.1:55433/x');
  });
});

describe('PAR-2.L8 · segunda vuelta · B-4 · el TLS hacia el maestro lo fija el código, no la cadena', () => {
  const MAESTRO_DIRECTO = `postgresql://postgres:x@db.${MAESTRO}.supabase.co:5432/postgres`;

  it.each(['disable', 'no-verify', 'allow', 'require', 'verify-full'])(
    'hacia el maestro se niega sslmode=%s',
    (modo) => {
      expect(() =>
        exigirBaseQueSePuedeTocar(`${MAESTRO_DIRECTO}?sslmode=${modo}`, SIN_ENTORNO),
      ).toThrow(/sslmode/);
    },
  );

  it('hacia el maestro por el pooler de sesión también', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar(
        `postgresql://postgres.${MAESTRO}:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres?sslmode=disable`,
        SIN_ENTORNO,
      ),
    ).toThrow(/sslmode/);
  });

  it('en la base local sslmode sigue admitido', () => {
    expect(
      exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:5432/x?sslmode=disable', SIN_ENTORNO)
        .origen,
    ).toBe('local');
  });

  it('el maestro sin sslmode sigue pasando', () => {
    expect(exigirBaseQueSePuedeTocar(MAESTRO_DIRECTO, SIN_ENTORNO).origen).toBe('maestro');
  });
});

describe('PAR-2.L8 · segunda vuelta · B-5 · el mensaje de parámetros no repite texto de la cadena', () => {
  const nombra = (cadena: string): string => {
    try {
      exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO);
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
    return '';
  };

  it('una contraseña con ? sin codificar no sale en el mensaje, ni un pedazo', () => {
    const mensaje = nombra('postgres://u:CLAVE?FALSA@127.0.0.1/db');
    expect(mensaje).toMatch(/no se pudo leer: codifica la contraseña/);
    expect(mensaje).not.toContain('FALSA');
    expect(mensaje).not.toContain('CLAVE');
    expect(mensaje).not.toContain('127.0.0.1/db');
  });

  it('los parámetros de una lista conocida se nombran; el valor nunca', () => {
    const mensaje = nombra('postgres://u:p@127.0.0.1/db?host=otro.invalid&sslcert=/etc/secreto');
    expect(mensaje).toContain('host');
    expect(mensaje).toContain('sslcert');
    expect(mensaje).not.toContain('otro.invalid');
    expect(mensaje).not.toContain('/etc/secreto');
  });

  it('un nombre desconocido, aunque parezca inocente, no se repite', () => {
    const mensaje = nombra('postgres://u:p@127.0.0.1/db?mi_parametro_raro=1');
    expect(mensaje).toContain('(otro parámetro)');
    expect(mensaje).not.toContain('mi_parametro_raro');
  });
});

describe('PAR-2.L8 · segunda vuelta · mutantes M19, M26 y M31', () => {
  it('M19 · un host que sólo CONTIENE el patrón del pooler no es el pooler', () => {
    for (const host of [
      'aws-0-us-east-2.pooler.supabase.com.evil.invalid',
      'xaws-0-us-east-2.pooler.supabase.com',
      'aws-0-us-east-2.pooler.supabase.com.',
    ]) {
      expect(() =>
        exigirBaseQueSePuedeTocar(
          `postgres://postgres.${MAESTRO}:p@${host}:5432/postgres`,
          SIN_ENTORNO,
        ),
      ).toThrow(/no está en la lista/);
    }
  });

  it('M26 · el nombre del proyecto en mayúsculas Y con %xx se reconoce', () => {
    const mezcla = `%${OTRO_CLIENTE.charCodeAt(0).toString(16).toUpperCase()}${OTRO_CLIENTE.slice(1).toUpperCase()}`;
    for (const cadena of [
      // En el usuario lo atrapa también la revisión de cada pieza; en la contraseña, sólo esta línea.
      `postgres://postgres.${mezcla}:p@127.0.0.1:5432/x`,
      `postgres://u:${mezcla}@127.0.0.1:5432/x`,
    ]) {
      expect(() => exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO)).toThrow(/otro cliente/);
    }
  });

  it('M31 · la cadena con la contraseña no sale en JSON.stringify del destino, de ninguna de las dos funciones', () => {
    const cadena = 'postgres://yo:secretisima@127.0.0.1:5432/x';
    expect(JSON.stringify(exigirConexionDirecta(cadena, SIN_ENTORNO))).not.toContain('secretisima');
    expect(JSON.stringify(exigirBaseQueSePuedeTocar(cadena, SIN_ENTORNO))).not.toContain(
      'secretisima',
    );
    expect(Object.keys(exigirConexionDirecta(cadena, SIN_ENTORNO))).not.toContain('cadena');
  });
});
