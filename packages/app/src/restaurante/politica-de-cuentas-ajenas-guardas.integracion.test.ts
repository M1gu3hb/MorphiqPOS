import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import { clave, exigirOk, sembrarCompanero } from '../pruebas/negocio-real.ts';
import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import { agregarALaUnionComando } from './agregar-a-la-union.ts';
import { cambiarMesaComando } from './cambio-de-mesa.ts';
import { abrirMesa } from './mesas.ts';
import { ambitoDeCaja, mesaDe, sembrarSalon, type Salon } from './pruebas/salon-real.ts';
import { unirMesasComando } from './union-de-mesas.ts';

/**
 * PO-25 · LAS GUARDAS DEL SERVIDOR QUE EL ESCÉPTICO ENCONTRÓ SIN CERROJO (segunda vuelta del 9c).
 *
 * Cada caso mata una guarda concreta de `exigirQueSeaSuCuenta`: la mesa sin responsable al cambiar
 * de mesa, la rama de asignación de mesas, la mesa que no existe o es de otro negocio, y la mesa
 * «libre» que en realidad tiene cuenta viva.
 */

let salon: Salon;
let ajeno: Salon;
let ana = '';
let beto = '';

const como = (rol: 'mesero' | 'gerente', empleoId?: string) => ({
  ...ambitoDeCaja(salon),
  rol,
  ...(empleoId === undefined ? {} : { empleoId }),
});

async function abrir(empleoId: string, indice: number): Promise<string> {
  const { ordenId } = exigirOk(
    await comando(abrirMesa, {
      entrada: { mesaId: mesaDe(salon, indice), personas: 2 },
      ambito: como('mesero', empleoId),
      idempotencyKey: clave(),
    }),
    'restaurante.abrir_mesa',
  );
  return ordenId;
}

const mover = (ordenId: string, destino: number, ambito: ReturnType<typeof como>) =>
  comando(cambiarMesaComando, {
    entrada: { ordenId, mesaDestinoId: mesaDe(salon, destino) },
    ambito,
    idempotencyKey: clave(),
  });

const unir = (principal: number, otras: readonly string[], ambito: ReturnType<typeof como>) =>
  comando(unirMesasComando, {
    entrada: { mesaPrincipalId: mesaDe(salon, principal), mesaIds: [...otras] },
    ambito,
    idempotencyKey: clave(),
  });

const ponerMesa = (indice: number, valores: Record<string, string | null>) =>
  conTransaccion((tx) =>
    tx
      .updateTable('mesas')
      .set(valores as never)
      .where('id', '=', mesaDe(salon, indice))
      .execute(),
  );

const mesaDeLaCuenta = async (ordenId: string) =>
  (
    await obtenerDb()
      .selectFrom('ordenes')
      .select('mesa_id')
      .where('id', '=', ordenId)
      .executeTakeFirstOrThrow()
  ).mesa_id;

beforeAll(async () => {
  salon = await sembrarSalon({ nombre: 'Guardas de cuentas ajenas', mesas: 18, terminales: 1 });
  ajeno = await sembrarSalon({ nombre: 'Salon de otro negocio', mesas: 2, terminales: 1 });
  ana = await sembrarCompanero(salon.negocio, { nombre: 'Ana', rol: 'mesero' });
  beto = await sembrarCompanero(salon.negocio, { nombre: 'Beto', rol: 'mesero' });
}, 120_000);

describe('PO-25 · cambiar de mesa con la mesa sin responsable', () => {
  it('una cuenta cuya mesa no tiene quien la atienda no la mueve un mesero; la gerencia sí', async () => {
    const ordenId = await abrir(ana, 0);
    await ponerMesa(0, { empleado_atiende_id: null });
    const b = await mover(ordenId, 1, como('mesero', beto));
    expect(b.ok).toBe(false);
    if (!b.ok) expect(b.error.codigo).toBe('SIN_PERMISO');
    expect(await mesaDeLaCuenta(ordenId)).toBe(mesaDe(salon, 0));
    exigirOk(await mover(ordenId, 1, como('gerente')), 'cambiar_mesa (gerencia)');
  });

  it('aunque la mesa quedara sin cuenta registrada, mover una cuenta nunca cuenta como mesa libre', async () => {
    const ordenId = await abrir(ana, 16);
    await ponerMesa(16, { empleado_atiende_id: null, orden_activa_id: null });
    const b = await mover(ordenId, 17, como('mesero', beto));
    expect(b.ok).toBe(false);
    if (!b.ok) expect(b.error.codigo).toBe('SIN_PERMISO');
    expect(await mesaDeLaCuenta(ordenId)).toBe(mesaDe(salon, 16));
  });
});

