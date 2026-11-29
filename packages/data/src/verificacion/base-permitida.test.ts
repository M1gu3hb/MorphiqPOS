import { describe, expect, it } from 'vitest';

import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';

import {
  entornoDeLibpq,
  etiquetaDeBase,
  exigirBaseQueSePuedeTocar,
  exigirQueEsLaBaseDelMaestro,
  exigirQueEsLaBaseLocal,
  exigirAlmacenPermitido,
  exigirUrlRestPermitida,
  interpretarDestino,
} from './base-permitida.ts';

/**
 * PAR-2.L8C · L8C-7 · Una contraseña que no se puede leer (con `%`, `#`, `?` o `/` sin codificar) dice
 * lo que es —«la cadena no se pudo leer: codifica la contraseña»— y no «proyecto de otro cliente»; y el
 * mensaje no repite ni un pedazo de la cadena.
 */
const LEGIBLE = /la cadena no se pudo leer: codifica la contraseña/i;

const CONTRASENAS_ROTAS: readonly (readonly [string, string, string])[] = [
  ['un % mal codificado', 'postgres://u:SEC%zzRETO@127.0.0.1:55433/db', 'SEC'],
  ['un % suelto', 'postgres://u:CLA%VE@127.0.0.1:55433/db', 'CLA'],
  ['un ? sin codificar', 'postgres://u:CLA?VE@127.0.0.1:55433/db', 'CLA'],
  ['un # sin codificar', 'postgres://u:CLA#VE@127.0.0.1:55433/db', 'CLA'],
  ['un / sin codificar', 'postgres://u:CLA/VE@127.0.0.1:55433/db', 'CLA'],
];

describe.each(CONTRASENAS_ROTAS)('contraseña con %s', (_que, cadena, pedazo) => {
  it('la guarda dice que no se pudo leer y que hay que codificar la contraseña', () => {
    let mensaje = '';
    try {
      exigirBaseQueSePuedeTocar(cadena);
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(LEGIBLE);
    expect(mensaje).not.toMatch(/otro cliente|proyecto real/i);
    expect(mensaje).not.toContain(pedazo);
    expect(mensaje).not.toContain('VE');
  });

  it('interpretarDestino también', () => {
    expect(() => interpretarDestino(cadena)).toThrow(LEGIBLE);
  });
});

describe('lo que NO es una contraseña rota sigue diciendo lo suyo', () => {
  it('una contraseña bien codificada pasa', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://u:p%40ss%23%3F%2F@127.0.0.1:55433/db'),
    ).not.toThrow();
  });

  it('?host= sigue siendo un parámetro que cambia el destino', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/db?host=x.invalid'),
    ).toThrow(/parámetros/);
  });
});

/**
 * PAR-2.L8C · L8D-1 · «Es la base del maestro» se decide por el DESTINO RESULTANTE de la guarda, no
 * por el sufijo del usuario: un usuario `x.<ref>` con host local entra a una base local, y
 * `paridad-laptop` migraba producción por la CLI tras leer el ledger de esa base local.
 */
describe('exigirQueEsLaBaseDelMaestro y exigirQueEsLaBaseLocal', () => {
  const REF = PROYECTO_DEL_MAESTRO;

  it('el usuario con el sufijo del maestro y host local NO es la base del maestro', () => {
    expect(() => exigirQueEsLaBaseDelMaestro(`postgres://x.${REF}:p@127.0.0.1:55433/db`)).toThrow(
      /no entra al proyecto del maestro/,
    );
  });

  it('la conexión directa del maestro sí lo es', () => {
    expect(
      exigirQueEsLaBaseDelMaestro(`postgres://postgres:p@db.${REF}.supabase.co:5432/postgres`)
        .origen,
    ).toBe('maestro');
  });

  it('el pooler de transacción del maestro se niega', () => {
    expect(() =>
      exigirQueEsLaBaseDelMaestro(
        `postgres://postgres.${REF}:p@aws-0-us-east-2.pooler.supabase.com:6543/postgres`,
      ),
    ).toThrow(/6543/);
  });

  it('un host cualquiera con el usuario del maestro se niega', () => {
    expect(() => exigirQueEsLaBaseDelMaestro(`postgres://x.${REF}:p@h.invalid:5432/db`)).toThrow(
      /no está en la lista/,
    );
  });

  it('la base local pasa como local y la del maestro no', () => {
    expect(exigirQueEsLaBaseLocal('postgres://u:p@127.0.0.1:55433/db').origen).toBe('local');
    expect(() =>
      exigirQueEsLaBaseLocal(`postgres://postgres:p@db.${REF}.supabase.co:5432/postgres`),
    ).toThrow(/no es una base local/);
  });
});

