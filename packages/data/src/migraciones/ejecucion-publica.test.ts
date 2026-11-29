import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { leerMigraciones } from './lectura.ts';

/**
 * H-060 · NINGUNA FUNCIÓN DE `public` TERMINA LAS MIGRACIONES CON `EXECUTE` PARA PUBLIC (parte estática).
 *
 * PostgreSQL le da `EXECUTE` a PUBLIC a toda función nueva, y `anon` y `authenticated` lo heredan de ahí. Las
 * migraciones 055 y 165 lo retiran con `revoke execute on all functions in schema public from public`, pero ese
 * `revoke` sólo alcanza a las funciones que YA existen cuando corre; el `alter default privileges … in schema
 * public` que lo acompaña no quita el `EXECUTE` de fábrica de PUBLIC (es global, no de un esquema). Una función
 * creada DESPUÉS de la 165 nace abierta salvo que su propia migración la cierre: así nacieron
 * `costo_exacto_coherente` (195) y `productos_orden_al_cambiar_de_categoria` (196), que la 900 cerró.
 *
 * Esta prueba recorre las migraciones en orden, como las aplica el ejecutor, y lleva la cuenta de qué funciones
 * están cerradas a PUBLIC. No sustituye a la prueba de integración de al lado (que mira el catálogo de una base
 * recién migrada, que es la verdad); existe porque corre sin base, en segundos, en el mismo trabajo que las demás
 * unitarias. La razón por la que `verify:rls` no las vio está en la prueba de integración.
 *
 * ── El orden: el de una base nueva y el de PRODUCCIÓN ───────────────────────────────────────────────────
 * En una base nueva las migraciones corren por número, y la 900 (la propia del maestro) corre la última: tapa
 * lo que una 205 del cliente de origen reabriría. En producción no: la 900 ya está aplicada cuando llega la 205,
 * y lo que la 205 reabra se queda abierto. Por eso la prueba del repositorio se corre también en ORDEN DE
 * PRODUCCIÓN (`enOrdenDeProduccion`: las del cliente de origen hasta la 204, luego las propias del maestro, y
 * por último las del cliente de origen que lleguen después). Consecuencia práctica: toda migración nueva que
 * cree o recree una función tiene que cerrarla ELLA MISMA a PUBLIC; la 900 no cubre a las que vengan.
 *
 * ── Lo que esta parte estática NO ve (lo ve la de integración, que lee el catálogo) ────────────────────────
 * Funciones de otro esquema (`otro.f()`) o con nombre entre comillas (`"Mayuscula"()`), y el SQL escrito con
 * espacios dentro del nombre calificado (`public . f ()`). Hoy el repositorio no crea ninguna de las tres cosas.
 */

const CARPETA = fileURLToPath(new URL('./sql/', import.meta.url));

/** Las que se dejan abiertas a PUBLIC a propósito. Hoy ninguna: cada una que entre aquí lleva su motivo. */
const EXCEPCIONES: Readonly<Record<string, string>> = {};

interface Fuente {
  readonly archivo: string;
  readonly sql: string;
}

/** La última migración del cliente de origen que producción tenía aplicada cuando entró la 900 (A-66). */
const ULTIMA_DE_ORIGEN_APLICADA = 204;
/** Las migraciones propias del maestro se numeran desde aquí (A-66). */
const PRIMERA_PROPIA_DEL_MAESTRO = 900;
/** Concederle `EXECUTE` a cualquiera de estos es abrir la función al público: PUBLIC y los dos roles de Supabase. */
const ROLES_PUBLICOS: readonly string[] = ['public', 'anon', 'authenticated'];

function versionDe(fuente: Fuente): number {
  return Number.parseInt(fuente.archivo.slice(0, 3), 10);
}

/**
 * Las migraciones en el orden en que las vería PRODUCCIÓN cuando el cliente de origen siga numerando: las suyas
 * hasta la 204, después las propias del maestro (900 en adelante, ya aplicadas) y al final las del cliente de
 * origen que lleguen después (205 a 899). Una base nueva las corre por número; producción, por llegada.
 */
