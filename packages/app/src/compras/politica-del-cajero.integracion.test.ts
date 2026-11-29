import { randomUUID } from 'node:crypto';

import type { Ambito, Giro, Paquete, Rol } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it } from 'vitest';

import { recibirNota } from '../abarrotes/recibir-nota.ts';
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
import {
  fijarAlmacenPagaDelCajon,
  fijarCajeroPagaDelCajon,
  leerPoliticaDelCajon,
} from './politica-del-cajon.ts';

/**
 * A-64 (enmienda) / L9E-1 / L9E-2 / L9E-4 · EL CAJERO Y EL CAJÓN, contra Postgres.
 *
 *   · Abarrotes: el cajero paga del cajón una nota recibida de contado (movimiento de caja y
 *     existencia correctos), como antes de la paridad.
 *   · Restaurante: el cajero no (SIN_PERMISO, nada escrito); el dueño lo enciende y entonces sí.
 *   · Al apagar la política deja de poder; el almacén NO hereda el permiso del cajero ni al revés.
 *   · La auditoría guarda el antes y el después en los dos sentidos.
 *   · Quién LEE la política: los puestos que registran compras; el cajero y los demás no.
 */

const POR_COMANDOS = 120_000;
const FONDO = 100_000;
const COSTO = '191.00';
const COSTO_CENTAVOS = 19_100n;

interface Mundo {
  readonly negocio: NegocioReal;
  readonly insumoId: string;
  readonly proveedorId: string;
  readonly conCaja: Ambito;
  readonly sesionCajaId: string;
}

async function sembrarMundo(giro: Giro, paquete: Paquete): Promise<Mundo> {
  const negocio = await sembrarNegocio({ nombre: `Negocio ${giro}`, rol: 'dueno', giro, paquete });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja'] });
  const { insumoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Pieza de prueba',
    precioCentavos: 18_900n,
    existencia: '5',
  });
  const proveedorId = randomUUID();
  await conTransaccion((tx) =>
    tx
      .insertInto('proveedores')
      .values({ id: proveedorId, organizacion_id: negocio.organizacionId, nombre: 'Proveedor' })
      .execute(),
  );
  const conCaja = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const sesionCajaId = await abrirCajaReal(conCaja, FONDO);
  return { negocio, insumoId, proveedorId, conCaja, sesionCajaId };
}

async function comoPuesto(mundo: Mundo, rol: Rol): Promise<Ambito> {
  return {
    ...mundo.conCaja,
    rol,
    empleoId: await sembrarCompanero(mundo.negocio, { nombre: rol, rol }),
  };
}

