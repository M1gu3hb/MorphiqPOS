import { randomUUID } from 'node:crypto';

import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import {
  cancelacionesDelCorte,
  leerCancelaciones,
  totalDeLasCancelacionesDelCorte,
} from '../caja/corte/cancelaciones.ts';
import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { instanteQueSepara } from '../pruebas/instante.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import { abrirLasCajas, ambitoDeCaja, sentarYPedir } from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · L4-02 (R2-01) · `importeAnuladoCentavos` ES EL VALOR DE LO ANULADO.
 *
 * El subtotal de la porción anulada de la línea, antes de descuentos: siempre >= 0 y el MISMO
 * número en la respuesta, en la auditoría, en Registros y en el corte. Lo que le pasa al total de
 * la cuenta (que con un descuento fijo que la revaluación quita puede SUBIR) no se mezcla con él:
 * la auditoría lo lleva aparte, en `totalAntesCentavos` y `totalDespuesCentavos`.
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

interface AuditoriaDeAnulacion {
  readonly importeAnuladoCentavos?: string;
  readonly totalAntesCentavos?: string;
  readonly totalDespuesCentavos?: string;
  readonly descuentoQuitado?: unknown;
}

/** El importe de la anulación como lo ven Registros y el corte del día (las filas de platillo). */
async function losReportes(ordenId: string, desde: Date) {
  const orden = await obtenerDb()
    .selectFrom('ordenes')
    .select(['sucursal_id', 'sesion_caja_id'])
    .where('id', '=', ordenId)
    .executeTakeFirstOrThrow();
  const sucursalId = orden.sucursal_id ?? '';
  const hasta = new Date(Date.now() + 3_600_000);
  return conTransaccion(async (tx) => {
    const org = salon.negocio.organizacionId;
    const alcance = {
      sesionId: orden.sesion_caja_id ?? randomUUID(),
      sucursalId,
      abreId: salon.negocio.empleoId,
      cierraElDia: true,
      desde,
      hasta,
    };
    const registros = await leerCancelaciones(tx, org, { sucursalId, desde, hasta });
    const corte = await cancelacionesDelCorte(tx, org, alcance);
    const total = await totalDeLasCancelacionesDelCorte(tx, org, alcance);
    const deLinea = (filas: typeof registros) =>
      filas.filter((f) => f.tipo === 'linea').map((f) => f.montoCentavos);
    return {
      registros: deLinea(registros),
      corte: deLinea(corte),
      montoDelCorte: total.montoCentavos,
    };
  });
}

async function anularYMedir(ordenId: string, platillo: string, cantidad: string) {
  const inicio = await instanteQueSepara();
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
  return {
    hecho,
    antes,
    caida,
    auditado: filas[0]?.payload as AuditoriaDeAnulacion,
    reportes: await losReportes(ordenId, inicio),
  };
}

describe('R2-01 · el importe anulado es el valor de lo anulado, nunca negativo', () => {
  it('sin descuento: el subtotal de la línea anulada', { timeout: T }, async () => {
    const { ordenId } = await sentarYPedir(salon, 0, [
      { platillo: 'arrachera', cantidad: '2' },
      { platillo: 'guacamole', cantidad: '1' },
    ]);
    const { hecho, auditado, reportes } = await anularYMedir(ordenId, 'Guac', '1');
    expect(hecho.importeAnuladoCentavos).toBe('8999');
    expect(auditado.importeAnuladoCentavos).toBe('8999');
    expect(reportes.registros).toEqual(['8999']);
    expect(reportes.corte).toEqual(['8999']);
  });

  it(
    'con descuento fijo repartido entre las líneas: sigue siendo el subtotal, antes del descuento',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 1, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontarConLaGerente(ordenId, 6_000);
      const { hecho, auditado, reportes } = await anularYMedir(ordenId, 'Guac', '1');
      expect(hecho.descuentoQuitado).toBeUndefined();
      expect(hecho.importeAnuladoCentavos).toBe('8999');
      expect(auditado.importeAnuladoCentavos).toBe('8999');
      expect(reportes.registros).toEqual(['8999']);
      expect(reportes.corte).toEqual(['8999']);
    },
  );

  it(
    'con el descuento que la revaluación quita y el total SUBE: el importe no es negativo y el rastro del total va aparte',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 2, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontarConLaGerente(ordenId, 22_000);
      const { hecho, antes, caida, auditado, reportes } = await anularYMedir(ordenId, 'Guac', '1');
      expect(hecho.descuentoQuitado?.porque).toBe('ya_no_cabe_en_el_tope');
      expect(caida).toBeLessThan(0n); // el total subió: es el caso del -13001
      expect(hecho.importeAnuladoCentavos).toBe('8999');
      expect(auditado.importeAnuladoCentavos).toBe('8999');
      expect(auditado.descuentoQuitado).toBeDefined();
      expect(auditado.totalAntesCentavos).toBe(antes.toString());
      expect(auditado.totalDespuesCentavos).toBe((antes - caida).toString());
      expect(reportes.registros).toEqual(['8999']);
      expect(reportes.corte).toEqual(['8999']);
      expect(reportes.montoDelCorte).toBe('8999');
    },
  );

  it(
    'anulación parcial: el subtotal de las piezas anuladas, no el de la línea',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 3, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      const { hecho, auditado, reportes } = await anularYMedir(ordenId, 'Arra', '1');
      expect(hecho.importeAnuladoCentavos).toBe('32990');
      expect(auditado.importeAnuladoCentavos).toBe('32990');
      expect(reportes.registros).toEqual(['32990']);
      expect(reportes.corte).toEqual(['32990']);
    },
  );
});