export function enOrdenDeProduccion(fuentes: readonly Fuente[]): Fuente[] {
  const porVersion = [...fuentes].sort((a, b) => versionDe(a) - versionDe(b));
  const hastaLaFrontera = porVersion.filter((f) => versionDe(f) <= ULTIMA_DE_ORIGEN_APLICADA);
  const propias = porVersion.filter((f) => versionDe(f) >= PRIMERA_PROPIA_DEL_MAESTRO);
  const posteriores = porVersion.filter(
    (f) => versionDe(f) > ULTIMA_DE_ORIGEN_APLICADA && versionDe(f) < PRIMERA_PROPIA_DEL_MAESTRO,
  );
  return [...hastaLaFrontera, ...propias, ...posteriores];
}

/** Quita los comentarios de línea y de bloque: un `revoke` escrito en un comentario no revoca nada. */
function sinComentarios(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

/**
 * Las funciones de `public` que, después de aplicar `fuentes` en orden, siguen con `EXECUTE` para PUBLIC.
 *
 * Reconoce estas sentencias, también dentro de un `execute '…'` de un bloque `do`:
 *   · `create [or replace] function [public.]nombre(` · la función nace abierta (si ya existía, conserva lo que tenía);
 *   · `revoke (all|execute) on all functions in schema public from public` · cierra las que existen hasta ahora;
 *   · `drop function nombre(` · la olvida: si se vuelve a crear, nace abierta otra vez;
 *   · `revoke (all|execute) on function [public.]nombre(…) from … public …` · cierra una;
 *   · `grant (all|execute) on function [public.]nombre(…) to …` y `… on all functions in schema public to …`,
 *     cuando entre los destinatarios está PUBLIC, `anon` o `authenticated` · la(s) vuelve a abrir. Un `grant` al
 *     rol privado de la aplicación no abre nada.
 */
export function funcionesAbiertasAPublic(fuentes: readonly Fuente[]): string[] {
  const abiertas = new Set<string>();
  const conocidas = new Set<string>();
  const privilegio = String.raw`(?:all|execute)(?:\s+privileges)?`;
  const una = String.raw`on\s+function\s+(?:public\.)?([a-z0-9_]+)\s*\([^)]*\)`;
  const todas = String.raw`on\s+all\s+functions\s+in\s+schema\s+public`;
  const sentencias = new RegExp(
    [
      String.raw`create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-z0-9_]+)\s*\(`,
      String.raw`revoke\s+${privilegio}\s+${todas}\s+from\s+([^;']+)`,
      String.raw`revoke\s+${privilegio}\s+${una}\s+from\s+([^;']+)`,
      String.raw`drop\s+function\s+(?:if\s+exists\s+)?(?:public\.)?([a-z0-9_]+)\s*\(`,
      String.raw`grant\s+${privilegio}\s+${todas}\s+to\s+([^;']+)`,
      String.raw`grant\s+${privilegio}\s+${una}\s+to\s+([^;']+)`,
    ].join('|'),
    'gi',
  );
  const nombra = (destinatarios: string | undefined, roles: readonly string[]): boolean =>
    (destinatarios ?? '')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .some((d) => roles.includes(d));
  const cierraAPublic = (destinatarios: string | undefined): boolean =>
    nombra(destinatarios, ['public']);
  const abreAlPublico = (destinatarios: string | undefined): boolean =>
    nombra(destinatarios, ROLES_PUBLICOS);

  for (const { sql } of fuentes) {
    for (const m of sinComentarios(sql).matchAll(sentencias)) {
      const [
        ,
        creada,
        destinatariosDeTodas,
        cerrada,
        destinatariosDeUna,
        borrada,
        concedidaATodas,
        concedida,
        destinatariosDeLaConcedida,
      ] = m;
      if (creada !== undefined) {
        // `create or replace` conserva la ACL de la función que ya existía: sólo la primera creación nace abierta.
        if (!conocidas.has(creada.toLowerCase())) abiertas.add(creada.toLowerCase());
        conocidas.add(creada.toLowerCase());
      } else if (borrada !== undefined) {
        conocidas.delete(borrada.toLowerCase());
        abiertas.delete(borrada.toLowerCase());
      } else if (cerrada !== undefined) {
        if (cierraAPublic(destinatariosDeUna)) abiertas.delete(cerrada.toLowerCase());
      } else if (concedida !== undefined) {
        if (abreAlPublico(destinatariosDeLaConcedida)) abiertas.add(concedida.toLowerCase());
      } else if (concedidaATodas !== undefined) {
        if (abreAlPublico(concedidaATodas)) for (const nombre of conocidas) abiertas.add(nombre);
      } else if (cierraAPublic(destinatariosDeTodas)) abiertas.clear();
    }
  }
  return [...abiertas].sort();
}

describe('H-060 · el recorrido estático de las migraciones', () => {
  it('un revoke general que corre ANTES de crear la función no la cierra', () => {
    const abiertas = funcionesAbiertasAPublic([
      { archivo: '1', sql: 'revoke execute on all functions in schema public from public;' },
      {
        archivo: '2',
        sql: 'create function nueva() returns trigger language plpgsql as $$ begin end $$;',
      },
    ]);
    expect(abiertas).toEqual(['nueva']);
  });

  it('un revoke general que corre DESPUÉS la cierra, y también el revoke propio de la función', () => {
    expect(
      funcionesAbiertasAPublic([
        { archivo: '1', sql: 'create function a() returns int language sql as $$ select 1 $$;' },
        { archivo: '2', sql: 'revoke execute on all functions in schema public from public;' },
      ]),
    ).toEqual([]);
    expect(
      funcionesAbiertasAPublic([
        {
          archivo: '1',
          sql: 'create function public.b() returns int language sql as $$ select 1 $$;\nrevoke all on function b() from public;',
        },
      ]),
    ).toEqual([]);
  });

  it('un revoke que sólo nombra a anon o a authenticated NO cierra a PUBLIC (lo heredan de ahí)', () => {
    expect(
      funcionesAbiertasAPublic([
        {
          archivo: '1',
          sql: 'create function c() returns int language sql as $$ select 1 $$;\nrevoke all on function c() from anon, authenticated;',
        },
      ]),
    ).toEqual(['c']);
  });

  it('un create or replace posterior no vuelve a abrir una función ya cerrada', () => {
    expect(
      funcionesAbiertasAPublic([
        {
          archivo: '1',
          sql: 'create function d() returns int language sql as $$ select 1 $$;\nrevoke execute on function d() from public;',
        },
        {
          archivo: '2',
          sql: 'create or replace function d() returns int language sql as $$ select 2 $$;',
        },
      ]),
    ).toEqual([]);
  });

  it('un grant posterior a PUBLIC, a anon o a authenticated la vuelve a abrir; a otro rol, no', () => {
    const cerrada = {
      archivo: '1',
      sql: 'create function g() returns int language sql as $$ select 1 $$;\nrevoke execute on function g() from public;',
    };
    for (const rol of ['public', 'anon', 'authenticated', 'morphiqpos_app, anon']) {
      expect(
        funcionesAbiertasAPublic([
          cerrada,
          { archivo: '2', sql: `grant execute on function public.g() to ${rol};` },
        ]),
        rol,
      ).toEqual(['g']);
    }
    expect(
      funcionesAbiertasAPublic([
        cerrada,
        { archivo: '2', sql: 'grant execute on function g() to morphiqpos_app;' },
      ]),
    ).toEqual([]);
    expect(
      funcionesAbiertasAPublic([
        cerrada,
        { archivo: '2', sql: 'grant all on all functions in schema public to public;' },
      ]),
    ).toEqual(['g']);
  });

  it('un revoke escrito en un comentario no cierra nada', () => {
    expect(
      funcionesAbiertasAPublic([
        {
          archivo: '1',
          sql: 'create function e() returns int language sql as $$ select 1 $$;\n-- revoke execute on function e() from public;',
        },
      ]),
    ).toEqual(['e']);
  });
});

describe('H-060 · el orden de producción', () => {
  const abre =
    'create function f() returns trigger language plpgsql as $$ begin return new; end $$;';
  const cierra = 'revoke execute on function f() from public;';

  it('una 205 que borra y recrea una función cerrada por la 900 la reabre: sólo se ve en orden de producción', () => {
    const fuentes = [
      { archivo: '195_a.sql', sql: abre },
      { archivo: '205_b.sql', sql: `drop function f() cascade;\n${abre}` },
      { archivo: '900_c.sql', sql: cierra },
    ];
    expect(funcionesAbiertasAPublic(fuentes)).toEqual([]);
    expect(funcionesAbiertasAPublic(enOrdenDeProduccion(fuentes))).toEqual(['f']);
  });

  it('una 205 que crea una función nueva sin cerrarla la deja abierta; si la cierra ella misma, no', () => {
    const base = [{ archivo: '900_c.sql', sql: cierra.replace('f()', 'otra()') }];
    const nueva = abre.replace('f()', 'g()');
    expect(
      funcionesAbiertasAPublic(
        enOrdenDeProduccion([...base, { archivo: '205_b.sql', sql: nueva }]),
      ),
    ).toEqual(['g']);
    expect(
      funcionesAbiertasAPublic(
        enOrdenDeProduccion([
          ...base,
          { archivo: '205_b.sql', sql: `${nueva}\nrevoke all on function g() from public;` },
        ]),
      ),
    ).toEqual([]);
  });

  it('una 205 que le concede EXECUTE a PUBLIC a una función cerrada por la 900 la reabre: sólo se ve en orden de producción', () => {
    const fuentes = [
      { archivo: '195_a.sql', sql: abre },
      { archivo: '205_b.sql', sql: 'grant execute on function public.f() to public;' },
      { archivo: '900_c.sql', sql: cierra },
    ];
    expect(funcionesAbiertasAPublic(fuentes)).toEqual([]);
    expect(funcionesAbiertasAPublic(enOrdenDeProduccion(fuentes))).toEqual(['f']);
  });

  it('un create or replace de la 205 sobre una función cerrada por la 900 no la reabre', () => {
    const fuentes = [
      { archivo: '195_a.sql', sql: abre },
      { archivo: '205_b.sql', sql: abre.replace('create function', 'create or replace function') },
      { archivo: '900_c.sql', sql: cierra },
    ];
    expect(funcionesAbiertasAPublic(enOrdenDeProduccion(fuentes))).toEqual([]);
  });

  it('el orden: hasta la 204, las propias del maestro y después las que lleguen del cliente de origen', () => {
    const nombres = enOrdenDeProduccion(
      ['900_a.sql', '205_b.sql', '204_c.sql', '001_d.sql', '901_e.sql', '899_f.sql'].map(
        (archivo) => ({ archivo, sql: '' }),
      ),
    ).map((f) => f.archivo);
    expect(nombres).toEqual([
      '001_d.sql',
      '204_c.sql',
      '900_a.sql',
      '901_e.sql',
      '205_b.sql',
      '899_f.sql',
    ]);
  });
});

describe('H-060 · las migraciones del repositorio', () => {
  const fuentes = leerMigraciones(CARPETA).map(({ archivo, sql }) => ({ archivo, sql }));

  it('hay funciones que recorrer (la prueba no pasa en vacío)', () => {
    const creadas = fuentes.filter((f) => /create\s+(?:or\s+replace\s+)?function/i.test(f.sql));
    expect(creadas.length).toBeGreaterThan(15);
  });

  it('al terminar todas, ninguna función de public deja EXECUTE a PUBLIC (salvo las justificadas)', () => {
    const abiertas = funcionesAbiertasAPublic(fuentes).filter((f) => !(f in EXCEPCIONES));
    expect(abiertas).toEqual([]);
  });

  it('y tampoco en orden de producción (la 900 ya aplicada y una migración del cliente de origen después)', () => {
    const abiertas = funcionesAbiertasAPublic(enOrdenDeProduccion(fuentes)).filter(
      (f) => !(f in EXCEPCIONES),
    );
    expect(abiertas).toEqual([]);
  });

  it('cada excepción sigue existiendo y lleva su motivo', () => {
    const todas = new Set(funcionesAbiertasAPublic(fuentes));
    for (const [nombre, motivo] of Object.entries(EXCEPCIONES)) {
      expect(motivo.length, nombre).toBeGreaterThan(20);
      expect(todas.has(nombre), `${nombre} ya no está abierta: quítala de EXCEPCIONES`).toBe(true);
    }
  });
});