const nota = (mundo: Mundo, cambios: Record<string, unknown> = {}) => ({
  proveedorId: mundo.proveedorId,
  metodoPago: 'efectivo' as const,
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
  comando(recibirNota, { entrada: nota(mundo, cambios), ambito, idempotencyKey: clave() });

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

function fijar(
  mundo: Mundo,
  que: typeof fijarCajeroPagaDelCajon | typeof fijarAlmacenPagaDelCajon,
  paga: boolean,
) {
  return comando(que, { entrada: { paga }, ambito: mundo.conCaja, idempotencyKey: clave() });
}

async function auditoriaDe(mundo: Mundo, accion: string): Promise<unknown[]> {
  const filas = await obtenerDb()
    .selectFrom('auditoria')
    .select('payload')
    .where('organizacion_id', '=', mundo.negocio.organizacionId)
    .where('accion', '=', accion)
    .execute();
  return filas.map((f) => f.payload);
}

describe('abarrotes: el cajero paga del cajón (valor por omisión de su plantilla)', () => {
  let mundo: Mundo;
  let cajero: Ambito;

  beforeAll(async () => {
    mundo = await sembrarMundo('tienda', 'tienda');
    cajero = await comoPuesto(mundo, 'cajero');
  }, POR_COMANDOS);

  it(
    'una nota recibida de contado sale del cajón: movimiento de caja negativo y la existencia sube',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = { ...(await contar(mundo)), existencia: await existenciaDe(mundo) };
      const { compraId } = exigirOk(await recibir(mundo, cajero), 'compras.recibir_nota');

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

  it(
    'el dueño la apaga: el cajero recibe SIN_PERMISO y no se escribe nada; por transferencia sigue recibiendo',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(await fijar(mundo, fijarCajeroPagaDelCajon, false), 'cajero_paga_del_cajon');
      const antes = { ...(await contar(mundo)), existencia: await existenciaDe(mundo) };
      const negado = await recibir(mundo, cajero);
      expect(negado.ok).toBe(false);
      if (!negado.ok) expect(negado.error.codigo).toBe('SIN_PERMISO');
      expect(await contar(mundo)).toEqual({ compras: antes.compras, cajon: antes.cajon });
      expect(await existenciaDe(mundo)).toBe(antes.existencia);

      // Lo suyo no cambia: recibir con transferencia no toca el cajón.
      exigirOk(
        await recibir(mundo, cajero, { metodoPago: 'transferencia' }),
        'compras.recibir_nota',
      );
      expect(await contar(mundo)).toEqual({ compras: antes.compras + 1, cajon: antes.cajon });
    },
  );

  it(
    'apagar la del cajero no le quita nada al almacén (son dos interruptores), y los lee',
    { timeout: POR_COMANDOS },
    async () => {
      const gerente = await comoPuesto(mundo, 'gerente');
      const lectura = exigirOk(
        await comando(leerPoliticaDelCajon, {
          entrada: {},
          ambito: gerente,
          idempotencyKey: clave(),
        }),
        'compras.politica_del_cajon',
      );
      expect(lectura).toEqual({ almacenPaga: true, cajeroPaga: false });
    },
  );
});

describe('restaurante: el cajero NO paga del cajón (valor por omisión de su plantilla)', () => {
  let mundo: Mundo;
  let cajero: Ambito;

  beforeAll(async () => {
    mundo = await sembrarMundo('restaurante', 'restaurante');
    cajero = await comoPuesto(mundo, 'cajero');
  }, POR_COMANDOS);

  it(
    'una nota de contado del cajero recibe SIN_PERMISO y no se escribe nada',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = { ...(await contar(mundo)), existencia: await existenciaDe(mundo) };
      const salida = await recibir(mundo, cajero);
      expect(salida.ok).toBe(false);
      if (!salida.ok) {
        expect(salida.error.codigo).toBe('SIN_PERMISO');
        expect(salida.error.mensaje).toContain('efectivo');
      }
      expect(await contar(mundo)).toEqual({ compras: antes.compras, cajon: antes.cajon });
      expect(await existenciaDe(mundo)).toBe(antes.existencia);
    },
  );

  it(
    'L9E-1 · encender el interruptor del ALMACÉN no le da el cajón al cajero',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(await fijar(mundo, fijarAlmacenPagaDelCajon, true), 'almacen_paga_del_cajon');
      const antes = await contar(mundo);
      const salida = await recibir(mundo, cajero);
      expect(salida.ok).toBe(false);
      if (!salida.ok) expect(salida.error.codigo).toBe('SIN_PERMISO');
      expect(await contar(mundo)).toEqual(antes);
    },
  );

  it(
    'el almacén que SÍ puede paga por la política del almacén, y el cajero sigue sin poder',
    { timeout: POR_COMANDOS },
    async () => {
      const almacen = await comoPuesto(mundo, 'almacen');
      const antes = await contar(mundo);
      exigirOk(await recibir(mundo, almacen), 'compras.recibir_nota');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);
    },
  );

  it(
    'mesero y cocina no reciben notas: SIN_PERMISO aunque las dos políticas estén encendidas',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(await fijar(mundo, fijarCajeroPagaDelCajon, true), 'cajero_paga_del_cajon');
      const antes = await contar(mundo);
      for (const rol of ['mesero', 'cocina'] as const) {
        const salida = await recibir(mundo, await comoPuesto(mundo, rol));
        expect(salida.ok, rol).toBe(false);
        if (!salida.ok) expect(salida.error.codigo, rol).toBe('SIN_PERMISO');
      }
      expect(await contar(mundo)).toEqual(antes);
    },
  );

  it(
    'con la del cajero encendida por el dueño, el cajero paga del cajón',
    { timeout: POR_COMANDOS },
    async () => {
      const antes = await contar(mundo);
      exigirOk(await recibir(mundo, cajero), 'compras.recibir_nota');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);
    },
  );
});