/**
 * PAR-2.L8C · L8D-3 · El driver (`pg`) y libpq (`psql`) leen distinto una cadena con más de un `@` en la
 * autoridad: `postgres://a@evil.invalid:5432@127.0.0.1/x` es host 127.0.0.1 para el driver y
 * evil.invalid para libpq. La guarda la niega, y a psql no se le pasa la cadena: se le arman las
 * variables PG* desde el destino YA interpretado.
 */
describe('más de un @ en la autoridad', () => {
  const DOS_ARROBAS = 'postgres://a@evil.invalid:5432@127.0.0.1/x';

  it('interpretarDestino lo niega sin repetir nada de la cadena', () => {
    let mensaje = '';
    try {
      interpretarDestino(DOS_ARROBAS);
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(/más de un @/);
    expect(mensaje).not.toContain('evil');
  });

  it('la guarda lo niega', () => {
    expect(() => exigirBaseQueSePuedeTocar(DOS_ARROBAS)).toThrow(/más de un @/);
  });

  it('un @ codificado como %40 en la contraseña sigue pasando', () => {
    expect(() => exigirBaseQueSePuedeTocar('postgres://u:p%40ss@127.0.0.1:55433/db')).not.toThrow();
  });
});

describe('entornoDeLibpq', () => {
  it('arma las variables PG* desde el destino interpretado, con la contraseña decodificada', () => {
    expect(entornoDeLibpq('postgres://u:p%40ss@127.0.0.1:55433/db')).toEqual({
      PGHOST: '127.0.0.1',
      PGPORT: '55433',
      PGUSER: 'u',
      PGDATABASE: 'db',
      PGPASSWORD: 'p@ss',
    });
  });

  it('sin contraseña no pone PGPASSWORD', () => {
    expect(entornoDeLibpq('postgres://u@localhost:5433/db')).not.toHaveProperty('PGPASSWORD');
  });

  it('lo que la guarda niega no llega a libpq', () => {
    expect(() => entornoDeLibpq('postgres://a@evil.invalid:5432@127.0.0.1/x')).toThrow(
      /más de un @/,
    );
  });
});

/**
 * PAR-2.L8C · L8D-7 · Los registros no enmascaran la contraseña a mano (una máscara con regex deja un
 * pedazo si la clave trae `:` o `@`): imprimen la etiqueta `host:puerto/base` del destino interpretado.
 */
describe('etiquetaDeBase', () => {
  it('es host:puerto/base, sin usuario ni contraseña', () => {
    expect(etiquetaDeBase('postgres://u:SecretoX7@127.0.0.1:55433/par2')).toBe(
      '127.0.0.1:55433/par2',
    );
  });

  it.each([
    'postgres://u:pa:SecretoX7@127.0.0.1:55433/db',
    'postgres://u:pa%40SecretoX7@127.0.0.1:55433/db',
    'postgres://u:pa@SecretoX7@127.0.0.1:55433/db',
    'postgres://u:pa?SecretoX7@127.0.0.1:55433/db',
    'postgres://u:pa%zzSecretoX7@127.0.0.1:55433/db',
  ])('no deja ni un pedazo de la clave de %s', (cadena) => {
    expect(etiquetaDeBase(cadena)).not.toContain('Secreto');
    expect(etiquetaDeBase(cadena)).not.toContain('pa');
  });
});

/**
 * PAR-2.L8C · L8E-1 · El pooler de SESIÓN del maestro entra con cualquier ROL del maestro (`<rol>.<ref>`),
 * como lo documentan `.env.example` y `credencial-db.mjs`; el inquilino lo decide el sufijo.
 */
describe('el pooler de sesión del maestro y sus roles', () => {
  const REF = PROYECTO_DEL_MAESTRO;
  const POOLER = 'aws-0-us-east-2.pooler.supabase.com';

  it.each(['postgres', 'morphiqpos_app', 'rol_2'])('el rol %s del maestro pasa', (rol) => {
    expect(
      exigirQueEsLaBaseDelMaestro(`postgres://${rol}.${REF}:p@${POOLER}:5432/postgres`).origen,
    ).toBe('maestro');
  });

  it('un rol con otro ref, sin ref o con caracteres raros se niega', () => {
    for (const usuario of ['morphiqpos_app.abcdefghijklmnopqrst', 'morphiqpos_app', `a-b.${REF}`]) {
      expect(() =>
        exigirBaseQueSePuedeTocar(`postgres://${usuario}:p@${POOLER}:5432/postgres`),
      ).toThrow(/no está en la lista/);
    }
  });

  /** L8F-4 · El ref tiene que ser el SUFIJO exacto del usuario: ni algo detrás, ni un rol vacío. */
  it.each([
    ['el ref seguido de otro sufijo', `postgres.${REF}.zzz`],
    ['el ref con una letra pegada detrás', `postgres.${REF}x`],
    ['un rol vacío', `.${REF}`],
    ['el ref en medio', `x.${REF}.evil`],
  ])('un usuario con %s se niega', (_que, usuario) => {
    expect(() =>
      exigirBaseQueSePuedeTocar(`postgres://${usuario}:p@${POOLER}:5432/postgres`),
    ).toThrow(/no está en la lista/);
  });

  it('el rol del maestro por el puerto 6543 sigue negado', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar(`postgres://morphiqpos_app.${REF}:p@${POOLER}:6543/postgres`),
    ).toThrow(/6543/);
  });
});

