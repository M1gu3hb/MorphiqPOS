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
import { fijarPropina } from '../propinas/fijar-propina.ts';
import { instanteQueSepara } from '../pruebas/instante.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { transicionarPedido } from './preparacion.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  cobrar,
  cobrarExacto,
  dividirEn,
  ordenPersistida,
  pagosDe,
  pedirLaCuenta,
  sentarYPedir,
  type TomaPorPlatillo,
} from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · L4 tercera vuelta (R2-02, R2-03, R2-04) · LA PARTE QUE SE CIERRA SOLA, EN LOS REPORTES.
 *
 * Una anulación que cierra una parte es UNA cancelación (la del platillo, con su importe y quien la
 * autorizó), no dos; la parte deja su propia entrada de auditoría de cancelación, con la referencia
 * a la anulación que la cerró, para que el reporte la encuentre por el mismo camino que una
 * cancelación a mano y no la cuente otra vez. Y lo que no cambia: la propina de la parte no se
 * cobra ni se pierde en otra, y la merma de lo ya hecho sale una sola vez.
 */
const SECRETO = 'secreto_de_integracion_de_la_parte_cerrada_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 300_000;
const MOTIVO_DE_LA_PARTE = 'Parte sin líneas: se anularon todas';

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';

beforeAll(async () => {
  salon = await salonEnFila('Parte cerrada por anulacion', 8);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  await abrirLasCajas(salon);
}, T);

const comoGerente = (): Ambito => ({ ...ambitoDeCaja(salon), rol: 'gerente', empleoId: gerenteId });

const GUACAMOLE: readonly TomaPorPlatillo[] = [{ platillo: 'guacamole', cantidad: 1 }];
const ARRACHERA: readonly TomaPorPlatillo[] = [{ platillo: 'arrachera', cantidad: 1 }];

async function cuentaDividida(mesa: number) {
  const { ordenId, mesaId } = await sentarYPedir(salon, mesa, [
    { platillo: 'arrachera', cantidad: '2' },
    { platillo: 'guacamole', cantidad: '1' },
  ]);
  await pedirLaCuenta(salon, ordenId);
  const division = await dividirEn(salon, ordenId, [GUACAMOLE, ARRACHERA, ARRACHERA]);
  const [guacamole, a, b] = division.hijas.map((h) => h.ordenId) as [string, string, string];
  return { madreId: ordenId, mesaId, guacamole, a, b };
}

const lineasVivas = (ordenId: string) =>
  obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'cantidad'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();

function autorizacionDeLaGerente(ordenId: string): string {
  return firmarAutorizacion(
    {
      org: salon.negocio.organizacionId,
      supervisor: gerenteId,
      rol: 'gerente',
      solicita: salon.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'cancelacion',
      cuenta: ordenId,
    },
    SECRETO,
  );
}

/** Anula todas las líneas vivas de la cuenta. `conPin`: lo hace la caja con el PIN de la gerente. */
async function anularTodo(ordenId: string, conPin = false) {
  let ultima = null;
  for (const linea of await lineasVivas(ordenId)) {
    ultima = exigirOk(
      await comando(anularLineaComando, {
        entrada: {
          ordenId,
          lineaId: linea.id,
          motivo: 'error_cocina',
          ...(conPin ? { autorizacion: autorizacionDeLaGerente(ordenId) } : {}),
        },
        ambito: conPin ? ambitoDeCaja(salon) : comoGerente(),
        idempotencyKey: clave(),
      }),
      'anular la línea',
    );
  }
  return ultima;
}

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
    return {
      registros: await leerCancelaciones(tx, org, { sucursalId, desde, hasta }),
      corte: await cancelacionesDelCorte(tx, org, alcance),
      total: await totalDeLasCancelacionesDelCorte(tx, org, alcance),
    };
  });
}

describe('R2-02 · una anulación que cierra una parte es UNA cancelación', () => {
  it(
    'Registros y el corte la cuentan una vez, con su importe y quien la autorizó',
    { timeout: T },
    async () => {
      // Arrange
      const { guacamole } = await cuentaDividida(0);
      const desde = await instanteQueSepara();

      // Act: la caja anula la única línea de la parte, con el PIN de la gerente.
      await anularTodo(guacamole, true);

      // Assert
      const { registros, corte, total } = await losReportes(guacamole, desde);
      expect(registros.map((f) => [f.tipo, f.montoCentavos, f.autorizo])).toEqual([
        ['linea', '8999', 'La Gerente'],
      ]);
      expect(corte.map((f) => [f.tipo, f.montoCentavos, f.autorizo])).toEqual([
        ['linea', '8999', 'La Gerente'],
      ]);
      expect(total.cuantas).toBe(1);
      expect(total.montoCentavos).toBe('8999');
    },
  );

  it('una cancelación a mano de otra parte sí cuenta aparte', { timeout: T }, async () => {
    // Arrange
    const { guacamole } = await cuentaDividida(1);
    const desde = await instanteQueSepara();

    // Act
    await anularTodo(guacamole);

    // Assert: la parte cerrada por anulación no agrega una fila de tipo orden.
    const { registros } = await losReportes(guacamole, desde);
    expect(registros.filter((f) => f.tipo === 'orden')).toHaveLength(0);
  });
});