describe('L9E-1 · el gemelo: encender sólo el del CAJERO no le da el cajón al almacén', () => {
  let mundo: Mundo;

  beforeAll(async () => {
    mundo = await sembrarMundo('restaurante', 'restaurante');
  }, POR_COMANDOS);

  it(
    'con sólo el interruptor del cajero encendido, el almacén recibe SIN_PERMISO y el cajero paga',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(await fijar(mundo, fijarCajeroPagaDelCajon, true), 'cajero_paga_del_cajon');
      const antes = await contar(mundo);
      const salida = await recibir(mundo, await comoPuesto(mundo, 'almacen'));
      expect(salida.ok).toBe(false);
      if (!salida.ok) expect(salida.error.codigo).toBe('SIN_PERMISO');
      expect(await contar(mundo)).toEqual(antes);

      exigirOk(await recibir(mundo, await comoPuesto(mundo, 'cajero')), 'compras.recibir_nota');
      expect((await contar(mundo)).cajon).toBe(antes.cajon + 1);
    },
  );
});

describe('quién cambia la política del cajero, y su auditoría (antes y después)', () => {
  let mundo: Mundo;

  beforeAll(async () => {
    mundo = await sembrarMundo('ferreteria', 'ferreteria');
  }, POR_COMANDOS);

  it(
    'sólo dueño y administrador; gerente, cajero, almacén, mesero y cocina reciben SIN_PERMISO',
    { timeout: POR_COMANDOS },
    async () => {
      for (const rol of ['gerente', 'cajero', 'almacen', 'mesero', 'cocina'] as const) {
        const salida = await comando(fijarCajeroPagaDelCajon, {
          entrada: { paga: false },
          ambito: await comoPuesto(mundo, rol),
          idempotencyKey: clave(),
        });
        expect(salida.ok, rol).toBe(false);
        if (!salida.ok) expect(salida.error.codigo, rol).toBe('SIN_PERMISO');
      }
      const administrador = await comoPuesto(mundo, 'administrador');
      exigirOk(
        await comando(fijarCajeroPagaDelCajon, {
          entrada: { paga: true },
          ambito: administrador,
          idempotencyKey: clave(),
        }),
        'configuracion.cajero_paga_del_cajon',
      );
    },
  );

  it(
    'L9E-4 · de sí a no y de no a sí: la auditoría guarda el antes correcto',
    { timeout: POR_COMANDOS },
    async () => {
      // Ferretería: por omisión SÍ. Se apaga (antes true) y se vuelve a encender (antes false).
      exigirOk(await fijar(mundo, fijarCajeroPagaDelCajon, false), 'apagar');
      exigirOk(await fijar(mundo, fijarCajeroPagaDelCajon, true), 'encender');
      const payloads = await auditoriaDe(mundo, 'configuracion.cajero_paga_del_cajon');
      expect(payloads).toContainEqual(expect.objectContaining({ antes: true, despues: false }));
      expect(payloads).toContainEqual(expect.objectContaining({ antes: false, despues: true }));
    },
  );

  it(
    'L9E-4 · quién LEE la política: los puestos que registran compras, no el cajero ni el resto',
    { timeout: POR_COMANDOS },
    async () => {
      for (const rol of ['dueno', 'administrador', 'gerente', 'almacen'] as const) {
        exigirOk(
          await comando(leerPoliticaDelCajon, {
            entrada: {},
            ambito: await comoPuesto(mundo, rol),
            idempotencyKey: clave(),
          }),
          `leer como ${rol}`,
        );
      }
      for (const rol of ['cajero', 'mesero', 'cocina'] as const) {
        const salida = await comando(leerPoliticaDelCajon, {
          entrada: {},
          ambito: await comoPuesto(mundo, rol),
          idempotencyKey: clave(),
        });
        expect(salida.ok, rol).toBe(false);
        if (!salida.ok) expect(salida.error.codigo, rol).toBe('SIN_PERMISO');
      }
    },
  );
});
