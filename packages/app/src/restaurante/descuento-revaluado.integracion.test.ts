import type { Ambito } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';
import { agregarEnCaja } from './agregar-en-caja.ts';
import { agregarALaUnionComando } from './agregar-a-la-union.ts';
import { anularLineaComando } from './anulacion-linea.ts';
import { descontarCuenta } from './descuento-de-cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  dividirEn,
  lineasDe,
  pedirLaCuenta,
  pedirMas,
  sembrarSalon,
  sentarYPedir,
  type Salon,
} from './pruebas/salon-real.ts';
import { LADO, salonEnFila, unir } from './pruebas/union-en-el-plano.ts';

/**
 * H-018 · SI LA CUENTA CAMBIA, EL DESCUENTO SE VUELVE A VALORAR (restaurante, contra Postgres).
 *
 * El restaurante es «siempre»: todo descuento lo autoriza un supervisor con su PIN, firmado para
 * ESA cuenta y ESE monto. Esa firma vale para la cuenta que había; si se quita un platillo y la
 * cuenta se achica, el descuento ya no está autorizado para la cuenta nueva y se quita.
 */

const SECRETO = 'secreto_de_integracion_de_h018_el_restaurante_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 180_000;
/** Arrachera $329.90, guacamole $89.99. */
const DOS_ARRACHERAS = 65_980n;

interface Mundo {
  readonly salon: Salon;
  readonly gerenteId: string;
  readonly duenoId: string;
}

async function sembrar(salon: Salon): Promise<Mundo> {
  const gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const duenoId = await sembrarCompanero(salon.negocio, { nombre: 'Don Poncho', rol: 'dueno' });
  await abrirLasCajas(salon);
  return { salon, gerenteId, duenoId };
}

const comoGerente = (m: Mundo): Ambito => ({
  ...ambitoDeCaja(m.salon),
  rol: 'gerente',
  empleoId: m.gerenteId,
});

function firma(
  m: Mundo,
  quien: { id: string; rol: string },
  ordenId: string,
  monto: number,
): string {
  return firmarAutorizacion(
    {
      org: m.salon.negocio.organizacionId,
      supervisor: quien.id,
      rol: quien.rol,
      solicita: m.salon.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      cuenta: ordenId,
      monto: String(monto),
    },
    SECRETO,
  );
}

/** Una cuenta de DOS arracheras, con la cuenta pedida y descontada con la firma de quien se diga. */
async function cuentaConDescuento(
  m: Mundo,
  indiceDeMesa: number,
  quien: 'gerente' | 'dueno',
  monto: number,
): Promise<string> {
  const { ordenId } = await sentarYPedir(m.salon, indiceDeMesa, [
    { platillo: 'arrachera', cantidad: '2' },
  ]);
  const supervisor =
    quien === 'gerente' ? { id: m.gerenteId, rol: 'gerente' } : { id: m.duenoId, rol: 'dueno' };
  exigirOk(
    await comando(descontarCuenta, {
      entrada: {
        ordenId,
        descuentoCentavos: monto,
        motivo: 'Cliente frecuente',
        autorizacion: firma(m, supervisor, ordenId, monto),
      },
      ambito: ambitoDeCaja(m.salon),
      idempotencyKey: clave(),
    }),
    'restaurante.descontar_cuenta',
  );
  return ordenId;
}

async function descuentoVivo(ordenId: string): Promise<bigint> {
  const filas = await obtenerDb()
    .selectFrom('orden_lineas')
    .select('descuento_centavos')
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  return filas.reduce((suma, l) => suma + l.descuento_centavos, 0n);
}

async function totalDeLaOrden(ordenId: string): Promise<bigint> {
  const o = await obtenerDb()
    .selectFrom('ordenes')
    .select('total_centavos')
    .where('id', '=', ordenId)
    .executeTakeFirstOrThrow();
  return o.total_centavos;
}

const anular = (ordenId: string, lineaId: string, cantidad: string, ambito: Ambito) =>
  comando(anularLineaComando, {
    entrada: { ordenId, lineaId, cantidad, motivo: 'error_cocina' },
    ambito,
    idempotencyKey: clave(),
  });