describe('PO-25 · unir con una mesa que no existe o es de otro negocio', () => {
  it('el id de una mesa de otro negocio se niega con SIN_PERMISO y no se une nada', async () => {
    await abrir(ana, 2);
    const r = await unir(2, [mesaDe(ajeno, 0)], como('mesero', ana));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.codigo).toBe('SIN_PERMISO');
  });

  it('un id de mesa inexistente se niega con SIN_PERMISO', async () => {
    await abrir(ana, 3);
    const r = await unir(3, [crypto.randomUUID()], como('mesero', ana));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.codigo).toBe('SIN_PERMISO');
  });
});

describe('PO-25 · una mesa «libre» con cuenta viva no es libre', () => {
  it('unir una mesa sin responsable pero con cuenta viva se niega al mesero', async () => {
    await abrir(ana, 4);
    await abrir(ana, 5);
    await ponerMesa(5, { empleado_atiende_id: null });
    const b = await abrir(beto, 6);
    const r = await unir(6, [mesaDe(salon, 5)], como('mesero', beto));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.codigo).toBe('SIN_PERMISO');
    void b;
  });

  it('agregar a la unión una mesa sin responsable pero con cuenta viva se niega al mesero', async () => {
    await abrir(ana, 7);
    exigirOk(await unir(7, [mesaDe(salon, 8)], como('mesero', ana)), 'ana une 7+8');
    await abrir(beto, 9);
    await ponerMesa(9, { empleado_atiende_id: null });
    const union = (
      await obtenerDb()
        .selectFrom('ordenes')
        .select('union_id')
        .where('mesa_id', '=', mesaDe(salon, 7))
        .where('union_id', 'is not', null)
        .executeTakeFirstOrThrow()
    ).union_id as string;
    const r = await comando(agregarALaUnionComando, {
      entrada: { unionId: union, mesaIds: [mesaDe(salon, 9)] },
      ambito: como('mesero', ana),
      idempotencyKey: clave(),
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.codigo).toBe('SIN_PERMISO');
  });

  it('una mesa realmente libre (sin responsable y sin cuenta) sí se une', async () => {
    await abrir(ana, 10);
    exigirOk(await unir(10, [mesaDe(salon, 11)], como('mesero', ana)), 'ana une 10+11');
  });
});

describe('PO-25 · con la asignación de mesas activa', () => {
  beforeAll(async () => {
    await conTransaccion((tx) =>
      guardarConfiguracionParcial(tx, salon.negocio.organizacionId, {
        asignacion_mesas_activa: true,
      }),
    );
  });

  it('la mesa sin asignar es de quien la abrió: la mesera la mueve y el otro mesero no', async () => {
    const ordenId = await abrir(ana, 12);
    const b = await mover(ordenId, 13, como('mesero', beto));
    expect(b.ok).toBe(false);
    if (!b.ok) expect(b.error.codigo).toBe('SIN_PERMISO');
    const a = await mover(ordenId, 13, como('mesero', ana));
    expect(a.ok, JSON.stringify(a)).toBe(true);
  });

  it('manda la asignación sobre quien la abrió: la mesa asignada a Beto la mueve Beto, no Ana', async () => {
    const otra = await abrir(ana, 14);
    await ponerMesa(14, { empleado_asignado_id: beto });
    const deAna = await mover(otra, 15, como('mesero', ana));
    expect(deAna.ok).toBe(false);
    if (!deAna.ok) expect(deAna.error.codigo).toBe('SIN_PERMISO');
    const deBeto = await mover(otra, 15, como('mesero', beto));
    expect(deBeto.ok, JSON.stringify(deBeto)).toBe(true);
  });
});
