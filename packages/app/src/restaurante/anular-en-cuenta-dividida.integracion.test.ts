import type { Ambito, Resultado } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { enCarrera } from '../pruebas/carrera.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  dividirEn,
  pedirMas,
  sentarYPedir,
} from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · H-034 · ANULAR UN PLATILLO EN UNA PARTE DE UNA CUENTA DIVIDIDA.
 *
 * La base exige, al confirmar, que la cuenta madre valga lo que suman sus partes vivas
 * (`division_cuadra`, migraciones 070 y 185). `restaurante.anular_linea` recalculaba el total de la
 * parte y no tocaba a la madre: la transacción reventaba con `23514` y la caja veía «Algo falló de
 * nuestro lado». En una cuenta dividida no se podía quitar un platillo, con o sin descuento.
 *
 * Y dos partes de la misma cuenta se pueden tocar a la vez (dos cajas, dos meseros): la madre se
 * ajusta con SU candado tomado antes de sumar, o el segundo en llegar escribe una suma vieja.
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

/** La línea viva de ese platillo en la cuenta. */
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

const anular = (ordenId: string, lineaId: string, cantidad: string) =>
  comando(anularLineaComando, {
    entrada: { ordenId, lineaId, cantidad, motivo: 'error_cocina' },
    ambito: comoGerente(),
    idempotencyKey: clave(),
  });

const COLUMNAS = [
  'subtotal_centavos',
  'descuento_centavos',
  'impuestos_centavos',
  'total_centavos',
] as const;

/** Lo que dice la madre y lo que suman sus partes vivas, columna por columna. */
async function madreYPartes(madreId: string) {
  const db = obtenerDb();
  const madre = await db
    .selectFrom('ordenes')
    .select([...COLUMNAS])
    .where('id', '=', madreId)
    .executeTakeFirstOrThrow();
  const partes = await db
    .selectFrom('ordenes')
    .select([...COLUMNAS])
    .where('orden_padre_id', '=', madreId)
    .where('estado', '<>', 'cancelada')
    .execute();
  const suma = Object.fromEntries(
    COLUMNAS.map((c) => [c, partes.reduce((total, parte) => total + parte[c], 0n)]),
  );
  return { madre: { ...madre }, suma };
}

async function descuentoVivo(ordenId: string): Promise<bigint> {
  const lineas = await obtenerDb()
    .selectFrom('orden_lineas')
    .select('descuento_centavos')
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  return lineas.reduce((suma, l) => suma + l.descuento_centavos, 0n);
}

/** Dos arracheras y un guacamole, divididos en [arrachera + guacamole] y [arrachera]. */
async function cuentaDividida(mesa: number, descuento: number | null) {
  const { ordenId } = await sentarYPedir(salon, mesa, [
    { platillo: 'arrachera', cantidad: '2' },
    { platillo: 'guacamole', cantidad: '1' },
  ]);
  if (descuento !== null) await descontarConLaGerente(ordenId, descuento);
  const division = await dividirEn(salon, ordenId, [
    [
      { platillo: 'arrachera', cantidad: 1 },
      { platillo: 'guacamole', cantidad: 1 },
    ],
    [{ platillo: 'arrachera', cantidad: 1 }],
  ]);
  return { madreId: ordenId, parteId: division.hijas[0]?.ordenId ?? '' };
}

describe('H-034 · anular un platillo en una parte de una cuenta dividida', () => {
  it('se anula, y la madre sigue valiendo lo que suman sus partes', { timeout: T }, async () => {
    // Arrange
    const { madreId, parteId } = await cuentaDividida(0, null);
    const antes = await madreYPartes(madreId);

    // Act
    const hecho = exigirOk(
      await anular(parteId, await lineaDe(parteId, 'Guac'), '1'),
      'anular el guacamole de la parte',
    );

    // Assert
    const despues = await madreYPartes(madreId);
    expect(despues.madre).toEqual(despues.suma);
    expect(despues.madre.total_centavos).toBe(
      antes.madre.total_centavos - BigInt(hecho.importeAnuladoCentavos),
    );
  });

  it(
    'con descuento que sigue cabiendo en el tope: se conserva y la madre cuadra',
    { timeout: T },
    async () => {
      // Arrange: 20 % de la gerente; sin el guacamole la parte queda cerca del 25 %.
      const { madreId, parteId } = await cuentaDividida(1, 15_000);

      // Act
      const hecho = exigirOk(
        await anular(parteId, await lineaDe(parteId, 'Guac'), '1'),
        'anular con descuento que cabe',
      );

      // Assert
      expect(hecho.descuentoQuitado).toBeUndefined();
      expect(await descuentoVivo(parteId)).toBeGreaterThan(0n);
      const despues = await madreYPartes(madreId);
      expect(despues.madre).toEqual(despues.suma);
    },
  );

  it(
    'con descuento que ya no cabe en el tope: se quita, se dice y la madre cuadra',
    { timeout: T },
    async () => {
      // Arrange: 29,3 % de la gerente; sin el guacamole la parte pasaría del 30 %.
      const { madreId, parteId } = await cuentaDividida(2, 22_000);

      // Act
      const hecho = exigirOk(
        await anular(parteId, await lineaDe(parteId, 'Guac'), '1'),
        'anular con descuento que ya no cabe',
      );

      // Assert
      expect(hecho.descuentoQuitado?.porque).toBe('ya_no_cabe_en_el_tope');
      expect(await descuentoVivo(parteId)).toBe(0n);
      const despues = await madreYPartes(madreId);
      expect(despues.madre).toEqual(despues.suma);
    },
  );

  it(
    'dos partes de la misma cuenta a la vez: las dos anulan y la madre cuadra',
    { timeout: T },
    async () => {
      // Arrange: dos pedidos (dos comandas), una parte por platillo, para que sólo compartan la madre.
      const { ordenId: madreId } = await sentarYPedir(salon, 3, [
        { platillo: 'guacamole', cantidad: '2' },
      ]);
      await pedirMas(salon, madreId, [{ platillo: 'cerveza', cantidad: '2' }]);
      const division = await dividirEn(salon, madreId, [
        [{ platillo: 'guacamole', cantidad: 2 }],
        [{ platillo: 'cerveza', cantidad: 2 }],
      ]);
      const [a, b] = division.hijas.map((h) => h.ordenId);
      const lineaA = await lineaDe(a ?? '', 'Guac');
      const lineaB = await lineaDe(b ?? '', 'Cerv');

      // Act: con la madre bloqueada, las dos anulaciones llegan a ella y se sueltan juntas.
      const resultados: Resultado<unknown>[] = await enCarrera(
        (tx) =>
          tx.selectFrom('ordenes').select('id').where('id', '=', madreId).forUpdate().execute(),
        [() => anular(a ?? '', lineaA, '1'), () => anular(b ?? '', lineaB, '1')],
      );

      // Assert
      expect(resultados.map((r) => (r.ok ? 'ok' : JSON.stringify(r.error)))).toEqual(['ok', 'ok']);
      const despues = await madreYPartes(madreId);
      expect(despues.madre).toEqual(despues.suma);
    },
  );
});