describe('R2-03 · la parte cerrada deja su propia entrada de cancelación', () => {
  it(
    'auditoría de cancelación con el motivo, la parte de la cuenta y la referencia a la anulación',
    { timeout: T },
    async () => {
      // Arrange
      const { madreId, guacamole } = await cuentaDividida(2);

      // Act
      const respuesta = await anularTodo(guacamole, true);

      // Assert: la respuesta y la parte
      expect(respuesta?.parteCancelada).toBe(true);
      const parte = await obtenerDb()
        .selectFrom('ordenes')
        .select(['estado', 'motivo_cancelacion', 'cancelada_por'])
        .where('id', '=', guacamole)
        .executeTakeFirstOrThrow();
      expect(parte.estado).toBe('cancelada');
      expect(parte.motivo_cancelacion).toBe(MOTIVO_DE_LA_PARTE);
      expect(parte.cancelada_por).not.toBeNull();

      // Assert: la entrada de cancelación, por el mismo camino que una cancelación a mano.
      const filas = await obtenerDb()
        .selectFrom('auditoria')
        .select(['accion', 'payload', 'correlation_id'])
        .where('organizacion_id', '=', salon.negocio.organizacionId)
        .where('entidad_id', '=', guacamole)
        .where('accion', 'in', ['restaurante.anular_linea', 'restaurante.cancelar_orden'])
        .execute();
      const cancelar = filas.find((f) => f.accion === 'restaurante.cancelar_orden');
      const anular = filas.find((f) => f.accion === 'restaurante.anular_linea');
      const payload = cancelar?.payload as Record<string, unknown> | undefined;
      expect(payload?.['motivo']).toBe(MOTIVO_DE_LA_PARTE);
      expect(payload?.['parteDeLaCuenta']).toBe(madreId);
      expect(payload?.['autorizadoPor']).toBe(gerenteId);
      expect(payload?.['cerradaPorAnulacion']).toBe(true);
      expect(payload?.['lineaAnulada']).toBe((anular?.payload as { lineaId?: string }).lineaId);
      expect(cancelar?.correlation_id).toBe(anular?.correlation_id);
    },
  );
});

describe('R2-04 · lo que nadie había armado', () => {
  it(
    'la propina fijada en una parte que se cierra sola no se cobra ni pasa a otra',
    { timeout: T },
    async () => {
      // Arrange: 10 % fijado en la parte que luego se cierra.
      const { guacamole, a } = await cuentaDividida(3);
      const version = (
        await obtenerDb()
          .selectFrom('ordenes')
          .select('version')
          .where('id', '=', guacamole)
          .executeTakeFirstOrThrow()
      ).version;
      exigirOk(
        await comando(fijarPropina, {
          entrada: {
            ordenId: guacamole,
            version,
            propinaTipo: 'porcentaje',
            propinaPuntosBase: 1000,
            cambiar: true,
          },
          ambito: ambitoDeCaja(salon),
          idempotencyKey: clave(),
        }),
        'fijar la propina',
      );

      // Act
      await anularTodo(guacamole);
      const alCobrarLaCancelada = await cobrarExacto(ambitoDeCaja(salon), guacamole, 0);
      const totalA = Number((await ordenPersistida(a)).total_centavos);
      exigirOk(
        await cobrar(ambitoDeCaja(salon), a, totalA, [
          { metodo: 'efectivo', montoCentavos: totalA },
        ]),
        'cobrar la otra parte, sin propina',
      );

      // Assert: nada se cobró de la parte cerrada, y la otra parte sólo lleva lo suyo.
      expect(alCobrarLaCancelada.ok).toBe(false);
      expect(await pagosDe([guacamole])).toHaveLength(0);
      const delOtro = await pagosDe([a]);
      expect(delOtro.map((p) => p.propina_centavos)).toEqual([0n]);
    },
  );

  it(
    'lo ya hecho de una parte cerrada por anulación sale UNA vez del almacén, como merma de la anulación',
    { timeout: T },
    async () => {
      // Arrange: la guacamole de la parte ya está lista en cocina.
      const { madreId, guacamole } = await cuentaDividida(4);
      const [linea] = await lineasVivas(guacamole);
      const item = await obtenerDb()
        .selectFrom('comanda_items')
        .select(['id', 'comanda_id'])
        .where('orden_linea_id', '=', linea?.id ?? '')
        .executeTakeFirstOrThrow();
      exigirOk(
        await comando(transicionarPedido, {
          entrada: { comandaId: item.comanda_id, comandaItemId: item.id, estado: 'listo' },
          ambito: ambitoDeCaja(salon),
          idempotencyKey: clave(),
        }),
        'dejar lista la guacamole',
      );
      const desde = await instanteQueSepara();

      // Act
      await anularTodo(guacamole);

      // Assert: una merma, la de la anulación; ninguna por cancelar la parte ni la madre.
      const mermas = await obtenerDb()
        .selectFrom('movimientos_stock')
        .select(['referencia_tipo', 'referencia_id'])
        .where('organizacion_id', '=', salon.negocio.organizacionId)
        .where('tipo', '=', 'merma')
        .where('referencia_id', 'in', [linea?.id ?? '', guacamole, madreId])
        .execute();
      expect(mermas.length).toBeGreaterThan(0);
      expect(new Set(mermas.map((m) => [m.referencia_tipo, m.referencia_id].join(':')))).toEqual(
        new Set(['anulacion:' + (linea?.id ?? '')]),
      );

      // Y el reporte la dice pérdida, una sola vez.
      const { registros } = await losReportes(guacamole, desde);
      expect(registros.map((f) => [f.tipo, f.montoCentavos, f.perdidaCentavos])).toEqual([
        ['linea', '8999', '8999'],
      ]);
    },
  );
});
