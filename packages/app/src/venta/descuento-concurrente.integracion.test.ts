import type { Ambito } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  cobrarEnEfectivo,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';

import { agregarLinea, cambiarCantidad, crearOrden, quitarLinea, vaciarOrden } from './carrito.ts';
import { aplicarDescuento } from './descuento-de-mostrador.ts';

/**
 * PAR-2.H017.7 · A-01 · LA CARRERA. Dos comandos que cambian las líneas de una orden con descuento,
 * o uno que las cambia y otro que la cobra, se ejecutan DE VERDAD a la vez (dos conexiones). Cada
 * comando toma primero el candado de la fila de la orden: la lectura del descuento vigente, el
 * cambio y la revaluación son atómicos. Sin candado, los dos leían el mismo «antes» y se pisaban:
 * un 90 % con la firma de un 30 % que la caja cobraba.
 */
const SECRETO = 'secreto_de_integracion_de_la_carrera_h017_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 240_000;
const REPETICIONES = 8;
const TOPE_DEL_GERENTE_BP = 3_000n;

interface Tienda {
  readonly negocio: NegocioReal;
  readonly ambito: Ambito;
  readonly a: string;
  readonly b: string;
  readonly gerenteId: string;
}

async function sembrar(nombre: string): Promise<Tienda> {
  const negocio = await sembrarNegocio({
    nombre,
    rol: 'cajero',
    giro: 'tienda',
    paquete: 'tienda',
  });
  const gerenteId = await sembrarCompanero(negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const s = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const ambito = ambitoDe(negocio, s.sucursalId, s.terminales[0] ?? null);
  const a = await sembrarProducto(negocio, s.almacenId, {
    nombre: 'A',
    precioCentavos: 10_000n,
    existencia: '100000',
  });
  const b = await sembrarProducto(negocio, s.almacenId, {
    nombre: 'B',
    precioCentavos: 2_000n,
    existencia: '100000',
  });
  await abrirCajaReal(ambito, 50_000);
  return { negocio, ambito, a: a.productoId, b: b.productoId, gerenteId };
}

function firmaDelGerente(t: Tienda, monto: number): string {
  return firmarAutorizacion(
    {
      org: t.negocio.organizacionId,
      supervisor: t.gerenteId,
      rol: 'gerente',
      solicita: t.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      monto: String(monto),
    },
    SECRETO,
  );
}

/** Un carrito con 5 de A ($500) y 5 de B ($100) y $180 de descuento firmado por la gerente (30 %). */
async function carritoConDescuento(t: Tienda): Promise<string> {
  const previo = exigirOk(
    await comando(crearOrden, { entrada: {}, ambito: t.ambito, idempotencyKey: clave() }),
    'crear',
  );
  exigirOk(
    await comando(vaciarOrden, {
      entrada: { ordenId: previo.ordenId },
      ambito: t.ambito,
      idempotencyKey: clave(),
    }),
    'vaciar',
  );
  const { ordenId } = await armarVenta(t.ambito, [
    { productoId: t.a, cantidad: '5' },
    { productoId: t.b, cantidad: '5' },
  ]);
  exigirOk(
    await comando(aplicarDescuento, {
      entrada: {
        ordenId,
        descuentoCentavos: 18_000,
        motivo: 'Cliente frecuente',
        autorizacion: firmaDelGerente(t, 18_000),
      },
      ambito: t.ambito,
      idempotencyKey: clave(),
    }),
    'descuento de la gerente',
  );
  return ordenId;
}

const cambiar = (t: Tienda, ordenId: string, lineaId: string, cantidad: string) =>
  comando(cambiarCantidad, {
    entrada: { ordenId, lineaId, cantidad },
    ambito: t.ambito,
    idempotencyKey: clave(),
  });
const quitar = (t: Tienda, ordenId: string, lineaId: string) =>
  comando(quitarLinea, {
    entrada: { ordenId, lineaId },
    ambito: t.ambito,
    idempotencyKey: clave(),
  });
const agregar = (t: Tienda, ordenId: string, productoId: string, cantidad: string) =>
  comando(agregarLinea, {
    entrada: { ordenId, productoId, cantidad },
    ambito: t.ambito,
    idempotencyKey: clave(),
  });

async function estado(ordenId: string) {
  const db = obtenerDb();
  const lineas = await db
    .selectFrom('orden_lineas')
    .select(['id', 'producto_id', 'subtotal_centavos', 'descuento_centavos', 'total_centavos'])
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .orderBy('orden_visual')
    .execute();
  const orden = await db
    .selectFrom('ordenes')
    .select(['estado', 'descuento_centavos', 'total_centavos'])
    .where('id', '=', ordenId)
    .executeTakeFirstOrThrow();
  const suma = (campo: 'subtotal_centavos' | 'descuento_centavos' | 'total_centavos') =>
    lineas.reduce((s, l) => s + l[campo], 0n);
  return {
    lineas,
    orden,
    base: suma('subtotal_centavos'),
    descuento: suma('descuento_centavos'),
    total: suma('total_centavos'),
  };
}

/** Lo que la firma de la gerente alcanza a respaldar: nada, o hasta su 30 %. */
function cabeEnElTope(descuento: bigint, base: bigint): boolean {
  return descuento === 0n || (descuento * 10_000n) / base <= TOPE_DEL_GERENTE_BP;
}

function problemas(e: Awaited<ReturnType<typeof estado>>, ronda: number): string[] {
  const malos: string[] = [];
  if (!cabeEnElTope(e.descuento, e.base)) {
    malos.push(`r${ronda} descuento ${e.descuento} sobre base ${e.base} pasa del 30 %`);
  }
  // Sin descuento vivo la orden puede traer el total viejo (A-05, fuera de este encargo): se compara sólo con él.
  if (
    e.descuento > 0n &&
    (e.orden.descuento_centavos !== e.descuento || e.orden.total_centavos !== e.total)
  ) {
    malos.push(
      `r${ronda} la orden (${e.orden.descuento_centavos}/${e.orden.total_centavos}) no cuadra con sus líneas`,
    );
  }
  if (e.total !== e.base - e.descuento) malos.push(`r${ronda} líneas incoherentes`);
  return malos;
}

let t: Tienda;
beforeAll(async () => {
  t = await sembrar('Carrera de descuento · tienda');
}, T);

describe('H-018 · los comandos que cambian las líneas se serializan sobre la orden', () => {
  it(
    'dos cambios de cantidad a la vez: el descuento de la gerente nunca pasa de su 30 %',
    { timeout: T },
    async () => {
      const malos: string[] = [];
      for (let r = 0; r < REPETICIONES; r += 1) {
        const o = await carritoConDescuento(t);
        const [la, lb] = (await estado(o)).lineas;
        await Promise.all([cambiar(t, o, la?.id ?? '', '4'), cambiar(t, o, lb?.id ?? '', '10')]);
        malos.push(...problemas(await estado(o), r));
      }
      expect(malos).toEqual([]);
    },
  );

  it(
    'quitar una línea y agregar otra a la vez: el descuento nunca pasa de su 30 %',
    { timeout: T },
    async () => {
      const malos: string[] = [];
      for (let r = 0; r < REPETICIONES; r += 1) {
        const o = await carritoConDescuento(t);
        const [la] = (await estado(o)).lineas;
        await Promise.all([quitar(t, o, la?.id ?? ''), agregar(t, o, t.b, '5')]);
        malos.push(...problemas(await estado(o), r));
      }
      expect(malos).toEqual([]);
    },
  );

  it(
    'la carrera de A-01: lo que queda sobre la firma NO se puede cobrar',
    { timeout: T },
    async () => {
      for (let r = 0; r < REPETICIONES; r += 1) {
        const o = await carritoConDescuento(t);
        const [la] = (await estado(o)).lineas;
        await Promise.all([quitar(t, o, la?.id ?? ''), agregar(t, o, t.b, '5')]);
        const e = await estado(o);
        if (cabeEnElTope(e.descuento, e.base)) continue;
        const cobro = await cobrarEnEfectivo(t.ambito, o, Number(e.base - e.descuento));
        expect(cobro.ok, `r${r}: cobró ${e.base - e.descuento} con descuento ${e.descuento}`).toBe(
          false,
        );
      }
    },
  );

  it(
    'cambiar la cuenta y cobrarla a la vez: lo cobrado es lo que quedó en las líneas',
    { timeout: T },
    async () => {
      const malos: string[] = [];
      for (let r = 0; r < REPETICIONES; r += 1) {
        const o = await carritoConDescuento(t);
        const [la] = (await estado(o)).lineas;
        const cobrado = 42_000; // $600 - $180: lo que la pantalla tenía
        await Promise.all([
          cambiar(t, o, la?.id ?? '', '4'),
          cobrarEnEfectivo(t.ambito, o, cobrado),
        ]);
        const e = await estado(o);
        if (e.orden.estado === 'borrador') continue;
        if (!cabeEnElTope(e.descuento, e.base))
          malos.push(`r${r} cobrada con descuento ${e.descuento}/${e.base}`);
        if (e.orden.total_centavos !== e.total) {
          malos.push(`r${r} cobrada por ${e.orden.total_centavos} y sus líneas suman ${e.total}`);
        }
      }
      expect(malos).toEqual([]);
    },
  );
});
