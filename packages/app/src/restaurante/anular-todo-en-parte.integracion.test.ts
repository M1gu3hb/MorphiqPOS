import type { Ambito } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';

import { anularLineaComando } from './anulacion-linea.ts';
import { cancelarOrden } from './cancelacion.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  cobrarExacto,
  dividirEn,
  mesaPersistida,
  ordenPersistida,
  pedirLaCuenta,
  sentarYPedir,
  type TomaPorPlatillo,
} from './pruebas/salon-real.ts';
import { salonEnFila } from './pruebas/union-en-el-plano.ts';

/**
 * PAR-2 · H-039 (L4-01) · UNA PARTE QUE SE QUEDA SIN LÍNEAS SE CIERRA SOLA.
 *
 * Anular todo lo de una parte de una cuenta dividida la dejaba viva con total 0: no se podía cobrar
 * (ORDEN_VACIA) y, como cuenta como «sin saldar», retenía la mesa en `cuenta_solicitada` al cobrar
 * las demás. Ahora la anulación de la última línea viva cancela la parte por el mismo camino de
 * «cancelar una parte» (`cerrarLaParteCancelada`), con el permiso que la anulación ya exigió.
 */
const T = 300_000;

vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: 'secreto_de_integracion_de_la_parte_vacia_2026' }),
}));

let salon: Awaited<ReturnType<typeof salonEnFila>>;
let gerenteId = '';

beforeAll(async () => {
  salon = await salonEnFila('Parte sin lineas', 10);
  gerenteId = await sembrarCompanero(salon.negocio, { nombre: 'La Gerente', rol: 'gerente' });
  await abrirLasCajas(salon);
}, T);

const comoGerente = (): Ambito => ({ ...ambitoDeCaja(salon), rol: 'gerente', empleoId: gerenteId });

const lineasVivas = (ordenId: string) =>
  obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'cantidad'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();

/** Anula, una por una, todas las líneas vivas de la cuenta. Devuelve la respuesta de la última. */
async function anularTodo(ordenId: string) {
  let ultima = null;
  for (const linea of await lineasVivas(ordenId)) {
    ultima = exigirOk(
      await comando(anularLineaComando, {
        entrada: { ordenId, lineaId: linea.id, motivo: 'error_cocina' },
        ambito: comoGerente(),
        idempotencyKey: clave(),
      }),
      'anular la línea',
    );
  }
  return ultima;
}

/** Dos arracheras y un guacamole, con la cuenta pedida y dividida en las partes dadas. */
async function cuentaDividida(mesa: number, partes: readonly (readonly TomaPorPlatillo[])[]) {
  const { ordenId, mesaId } = await sentarYPedir(salon, mesa, [
    { platillo: 'arrachera', cantidad: '2' },
    { platillo: 'guacamole', cantidad: '1' },
  ]);
  await pedirLaCuenta(salon, ordenId);
  const division = await dividirEn(salon, ordenId, partes);
  return { madreId: ordenId, mesaId, partes: division.hijas.map((h) => h.ordenId) };
}

const GUACAMOLE: readonly TomaPorPlatillo[] = [{ platillo: 'guacamole', cantidad: 1 }];
const ARRACHERA: readonly TomaPorPlatillo[] = [{ platillo: 'arrachera', cantidad: 1 }];

async function cobrarParte(parteId: string): Promise<void> {
  const { total_centavos: total } = await ordenPersistida(parteId);
  exigirOk(await cobrarExacto(ambitoDeCaja(salon), parteId, Number(total)), 'cobrar la parte');
}

async function sumaDeLasPartesVivas(madreId: string): Promise<bigint> {
  const partes = await obtenerDb()
    .selectFrom('ordenes')
    .select('total_centavos')
    .where('orden_padre_id', '=', madreId)
    .where('estado', '<>', 'cancelada')
    .execute();
  return partes.reduce((suma, p) => suma + p.total_centavos, 0n);
}

