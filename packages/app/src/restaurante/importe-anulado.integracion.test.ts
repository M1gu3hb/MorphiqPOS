import type { Ambito } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import { abrirLasCajas, ambitoDeCaja, sentarYPedir } from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · L4-02 · `importeAnuladoCentavos` ES LO QUE BAJÓ EL TOTAL DE LA CUENTA.
 *
 * Informaba el importe de la línea partida; con un descuento fijo en la cuenta el total cae otra
 * cosa (la cuenta se revalora) y quien concilia «cobrado = original − descuento − anulado» veía
 * una diferencia. Ahora el campo (la respuesta y la auditoría) es la caída real del total.
 */
const SECRETO = 'secreto_de_integracion_de_la_anulacion_en_division_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 300_000;

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';

beforeAll(async () => {
  salon = await salonEnFila('Anular en cuenta dividida', 8);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  await abrirLasCajas(salon);
}, T);

const comoGerente = (): Ambito => ({ ...ambitoDeCaja(salon), rol: 'gerente', empleoId: gerenteId });

async function descontarConLaGerente(ordenId: string, monto: number): Promise<void> {
  const autorizacion = firmarAutorizacion(
    {
      org: salon.negocio.organizacionId,
      supervisor: gerenteId,
      rol: 'gerente',
      solicita: salon.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      cuenta: ordenId,
      monto: String(monto),
    },
    SECRETO,
  );
  exigirOk(
    await comando(descontarCuenta, {
      entrada: { ordenId, descuentoCentavos: monto, motivo: 'Cliente frecuente', autorizacion },
      ambito: ambitoDeCaja(salon),
      idempotencyKey: clave(),
    }),
    'descontar',
  );
}

async function totalDe(ordenId: string): Promise<bigint> {
  const fila = await obtenerDb()
    .selectFrom('ordenes')
    .select('total_centavos')
    .where('id', '=', ordenId)
    .executeTakeFirstOrThrow();
  return fila.total_centavos;
}

async function lineaDe(ordenId: string, empieza: string): Promise<string> {
  const lineas = await obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'producto_nombre'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  const linea = lineas.find((l) => l.producto_nombre.startsWith(empieza));
  if (linea === undefined) throw new Error(`La cuenta ${ordenId} no tiene ${empieza}.`);
  return linea.id;
}

async function anularYMedir(ordenId: string, platillo: string, cantidad: string) {
  const antes = await totalDe(ordenId);
  const hecho = exigirOk(
    await comando(anularLineaComando, {
      entrada: {
        ordenId,
        lineaId: await lineaDe(ordenId, platillo),
        cantidad,
        motivo: 'error_cocina',
      },
      ambito: comoGerente(),
      idempotencyKey: clave(),
    }),
    'anular',
  );
  const caida = antes - (await totalDe(ordenId));
  const filas = await obtenerDb()
    .selectFrom('auditoria')
    .select('payload')
    .where('organizacion_id', '=', salon.negocio.organizacionId)
    .where('accion', '=', 'restaurante.anular_linea')
    .where('entidad_id', '=', ordenId)
    .execute();
  return { hecho, caida, auditado: filas[0]?.payload as { importeAnuladoCentavos?: string } };
}

describe('L4-02 · el importe anulado es lo que bajó el total', () => {
  it('sin descuento: es el importe de la línea y es la caída', { timeout: T }, async () => {
    const { ordenId } = await sentarYPedir(salon, 0, [
      { platillo: 'arrachera', cantidad: '2' },
      { platillo: 'guacamole', cantidad: '1' },
    ]);
    const { hecho, caida, auditado } = await anularYMedir(ordenId, 'Guac', '1');
    expect(caida).toBe(8_999n);
    expect(hecho.importeAnuladoCentavos).toBe(caida.toString());
    expect(auditado.importeAnuladoCentavos).toBe(caida.toString());
  });

  it(
    'con descuento fijo: es la caída del total, no el importe de la línea',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 1, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontarConLaGerente(ordenId, 6_000);
      const { hecho, caida, auditado } = await anularYMedir(ordenId, 'Guac', '1');
      expect(hecho.descuentoQuitado).toBeUndefined();
      expect(caida).not.toBe(0n);
      expect(hecho.importeAnuladoCentavos).toBe(caida.toString());
      expect(auditado.importeAnuladoCentavos).toBe(caida.toString());
    },
  );

  it(
    'con el descuento quitado por la revaluación: es la caída del total',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 2, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontarConLaGerente(ordenId, 22_000);
      const { hecho, caida, auditado } = await anularYMedir(ordenId, 'Arra', '1');
      expect(hecho.descuentoQuitado?.porque).toBe('ya_no_cabe_en_el_tope');
      expect(hecho.importeAnuladoCentavos).toBe(caida.toString());
      expect(auditado.importeAnuladoCentavos).toBe(caida.toString());
    },
  );
});
