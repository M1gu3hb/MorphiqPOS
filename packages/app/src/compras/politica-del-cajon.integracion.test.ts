import { randomUUID } from 'node:crypto';

import type { Ambito, Giro, Paquete, Rol } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { recibirEntrada } from '../ferreteria/entrada.ts';
import { comando } from '../produccion.ts';
import {
  abrirCajaReal,
  ambitoDe,
  clave,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { fijarAlmacenPagaDelCajon, leerPoliticaDelCajon } from './politica-del-cajon.ts';

/**
 * A-64 / H-014 · QUÉ PUESTOS PAGAN DEL CAJÓN ES POLÍTICA POR PLANTILLA, contra Postgres.
 *
 *   · Ferretería: el almacén paga del cajón (movimiento de caja y existencia correctos); sin caja
 *     abierta se niega; mesero, cocina y cajero no registran entradas (SIN_PERMISO).
 *   · Restaurante: el almacén NO paga del cajón (SIN_PERMISO y no se escribe nada); el gerente sí.
 *   · Configurable: el dueño la cambia y el servidor la lee en cada compra; el gerente no la cambia.
 */

const POR_COMANDOS = 120_000;
const FONDO = 100_000;
const COSTO = '191.00';
const COSTO_CENTAVOS = 19_100n;

interface Mundo {
  readonly negocio: NegocioReal;
  readonly insumoId: string;
  readonly proveedorId: string;
  readonly sucursalId: string;
  readonly conCaja: Ambito;
  readonly sinCaja: Ambito;
  readonly sesionCajaId: string;
}

async function sembrarMundo(giro: Giro, paquete: Paquete): Promise<Mundo> {
  const negocio = await sembrarNegocio({ nombre: `Negocio ${giro}`, rol: 'dueno', giro, paquete });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja'] });
  const otra = await sembrarSucursal(negocio, { terminales: ['Bodega'] });
  const { insumoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Pieza de prueba',
    precioCentavos: 18_900n,
    existencia: '5',
  });
  const proveedorId = randomUUID();
  await conTransaccion((tx) =>
    tx
      .insertInto('proveedores')
      .values({
        id: proveedorId,
        organizacion_id: negocio.organizacionId,
        nombre: 'Proveedor',
        dias_credito: 30,
      })
      .execute(),
  );
  const conCaja = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const sesionCajaId = await abrirCajaReal(conCaja, FONDO);
  return {
    negocio,
    insumoId,
    proveedorId,
    sucursalId: sucursal.sucursalId,
    conCaja,
    sinCaja: ambitoDe(negocio, otra.sucursalId, otra.terminales[0] ?? null),
    sesionCajaId,
  };
}

async function comoPuesto(mundo: Mundo, ambito: Ambito, rol: Rol): Promise<Ambito> {
  return { ...ambito, rol, empleoId: await sembrarCompanero(mundo.negocio, { nombre: rol, rol }) };
}

const entrada = (mundo: Mundo, cambios: Record<string, unknown> = {}) => ({
  proveedorId: mundo.proveedorId,
  folio: null,
  aCredito: false,
  dias: null,
  camino: 'manual' as const,
  lineas: [
    {
      insumoId: mundo.insumoId,
      cantidadCapturada: '2',
      unidadCapturada: 'pieza',
      equivalencia: '1',
      costoTotal: COSTO,
    },
  ],
  ...cambios,
});

const recibir = (mundo: Mundo, ambito: Ambito, cambios: Record<string, unknown> = {}) =>
  comando(recibirEntrada, { entrada: entrada(mundo, cambios), ambito, idempotencyKey: clave() });

async function contar(mundo: Mundo): Promise<{ compras: number; cajon: number }> {
  const db = obtenerDb();
  const compras = await db
    .selectFrom('compras')
    .select('id')
    .where('organizacion_id', '=', mundo.negocio.organizacionId)
    .execute();
  const cajon = await db
    .selectFrom('movimientos_caja')
    .select('id')
    .where('organizacion_id', '=', mundo.negocio.organizacionId)
    .where('referencia_tipo', '=', 'pago_proveedor')
    .execute();
  return { compras: compras.length, cajon: cajon.length };
}

async function existenciaDe(mundo: Mundo): Promise<number> {
  const filas = await obtenerDb()
    .selectFrom('existencias')
    .select('cantidad')
    .where('insumo_id', '=', mundo.insumoId)
    .execute();
  return filas.reduce((suma, f) => suma + Number(f.cantidad), 0);
}

