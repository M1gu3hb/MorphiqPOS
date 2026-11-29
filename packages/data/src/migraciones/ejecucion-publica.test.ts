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
 */

const CARPETA = fileURLToPath(new URL('./sql/', import.meta.url));

/** Las que se dejan abiertas a PUBLIC a propósito. Hoy ninguna: cada una que entre aquí lleva su motivo. */
const EXCEPCIONES: Readonly<Record<string, string>> = {};

interface Fuente {
  readonly archivo: string;
  readonly sql: string;
}

/** Quita los comentarios de línea y de bloque: un `revoke` escrito en un comentario no revoca nada. */
function sinComentarios(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

/**
 * Las funciones de `public` que, después de aplicar `fuentes` en orden, siguen con `EXECUTE` para PUBLIC.
 *
 * Reconoce tres sentencias, también dentro de un `execute '…'` de un bloque `do`:
 *   · `create [or replace] function [public.]nombre(` · la función nace abierta (si ya existía, conserva lo que tenía);
 *   · `revoke (all|execute) on all functions in schema public from public` · cierra las que existen hasta ahora;
 *   · `drop function nombre(` · la olvida: si se vuelve a crear, nace abierta otra vez;
 *   · `revoke (all|execute) on function [public.]nombre(…) from … public …` · cierra una.
 */
export function funcionesAbiertasAPublic(fuentes: readonly Fuente[]): string[] {
  const abiertas = new Set<string>();
  const conocidas = new Set<string>();
  const sentencias = new RegExp(
    [
      String.raw`create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-z0-9_]+)\s*\(`,
      String.raw`revoke\s+(?:all|execute)(?:\s+privileges)?\s+on\s+all\s+functions\s+in\s+schema\s+public\s+from\s+([^;']+)`,
      String.raw`revoke\s+(?:all|execute)(?:\s+privileges)?\s+on\s+function\s+(?:public\.)?([a-z0-9_]+)\s*\([^)]*\)\s+from\s+([^;']+)`,
      String.raw`drop\s+function\s+(?:if\s+exists\s+)?(?:public\.)?([a-z0-9_]+)\s*\(`,
    ].join('|'),
    'gi',
  );
  const cierraAPublic = (destinatarios: string | undefined): boolean =>
    (destinatarios ?? '')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .includes('public');

  for (const { sql } of fuentes) {
    for (const m of sinComentarios(sql).matchAll(sentencias)) {
      const [, creada, destinatariosDeTodas, cerrada, destinatariosDeUna, borrada] = m;
      if (creada !== undefined) {
        // `create or replace` conserva la ACL de la función que ya existía: sólo la primera creación nace abierta.
        if (!conocidas.has(creada.toLowerCase())) abiertas.add(creada.toLowerCase());
        conocidas.add(creada.toLowerCase());
      } else if (borrada !== undefined) {
        conocidas.delete(borrada.toLowerCase());
        abiertas.delete(borrada.toLowerCase());
      } else if (cerrada !== undefined) {
        if (cierraAPublic(destinatariosDeUna)) abiertas.delete(cerrada.toLowerCase());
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

  it('cada excepción sigue existiendo y lleva su motivo', () => {
    const todas = new Set(funcionesAbiertasAPublic(fuentes));
    for (const [nombre, motivo] of Object.entries(EXCEPCIONES)) {
      expect(motivo.length, nombre).toBeGreaterThan(20);
      expect(todas.has(nombre), `${nombre} ya no está abierta: quítala de EXCEPCIONES`).toBe(true);
    }
  });
});