/** PAR-2.L8C · L8E-5 · `sslmode` hacia el maestro se niega (el TLS lo pone el código). */
describe('sslmode hacia el maestro', () => {
  const REF = PROYECTO_DEL_MAESTRO;

  it.each(['disable', 'require'])('sslmode=%s hacia el maestro se niega', (modo) => {
    expect(() =>
      exigirBaseQueSePuedeTocar(
        `postgres://postgres:p@db.${REF}.supabase.co:5432/postgres?sslmode=${modo}`,
      ),
    ).toThrow(/sslmode no se admite hacia el maestro/);
  });

  it('en la base local sslmode sigue admitido', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/db?sslmode=disable'),
    ).not.toThrow();
  });
});

/**
 * PAR-2.L8C · L8E-2 · La URL de la API REST / de administración de Supabase pasa por una guarda
 * equivalente a la de la base: sólo `https://<ref del maestro>.supabase.co` (host exacto, sin puerto,
 * sin credenciales) o un Supabase local; los proyectos de otro cliente se niegan por nombre.
 */
describe('exigirUrlRestPermitida', () => {
  const REF = PROYECTO_DEL_MAESTRO;
  const AJENO = PROYECTOS_AJENOS[0] ?? '';

  it('el maestro por https pasa y dice su proyecto', () => {
    const destino = exigirUrlRestPermitida(`https://${REF}.supabase.co`);
    expect(destino.origen).toBe('maestro');
    expect(destino.proyecto).toBe(REF);
    expect(destino.base).toBe(`https://${REF}.supabase.co`);
    expect(exigirUrlRestPermitida(`https://${REF.toUpperCase()}.supabase.co/`).proyecto).toBe(REF);
  });

  it.each([
    'http://127.0.0.1:54321',
    'http://localhost:54321',
    'http://[::1]:54321',
    'https://localhost',
  ])('el Supabase local %s pasa como local', (url) => {
    expect(exigirUrlRestPermitida(url).origen).toBe('local');
  });

  it.each([
    ['un proyecto ajeno', `https://${AJENO}.supabase.co`, /otro cliente/],
    ['un ajeno en mayúsculas', `https://${AJENO.toUpperCase()}.supabase.co`, /otro cliente/],
    ['un ajeno en el usuario', `https://${AJENO}@${REF}.supabase.co`, /otro cliente/],
    ['un ajeno en la ruta', `https://${REF}.supabase.co/${AJENO}`, /otro cliente/],
    ['un ref inventado', 'https://abcdefghijklmnopqrst.supabase.co', /no está en la lista/],
    ['http hacia el maestro', `http://${REF}.supabase.co`, /https/],
    ['un puerto', `https://${REF}.supabase.co:8443`, /no admite puerto ni credenciales/],
    ['el puerto 443 escrito', `https://${REF}.supabase.co:443`, /no admite puerto ni credenciales/],
    [
      'credenciales',
      `https://usuario:clave@${REF}.supabase.co`,
      /no admite puerto ni credenciales/,
    ],
    [
      'el maestro como subdominio',
      `https://${REF}.supabase.co.evil.invalid`,
      /no está en la lista/,
    ],
    ['el maestro como prefijo', `https://x${REF}.supabase.co`, /no está en la lista/],
    ['un punto final', `https://${REF}.supabase.co.`, /no está en la lista/],
    ['una ruta', `https://${REF}.supabase.co/rest/v1`, /sin ruta/],
    ['una consulta', `https://${REF}.supabase.co?x=1`, /sin ruta/],
    ['un host cualquiera', 'https://ejemplo.invalid', /no está en la lista/],
    [
      'la barra invertida',
      `https://evil.invalid\\@${REF}.supabase.co`,
      /no admite puerto ni credenciales/,
    ],
    ['una cadena que no es URL', 'no-es-una-url', /URL/],
    ['vacía', '', /falta/],
  ])('%s se niega', (_que, url, mensaje) => {
    expect(() => exigirUrlRestPermitida(url)).toThrow(mensaje);
  });

  it('el mensaje no repite las credenciales de la URL', () => {
    let texto = '';
    try {
      exigirUrlRestPermitida(`https://usuario:ClaveSecreta9@${REF}.supabase.co`);
    } catch (error) {
      texto = error instanceof Error ? error.message : String(error);
    }
    expect(texto).not.toContain('ClaveSecreta9');
  });
});

