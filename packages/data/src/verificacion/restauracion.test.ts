import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const ruta =
  process.env['MORPHIQPOS_RESTORE_DRILL_SOURCE_PATH'] ??
  resolve(process.cwd(), 'scripts/ensayar-restauracion.mjs');

describe('ensayo de restauracion', () => {
  it('queda fijado al proyecto MorphiqPOS y migra sólo el destino temporal', () => {
    const fuente = readFileSync(ruta, 'utf8');
    // PAR-2.L8C · L8C-9: el proyecto lo decide la guarda COMÚN (no una constante propia) y se llama
    // ANTES del primer comando que toca algo.
    const limpio = fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(limpio).not.toContain('wyqmzhliurwyxuyxznpb');
    const guarda = limpio.search(/exigirProyectoVinculadoDelMaestro\(\s*proyecto\s*\)/);
    const primerComando = limpio.search(/spawnSync\(|ejecutar\(/);
    expect(guarda).toBeGreaterThanOrEqual(0);
    expect(primerComando).toBeGreaterThanOrEqual(0);
    expect(guarda).toBeLessThan(primerComando);
    expect(fuente).toMatch(/['"]db['"],\s*['"]query/);
    expect(fuente).toContain("['db:migrate']");
    expect(fuente).toContain("MORPHIQPOS_SUPABASE_PROJECT_REF: ''");
  });

  it('compara filas y huellas antes de declarar éxito', () => {
    const fuente = readFileSync(ruta, 'utf8');
    expect(fuente).toContain('checksum');
    expect(fuente.match(/compararVerificacion\(/g)).toHaveLength(2);
    expect(fuente).toContain('pg_ctl');
    expect(fuente).toContain('finally');
  });

  it('ensaya PostgreSQL puro sin fabricar pg_cron y reporta el modo de purga', () => {
    const fuente = readFileSync(ruta, 'utf8');
    expect(fuente).not.toContain('escribirExtensionCron');
    expect(fuente).not.toContain('extension_control_path');
    expect(fuente).toContain('estadoPgCron');
    expect(fuente).toContain('purga manual');
  });
});
