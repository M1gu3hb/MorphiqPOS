import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb, type Transaccion } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';
import type { ContextoComando } from '../definicion.ts';
import {
  descuentoVigenteDe,
  puestosQueRespaldan,
  revaluarElDescuento,
} from '../venta/revaluar-descuento.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  dividirEn,
  pedirMas,
  sentarYPedir,
} from './pruebas/salon-real.ts';
import { LADO, salonEnFila, unir } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2.H017.8 · A-02, A-03 y H1 · EL RESPALDO DEL DESCUENTO SOBREVIVE A UNIR Y A DIVIDIR.
 *
 * El respaldo de una cuenta es una LISTA de puestos y el descuento tiene que caber en el tope de
 * TODOS. Cuando un comando junta o reparte descuentos entre cuentas deja escrito, en su auditoría,
 * la lista de cada cuenta resultante que conserva descuento (`respaldoDelDescuento`).
 */
const SECRETO = 'secreto_de_integracion_del_respaldo_h017_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 300_000;
const TOPE_DE_LA_GERENTE_BP = 3_000n;

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';
let duenoId = '';

beforeAll(async () => {
  salon = await salonEnFila('Respaldo del descuento', 8);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  duenoId = await sembrarCompanero(salon.negocio, { nombre: 'Don Poncho', rol: 'dueno' });
  await abrirLasCajas(salon);
}, T);

const comoGerente = (): Ambito => ({ ...ambitoDeCaja(salon), rol: 'gerente', empleoId: gerenteId });