/**
 * PAR-2.L8C · L8F-1 · EL ALMACÉN DE ARCHIVOS pasa por la misma lista positiva que la API REST: sólo el
 * proyecto del maestro o un almacén local; los proyectos ajenos se niegan por nombre; y tiene que ser
 * del MISMO proyecto que la base aprobada.
 */
describe('exigirAlmacenPermitido', () => {
  const REF = PROYECTO_DEL_MAESTRO;
  const AJENO = PROYECTOS_AJENOS[0] ?? '';
  const baseLocal = exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/x');
  const baseMaestro = exigirBaseQueSePuedeTocar(
    `postgres://postgres:p@db.${REF}.supabase.co:5432/postgres`,
  );

  it('el almacén del maestro con la base del maestro pasa y dice su proyecto', () => {
    const almacen = exigirAlmacenPermitido(`https://${REF}.supabase.co/storage/v1`, baseMaestro);
    expect(almacen.origen).toBe('maestro');
    expect(almacen.proyecto).toBe(REF);
    expect(almacen.etiqueta).toBe(`${REF}.supabase.co`);
    expect(almacen.endpoint).toBe(`https://${REF}.supabase.co/storage/v1`);
  });

  it.each([
    `https://${REF}.storage.supabase.co/storage/v1/s3`,
    `https://${REF.toUpperCase()}.supabase.co/storage/v1/`,
  ])('el almacén S3 del maestro %s pasa', (url) => {
    expect(exigirAlmacenPermitido(url, baseMaestro).proyecto).toBe(REF);
  });

  it.each(['http://localhost:9000', 'http://127.0.0.1:54321/storage/v1', 'http://[::1]:9000'])(
    'el almacén local %s con la base local pasa',
    (url) => {
      const almacen = exigirAlmacenPermitido(url, baseLocal);
      expect(almacen.origen).toBe('local');
      expect(almacen.proyecto).toBeUndefined();
    },
  );

  it.each([
    ['un proyecto ajeno', `https://${AJENO}.supabase.co/storage/v1`, /otro cliente/],
    [
      'un ajeno en mayúsculas',
      `https://${AJENO.toUpperCase()}.storage.supabase.co`,
      /otro cliente/,
    ],
    ['un ajeno en la ruta de un host local', `http://localhost:9000/${AJENO}`, /otro cliente/],
    [
      'un ref inventado',
      'https://abcdefghijklmnopqrst.supabase.co/storage/v1',
      /no está en la lista/,
    ],
    ['http hacia el maestro', `http://${REF}.supabase.co/storage/v1`, /https/],
    ['un puerto', `https://${REF}.supabase.co:8443/storage/v1`, /no admite puerto ni credenciales/],
    [
      'credenciales',
      `https://u:c@${REF}.supabase.co/storage/v1`,
      /no admite puerto ni credenciales/,
    ],
    [
      'el maestro como subdominio',
      `https://${REF}.supabase.co.evil.invalid`,
      /no está en la lista/,
    ],
    ['una ruta que no es de almacenamiento', `https://${REF}.supabase.co/rest/v1`, /ruta/],
    ['una consulta', `https://${REF}.supabase.co/storage/v1?x=1`, /ruta/],
    ['un host cualquiera', 'https://s3.amazonaws.com', /no está en la lista/],
    ['una cadena que no es URL', 'no-es-una-url', /URL/],
    ['vacía', '', /falta/],
  ])('%s se niega', (_que, url, mensaje) => {
    expect(() => exigirAlmacenPermitido(url, baseMaestro)).toThrow(mensaje);
  });

  it('un almacén del maestro con una base local se niega diciendo los dos', () => {
    expect(() =>
      exigirAlmacenPermitido(`https://${REF}.supabase.co/storage/v1`, baseLocal),
    ).toThrow(/almacén.*maestro.*base.*local/is);
  });

  it('un almacén local con la base del maestro se niega diciendo los dos', () => {
    expect(() => exigirAlmacenPermitido('http://localhost:9000', baseMaestro)).toThrow(
      /almacén.*local.*base.*maestro/is,
    );
  });

  it('el mensaje no repite las credenciales de la URL', () => {
    let texto = '';
    try {
      exigirAlmacenPermitido(`https://usuario:ClaveSecreta9@${REF}.supabase.co`, baseMaestro);
    } catch (error) {
      texto = error instanceof Error ? error.message : String(error);
    }
    expect(texto).not.toContain('ClaveSecreta9');
  });
});
