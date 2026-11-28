import type { Ambito } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import { abrirLasCajas, ambitoDeCaja, pedirMas, sentarYPedir } from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2.H017.7 · A-01 en el restaurante: anular una línea y mandar un pedido a la MISMA cuenta a la
 * vez, con un descuento de la gerente cerca de su tope. Los dos comandos toman el candado de la
 * ORDEN; el descuento que sobreviva tiene que caber en el 30 % de quien lo firmó.
 */
const SECRETO = 'secreto_de_integracion_de_la_carrera_restaurante_h017_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 300_000;
const REPETICIONES = 6;
const TOPE_DE_LA_GERENTE_BP = 3_000n;

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';

beforeAll(async () => {
  salon = await salonEnFila('Carrera de descuento · restaurante', 8);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  await abrirLasCajas(salon);
}, T);

const comoGerente = (): Ambito => ({ ...ambitoDeCaja(salon), rol: 'gerente', empleoId: gerenteId });

function firma(ordenId: string, monto: number): string {
  return firmarAutorizacion(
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
}

async function lineas(ordenId: string) {
  return obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'producto_nombre', 'subtotal_centavos', 'descuento_centavos', 'total_centavos'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .orderBy('orden_visual')
    .execute();
}

describe('H-018 · restaurante: anular y pedir a la vez sobre la misma cuenta', () => {
  it(
    'el descuento de la gerente que sobrevive cabe siempre en su 30 %',
    { timeout: T },
    async () => {
      const malos: string[] = [];
      for (let r = 0; r < REPETICIONES; r += 1) {
        const { ordenId } = await sentarYPedir(salon, r, [
          { platillo: 'arrachera', cantidad: '2' },
          { platillo: 'guacamole', cantidad: '1' },
        ]);
        // $220 sobre $749.79: 29,3 %, casi en el tope de la gerente.
        exigirOk(
          await comando(descontarCuenta, {
            entrada: {
              ordenId,
              descuentoCentavos: 22_000,
              motivo: 'Cliente frecuente',
              autorizacion: firma(ordenId, 22_000),
            },
            ambito: ambitoDeCaja(salon),
            idempotencyKey: clave(),
          }),
          'descontar',
        );
        const guacamole = (await lineas(ordenId)).find((l) => l.producto_nombre.startsWith('Guac'));
        await Promise.all([
          comando(anularLineaComando, {
            entrada: {
              ordenId,
              lineaId: guacamole?.id ?? '',
              cantidad: '1',
              motivo: 'error_cocina',
            },
            ambito: comoGerente(),
            idempotencyKey: clave(),
          }),
          pedirMas(salon, ordenId, [{ platillo: 'cerveza', cantidad: '1' }]),
        ]);
        const vivas = await lineas(ordenId);
        const base = vivas.reduce((s, l) => s + l.subtotal_centavos, 0n);
        const descuento = vivas.reduce((s, l) => s + l.descuento_centavos, 0n);
        const total = vivas.reduce((s, l) => s + l.total_centavos, 0n);
        if (descuento > 0n && (descuento * 10_000n) / base > TOPE_DE_LA_GERENTE_BP) {
          malos.push(`r${r} descuento ${descuento} sobre base ${base} pasa del 30 %`);
        }
        if (total !== base - descuento) malos.push(`r${r} líneas incoherentes`);
      }
      expect(malos).toEqual([]);
    },
  );
});
