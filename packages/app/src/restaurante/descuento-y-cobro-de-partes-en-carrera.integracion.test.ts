import type { Resultado } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { enCarrera } from '../pruebas/carrera.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { descontarCuenta } from './descuento-de-cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  cobrarExacto,
  dividirEn,
  mesaPersistida,
  ordenPersistida,
  pedirLaCuenta,
  sentarYPedir,
} from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · L4-03 · DESCONTAR LA PARTE A MIENTRAS SE COBRA LA PARTE B, 20 VECES.
 *
 * La revisión vio una vez, en una corrida completa, `55P03` (lock_timeout) en esta pareja y no la
 * pudo reproducir. Aquí se repite con la barrera en la fila de la madre: ni `55P03`, ni `40P01`,
 * ni descuadre entre la madre y la suma de sus partes.
 */
const SECRETO = 'secreto_de_integracion_del_descuento_y_cobro_en_carrera_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 600_000;
const VUELTAS = 20;
const DESCUENTO = 1_000;

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';

beforeAll(async () => {
  salon = await salonEnFila('Descuento y cobro de partes', VUELTAS);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  await abrirLasCajas(salon);
}, T);

function firma(ordenId: string): string {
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
      monto: String(DESCUENTO),
    },
    SECRETO,
  );
}

const textoDe = (r: Resultado<unknown>): string => (r.ok ? 'ok' : JSON.stringify(r.error));

describe('L4-03 · descontar una parte mientras se cobra la otra', () => {
  it(
    `${String(VUELTAS)} vueltas: sin 55P03, sin 40P01 y la madre cuadra`,
    { timeout: T },
    async () => {
      const fallas: string[] = [];
      for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
        // Arrange
        const { ordenId: madreId, mesaId } = await sentarYPedir(salon, vuelta, [
          { platillo: 'arrachera', cantidad: '1' },
          { platillo: 'guacamole', cantidad: '1' },
        ]);
        await pedirLaCuenta(salon, madreId);
        const division = await dividirEn(salon, madreId, [
          [{ platillo: 'guacamole', cantidad: 1 }],
          [{ platillo: 'arrachera', cantidad: 1 }],
        ]);
        const [a, b] = division.hijas.map((h) => h.ordenId) as [string, string];
        const totalB = Number((await ordenPersistida(b)).total_centavos);

        // Act
        const [descuento, cobro] = await enCarrera(
          (tx) =>
            tx.selectFrom('ordenes').select('id').where('id', '=', madreId).forUpdate().execute(),
          [
            () =>
              comando(descontarCuenta, {
                entrada: {
                  ordenId: a,
                  descuentoCentavos: DESCUENTO,
                  motivo: 'Cliente frecuente',
                  autorizacion: firma(a),
                },
                ambito: ambitoDeCaja(salon),
                idempotencyKey: clave(),
              }),
            () => cobrarExacto(ambitoDeCaja(salon, 0), b, totalB),
          ],
        );
        const textos = [
          textoDe(descuento as Resultado<unknown>),
          textoDe(cobro as Resultado<unknown>),
        ];
        for (const t of textos) {
          if (/55P03|40P01|23514|ERROR_INTERNO/.test(t))
            fallas.push(`vuelta ${String(vuelta)}: ${t}`);
        }

        // Assert: la madre vale lo que suman sus partes vivas, y al cobrar la que queda la mesa se libera.
        const db = obtenerDb();
        const madre = await ordenPersistida(madreId);
        const partes = await db
          .selectFrom('ordenes')
          .select('total_centavos')
          .where('orden_padre_id', '=', madreId)
          .execute();
        if (madre.total_centavos !== partes.reduce((s, p) => s + p.total_centavos, 0n)) {
          fallas.push(`vuelta ${String(vuelta)}: descuadre madre ${String(madre.total_centavos)}`);
        }
        exigirOk(cobro as Resultado<never>, 'cobrar la parte B');
        const totalA = Number((await ordenPersistida(a)).total_centavos);
        exigirOk(await cobrarExacto(ambitoDeCaja(salon), a, totalA), 'cobrar la parte A');
        if ((await mesaPersistida(mesaId)).estado !== 'limpieza')
          fallas.push(`vuelta ${String(vuelta)}: mesa`);
      }
      expect(fallas).toEqual([]);
    },
  );
});
