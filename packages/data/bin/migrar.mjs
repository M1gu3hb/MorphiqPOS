#!/usr/bin/env node
/**
 * Punto de entrada de `pnpm db:migrate`.
 *
 * Lee DATABASE_URL del entorno y aplica lo que falte. Cuando la contraseña del
 * Postgres gestionado no está disponible, un project ref explícito permite usar
 * la conexión vinculada del CLI de Supabase sin cambiar el protocolo del ledger.
 *
 *   node bin/migrar.mjs            aplica
 *   node bin/migrar.mjs --ensayo   aplica y revierte, para validar el SQL
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

/**
 * El `.env` vive en la RAÍZ del monorepo, no junto a cada paquete.
 *
 * Cargarlo por ruta relativa al cwd hacía que `pnpm -r db:tipos` no lo
 * encontrara: turbo ejecuta el script con el cwd en `packages/data` y desde
 * ahí `.env` no existe. El síntoma era «Falta DATABASE_URL» con la variable
 * perfectamente puesta, que es de los errores que más tiempo hacen perder.
 */
config({
  path: [
    join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '.env.local'),
    join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '.env'),
    '.env.local',
    '.env',
  ],
  quiet: true,
});

/**
 * PAR-2.L8C · L8C-6 · LOS ARGUMENTOS, leídos una sola vez y sin perdonar nada: `--ensayo`, y
 * `--emitir <archivo>` (el archivo es obligatorio). Un argumento que el ejecutor no conoce falla; antes
 * se ignoraba, y un `--emitir` sin archivo caía en silencio a APLICAR.
 */
function leerArgumentos(argumentos) {
  let ensayo = false;
  let emitir;
  for (let i = 0; i < argumentos.length; i += 1) {
    const actual = argumentos[i];
    if (actual === '--') {
      // El separador de pnpm (`pnpm … migrate -- --ensayo`): no es un argumento del ejecutor.
    } else if (actual === '--ensayo') {
      ensayo = true;
    } else if (actual === '--emitir') {
      if (emitir !== undefined) {
        throw new Error('--emitir sólo se admite una vez.');
      }
      const archivo = argumentos[i + 1];
      if (archivo === undefined || archivo === '' || archivo.startsWith('--')) {
        throw new Error('--emitir pide un archivo: node bin/migrar.mjs --emitir <archivo>.');
      }
      emitir = archivo;
      i += 1;
    } else {
      throw new Error(
        'Hay un argumento que el ejecutor no conoce: sólo admite --ensayo y --emitir <archivo>.',
      );
    }
  }
  return { ensayo, emitir };
}