describe('H-039 · una parte sin líneas se cierra sola', () => {
  it(
    'anular todo en una parte la cancela, la madre vale lo de las demás y la última cobrada libera la mesa',
    { timeout: T },
    async () => {
      // Arrange
      const { madreId, mesaId, partes } = await cuentaDividida(0, [
        GUACAMOLE,
        ARRACHERA,
        ARRACHERA,
      ]);
      const [vacia, otraA, otraB] = partes as [string, string, string];

      // Act
      await anularTodo(vacia);

      // Assert: la parte quedó cancelada (no viva en cero) y la madre vale lo que suman las demás.
      expect((await ordenPersistida(vacia)).estado).toBe('cancelada');
      const madre = await ordenPersistida(madreId);
      expect(madre.total_centavos).toBe(await sumaDeLasPartesVivas(madreId));
      expect(madre.total_centavos).toBe(
        (await ordenPersistida(otraA)).total_centavos +
          (await ordenPersistida(otraB)).total_centavos,
      );

      // Las demás se cobran; la mesa sigue ocupada hasta la última y entonces pasa a limpieza.
      await cobrarParte(otraA);
      expect((await mesaPersistida(mesaId)).estado).not.toBe('limpieza');
      await cobrarParte(otraB);
      expect((await mesaPersistida(mesaId)).estado).toBe('limpieza');
    },
  );

  it(
    'anular todo en la única parte viva que queda deja la mesa igual que cancelar esa parte',
    { timeout: T },
    async () => {
      // Arrange: dos cuentas iguales, [guacamole] y [2 arracheras]; en ambas se cobra la primera.
      const porAnulacion = await cuentaDividida(1, [GUACAMOLE, ARRACHERA, ARRACHERA]);
      const porCancelacion = await cuentaDividida(2, [GUACAMOLE, ARRACHERA, ARRACHERA]);
      for (const c of [porAnulacion, porCancelacion]) {
        await cobrarParte(c.partes[0] ?? '');
        // La segunda parte se cancela entera (camino de siempre), en las dos.
        exigirOk(
          await comando(cancelarOrden, {
            entrada: { ordenId: c.partes[1] ?? '', motivo: 'Cliente se fue' },
            ambito: comoGerente(),
            idempotencyKey: clave(),
          }),
          'cancelar una parte',
        );
      }

      // Act: la última parte viva, por un lado se cancela y por el otro se anula toda.
      exigirOk(
        await comando(cancelarOrden, {
          entrada: { ordenId: porCancelacion.partes[2] ?? '', motivo: 'Cliente se fue' },
          ambito: comoGerente(),
          idempotencyKey: clave(),
        }),
        'cancelar la última parte',
      );
      await anularTodo(porAnulacion.partes[2] ?? '');

      // Assert: mismo estado de la parte, de la madre y de la mesa.
      const foto = async (c: typeof porAnulacion) => ({
        parte: (await ordenPersistida(c.partes[2] ?? '')).estado,
        madre: (await ordenPersistida(c.madreId)).total_centavos,
        mesa: (await mesaPersistida(c.mesaId)).estado,
      });
      const anulada = await foto(porAnulacion);
      expect(anulada.parte).toBe('cancelada');
      expect(anulada).toEqual(await foto(porCancelacion));
      expect(anulada.mesa).toBe('limpieza');
    },
  );

  it(
    'la auditoría deja dicho que la parte se cerró por quedarse sin líneas',
    { timeout: T },
    async () => {
      // Arrange
      const { partes } = await cuentaDividida(3, [GUACAMOLE, ARRACHERA, ARRACHERA]);
      const vacia = partes[0] ?? '';

      // Act
      await anularTodo(vacia);

      // Assert
      const filas = await obtenerDb()
        .selectFrom('auditoria')
        .select('payload')
        .where('organizacion_id', '=', salon.negocio.organizacionId)
        .where('accion', '=', 'restaurante.anular_linea')
        .where('entidad_id', '=', vacia)
        .execute();
      expect(filas.map((f) => (f.payload as { parteCerrada?: unknown }).parteCerrada)).toEqual([
        'sin_lineas',
      ]);
    },
  );

  it(
    'una cuenta SIN dividir que se queda sin líneas no cambia: sigue abierta, en cero',
    { timeout: T },
    async () => {
      // Arrange
      const { ordenId } = await sentarYPedir(salon, 4, [{ platillo: 'guacamole', cantidad: '1' }]);
      const antes = (await ordenPersistida(ordenId)).estado;

      // Act
      await anularTodo(ordenId);

      // Assert
      const despues = await ordenPersistida(ordenId);
      expect(despues.estado).toBe(antes);
      expect(despues.estado).not.toBe('cancelada');
      expect(despues.total_centavos).toBe(0n);
    },
  );
});
