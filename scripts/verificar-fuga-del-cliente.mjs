#!/usr/bin/env node
/**
 * LA FUGA DEL CLIENTE (PAR-2 · lote 10).
 *
 * Falla si en un archivo versionado aparece el nombre del restaurante que nació del maestro, su
 * prefijo de folio, su organización, sus URLs, su proyecto de Supabase, sus colores de marca o los
 * platillos de su carta como valor fijo. El maestro es de cada negocio y Morphiq firma: ninguno de
 * esos datos puede viajar como valor fijo ni por omisión.
 *
 *   node scripts/verificar-fuga-del-cliente.mjs            # la puerta
 *   node scripts/verificar-fuga-del-cliente.mjs --listar    # todas las coincidencias, sin juzgar
 *
 * Excepciones: `scripts/fuga-del-cliente.excepciones.json`, una por archivo y regla, con su número
 * exacto y su motivo. La historia de la paridad (`docs/paridad-2/`, el ADR 0002, `ORIGEN-PAR2.md`
 * y `scripts/paridad-2/`) está exenta por definición. Las expresiones viven en
 * `scripts/lib/fuga-del-cliente.mjs`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analizar, juzgar, REGLAS } from './lib/fuga-del-cliente.mjs';

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)));
const EXCEPCIONES = join(RAIZ, 'scripts', 'fuga-del-cliente.excepciones.json');
const BINARIOS =
  /\.(?:png|jpe?g|gif|webp|ico|icns|woff2?|ttf|otf|mp3|ogg|wav|pdf|zip|gz|exe|apk|bin)$/i;
const TOPE_DE_BYTES = 4 * 1024 * 1024;

function archivosVersionados() {
  // Versionados Y los nuevos que todavía no se agregan (ni los ignora `.gitignore`): una fuga no
  // espera al `git add` para ser una fuga.
  const salida = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: RAIZ,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    },
  );
  return salida.split('\0').filter((ruta) => ruta !== '' && !BINARIOS.test(ruta));
}

function leerArchivos() {
  const archivos = [];
  for (const ruta of archivosVersionados()) {
    if (ruta === 'pnpm-lock.yaml') continue;
    try {
      if (statSync(join(RAIZ, ruta)).size > TOPE_DE_BYTES) continue;
      archivos.push({ ruta, texto: readFileSync(join(RAIZ, ruta), 'utf8') });
    } catch {
      // Un archivo versionado que ya no está en disco (borrado sin confirmar): no hay qué mirar.
    }
  }
  return archivos;
}

const archivos = leerArchivos();
const hallazgos = analizar(archivos);

if (process.argv.includes('--listar')) {
  for (const h of hallazgos) console.log(`${h.regla}\t${h.cuenta}\t${h.ruta}\t${h.ejemplo}`);
  console.log(`${String(hallazgos.length)} archivo(s)·regla con coincidencias`);
  process.exit(0);
}

let excepciones;
try {
  excepciones = JSON.parse(readFileSync(EXCEPCIONES, 'utf8')).excepciones;
  if (!Array.isArray(excepciones)) throw new Error('falta «excepciones»');
} catch (error) {
  console.error(
    `✗ No se pudo leer ${EXCEPCIONES}: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(2);
}

const fallos = juzgar(hallazgos, excepciones);
if (fallos.length > 0) {
  console.error(
    `✗ LA FUGA DEL CLIENTE: ${String(fallos.length)} hallazgo(s) en ${String(archivos.length)} archivos.\n` +
      'El maestro no lleva datos de un negocio: usa los de cada negocio (su configuración) o un\n' +
      'ejemplo neutro. Sólo un comentario histórico puede quedarse, y entonces va como excepción de\n' +
      'ese archivo, con su motivo.\n',
  );
  for (const fallo of fallos) console.error(`  · ${fallo}`);
  process.exit(1);
}
console.log(
  `✓ Sin fugas del cliente: ${String(archivos.length)} archivos, ${String(REGLAS.length)} reglas, ` +
    `${String(excepciones.length)} excepciones declaradas (una por archivo y regla).`,
);
