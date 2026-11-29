import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';
import { cambiarMesaComando } from './cambio-de-mesa.ts';
import { abrirMesa } from './mesas.ts';
import { ambitoDeCaja, mesaDe, sembrarSalon, type Salon } from './pruebas/salon-real.ts';
import { fijarMeseroMueveSoloSusCuentas } from './politica-de-cuentas-ajenas.ts';
import { unirMesasComando } from './union-de-mesas.ts';

/**
 * PO-25 · EL MESERO MUEVE SÓLO SUS CUENTAS, EN EL SERVIDOR (R11), contra Postgres.
 *
 * Cambiar de mesa, unir y agregar a la unión exigen que el mesero sea quien atiende la cuenta. La
 * gerencia y la caja mueven cualquiera. Es política del negocio (A-62): restaurante, sí; el dueño la
 * apaga con su comando y su auditoría.
 */

let salon: Salon;
let ana: string;
let beto: string;
let cuentaDeAna: string;
let mesaDeAna: string;

const como = (
  rol: 'mesero' | 'gerente' | 'cajero' | 'dueno' | 'administrador',
  empleoId?: string,
) => ({
  ...ambitoDeCaja(salon),
  rol,
  ...(empleoId === undefined ? {} : { empleoId }),
});

async function abrirComo(
  empleoId: string,
  indice: number,
): Promise<{ ordenId: string; mesaId: string }> {
  const mesaId = mesaDe(salon, indice);
  const { ordenId } = exigirOk(
    await comando(abrirMesa, {
      entrada: { mesaId, personas: 2 },
      ambito: como('mesero', empleoId),
      idempotencyKey: clave(),
    }),
    'restaurante.abrir_mesa',
  );
  return { ordenId, mesaId };
}

const mover = (ordenId: string, destino: number, ambito: ReturnType<typeof como>) =>
  comando(cambiarMesaComando, {
    entrada: { ordenId, mesaDestinoId: mesaDe(salon, destino) },
    ambito,
    idempotencyKey: clave(),
  });

const mesaDeLaCuenta = async (ordenId: string) =>
  (
    await obtenerDb()
      .selectFrom('ordenes')
      .select('mesa_id')
      .where('id', '=', ordenId)
      .executeTakeFirstOrThrow()
  ).mesa_id;

beforeAll(async () => {
  salon = await sembrarSalon({
    nombre: 'Restaurante de las cuentas ajenas',
    mesas: 6,
    terminales: 1,
  });
  ana = await sembrarCompanero(salon.negocio, { nombre: 'Ana', rol: 'mesero' });
  beto = await sembrarCompanero(salon.negocio, { nombre: 'Beto', rol: 'mesero' });
  const abierta = await abrirComo(ana, 0);
  cuentaDeAna = abierta.ordenId;
  mesaDeAna = abierta.mesaId;
}, 120_000);

describe('PO-25 · cambiar de mesa', () => {
  it('el mesero B no mueve la cuenta del mesero A: SIN_PERMISO y la cuenta sigue donde estaba', async () => {
    const salida = await mover(cuentaDeAna, 3, como('mesero', beto));
    expect(salida.ok).toBe(false);
    if (salida.ok) return;
    expect(salida.error.codigo).toBe('SIN_PERMISO');
    expect(await mesaDeLaCuenta(cuentaDeAna)).toBe(mesaDeAna);
  });

  it('el gerente y la caja mueven la cuenta de cualquiera', async () => {
    const abierta = await abrirComo(ana, 1);
    exigirOk(await mover(abierta.ordenId, 4, como('gerente', beto)), 'cambiar_mesa (gerente)');
    expect(await mesaDeLaCuenta(abierta.ordenId)).toBe(mesaDe(salon, 4));
    exigirOk(await mover(abierta.ordenId, 1, como('cajero')), 'cambiar_mesa (caja)');
    expect(await mesaDeLaCuenta(abierta.ordenId)).toBe(mesaDe(salon, 1));
  });

  it('el mesero A sí mueve la suya', async () => {
    const abierta = await abrirComo(ana, 2);
    exigirOk(await mover(abierta.ordenId, 5, como('mesero', ana)), 'cambiar_mesa (su cuenta)');
    expect(await mesaDeLaCuenta(abierta.ordenId)).toBe(mesaDe(salon, 5));
  });
});

describe('PO-25 · unir mesas', () => {
  it('el mesero B no une la mesa del mesero A', async () => {
    const salida = await comando(unirMesasComando, {
      entrada: { mesaPrincipalId: mesaDe(salon, 3), mesaIds: [mesaDeAna] },
      ambito: como('mesero', beto),
      idempotencyKey: clave(),
    });
    expect(salida.ok).toBe(false);
    if (salida.ok) return;
    expect(salida.error.codigo).toBe('SIN_PERMISO');
  });
});

describe('PO-25 · apagable por el dueño, con su auditoría', () => {
  it('el gerente no cambia la política; el dueño sí, y queda auditado', async () => {
    const denegado = await comando(fijarMeseroMueveSoloSusCuentas, {
      entrada: { solo: false },
      ambito: como('gerente'),
      idempotencyKey: clave(),
    });
    expect(denegado.ok).toBe(false);

    exigirOk(
      await comando(fijarMeseroMueveSoloSusCuentas, {
        entrada: { solo: false },
        ambito: como('dueno'),
        idempotencyKey: clave(),
      }),
      'configuracion.mesero_mueve_solo_sus_cuentas',
    );
    const auditoria = await obtenerDb()
      .selectFrom('auditoria')
      .select('payload')
      .where('organizacion_id', '=', salon.negocio.organizacionId)
      .where('accion', '=', 'configuracion.mesero_mueve_solo_sus_cuentas')
      .execute();
    // Dos filas: el rechazo del gerente (denegado) y el cambio del dueño, con su antes y su después.
    expect(auditoria.map((f) => f.payload)).toContainEqual(
      expect.objectContaining({ antes: true, despues: false }),
    );
  });

  it('con la política apagada el mesero B sí mueve la cuenta del mesero A', async () => {
    exigirOk(await mover(cuentaDeAna, 3, como('mesero', beto)), 'cambiar_mesa (política apagada)');
    expect(await mesaDeLaCuenta(cuentaDeAna)).toBe(mesaDe(salon, 3));
  });
});
