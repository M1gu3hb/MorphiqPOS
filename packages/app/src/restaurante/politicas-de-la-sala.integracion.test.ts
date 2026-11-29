import { beforeAll, describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk } from '../pruebas/negocio-real.ts';
import { fijarMeseroMueveSoloSusCuentas } from './politica-de-cuentas-ajenas.ts';
import { fijarCajeroCancelaConPin } from './politica-del-pin-al-cancelar.ts';
import { leerPoliticasDeLaSala } from './politicas-de-la-sala.ts';
import { ambitoDeCaja, sembrarSalon, type Salon } from './pruebas/salon-real.ts';

/**
 * Lo que la pantalla de Configuración pregunta para pintar las dos políticas de la sala (PO-25 y
 * PO-01): lo dice el servidor, sólo al dueño y al administrador, y refleja lo que ellos escribieron.
 */

let salon: Salon;

const como = (rol: 'dueno' | 'administrador' | 'gerente' | 'cajero' | 'mesero') => ({
  ...ambitoDeCaja(salon),
  rol,
});

const leer = (rol: Parameters<typeof como>[0]) =>
  comando(leerPoliticasDeLaSala, { entrada: {}, ambito: como(rol), idempotencyKey: clave() });

beforeAll(async () => {
  salon = await sembrarSalon({ nombre: 'Politicas de la sala', mesas: 2, terminales: 1 });
}, 120_000);

describe('configuración · las políticas de la sala', () => {
  it('el dueño y el administrador las leen; en el restaurante vienen como la plantilla', async () => {
    for (const rol of ['dueno', 'administrador'] as const) {
      expect(exigirOk(await leer(rol), `leer (${rol})`)).toEqual({
        meseroMueveSoloSusCuentas: true,
        cajeroCancelaConPin: true,
      });
    }
  });

  it('gerente, caja y mesero no las leen', async () => {
    for (const rol of ['gerente', 'cajero', 'mesero'] as const) {
      const salida = await leer(rol);
      expect(salida.ok, rol).toBe(false);
      if (!salida.ok) expect(salida.error.codigo, rol).toBe('SIN_PERMISO');
    }
  });

  it('reflejan lo que el dueño escribe, cada una por separado', async () => {
    exigirOk(
      await comando(fijarMeseroMueveSoloSusCuentas, {
        entrada: { solo: false },
        ambito: como('dueno'),
        idempotencyKey: clave(),
      }),
      'fijar mesero',
    );
    expect(exigirOk(await leer('dueno'), 'leer')).toEqual({
      meseroMueveSoloSusCuentas: false,
      cajeroCancelaConPin: true,
    });
    exigirOk(
      await comando(fijarCajeroCancelaConPin, {
        entrada: { pide: false },
        ambito: como('administrador'),
        idempotencyKey: clave(),
      }),
      'fijar caja',
    );
    expect(exigirOk(await leer('administrador'), 'leer')).toEqual({
      meseroMueveSoloSusCuentas: false,
      cajeroCancelaConPin: false,
    });
  });
});