let ensayo;
let emitir;
try {
  ({ ensayo, emitir } = leerArgumentos(process.argv.slice(2)));
} catch (error) {
  console.error(`\n✗ No se migra: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

/**
 * `--emitir <archivo>` escribe la tanda y NO la aplica.
 *
 * ── Por qué existe este tercer camino ──────────────────────────────────────
 * Los dos transportes del ejecutor necesitan una credencial que esta máquina no
 * tiene: `migrar()` pide una `DATABASE_URL` con DDL —y `morphiqpos_app` no lo
 * tiene a propósito— y `migrarVinculado()` pide el ejecutable del CLI de
 * Supabase. Sin uno de los dos, las 70 migraciones no se pueden aplicar, y ése
 * es el corazón del acople.
 *
 * Lo que sale por aquí es EXACTAMENTE el mismo texto que aplicaría
 * `migrarVinculado`: la misma función, `prepararTandaVinculada`, con su
 * `begin`, sus `insert` de ledger con el hash de cada archivo, y su `commit`.
 * El ledger se lee antes y se compara con la MISMA `comprobarIntegridad`, así
 * que una migración editada después de aplicarse aborta aquí igual que allí.
 *
 * ── Lo que este camino NO da, y hay que decirlo ────────────────────────────
 * Que emitir y aplicar ocurran en la misma conexión. Entre las dos cosas
 * alguien podría aplicar otra migración, y este archivo no se enteraría. Se
 * comprueba DESPUÉS releyendo el ledger contra el disco, que es justo lo que
 * hace `verify:acople`.
 *
 * La atomicidad NO se pierde: el `begin`/`commit` viaja dentro del texto, así
 * que quien lo ejecute lo ejecuta entero o no ejecuta nada.
 */
const projectRef = process.env['MORPHIQPOS_SUPABASE_PROJECT_REF'];
const cliPath = process.env['SUPABASE_CLI_PATH'];

/**
 * PAR-2.L8 · B-2 · A QUÉ BASE VA, decidido ANTES de conectar y dicho ANTES de aplicar nada.
 *
 * Este es el guion que más escribe (DDL), así que pasa por la MISMA lista positiva que los demás
 * (`base-permitida.ts`): la base local o el proyecto del maestro por la conexión directa o la de
 * sesión; nunca el pooler de la app (6543), un host fuera de la lista ni el proyecto de otro cliente.
 * Con un proyecto vinculado del CLI de Supabase, el ref tiene que ser el del maestro. La CI migra su
 * base de servicio en `localhost` y las bases desechables, en local: ambas pasan.
 */
const { exigirBaseQueSePuedeTocar, exigirProyectoVinculadoDelMaestro } =
  await import('../src/verificacion/base-permitida.ts');
const { PROYECTO_DEL_MAESTRO } = await import('@morphiqpos/contracts/negocios');

/** El ref del vinculado, NORMALIZADO una sola vez por la guarda (L8D-5): es el que se dice y el que viaja. */
let refVinculado;

/** ¿La cadena entra al proyecto del maestro? Lo que la guarda no admite no cuenta como «sí». */
function esDelMaestro(cadena) {
  try {
    return exigirBaseQueSePuedeTocar(cadena).origen === 'maestro';
  } catch {
    // La guarda no admite la cadena (local, ajena, pooler, ilegible): no es la del maestro.
    return false;
  }
}

function decidirLaBase() {
  if (emitir === undefined && projectRef !== undefined && projectRef.length > 0) {
    // L8E-4: dos destinos a la vez no se resuelven en silencio: ni gana el ref ni gana la cadena.
    const cadena = process.env['DATABASE_URL'] ?? '';
    if (cadena !== '' && !esDelMaestro(cadena)) {
      throw new Error(
        'Hay dos destinos: MORPHIQPOS_SUPABASE_PROJECT_REF (el proyecto vinculado del maestro) y una ' +
          'DATABASE_URL que no es la del maestro. Quita uno de los dos.',
      );
    }
    refVinculado = exigirProyectoVinculadoDelMaestro(projectRef);
    return `proyecto vinculado del maestro (${PROYECTO_DEL_MAESTRO})`;
  }
  return exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']).etiqueta;
}

let ejecutor;
try {
  console.log(`  Base: ${decidirLaBase()}`);
  ejecutor = await import('../src/migraciones/ejecutor.ts');
} catch (error) {
  console.error(`\n✗ No se migra: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
let cerrar = () => Promise.resolve();

try {
  let resultado;
  if (emitir !== undefined) {
    resultado = await ejecutor.emitirTanda({ archivo: emitir, ensayo });
  } else if (refVinculado !== undefined) {
    console.log(`  proyecto Supabase vinculado "${refVinculado}"`);
    resultado = await ejecutor.migrarVinculado({
      projectRef: refVinculado,
      cliPath,
      ensayo,
      informar: (texto) => {
        console.log(texto);
      },
    });
  } else {
    const cliente = await import('../src/cliente.ts');
    cerrar = cliente.cerrarDb;
    const conexion = await cliente.comprobarConexion();
    const motor = /PostgreSQL (\S+)/.exec(conexion.version)?.[1] ?? '?';
    console.log(`  base "${conexion.base}" · PostgreSQL ${motor}`);

    resultado = await ejecutor.migrar({ ensayo });
  }

  if (resultado.aplicadas.length === 0) {
    console.log(`✓ Sin migraciones pendientes (${resultado.yaEstaban} ya aplicadas).`);
  } else if (ensayo) {
    console.log(
      `✓ Ensayo correcto: ${resultado.aplicadas.length} migración(es) válidas, revertidas.`,
    );
    for (const archivo of resultado.aplicadas) console.log(`    ${archivo}`);
  } else {
    console.log(`✓ Aplicadas ${resultado.aplicadas.length}:`);
    for (const archivo of resultado.aplicadas) console.log(`    ${archivo}`);
  }
} catch (error) {
  console.error('\n✗ La migración falló. La base quedó como estaba.\n');
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await cerrar();
}
