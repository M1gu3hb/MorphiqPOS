import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

/**
 * PAR-2.L8C · L8D-1 · `referenciaDeLaCadena` lee el SUFIJO del usuario o el host `db.<ref>`: sirve para
 * mirar, no para decidir. Nada que escriba o migre la usa; lo que decide es el destino resultante de
 * la guarda (`exigirQueEsLaBaseDelMaestro`, `proyectoAlQueEntra`). Se lee el código SIN comentarios
 * (el contrato no encuentra su propio texto ni el de una explicación).
 */
// Recorre scripts y paquetes enteros: con la máquina cargada tarda más de 5 s.
vi.setConfig({ testTimeout: 60_000 });

const RAIZ = process.cwd();

function sinComentarios(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function fuentes(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true, recursive: true })
    .filter(
      (e) =>
        e.isFile() &&
        (e.name.endsWith('.mjs') || e.name.endsWith('.ts')) &&
        !e.name.endsWith('.test.ts'),
    )
    .map((e) => join(e.parentPath, e.name))
    .filter((ruta) => !ruta.includes('node_modules'));
}

describe('referenciaDeLaCadena no decide nada', () => {
  const archivos = [
    ...fuentes('scripts'),
    ...fuentes('packages/data/src'),
    ...fuentes('packages/data/bin'),
  ];

  it('hay archivos que revisar', () => {
    expect(archivos.length).toBeGreaterThan(50);
  });

  it('ningún guion ni módulo la usa fuera de su definición', () => {
    const usan = archivos
      .filter((ruta) => !ruta.endsWith('consulta-directa.ts'))
      .filter((ruta) =>
        sinComentarios(readFileSync(ruta, 'utf8')).includes('referenciaDeLaCadena'),
      );
    expect(usan).toEqual([]);
  });
});

describe('paridad-laptop decide la base por la guarda, ANTES de leer el ledger', () => {
  const codigo = sinComentarios(readFileSync(join(RAIZ, 'scripts', 'paridad-laptop.mjs'), 'utf8'));
  const primeraLectura = codigo.indexOf('await pendientes()');

  it('con el CLI exige la base del maestro', () => {
    const guarda = codigo.search(/exigirQueEsLaBaseDelMaestro\(\s*url\s*\)/);
    expect(guarda).toBeGreaterThan(-1);
    expect(guarda).toBeLessThan(primeraLectura);
  });

  it('con --transporte url exige una base local', () => {
    const guarda = codigo.search(/exigirQueEsLaBaseLocal\(\s*url\s*\)/);
    expect(guarda).toBeGreaterThan(-1);
    expect(guarda).toBeLessThan(primeraLectura);
  });
});

describe('los registros no enmascaran la contraseña con una regex (L8D-7)', () => {
  it.each(['pruebas/postgres.setup.ts', 'packages/testing/src/postgres.ts'])('%s', (ruta) => {
    const fuente = sinComentarios(readFileSync(join(RAIZ, ruta), 'utf8'));
    expect(fuente).not.toMatch(/replace\(\s*\/:\[\^:@\]/);
    expect(fuente).toMatch(/etiquetaDeBase\(/);
  });
});
