import { sql } from 'kysely';
import { afterAll, describe, expect, it } from 'vitest';

import { cerrarDb, obtenerDb } from '../cliente.ts';

/**
 * H-060 · NINGUNA FUNCIÓN DE `public` DEJA `EXECUTE` A PUBLIC, MIRADO EN EL CATÁLOGO DE UNA BASE RECIÉN MIGRADA.
 *
 * ── Por qué `verify:rls` no las vio ──────────────────────────────────────────────────────────────────────
 * `verify:rls` (y la comprobación gemela de `verify:acople`) pregunta `has_function_privilege('anon' …)` y
 * `has_function_privilege('authenticated' …)`, y sólo corre contra la base viva de Supabase, donde esos roles
 * existen y heredan de PUBLIC. En la CI y en cualquier base local (un Postgres pelado) `anon` y `authenticated` NO
 * existen: la pregunta no se puede hacer, la puerta no está en el trabajo de integración, y el `EXECUTE` de PUBLIC
 * —que es la causa— nadie lo mira. Esta prueba mira la causa: la ACL de la función (`proacl`), con o sin esos
 * roles. Una función con `proacl` nulo es una función con los privilegios de fábrica, es decir, abierta a PUBLIC.
 *
 * Se miran las funciones de TODOS los esquemas (no sólo `public`) y también los agregados y las de ventana;
 * las de las extensiones quedan fuera (no son nuestras), como en la regla 0011 del linter.
 */

/** Las que se dejan abiertas a PUBLIC a propósito: nombre → motivo. Hoy ninguna. */
const EXCEPCIONES: Readonly<Record<string, string>> = {};

afterAll(async () => {
  await cerrarDb();
});

describe('las funciones de la base', () => {
  it('ninguna deja EXECUTE a PUBLIC, ni a anon o authenticated si existen', async () => {
    const filas = await sql<{ funcion: string; quien: string }>`
      select p.oid::regprocedure::text as funcion, 'PUBLIC' as quien
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
       where n.nspname not in ('pg_catalog', 'information_schema')
         and n.nspname not like 'pg\_toast%'
         and p.prokind in ('f', 'p', 'a', 'w')
         and not exists (
           select 1 from pg_depend d
            where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
         )
         and (
           p.proacl is null
           or exists (
             select 1 from aclexplode(p.proacl) a
              where a.grantee = 0 and a.privilege_type = 'EXECUTE'
           )
         )
      union all
      select p.oid::regprocedure::text, r.rolname::text
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        join pg_roles r on r.rolname in ('anon', 'authenticated')
       where n.nspname not in ('pg_catalog', 'information_schema')
         and n.nspname not like 'pg\_toast%'
         and p.prokind in ('f', 'p', 'a', 'w')
         and not exists (
           select 1 from pg_depend d
            where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
         )
         and has_function_privilege(r.oid, p.oid, 'EXECUTE')
       order by 1, 2
    `.execute(obtenerDb());

    const abiertas = filas.rows
      .filter((f) => !(f.funcion.replace(/^public\./, '').replace(/\(.*$/, '') in EXCEPCIONES))
      .map((f) => `${f.funcion} · ${f.quien}`);
    expect(abiertas).toEqual([]);
  });

  it('la prueba mira funciones de verdad (no pasa en vacío)', async () => {
    const { rows } = await sql<{ n: number }>`
      select count(*)::int as n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
       where s.nspname = 'public' and p.prokind in ('f', 'p')
    `.execute(obtenerDb());
    expect(rows[0]?.n).toBeGreaterThanOrEqual(18);
  });
});
