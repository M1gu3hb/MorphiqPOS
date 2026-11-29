import { describe, expect, it } from 'vitest';

import { exigirBaseDesechable } from './postgres.ts';

/**
 * Las pruebas de integración borran tablas: su base no puede ser la de producción
 * (bloque B.5 de la 2.4). Sin la guarda, `prepararPostgres` aceptaba cualquier url.
 */
describe('exigirBaseDesechable', () => {
  const PRODUCCION = 'wyqmzhliurwyxuyxznpb';

  it('se niega con el host directo de producción', () => {
    expect(() => {
      exigirBaseDesechable(`postgresql://postgres:x@db.${PRODUCCION}.supabase.co:5432/postgres`);
    }).toThrow(/PRODUCCIÓN/);
  });

  it('se niega con el usuario del pooler de producción', () => {
    expect(() => {
      exigirBaseDesechable(
        `postgresql://postgres.${PRODUCCION}:x@aws-0-us-east-1.pooler.supabase.com:5432/postgres`,
      );
    }).toThrow(/PRODUCCIÓN/);
  });

  it('se niega si el proyecto vinculado es producción, aunque la url sea local', () => {
    expect(() => {
      exigirBaseDesechable('postgresql://postgres:postgres@localhost:5432/prueba', PRODUCCION);
    }).toThrow(/MORPHIQPOS_SUPABASE_PROJECT_REF/);
  });

  it('deja pasar un Postgres local (la base de servicio de la CI y las desechables)', () => {
    expect(() => {
      exigirBaseDesechable('postgresql://postgres:postgres@localhost:5432/prueba', '');
    }).not.toThrow();
    expect(() => {
      exigirBaseDesechable('postgres://morphiqpos:morphiqpos_ci@localhost:5433/morphiqpos_pruebas');
    }).not.toThrow();
    expect(() => {
      exigirBaseDesechable('postgres://morphiqpos:x@127.0.0.1:55433/par2_l8c');
    }).not.toThrow();
  });

  // PAR-2.L8C · L8C-2: era una lista NEGRA (sólo negaba lo que conocía). Ahora es la lista positiva:
  // una base de pruebas es local; lo demás se niega ANTES de conectar, aunque nadie lo conozca.
  it.each([
    ['un host inventado', 'postgres://u:p@base.invalid:5432/x'],
    [
      'un proyecto de Supabase que nadie listó (la «rama» de antes)',
      'postgresql://postgres.abcdefghijklmnopqrst:x@aws-0-us-east-1.pooler.supabase.com:5432/postgres',
    ],
    [
      'el pooler de transacción (6543)',
      'postgres://postgres.abcdefghijklmnopqrst:x@aws-0-us-east-1.pooler.supabase.com:6543/postgres',
    ],
    ['el 6543 aunque el host sea local', 'postgres://u:p@127.0.0.1:6543/x'],
    ['un ?host= hacia un host ajeno', 'postgres://u:p@127.0.0.1:55433/x?host=db.ajeno.invalid'],
    ['un ?port=', 'postgres://u:p@127.0.0.1:55433/x?port=6543'],
  ])('se niega con %s', (_etiqueta, url) => {
    expect(() => {
      exigirBaseDesechable(url);
    }).toThrow(/base DESECHABLE|PRODUCCIÓN/);
  });

  it('el mensaje de rechazo no repite la contraseña de la cadena', () => {
    let mensaje = '';
    try {
      exigirBaseDesechable('postgres://u:ClaveMuySecreta99@base.invalid:5432/x');
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).not.toBe('');
    expect(mensaje).not.toContain('ClaveMuySecreta99');
  });
});

describe('prepararPostgres', () => {
  it('se niega ANTES de intentar conectarse a una url de producción', async () => {
    // `.invalid` no resuelve nunca: sin la guarda, la función se quedaría 30 s esperando
    // a una base que no contesta, y esta prueba caería por tiempo. Con ella, se niega ya.
    const antes = process.env['DATABASE_URL_PRUEBAS'];
    process.env['DATABASE_URL_PRUEBAS'] =
      'postgresql://postgres:x@db.wyqmzhliurwyxuyxznpb.invalid:5432/postgres';
    try {
      const { prepararPostgres } = await import('./postgres.ts');
      await expect(prepararPostgres()).rejects.toThrow(/PRODUCCIÓN/);
    } finally {
      if (antes === undefined) delete process.env['DATABASE_URL_PRUEBAS'];
      else process.env['DATABASE_URL_PRUEBAS'] = antes;
    }
  });
});

describe('prepararPostgres y el proyecto vinculado (L8D-4, mutante A4)', () => {
  it('con MORPHIQPOS_SUPABASE_PROJECT_REF en el maestro se niega aunque la url sea local', async () => {
    // Una url local que no contesta: sin pasarle el vinculado a la guarda, la función se quedaría
    // esperando 30 s a una base que no existe en lugar de negarse ya.
    const antes = {
      url: process.env['DATABASE_URL_PRUEBAS'],
      ref: process.env['MORPHIQPOS_SUPABASE_PROJECT_REF'],
    };
    process.env['DATABASE_URL_PRUEBAS'] = 'postgres://u:p@127.0.0.1:1/x';
    process.env['MORPHIQPOS_SUPABASE_PROJECT_REF'] = 'wyqmzhliurwyxuyxznpb';
    try {
      const { prepararPostgres } = await import('./postgres.ts');
      await expect(prepararPostgres()).rejects.toThrow(/MORPHIQPOS_SUPABASE_PROJECT_REF/);
    } finally {
      for (const [clave, valor] of [
        ['DATABASE_URL_PRUEBAS', antes.url],
        ['MORPHIQPOS_SUPABASE_PROJECT_REF', antes.ref],
      ] as const) {
        if (valor === undefined) Reflect.deleteProperty(process.env, clave);
        else process.env[clave] = valor;
      }
    }
  });
});
