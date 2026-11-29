import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { sql } from 'kysely';
import { afterAll, describe, expect, it } from 'vitest';

import { cerrarDb, obtenerDb } from '../cliente.ts';
import { diferenciasDeContrato, type ContratoEsquema } from './contrato-esquema.ts';

/**
 * H-059 · EL CONTRATO DEL ESQUEMA DECLARA TODO LO QUE LAS MIGRACIONES CREAN, MIRADO EN UNA BASE RECIÉN MIGRADA.
 *
 * `verify:esquema` compara `scripts/esquema-esperado.json` con la base viva de producción, y sólo corre ahí: la
 * paridad con el cliente de origen trajo la 197, la 201 y la 204 con un contrato que no las declaraba, y nadie lo
 * supo hasta aplicarlas en producción. Esta prueba hace la misma comparación contra la base de la integración
 * (la CI migra desde cero antes de correrla), con la MISMA consulta: se extrae del propio guion, no se copia, para
 * que una consulta cambiada allá cambie aquí. La guarda que fija el guion a producción no se toca.
 */

const GUION = fileURLToPath(
  new URL('../../../../scripts/verificar-esquema-aplicado.mjs', import.meta.url),
);
const CONTRATO = fileURLToPath(
  new URL('../../../../scripts/esquema-esperado.json', import.meta.url),
);

function consultaDelGuion(): string {
  const coincidencia = /const CONSULTA = String\.raw`([\s\S]*?)`;/.exec(
    readFileSync(GUION, 'utf8'),
  );
  const consulta = coincidencia?.[1];
  if (consulta === undefined || !consulta.includes('json_build_object')) {
    throw new Error(
      'No se encontró la CONSULTA de verificar-esquema-aplicado.mjs: ¿cambió de forma?',
    );
  }
  return consulta;
}

afterAll(async () => {
  await cerrarDb();
});

describe('scripts/esquema-esperado.json', () => {
  it('describe exactamente la base que dejan las migraciones', async () => {
    const respuesta = await sql
      .raw<{ contrato: ContratoEsquema }>(consultaDelGuion())
      .execute(obtenerDb());
    const real = respuesta.rows[0]?.contrato;
    expect(real).toBeDefined();
    if (real === undefined) return;

    const esperado = JSON.parse(readFileSync(CONTRATO, 'utf8')) as ContratoEsquema;
    expect(diferenciasDeContrato(esperado, real)).toEqual([]);
  });
});