let mundo: Mundo;

beforeAll(async () => {
  mundo = await sembrar(await sembrarSalon({ nombre: 'Restaurante de H-018', mesas: 8 }));
}, T);

describe('H-018 · restaurante: quitar un platillo de una cuenta con descuento', () => {
  it(
    'el gerente autorizó $150 sobre $659.80 (22,7 %); se anula UNA arrachera y a $329.90 serían el 45 %: se quita',
    { timeout: T },
    async () => {
      const ordenId = await cuentaConDescuento(mundo, 0, 'gerente', 15_000);
      expect(await descuentoVivo(ordenId)).toBe(15_000n);
      const [linea] = [...(await lineasDe(ordenId)).values()].flat();

      const salida = exigirOk(
        await anular(ordenId, linea ?? '', '1', comoGerente(mundo)),
        'restaurante.anular_linea',
      );

      expect(await descuentoVivo(ordenId)).toBe(0n);
      expect(await totalDeLaOrden(ordenId)).toBe(32_990n);
      expect(salida).toMatchObject({
        descuentoQuitado: { centavos: '15000', porque: 'ya_no_cabe_en_el_tope' },
      });
    },
  );

  it(
    'el dueño autorizó los mismos $150: su tope cubre el 45 % y el descuento se conserva repartido',
    { timeout: T },
    async () => {
      const ordenId = await cuentaConDescuento(mundo, 1, 'dueno', 15_000);
      const [linea] = [...(await lineasDe(ordenId)).values()].flat();

      const salida = exigirOk(
        await anular(ordenId, linea ?? '', '1', comoGerente(mundo)),
        'restaurante.anular_linea',
      );

      expect(salida).not.toHaveProperty('descuentoQuitado');
      expect(await descuentoVivo(ordenId)).toBe(15_000n);
      expect(await totalDeLaOrden(ordenId)).toBe(17_990n);
    },
  );
});

describe('H-018 · restaurante: agregar platillos a una cuenta con descuento', () => {
  it(
    'la cuenta crece: el descuento se conserva y también se reparte sobre el platillo nuevo',
    { timeout: T },
    async () => {
      const ordenId = await cuentaConDescuento(mundo, 2, 'gerente', 15_000);

      await pedirMas(mundo.salon, ordenId, [{ platillo: 'guacamole', cantidad: '1' }]);

      expect(await descuentoVivo(ordenId)).toBe(15_000n);
      const guacamole = await obtenerDb()
        .selectFrom('orden_lineas')
        .select('descuento_centavos')
        .where('orden_id', '=', ordenId)
        .where('producto_nombre', '=', 'Guacamole con totopos')
        .executeTakeFirstOrThrow();
      expect(guacamole.descuento_centavos).toBeGreaterThan(0n);
      expect(await totalDeLaOrden(ordenId)).toBe(DOS_ARRACHERAS + 8_999n - 15_000n);
    },
  );
});

describe('H-018 · restaurante: dividir la cuenta no inventa descuento', () => {
  it(
    'las partes suman el descuento de la cuenta y ninguna lleva más porcentaje que la cuenta entera',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(mundo.salon, 3, [
        { platillo: 'arrachera', cantidad: '2' },
        { platillo: 'guacamole', cantidad: '1' },
      ]);
      exigirOk(
        await comando(descontarCuenta, {
          entrada: {
            ordenId,
            descuentoCentavos: 15_000,
            motivo: 'Cliente frecuente',
            autorizacion: firma(mundo, { id: mundo.gerenteId, rol: 'gerente' }, ordenId, 15_000),
          },
          ambito: ambitoDeCaja(mundo.salon),
          idempotencyKey: clave(),
        }),
        'restaurante.descontar_cuenta',
      );

      const division = await dividirEn(mundo.salon, ordenId, [
        [
          { platillo: 'arrachera', cantidad: 1 },
          { platillo: 'guacamole', cantidad: 1 },
        ],
        [{ platillo: 'arrachera', cantidad: 1 }],
      ]);

      const partes = division.hijas.map((h) => h.ordenId);
      const filas = await obtenerDb()
        .selectFrom('orden_lineas')
        .select(['orden_id', 'subtotal_centavos', 'descuento_centavos'])
        .where('orden_id', 'in', partes)
        .execute();
      const suma = filas.reduce((s, l) => s + l.descuento_centavos, 0n);
      expect(suma).toBe(15_000n);
      for (const parte of partes) {
        const suyas = filas.filter((l) => l.orden_id === parte);
        const base = suyas.reduce((s, l) => s + l.subtotal_centavos, 0n);
        const d = suyas.reduce((s, l) => s + l.descuento_centavos, 0n);
        // 15,000 sobre 74,979 es el 20,0 %: ninguna parte pasa del 30 % del gerente.
        expect(d * 10_000n).toBeLessThanOrEqual(3_000n * base);
      }
    },
  );
});

