import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk } from '../pruebas/negocio-real.ts';
import { anularLineaComando } from './anulacion-linea.ts';
import { cancelarOrden } from './cancelacion.ts';
import { fijarCajeroCancelaConPin } from './politica-del-pin-al-cancelar.ts';
import {
  ambitoDeCaja,
  lineasDe,
  sembrarSalon,
  sentarYPedir,
  type Salon,
} from './pruebas/salon-real.ts';

/**
 * PO-01 · APAGAR LA POLÍTICA SÓLO QUITA EL PIN A LA CAJA, y lo mismo vale para quitar un platillo.
 *
 * Con la política apagada, el mesero, la cocina y el almacén siguen sin cancelar una cuenta ni
 * quitar lo que ya se mandó a cocina (los dos comandos), y la cuenta queda intacta.
 */

let salon: Salon;

const como = (rol: 'mesero' | 'cocina' | 'almacen' | 'cajero' | 'dueno') => ({
  ...ambitoDeCaja(salon),
  rol,
});

const estadoDe = async (ordenId: string) =>
  (
    await obtenerDb()
      .selectFrom('ordenes')
      .select('estado')
      .where('id', '=', ordenId)
      .executeTakeFirstOrThrow()
  ).estado;

beforeAll(async () => {
  salon = await sembrarSalon({ nombre: 'PIN apagado, otros puestos', mesas: 4, terminales: 1 });
  exigirOk(
    await comando(fijarCajeroCancelaConPin, {
      entrada: { pide: false },
      ambito: como('dueno'),
      idempotencyKey: clave(),
    }),
    'configuracion.cajero_cancela_con_pin',
  );
}, 120_000);

describe('PO-01 · política apagada: los otros puestos siguen fuera', () => {
  for (const rol of ['mesero', 'cocina', 'almacen'] as const) {
    it(`${rol} no cancela la cuenta ni quita un platillo enviado`, async () => {
      const { ordenId } = await sentarYPedir(salon, ['mesero', 'cocina', 'almacen'].indexOf(rol), [
        { platillo: 'cerveza', cantidad: '1' },
      ]);
      const lineaId = [...(await lineasDe(ordenId)).values()].flat()[0] as string;

      const cancelada = await comando(cancelarOrden, {
        entrada: { ordenId, motivo: 'Se fueron los comensales' },
        ambito: como(rol),
        idempotencyKey: clave(),
      });
      expect(cancelada.ok).toBe(false);
      if (!cancelada.ok) expect(cancelada.error.codigo).toBe('SIN_PERMISO');

      const anulada = await comando(anularLineaComando, {
        entrada: { ordenId, lineaId, motivo: 'error_cocina' },
        ambito: como(rol),
        idempotencyKey: clave(),
      });
      expect(anulada.ok).toBe(false);
      if (!anulada.ok) expect(anulada.error.codigo).toBe('SIN_PERMISO');

      expect(await estadoDe(ordenId)).not.toBe('cancelada');
    });
  }

  it('la caja sí cancela sin firma (lo único que cambia al apagarla)', async () => {
    const { ordenId } = await sentarYPedir(salon, 3, [{ platillo: 'cerveza', cantidad: '1' }]);
    exigirOk(
      await comando(cancelarOrden, {
        entrada: { ordenId, motivo: 'Se fueron los comensales' },
        ambito: como('cajero'),
        idempotencyKey: clave(),
      }),
      'restaurante.cancelar_orden (caja, política apagada)',
    );
    expect(await estadoDe(ordenId)).toBe('cancelada');
  });
});
