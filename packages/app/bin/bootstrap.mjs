#!/usr/bin/env node
/**
 * `pnpm db:bootstrap` — la puerta al sistema cerrado (F1.1-C-04).
 *
 *   pnpm db:bootstrap --org demo-acople-ferreteria --persona "Demo" --pin 1234
 *   pnpm db:bootstrap --org <slug-de-un-negocio-nuevo> --persona "<nombre>" --pin <4-8 dígitos>
 *
 * **Se niega sobre los cuatro negocios reales** (`packages/contracts/src/negocios`): ahí
 * crearía un dueño o le rotaría el PIN al que hay. El PIN de un negocio que cobra lo
 * cambia su dueño desde la aplicación. Los ejemplos de aquí usaban La Broca y
 * Jacaranda, que son dos de ellos.
 *
 * Deja lista una cuenta de dueño con PIN. Eso es todo lo que hace falta: desde
 * T2 del port del restaurante ya no hay código de enrolamiento que teclear —la
 * caja se da de alta sola la primera vez que alguien entra con su PIN—.
 *
 * **El PIN se pasa por argumento y eso deja rastro en el historial del shell.**
 * Es aceptable porque este script se corre una vez, en la máquina del
 * desarrollador, y el PIN se cambia después desde la aplicación. Si te importa,
 * pásalo por `MORPHIQPOS_PIN` en vez de `--pin`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
config({ path: [join(RAIZ, '.env.local'), join(RAIZ, '.env'), '.env.local', '.env'], quiet: true });

function bandera(nombre) {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

const organizacionSlug = bandera('org');
const nombrePersona = bandera('persona');
const pin = bandera('pin') ?? process.env['MORPHIQPOS_PIN'];
const nombreTerminal = bandera('terminal');
const pimienta = process.env['PIN_PEPPER'];

if (organizacionSlug === undefined || nombrePersona === undefined || pin === undefined) {
  console.error(
    'Uso: pnpm db:bootstrap --org <slug> --persona "<nombre>" --pin <4-8 dígitos> [--terminal "<nombre>"]',
  );
  process.exit(1);
}
const { negocioReal } = await import('../../contracts/src/negocios/index.ts');
const real = negocioReal(organizacionSlug);
if (real !== null) {
  console.error(
    `✗ «${organizacionSlug}» es ${real.nombre}, un negocio REAL que cobra. db:bootstrap no crea ` +
      'dueños ni rota PIN en él: su dueño lo cambia desde Configuración → Personas y seguridad → Usuarios POS.',
  );
  process.exit(1);
}
if (pimienta === undefined || pimienta.length === 0) {
  console.error('Falta PIN_PEPPER en .env. Sin pimienta el hash del PIN no se calcula.');
  process.exit(1);
}

// PAR-2.L8C · L8C-1 · A QUÉ BASE ESCRIBE, decidido ANTES de conectar y dicho ANTES de escribir:
// la misma lista positiva que los demás guiones (la local o el proyecto del maestro; nunca el pooler
// de la app, un host fuera de la lista ni un proyecto de otro cliente).
const { exigirBaseQueSePuedeTocar } = await import('../../data/src/verificacion/base-permitida.ts');
try {
  console.log(`  Base: ${exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']).etiqueta}`);
} catch (error) {
  console.error(`
✗ No se escribe: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
const { prepararPrimerAcceso } = await import('../src/arranque/primer-acceso.ts');
const { cerrarDb } = await import('@morphiqpos/data');

try {
  const r = await prepararPrimerAcceso({
    organizacionSlug,
    nombrePersona,
    pin,
    pimienta,
    nombreTerminal,
  });

  console.log('');
  console.log(`  Negocio ....... ${r.organizacion}`);
  console.log(`  Sucursal ...... ${r.sucursal}`);
  console.log(`  Terminal ...... ${r.terminal ?? 'ninguna todavía (se crea sola al entrar)'}`);
  console.log(`  Dueño ......... ${r.persona}`);
  console.log(`  PIN ........... ${r.pinRotado ? 'ROTADO' : 'creado'} (${pin.length} dígitos)`);
  console.log('');
  console.log('  Abre /login-pos, toca tu nombre y teclea el PIN.');
  console.log('');
} catch (error) {
  console.error('');
  console.error('✗ El arranque falló. La base quedó como estaba.');
  console.error('');
  console.error(`  ${error instanceof Error ? error.message : String(error)}`);
  console.error('');
  process.exitCode = 1;
} finally {
  await cerrarDb();
}