describe('H-018 · restaurante: unir cuentas con descuento', () => {
  it(
    'dos cuentas con descuentos de dos supervisores se unen: la suma tiene que caber en el tope de CADA autorizador, y si no se quita',
    { timeout: T },
    async () => {
      const salon = await salonEnFila('Salón de la unión de H-018', 4);
      const m = await sembrar(salon);
      const a = await sentarYPedir(salon, 0, [{ platillo: 'arrachera', cantidad: '2' }]);
      const b = await sentarYPedir(salon, 1, [{ platillo: 'arrachera', cantidad: '2' }]);
      const descuentoCon = async (
        ordenId: string,
        quien: { id: string; rol: string },
        monto: number,
      ) =>
        exigirOk(
          await comando(descontarCuenta, {
            entrada: {
              ordenId,
              descuentoCentavos: monto,
              motivo: 'Cliente frecuente',
              autorizacion: firma(m, quien, ordenId, monto),
            },
            ambito: ambitoDeCaja(salon),
            idempotencyKey: clave(),
          }),
          'restaurante.descontar_cuenta',
        );
      // 40,000 sobre 65,980 = 60,6 % (dueño, la PRINCIPAL) y 19,000 = 28,8 % (gerente, la absorbida).
      await descuentoCon(a.ordenId, { id: m.duenoId, rol: 'dueno' }, 40_000);
      await descuentoCon(b.ordenId, { id: m.gerenteId, rol: 'gerente' }, 19_000);

      const unida = exigirOk(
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

      // 59,000 sobre 131,960 = 44,7 %: cabe en el 100 % del dueño de la principal, pero no en el 30 %
      // del gerente que autorizó la otra: tiene que caber en el de CADA autorizador.
      expect(unida.ordenPrincipalId).toBe(a.ordenId);
      expect(await descuentoVivo(a.ordenId)).toBe(0n);
      expect(unida).toMatchObject({ descuentoQuitado: { centavos: '59000' } });
      expect(await totalDeLaOrden(a.ordenId)).toBe(131_960n);
    },
  );
});

describe('H-018 · restaurante: más cambios a una cuenta con descuento', () => {
  it(
    'quitar platillos dos veces no cuenta lo que ya se anuló: el descuento del dueño queda exacto',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(mundo.salon, 4, [
        { platillo: 'arrachera', cantidad: '3' },
      ]);
      exigirOk(
        await comando(descontarCuenta, {
          entrada: {
            ordenId,
            descuentoCentavos: 15_000,
            motivo: 'Cliente frecuente',
            autorizacion: firma(mundo, { id: mundo.duenoId, rol: 'dueno' }, ordenId, 15_000),
          },
          ambito: ambitoDeCaja(mundo.salon),
          idempotencyKey: clave(),
        }),
        'restaurante.descontar_cuenta',
      );
      const [linea] = [...(await lineasDe(ordenId)).values()].flat();

      exigirOk(await anular(ordenId, linea ?? '', '1', comoGerente(mundo)), 'primera');
      exigirOk(await anular(ordenId, linea ?? '', '1', comoGerente(mundo)), 'segunda');

      expect(await descuentoVivo(ordenId)).toBe(15_000n);
      expect(await totalDeLaOrden(ordenId)).toBe(17_990n);
    },
  );

  it(
    'agregar en la caja a una cuenta ya pedida conserva el descuento y lo reparte sobre lo nuevo',
    { timeout: T },
    async () => {
      const { ordenId } = await sentarYPedir(mundo.salon, 5, [
        { platillo: 'arrachera', cantidad: '2' },
      ]);
      exigirOk(
        await comando(descontarCuenta, {
          entrada: {
            ordenId,
            descuentoCentavos: 15_000,
            motivo: 'Cliente frecuente',
            autorizacion: firma(mundo, { id: mundo.gerenteId, rol: 'gerente' }, ordenId, 15_000),
          },
          ambito: ambitoDeCaja(mundo.salon),
          idempotencyKey: clave(),
        }),
        'restaurante.descontar_cuenta',
      );
      await pedirLaCuenta(mundo.salon, ordenId);

      exigirOk(
        await comando(agregarEnCaja, {
          entrada: {
            ordenId,
            lineas: [{ productoId: mundo.salon.platillos.guacamole, cantidad: '1' }],
          },
          ambito: ambitoDeCaja(mundo.salon),
          idempotencyKey: clave(),
        }),
        'restaurante.agregar_en_caja',
      );

      expect(await descuentoVivo(ordenId)).toBe(15_000n);
      const guacamole = await obtenerDb()
        .selectFrom('orden_lineas')
        .select('descuento_centavos')
        .where('orden_id', '=', ordenId)
        .where('producto_nombre', '=', 'Guacamole con totopos')
        .executeTakeFirstOrThrow();
      expect(guacamole.descuento_centavos).toBeGreaterThan(0n);
    },
  );

  it(
    'agregar una mesa a un grupo ya unido: la suma de los descuentos tiene que caber en el tope de cada autorizador',
    { timeout: T },
    async () => {
      const salon = await salonEnFila('Salón de agregar a la unión de H-018', 4);
      const m = await sembrar(salon);
      const a = await sentarYPedir(salon, 0, [{ platillo: 'arrachera', cantidad: '2' }]);
      const c = await sentarYPedir(salon, 2, [{ platillo: 'arrachera', cantidad: '2' }]);
      const descuentoCon = async (
        ordenId: string,
        quien: { id: string; rol: string },
        monto: number,
      ) =>
        exigirOk(
          await comando(descontarCuenta, {
            entrada: {
              ordenId,
              descuentoCentavos: monto,
              motivo: 'Cliente frecuente',
              autorizacion: firma(m, quien, ordenId, monto),
            },
            ambito: ambitoDeCaja(salon),
            idempotencyKey: clave(),
          }),
          'restaurante.descontar_cuenta',
        );
      await descuentoCon(a.ordenId, { id: m.duenoId, rol: 'dueno' }, 40_000);
      await descuentoCon(c.ordenId, { id: m.gerenteId, rol: 'gerente' }, 19_000);
      const unida = exigirOk(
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
      // La principal (mesa 0) sólo tiene el descuento del dueño: cabe.
      expect(await descuentoVivo(a.ordenId)).toBe(40_000n);

      const agregada = exigirOk(
        await comando(agregarALaUnionComando, {
          entrada: {
            unionId: unida.unionId,
            mesaIds: [salon.mesas[2] ?? ''],
            posiciones: [{ mesaId: salon.mesas[2] ?? '', x: 100 + 2 * LADO, y: 100 }],
          },
          ambito: ambitoDeCaja(salon),
          idempotencyKey: clave(),
        }),
        'restaurante.agregar_a_la_union',
      );

      // 59,000 sobre 131,960 = 44,7 %: no cabe en el 30 % del gerente que autorizó la mesa agregada.
      expect(await descuentoVivo(a.ordenId)).toBe(0n);
      expect(agregada).toMatchObject({ descuentoQuitado: { centavos: '59000' } });
    },
  );
});