function firma(quien: 'gerente' | 'dueno', ordenId: string, monto: number): string {
  return firmarAutorizacion(
    {
      org: salon.negocio.organizacionId,
      supervisor: quien === 'gerente' ? gerenteId : duenoId,
      rol: quien,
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

async function descontar(ordenId: string, quien: 'gerente' | 'dueno', monto: number) {
  return exigirOk(
    await comando(descontarCuenta, {
      entrada: {
        ordenId,
        descuentoCentavos: monto,
        motivo: 'Cliente frecuente',
        autorizacion: firma(quien, ordenId, monto),
      },
      ambito: ambitoDeCaja(salon),
      idempotencyKey: clave(),
    }),
    'descontar',
  );
}

async function vivas(ordenId: string) {
  const ls = await obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'producto_nombre', 'subtotal_centavos', 'descuento_centavos'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .orderBy('orden_visual')
    .execute();
  return {
    ls,
    base: ls.reduce((s, l) => s + l.subtotal_centavos, 0n),
    descuento: ls.reduce((s, l) => s + l.descuento_centavos, 0n),
  };
}

const anular = (ordenId: string, lineaId: string, cantidad: string) =>
  comando(anularLineaComando, {
    entrada: { ordenId, lineaId, cantidad, motivo: 'error_cocina' },
    ambito: comoGerente(),
    idempotencyKey: clave(),
  });

const respaldoDe = (ordenId: string) =>
  conTransaccion((tx) => puestosQueRespaldan(tx, salon.negocio.organizacionId, [ordenId]));

describe('H1 · A-02 · principal sin descuento + absorbida con el de la gerente', () => {
  it(
    'al unir y pedir un platillo más, el descuento de la gerente sigue',
    { timeout: T },
    async () => {
      const a = await sentarYPedir(salon, 0, [{ platillo: 'arrachera', cantidad: '2' }]);
      const b = await sentarYPedir(salon, 1, [{ platillo: 'arrachera', cantidad: '2' }]);
      await descontar(b.ordenId, 'gerente', 15_000);
      exigirOk(
        await unir(
          salon,
          0,
          [1],
          [
            { i: 0, x: 100, y: 100 },
            { i: 1, x: 100 + LADO, y: 100 },
          ],
        ),
        'unir',
      );
      expect((await vivas(a.ordenId)).descuento).toBe(15_000n);

      await pedirMas(salon, a.ordenId, [{ platillo: 'guacamole', cantidad: '1' }]);

      expect((await vivas(a.ordenId)).descuento).toBe(15_000n);
      expect((await respaldoDe(a.ordenId))[0]).toEqual(['gerente']);
    },
  );
});

describe('A-03 · principal con el descuento del dueño + absorbida con el de la gerente', () => {
  it(
    'después de unir, el descuento sigue cabiendo en el tope de la gerente o se quita',
    { timeout: T },
    async () => {
      const a = await sentarYPedir(salon, 2, [{ platillo: 'arrachera', cantidad: '2' }]);
      const b = await sentarYPedir(salon, 3, [{ platillo: 'arrachera', cantidad: '2' }]);
      await descontar(a.ordenId, 'dueno', 10_000); // 15,2 % de 659.80
      await descontar(b.ordenId, 'gerente', 19_000); // 28,8 %
      exigirOk(
        await unir(
          salon,
          2,
          [3],
          [
            { i: 2, x: 700, y: 100 },
            { i: 3, x: 700 + LADO, y: 100 },
          ],
        ),
        'unir',
      );
      let e = await vivas(a.ordenId);
      expect(e.descuento).toBe(29_000n); // 22 %: cabe en los dos
      expect([...(await respaldoDe(a.ordenId))[0]!].sort()).toEqual(['dueno', 'gerente']);

      // Se anula una línea ENTERA: base 659.80 y $290 son el 44 %; el tope del gerente (30 %) manda.
      const linea = e.ls[0];
      exigirOk(await anular(a.ordenId, linea?.id ?? '', '2'), 'anular');
      e = await vivas(a.ordenId);
      expect(e.descuento === 0n || (e.descuento * 10_000n) / e.base <= TOPE_DE_LA_GERENTE_BP).toBe(
        true,
      );
    },
  );
});

const MARCA_DE_DESCARTE = 'descartar_la_transaccion_de_la_prueba';

/**
 * Anula una línea de la parte Y vuelve a valorar el descuento, como lo hace `restaurante.anular_linea`,
 * y descarta la transacción. NO se usa el comando: anular en una parte dividida revienta hoy con
 * `23514` (`division_cuadra`) con o sin descuento, un defecto de `anular_linea` anterior a H-018
 * (no ajusta a la madre) que queda en «pendientes».
 */
async function quitarYRevaluar(ordenId: string, lineaId: string) {
  let salida: { descuento: bigint; quitado: boolean } | null = null;
  try {
    await conTransaccion(async (tx) => {
      const ctx: ContextoComando<Transaccion> = {
        ambito: ambitoDeCaja(salon),
        correlationId: 'prueba-del-respaldo',
        ahora: new Date(),
        tx,
        paso: (_nombre, fn) => fn(),
        auditar: () => undefined,
      };
      const antes = await descuentoVigenteDe(tx, salon.negocio.organizacionId, ordenId);
      await tx
        .updateTable('orden_lineas')
        .set({ anulada_en: ctx.ahora, motivo_anulacion: 'error_cocina' })
        .where('id', '=', lineaId)
        .execute();
      const r = await revaluarElDescuento(ctx, ordenId, antes);
      salida = {
        descuento: await descuentoVigenteDe(tx, salon.negocio.organizacionId, ordenId),
        quitado: r.descuentoQuitado !== null,
      };
      throw new Error(MARCA_DE_DESCARTE);
    });
  } catch (e) {
    if (!(e instanceof Error) || e.message !== MARCA_DE_DESCARTE) throw e;
  }
  if (salida === null) throw new Error('la revaluación no corrió');
  return salida as { descuento: bigint; quitado: boolean };
}

describe('dividir · cada parte hereda el respaldo de la cuenta', () => {
  it(
    'la parte conserva su descuento al cambiarle la cuenta si cabe en el tope de quien lo autorizó',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 4, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontar(ordenId, 'gerente', 15_000); // 20 %
      const div = await dividirEn(salon, ordenId, [
        [
          { platillo: 'arrachera', cantidad: 1 },
          { platillo: 'guacamole', cantidad: 1 },
        ],
        [{ platillo: 'arrachera', cantidad: 1 }],
      ]);
      const hija = div.hijas[0]?.ordenId ?? '';
      expect((await respaldoDe(hija))[0]).toEqual(['gerente']);

      const guacamole = (await vivas(hija)).ls.find((l) => l.producto_nombre.startsWith('Guac'));
      const r = await quitarYRevaluar(hija, guacamole?.id ?? '');
      // $329.90 con ~$84 de descuento es el ~25 %: cabe en el 30 % de la gerente.
      expect(r.quitado).toBe(false);
      expect(r.descuento).toBeGreaterThan(0n);
    },
  );

  it(
    'la parte pierde su descuento si ya no cabe en el tope de quien lo autorizó',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(salon, 5, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      await descontar(ordenId, 'gerente', 22_000); // 29,3 %
      const div = await dividirEn(salon, ordenId, [
        [
          { platillo: 'arrachera', cantidad: 1 },
          { platillo: 'guacamole', cantidad: 1 },
        ],
        [{ platillo: 'arrachera', cantidad: 1 }],
      ]);
      const hija = div.hijas[0]?.ordenId ?? '';
      expect((await respaldoDe(hija))[0]).toEqual(['gerente']);
      const guacamole = (await vivas(hija)).ls.find((l) => l.producto_nombre.startsWith('Guac'));
      const r = await quitarYRevaluar(hija, guacamole?.id ?? '');
      // Sin el guacamole la parte vale $329.90 y los ~$123 de descuento son el ~37 %: pasa del 30 %.
      expect(r.quitado).toBe(true);
      expect(r.descuento).toBe(0n);
    },
  );
});
