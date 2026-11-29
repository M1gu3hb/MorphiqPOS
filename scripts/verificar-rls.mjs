#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  cadenaDeVerificacion,
  consultarViva,
  proyectoVerificado,
} from '../packages/data/src/verificacion/consulta-directa.ts';
import { resolverCli } from '../packages/data/src/verificacion/cli-supabase.ts';
import {
  decirElProyectoVinculado,
  decirLaBase,
  exigirBaseQueSePuedeTocar,
} from './lib/lectura-segura.mjs';
import { problemasDeSeguridad } from '../packages/data/src/verificacion/rls.ts';

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)));
const PROYECTO_VINCULADO = join(RAIZ, 'supabase', '.temp', 'linked-project.json');
// El proyecto contra el que se verifica: el de la Fase A, o el que diga
// `MORPHIQPOS_PROYECTO_VERIFICADO` (DP-10.5, la mudanza).
// L8E-8: un ref que no es el del maestro se dice con un mensaje, no con una traza.
let PROYECTO_MORPHIQPOS;
try {
  PROYECTO_MORPHIQPOS = proyectoVerificado();
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const CONSULTA = String.raw`
with relaciones as (
  select
    format('%I.%I', n.nspname, c.relname) as clave,
    case c.relkind
      when 'r' then 'tabla'
      when 'p' then 'tabla_particionada'
      when 'v' then 'vista'
      when 'm' then 'vista_materializada'
    end as tipo,
    case when c.relkind in ('r', 'p') then c.relrowsecurity else null end as "rlsActiva",
    case when c.relkind in ('r', 'p') then c.relforcerowsecurity else null end as "rlsForzada",
    has_table_privilege('anon', format('%I.%I', n.nspname, c.relname), 'SELECT') as "selectAnon",
    has_table_privilege('authenticated', format('%I.%I', n.nspname, c.relname), 'SELECT')
      as "selectAuthenticated"
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p', 'v', 'm')
), indices as (
  select
    i.relname as nombre,
    x.indisunique as unico,
    x.indisvalid as valido
  from pg_catalog.pg_index x
  join pg_catalog.pg_class i on i.oid = x.indexrelid
  join pg_catalog.pg_class t on t.oid = x.indrelid
  join pg_catalog.pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
), funciones as (
  select
    format(
      '%I.%I(%s)',
      n.nspname,
      p.proname,
      pg_catalog.pg_get_function_identity_arguments(p.oid)
    ) as clave,
    has_function_privilege('anon', p.oid, 'EXECUTE') as "executeAnon",
    has_function_privilege('authenticated', p.oid, 'EXECUTE') as "executeAuthenticated"
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
), disparadores as (
  select tg.tgname as nombre
  from pg_catalog.pg_trigger tg
  join pg_catalog.pg_class c on c.oid = tg.tgrelid
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not tg.tgisinternal
)
select json_build_object(
  'relaciones', coalesce(
    (select json_agg(row_to_json(r) order by r.clave) from relaciones r),
    '[]'::json
  ),
  'indices', coalesce(
    (select json_agg(row_to_json(i) order by i.nombre) from indices i),
    '[]'::json
  ),
  'funciones', coalesce(
    (select json_agg(row_to_json(f) order by f.clave) from funciones f),
    '[]'::json
  ),
  'disparadores', coalesce(
    (select json_agg(d.nombre order by d.nombre) from disparadores d),
    '[]'::json
  )
) as estado;
`;

function referenciaVinculada() {
  const declarada = process.env['MORPHIQPOS_SUPABASE_PROJECT_REF'];
  if (declarada !== undefined && declarada !== '') return declarada;
  if (!existsSync(PROYECTO_VINCULADO)) {
    throw new Error('Falta MORPHIQPOS_SUPABASE_PROJECT_REF y no existe un vínculo local.');
  }

  const vinculada = JSON.parse(readFileSync(PROYECTO_VINCULADO, 'utf8'));
  if (typeof vinculada !== 'object' || vinculada === null || !('ref' in vinculada)) {
    throw new Error('El vínculo local de Supabase no contiene una referencia válida.');
  }
  return vinculada.ref;
}

/**
 * Valida el estado que devuelva CUALQUIERA de los dos transportes.
 *
 * Estaba escrita dentro del camino del CLI, y al aparecer el segundo transporte
 * eso habría dejado la conexión directa sin comprobar la forma del dato. Una
 * comprobación que sólo cubre una de las dos vías es justo la que se olvida.
 */
function exigirEstado(estado, origen) {
  if (
    typeof estado !== 'object' ||
    estado === null ||
    !Array.isArray(estado.relaciones) ||
    !Array.isArray(estado.indices) ||
    !Array.isArray(estado.funciones)
  ) {
    throw new Error(`${origen} devolvió un estado de seguridad inválido.`);
  }
  return estado;
}

/**
 * Lee el estado por conexión directa cuando hay cadena, y por el CLI si no.
 *
 * ── Por qué se añadió el primer camino ──────────────────────────────────────
 * Esta puerta hablaba con la base de UNA sola manera: `spawnSync` sobre un
 * ejecutable llamado `supabase`. En la máquina donde se hizo el acople ese
 * ejecutable no existe, así que la puerta no se podía ejecutar — y una puerta
 * que no corre no protege nada. El SQL es el mismo, la base es la misma y el
 * cerrojo de la referencia de proyecto sigue puesto: lo único que cambia es
 * por dónde viaja la consulta.
 */
async function leerEstadoDirecto() {
  decirLaBase(exigirBaseQueSePuedeTocar(cadenaDeVerificacion()));
  const respuesta = await consultarViva(CONSULTA, { proyectoEsperado: PROYECTO_MORPHIQPOS });
  return exigirEstado(respuesta.rows?.[0]?.estado, 'La conexión directa');
}

function leerEstado() {
  const proyecto = referenciaVinculada();
  if (proyecto !== PROYECTO_MORPHIQPOS) {
    throw new Error(`Verificación cancelada: la referencia debe ser ${PROYECTO_MORPHIQPOS}.`);
  }
  decirElProyectoVinculado(proyecto);

  const cli = resolverCli(process.env['SUPABASE_CLI_PATH']);
  const carpeta = mkdtempSync(join(tmpdir(), 'morphiqpos-rls-'));
  const archivo = join(carpeta, 'verificar-rls.sql');
  writeFileSync(archivo, CONSULTA, 'utf8');

  try {
    const resultado = spawnSync(
      cli,
      [
        'db',
        'query',
        '--output-format',
        'json',
        '--linked',
        '--project-ref',
        proyecto,
        '--file',
        archivo,
      ],
      { cwd: RAIZ, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, windowsHide: true },
    );
    if (resultado.error !== undefined) throw resultado.error;
    if (resultado.status !== 0) {
      const detalle = [resultado.stderr.trim(), resultado.stdout.trim()].filter(Boolean).join('\n');
      throw new Error(`Supabase CLI no pudo leer RLS y grants: ${detalle}`);
    }

    const respuesta = JSON.parse(resultado.stdout);
    return exigirEstado(respuesta?.rows?.[0]?.estado, 'Supabase CLI');
  } finally {
    rmSync(carpeta, { force: true, recursive: true });
  }
}

try {
  const estado = cadenaDeVerificacion() === undefined ? leerEstado() : await leerEstadoDirecto();
  const problemas = problemasDeSeguridad(estado);
  if (problemas.length > 0) {
    throw new Error(
      `${problemas.length} problema(s) de RLS, grants o índices:\n` +
        problemas.map((problema) => `  - ${problema}`).join('\n'),
    );
  }
  console.log(
    `✓ RLS y grants cerrados en ${estado.relaciones.length} relaciones y ` +
      `${estado.funciones.length} funciones; índices 046 presentes (o su disparador sustituto).`,
  );
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
