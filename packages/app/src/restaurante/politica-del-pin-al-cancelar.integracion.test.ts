import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk } from '../pruebas/negocio-real.ts';
import { cancelarOrden } from './cancelacion.ts';
import { fijarCajeroCancelaConPin } from './politica-del-pin-al-cancelar.ts';
import { ambitoDeCaja, sembrarSalon, sentarYPedir, type Salon } from './pruebas/salon-real.ts';

/**
 * PO-01 · EL CAJERO CANCELA CON EL PIN DE UN GERENTE: política del negocio, contra Postgres.
 *
 * Restaurante: sí por omisión (la caja sin firma recibe la regla `PUESTO_NO_OTORGABLE`). El dueño la apaga con
 * su comando y su auditoría: la caja cancela sin firma. Apagarla no abre nada a otros puestos.
 * (Ninguna firma real: la caja cancela sin autorización o con ninguna; las firmas de prueba viven en
 * `cancelaciones-con-autorizacion.integracion.test.ts`.)
 */

let salon: Salon;

const como = (rol: 'mesero' | 'gerente' | 'cajero' | 'dueno' | 'administrador') => ({
  ...ambitoDeCaja(salon),
  rol,
});

const cancelar = (ordenId: string, rol: Parameters<typeof como>[0]) =>
  comando(cancelarOrden, {
    entrada: { ordenId, motivo: 'Se fueron los comensales' },
    ambito: como(rol),
    idempotencyKey: clave(),
  });

const estadoDe = async (ordenId: string) =>
  (
    await obtenerDb()
      .selectFrom('ordenes')
      .select('estado')
      .where('id', '=', ordenId)
      .executeTakeFirstOrThrow()
  ).estado;

const nuevaCuenta = async (indice: number) =>
  (await sentarYPedir(salon, indice, [{ platillo: 'cerveza', cantidad: '1' }])).ordenId;

beforeAll(async () => {
  salon = await sembrarSalon({
    nombre: 'Restaurante del PIN al cancelar',
    mesas: 4,
    terminales: 1,
  });
}, 120_000);

describe('PO-01 · restaurante, por omisión: la caja cancela con el PIN de un gerente', () => {
  it('la caja sin firma es rechazada y la cuenta sigue abierta', async () => {
    const ordenId = await nuevaCuenta(0);
    const salida = await cancelar(ordenId, 'cajero');
    expect(salida.ok).toBe(false);
    if (salida.ok) return;
    expect(salida.error.codigo).toBe('REGLA_DE_NEGOCIO');
    expect(salida.error.datos).toMatchObject({ regla: 'PUESTO_NO_OTORGABLE' });
    expect(await estadoDe(ordenId)).not.toBe('cancelada');
  });

  it('el gerente cancela sin PIN, por su puesto', async () => {
    const ordenId = await nuevaCuenta(1);
    exigirOk(await cancelar(ordenId, 'gerente'), 'restaurante.cancelar_orden (gerente)');
    expect(await estadoDe(ordenId)).toBe('cancelada');
  });
});

describe('PO-01 · configurable por el dueño, con su auditoría', () => {
  it('el gerente no cambia la política; el dueño sí, y queda auditado con su antes y después', async () => {
    const denegado = await comando(fijarCajeroCancelaConPin, {
      entrada: { pide: false },
      ambito: como('gerente'),
      idempotencyKey: clave(),
    });
    expect(denegado.ok).toBe(false);

    exigirOk(
      await comando(fijarCajeroCancelaConPin, {
        entrada: { pide: false },
        ambito: como('dueno'),
        idempotencyKey: clave(),
      }),
      'configuracion.cajero_cancela_con_pin',
    );
    const auditoria = await obtenerDb()
      .selectFrom('auditoria')
      .select('payload')
      .where('organizacion_id', '=', salon.negocio.organizacionId)
      .where('accion', '=', 'configuracion.cajero_cancela_con_pin')
      .execute();
    // Dos filas: el rechazo del gerente (denegado) y el cambio del dueño.
    expect(auditoria.map((f) => f.payload)).toContainEqual(
      expect.objectContaining({ antes: true, despues: false }),
    );
  });

  it('con la política apagada la caja cancela sin PIN', async () => {
    const ordenId = await nuevaCuenta(2);
    exigirOk(await cancelar(ordenId, 'cajero'), 'restaurante.cancelar_orden (caja sin PIN)');
    expect(await estadoDe(ordenId)).toBe('cancelada');
  });

  it('apagarla no abre nada: el mesero sigue sin poder cancelar', async () => {
    const ordenId = await nuevaCuenta(3);
    const salida = await cancelar(ordenId, 'mesero');
    expect(salida.ok).toBe(false);
    if (salida.ok) return;
    expect(salida.error.codigo).toBe('SIN_PERMISO');
    expect(await estadoDe(ordenId)).not.toBe('cancelada');
  });
});
