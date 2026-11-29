import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

/**
 * La 900 EJECUTADA, con y sin los roles de Supabase, sobre un PostgreSQL de verdad en memoria (PGlite): ni la
 * CI ni la base local tienen `anon` y `authenticated`, y ahí está justo lo que la prueba de catálogo no puede
 * mirar. Las dos funciones de la 195 y la 196 se imitan con su firma y su forma (trigger, abiertas de fábrica).
 */
const SQL_900 = readFileSync(
  fileURLToPath(new URL('./sql/900_cerrar_funciones_de_paridad.sql', import.meta.url)),
  'utf8',
);

const FUNCIONES = [
  'public.costo_exacto_coherente()',
  'public.productos_orden_al_cambiar_de_categoria()',
] as const;

const CREAR = `
  create function public.costo_exacto_coherente() returns trigger language plpgsql as $$ begin return new; end $$;
  create function public.productos_orden_al_cambiar_de_categoria() returns trigger language plpgsql as $$ begin return new; end $$;
`;

let db: PGlite;

beforeEach(async () => {
  db = await PGlite.create();
  await db.exec(CREAR);
});

afterEach(async () => {
  await db.close();
});

async function abiertoAPublic(funcion: string): Promise<boolean> {
  const { rows } = await db.query<{ abierta: boolean }>(
    `select (p.proacl is null or exists (
        select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'
      )) as abierta
       from pg_proc p where p.oid = $1::regprocedure`,
    [funcion],
  );
  return rows[0]?.abierta ?? true;
}

async function puede(rol: string, funcion: string): Promise<boolean> {
  const { rows } = await db.query<{ puede: boolean }>(
    `select has_function_privilege($1, $2::regprocedure, 'EXECUTE') as puede`,
    [rol, funcion],
  );
  return rows[0]?.puede ?? true;
}

describe('la 900 ejecutada', () => {
  it('sin anon ni authenticated (un Postgres pelado) cierra las dos a PUBLIC y sigue', async () => {
    for (const f of FUNCIONES) expect(await abiertoAPublic(f)).toBe(true);
    await db.exec(SQL_900);
    for (const f of FUNCIONES) expect(await abiertoAPublic(f)).toBe(false);
  });

  it('con anon y authenticated (Supabase) les quita el EXECUTE concedido y el heredado, y es idempotente', async () => {
    await db.exec('create role anon; create role authenticated;');
    await db.exec(
      FUNCIONES.map((f) => `grant execute on function ${f} to anon, authenticated;`).join('\n'),
    );
    await db.exec(SQL_900);
    await db.exec(SQL_900);
    for (const f of FUNCIONES) {
      expect(await abiertoAPublic(f)).toBe(false);
      expect(await puede('anon', f)).toBe(false);
      expect(await puede('authenticated', f)).toBe(false);
    }
  });

  it('si otro rol con GRANT OPTION le dio EXECUTE a authenticated, la migración FALLA en vez de callarlo', async () => {
    await db.exec('create role anon; create role authenticated; create role intermedio;');
    await db.exec(`
      grant execute on function public.costo_exacto_coherente() to intermedio with grant option;
      set role intermedio;
      grant execute on function public.costo_exacto_coherente() to authenticated;
      reset role;
    `);
    await expect(db.exec(SQL_900)).rejects.toThrow(
      /900: .*costo_exacto_coherente.* anon o authenticated/,
    );
  });

  it('si falta una de las dos funciones, falla diciendo cuál', async () => {
    await db.exec('drop function public.productos_orden_al_cambiar_de_categoria();');
    await expect(db.exec(SQL_900)).rejects.toThrow(/900: no existe public\.productos_orden/);
  });
});