describe('ferretería: el almacén paga del cajón (valor por omisión de su plantilla)', () => {
  let mundo: Mundo;
  let almacen: Ambito;
  let almacenSinCaja: Ambito;

  beforeAll(async () => {
    mundo = await sembrarMundo('ferreteria', 'ferreteria');
    almacen = await comoPuesto(mundo, mundo.conCaja, 'almacen');
    almacenSinCaja = await comoPuesto(mundo, mundo.sinCaja, 'almacen');
  }, POR_COMANDOS);

  it(
    'DE CONTADO sale del cajón: movimiento de caja negativo y la existencia sube',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = { ...(await contar(mundo)), existencia: await existenciaDe(mundo) };
      const { compraId } = exigirOk(await recibir(mundo, almacen), 'compras.recibir_entrada');

      const movimientos = await obtenerDb()
        .selectFrom('movimientos_caja')
        .select(['sesion_caja_id', 'tipo', 'monto_centavos', 'referencia_id'])
        .where('referencia_tipo', '=', 'pago_proveedor')
        .where('referencia_id', '=', compraId)
        .execute();
      expect(movimientos).toEqual([
        {
          sesion_caja_id: mundo.sesionCajaId,
          tipo: 'gasto',
          monto_centavos: -COSTO_CENTAVOS,
          referencia_id: compraId,
        },
      ]);
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);
      expect(await existenciaDe(mundo)).toBe(antes.existencia + 2);
    },
  );

  it('SIN caja abierta se niega y no se escribe nada', { timeout: POR_COMANDOS }, async () => {
    const antes = await contar(mundo);
    const salida = await recibir(mundo, almacenSinCaja);
    expect(salida.ok).toBe(false);
    if (!salida.ok) {
      expect(salida.error.codigo).toBe('REGLA_DE_NEGOCIO');
      expect(salida.error.mensaje).toContain('No hay una caja abierta');
    }
    expect(await contar(mundo)).toEqual(antes);
  });

  it.each(['mesero', 'cocina', 'cajero'] as const)(
    'el %s no registra entradas: SIN_PERMISO',
    { timeout: POR_COMANDOS },
    async (rol) => {
      const antes = await contar(mundo);
      const salida = await recibir(mundo, await comoPuesto(mundo, mundo.conCaja, rol));
      expect(salida.ok).toBe(false);
      if (!salida.ok) expect(salida.error.codigo).toBe('SIN_PERMISO');
      expect(await contar(mundo)).toEqual(antes);
    },
  );

  it(
    'el dueño la apaga: el almacén recibe SIN_PERMISO y el gerente sigue pagando',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(
        await comando(fijarAlmacenPagaDelCajon, {
          entrada: { paga: false },
          ambito: mundo.conCaja,
          idempotencyKey: clave(),
        }),
        'configuracion.almacen_paga_del_cajon',
      );
      const antes = await contar(mundo);
      const negado = await recibir(mundo, almacen);
      expect(negado.ok).toBe(false);
      if (!negado.ok) expect(negado.error.codigo).toBe('SIN_PERMISO');
      expect(await contar(mundo)).toEqual(antes);

      const gerente = await comoPuesto(mundo, mundo.conCaja, 'gerente');
      exigirOk(await recibir(mundo, gerente), 'compras.recibir_entrada');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);

      const lectura = exigirOk(
        await comando(leerPoliticaDelCajon, {
          entrada: {},
          ambito: almacen,
          idempotencyKey: clave(),
        }),
        'compras.politica_del_cajon',
      );
      expect(lectura).toEqual({ almacenPaga: false, cajeroPaga: true });
    },
  );

  it(
    'a crédito el almacén sigue registrando aunque no pague del cajón',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = await contar(mundo);
      exigirOk(
        await recibir(mundo, almacen, { aCredito: true, folio: 'FV-9', dias: 30 }),
        'compras.recibir_entrada',
      );
      expect(await contar(mundo)).toEqual({ compras: antes.compras + 1, cajon: antes.cajon });
    },
  );
});

describe('restaurante: el almacén NO paga del cajón (valor por omisión de su plantilla)', () => {
  let mundo: Mundo;
  let almacen: Ambito;

  beforeAll(async () => {
    mundo = await sembrarMundo('restaurante', 'restaurante');
    almacen = await comoPuesto(mundo, mundo.conCaja, 'almacen');
  }, POR_COMANDOS);

  it(
    'el almacén de contado recibe SIN_PERMISO y no se escribe nada; el gerente sí paga',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = await contar(mundo);
      const salida = await recibir(mundo, almacen);
      expect(salida.ok).toBe(false);
      if (!salida.ok) {
        expect(salida.error.codigo).toBe('SIN_PERMISO');
        expect(salida.error.mensaje).toContain('efectivo');
      }
      expect(await contar(mundo)).toEqual(antes);

      const gerente = await comoPuesto(mundo, mundo.conCaja, 'gerente');
      exigirOk(await recibir(mundo, gerente), 'compras.recibir_entrada');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);
    },
  );

  it(
    'un gerente no cambia la política: es del dueño o el administrador',
    { timeout: POR_COMANDOS },
    async () => {
      const gerente = await comoPuesto(mundo, mundo.conCaja, 'gerente');
      const salida = await comando(fijarAlmacenPagaDelCajon, {
        entrada: { paga: true },
        ambito: gerente,
        idempotencyKey: clave(),
      });
      expect(salida.ok).toBe(false);
      if (!salida.ok) expect(salida.error.codigo).toBe('SIN_PERMISO');
    },
  );

  it(
    'el dueño la enciende: ahora el almacén paga del cajón, y queda en la auditoría',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(
        await comando(fijarAlmacenPagaDelCajon, {
          entrada: { paga: true },
          ambito: mundo.conCaja,
          idempotencyKey: clave(),
        }),
        'configuracion.almacen_paga_del_cajon',
      );
      const antes = await contar(mundo);
      exigirOk(await recibir(mundo, almacen), 'compras.recibir_entrada');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);

      const auditoria = await obtenerDb()
        .selectFrom('auditoria')
        .select('payload')
        .where('organizacion_id', '=', mundo.negocio.organizacionId)
        .where('accion', '=', 'configuracion.almacen_paga_del_cajon')
        .execute();
      // Dos filas: el rechazo del gerente (denegado) y el cambio del dueño, con su antes y su después.
      expect(auditoria.map((f) => f.payload)).toContainEqual(
        expect.objectContaining({ antes: false, despues: true }),
      );
    },
  );
});
