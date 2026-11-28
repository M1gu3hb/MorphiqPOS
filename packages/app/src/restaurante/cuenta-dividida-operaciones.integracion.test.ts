import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { fijarPropina } from '../propinas/fijar-propina.ts';
import { comando } from '../produccion.ts';
import { clave, exigirOk } from '../pruebas/negocio-real.ts';

import { cambiarMesaComando } from './cambio-de-mesa.ts';
import { solicitarCuenta } from './cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  cobrar,
  dividirEn,
  mesaDe,
  mesaPersistida,
  ordenPersistida,
  pedirLaCuenta,
  sentarYPedir,
} from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';
import { unirMesasComando } from './union-de-mesas.ts';

/**
 * PAR-2 · L4 · LO QUE LA REVISIÓN ESCÉPTICA NO COMPROBÓ, EN UNA CUENTA DIVIDIDA.
 *
 * Fijar propina en una parte y cobrarla, cambiar de mesa, unir con otra mesa y pedir la cuenta de
 * una parte. Ninguna debe reventar con `23514` ni `ERROR_INTERNO`: o funciona y la madre sigue
 * valiendo lo que suman sus partes, o se niega con un error de dominio que lo explica.
 */
const T = 300_000;

vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: 'secreto_de_integracion_de_la_cuenta_dividida_2026' }),
}));

let salon: Awaited<ReturnType<typeof salonEnFila>>;

beforeAll(async () => {
  salon = await salonEnFila('Operaciones en cuenta dividida', 12);
  await abrirLasCajas(salon);
}, T);

async function cuentaDividida(mesa: number, pedida = true) {
  const { ordenId, mesaId } = await sentarYPedir(salon, mesa, [
    { platillo: 'arrachera', cantidad: '2' },
    { platillo: 'guacamole', cantidad: '1' },
  ]);
  if (pedida) await pedirLaCuenta(salon, ordenId);
  const division = await dividirEn(salon, ordenId, [
    [{ platillo: 'guacamole', cantidad: 1 }],
    [{ platillo: 'arrachera', cantidad: 2 }],
  ]);
  const [a, b] = division.hijas.map((h) => h.ordenId) as [string, string];
  return { madreId: ordenId, mesaId, a, b };
}

const COLUMNAS = [
  'subtotal_centavos',
  'descuento_centavos',
  'impuestos_centavos',
  'total_centavos',
] as const;

async function madreCuadra(madreId: string): Promise<void> {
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
  for (const c of COLUMNAS) {
    expect(madre[c]).toBe(partes.reduce((suma, p) => suma + p[c], 0n));
  }
}

const codigoDe = (r: {
  ok: boolean;
  error?: { codigo: string; datos?: Readonly<Record<string, unknown>> | undefined };
}): string => {
  if (r.ok) return 'ok';
  const regla = r.error?.datos?.['regla'];
  return typeof regla === 'string' ? regla : (r.error?.codigo ?? '?');
};

describe('L4 · operaciones sobre una cuenta dividida', () => {
  it('fijar propina en una parte y cobrarla con ella', { timeout: T }, async () => {
    // Arrange
    const { madreId, a } = await cuentaDividida(0);
    const antes = await ordenPersistida(a);
    const version = (
      await obtenerDb()
        .selectFrom('ordenes')
        .select('version')
        .where('id', '=', a)
        .executeTakeFirstOrThrow()
    ).version;

    // Act
    const fijada = exigirOk(
      await comando(fijarPropina, {
        entrada: {
          ordenId: a,
          version,
          propinaTipo: 'porcentaje',
          propinaPuntosBase: 1000,
          cambiar: true,
        },
        ambito: ambitoDeCaja(salon),
        idempotencyKey: clave(),
      }),
      'fijar la propina de la parte',
    );
    const propina = Number((antes.total_centavos * 1000n) / 10_000n);
    const cobro = await cobrar(ambitoDeCaja(salon), a, Number(antes.total_centavos), [
      {
        metodo: 'efectivo',
        montoCentavos: Number(antes.total_centavos),
        propinaCentavos: propina,
      },
    ]);

    // Assert
    expect(fijada.propinaPuntosBase).toBe(1000);
    exigirOk(cobro, 'cobrar la parte con propina');
    expect((await ordenPersistida(a)).estado).toBe('pagada');
    await madreCuadra(madreId);
  });

  it(
    'cambiar de mesa una cuenta dividida se niega con error de dominio',
    { timeout: T },
    async () => {
      // Arrange
      const { madreId, a, mesaId } = await cuentaDividida(1);

      // Act
      const dePadre = await comando(cambiarMesaComando, {
        entrada: { ordenId: madreId, mesaDestinoId: mesaDe(salon, 11) },
        ambito: ambitoDeCaja(salon),
        idempotencyKey: clave(),
      });
      const deParte = await comando(cambiarMesaComando, {
        entrada: { ordenId: a, mesaDestinoId: mesaDe(salon, 11) },
        ambito: ambitoDeCaja(salon),
        idempotencyKey: clave(),
      });

      // Assert
      expect([codigoDe(dePadre), codigoDe(deParte)]).toEqual([
        'ORDEN_NO_EDITABLE',
        'ORDEN_NO_ENCONTRADA',
      ]);
      expect((await mesaPersistida(mesaId)).orden_activa_id).toBe(madreId);
      await madreCuadra(madreId);
    },
  );

  it(
    'unir una cuenta dividida con otra mesa: se niega con error de dominio',
    { timeout: T },
    async () => {
      // Arrange
      const { madreId, mesaId } = await cuentaDividida(2);

      // Act
      const unida = await comando(unirMesasComando, {
        entrada: { mesaPrincipalId: mesaId, mesaIds: [mesaDe(salon, 10)] },
        ambito: ambitoDeCaja(salon),
        idempotencyKey: clave(),
      });

      // Assert
      // Hoy se niega con un error de dominio (su mensaje habla de «ya cobró», impreciso para una
      // cuenta dividida: queda anotado en el informe); lo que no puede es reventar.
      expect(codigoDe(unida)).toBe('ORDEN_NO_EDITABLE');
      expect(unida.ok).toBe(false);
      await madreCuadra(madreId);
    },
  );

  it('pedir la cuenta de una parte: se niega con error de dominio', { timeout: T }, async () => {
    // Arrange
    const { madreId, a } = await cuentaDividida(3, false);

    // Act
    const pedida = await comando(solicitarCuenta, {
      entrada: { ordenId: a, propinaTipo: 'sin_propina', aunConPendientes: true },
      ambito: ambitoDeCaja(salon),
      idempotencyKey: clave(),
    });

    // Assert
    expect(codigoDe(pedida)).toBe('ORDEN_NO_ENCONTRADA');
    await madreCuadra(madreId);
  });
});
