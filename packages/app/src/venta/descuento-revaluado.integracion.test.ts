import type { Ambito, Resultado } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { sql } from 'kysely';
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
import { agregarBebida } from '../cafeteria/bebida.ts';
import { agregarLinea, cambiarCantidad, crearOrden, quitarLinea, vaciarOrden } from './carrito.ts';
import { cotizar } from './cotizar.ts';
import { aplicarDescuento } from './descuento-de-mostrador.ts';
import { fijarDescuentoSiemprePidePin } from './politica-de-descuento.ts';

/**
 * H-018 · SI LA CUENTA CAMBIA, EL DESCUENTO SE VUELVE A VALORAR (mostrador, contra Postgres).
 *
 * $50 autorizados sobre una venta de $500 caben en el 10 % de la cajera; los mismos $50 sobre una
 * venta que se achicó a $100 son el 50 %. Sin esta regla se cobraban sin PIN. Aquí se ataca cada
 * comando que cambia las líneas (cambiar cantidad, quitar, agregar) en una tienda («sobre el
 * tope») y en una tienda con «siempre» (PIN de supervisor para todo).
 */

const SECRETO = 'secreto_de_integracion_de_h018_revaluar_el_descuento_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 120_000;
/** $100.00 el producto A, $20.00 el B. */
const PRECIO_A = 10_000n;
const PRECIO_B = 2_000n;

interface Tienda {
  readonly negocio: NegocioReal;
  readonly ambito: Ambito;
  readonly productoA: string;
  readonly productoB: string;
  readonly gerenteId: string;
  readonly duenoId: string;
}

async function sembrarTienda(
  nombre: string,
  giro: 'tienda' | 'cafeteria' = 'tienda',
): Promise<Tienda> {
  const negocio = await sembrarNegocio({ nombre, rol: 'cajero', giro, paquete: giro });
  const gerenteId = await sembrarCompanero(negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const duenoId = await sembrarCompanero(negocio, { nombre: 'El Dueño', rol: 'dueno' });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const ambito = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const a = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Producto A',
    precioCentavos: PRECIO_A,
    existencia: '1000',
  });
  const b = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Producto B',
    precioCentavos: PRECIO_B,
    existencia: '1000',
  });
  await abrirCajaReal(ambito, 50_000);
  return { negocio, ambito, productoA: a.productoId, productoB: b.productoId, gerenteId, duenoId };
}

function firma(t: Tienda, supervisor: { id: string; rol: string }, monto: number): string {
  return firmarAutorizacion(
    {
      org: t.negocio.organizacionId,
      supervisor: supervisor.id,
      rol: supervisor.rol,
      solicita: t.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      monto: String(monto),
    },
    SECRETO,
  );
}

function codigo<T2>(r: Resultado<T2>): string | null {
  if (r.ok) return null;
  const regla = (r.error.datos as { readonly regla?: unknown } | undefined)?.regla;
  return typeof regla === 'string' ? regla : r.error.codigo;
}

/** Un borrador limpio (cada terminal tiene UNO y se reutiliza) con las líneas pedidas. */
async function carrito(
  t: Tienda,
  lineas: readonly { readonly producto: 'A' | 'B'; readonly cantidad: string }[],
): Promise<string> {
  const previo = exigirOk(
    await comando(crearOrden, { entrada: {}, ambito: t.ambito, idempotencyKey: clave() }),
    'venta.crear_orden',
  );
  exigirOk(
    await comando(vaciarOrden, {
      entrada: { ordenId: previo.ordenId },
      ambito: t.ambito,
      idempotencyKey: clave(),
    }),
    'venta.vaciar_orden',
  );
  const { ordenId } = await armarVenta(
    t.ambito,
    lineas.map((l) => ({
      productoId: l.producto === 'A' ? t.productoA : t.productoB,
      cantidad: l.cantidad,
    })),
  );
  return ordenId;
}

function aplicar(
  t: Tienda,
  ordenId: string,
  descuentoCentavos: number,
  autorizacion?: string,
  ambito: Ambito = t.ambito,
) {
  return comando(aplicarDescuento, {
    entrada: {
      ordenId,
      descuentoCentavos,
      motivo: 'Cliente frecuente',
      ...(autorizacion === undefined ? {} : { autorizacion }),
    },
    ambito,
    idempotencyKey: clave(),
  });
}

async function lineasDe(ordenId: string) {
  return obtenerDb()
    .selectFrom('orden_lineas')
    .select(['id', 'producto_id', 'subtotal_centavos', 'descuento_centavos', 'total_centavos'])
    .where('orden_id', '=', ordenId)
    .orderBy('orden_visual')
    .execute();
}

async function descuentoDe(ordenId: string): Promise<bigint> {
  return (await lineasDe(ordenId)).reduce((suma, l) => suma + l.descuento_centavos, 0n);
}

async function totalDe(ordenId: string, t: Tienda): Promise<bigint> {
  const { totales } = await conTransaccion((tx) => cotizar(tx, t.negocio.organizacionId, ordenId));
  return totales.totalCentavos;
}

const cambiar = (
  t: Tienda,
  ordenId: string,
  lineaId: string,
  cantidad: string,
  ambito = t.ambito,
) =>
  comando(cambiarCantidad, {
    entrada: { ordenId, lineaId, cantidad },
    ambito,
    idempotencyKey: clave(),
  });

let tienda: Tienda;
let tiendaSiempre: Tienda;
let cafeteria: Tienda;

beforeAll(async () => {
  tienda = await sembrarTienda('Tienda de H-018');
  tiendaSiempre = await sembrarTienda('Tienda de H-018 con siempre');
  cafeteria = await sembrarTienda('Cafetería de H-018', 'cafeteria');
  exigirOk(
    await comando(fijarDescuentoSiemprePidePin, {
      entrada: { siempre: true },
      ambito: {
        ...tiendaSiempre.ambito,
        rol: 'dueno',
        empleoId: tiendaSiempre.duenoId,
      },
      idempotencyKey: clave(),
    }),
    'configuracion.descuento_siempre_pide_pin',
  );
}, T);

describe('H-018 · cambiar la cantidad después de descontar (el ataque del escéptico)', () => {
  it(
    'la cajera descuenta $50 libre sobre $500, baja la cantidad a 1 y el descuento SE QUITA: no se cobra al 50 %',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 5_000), 'libre');
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tienda, o, linea?.id ?? '', '1'), 'cambiar');

      expect(await descuentoDe(o)).toBe(0n);
      expect(await totalDe(o, tienda)).toBe(10_000n);
      expect(salida).toMatchObject({
        descuentoQuitado: { centavos: '5000', porque: 'ya_no_cabe_en_el_tope' },
      });
      // El total de la orden que lee la caja también se recalculó.
      const orden = await obtenerDb()
        .selectFrom('ordenes')
        .select(['descuento_centavos', 'total_centavos'])
        .where('id', '=', o)
        .executeTakeFirstOrThrow();
      expect(orden.descuento_centavos).toBe(0n);
      expect(orden.total_centavos).toBe(10_000n);
      // Y se cobra el total sin descuento, no el del 50 %.
      exigirOk(await cobrarEnEfectivo(tienda.ambito, o, 10_000), 'cobrar');
    },
  );

  it(
    'si la venta se achica pero el descuento sigue cabiendo en su tope, se conserva y se reparte exacto',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 2_000), 'libre'); // 4 % de $500
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tienda, o, linea?.id ?? '', '4'), 'cambiar'); // $400: 5 %

      expect(await descuentoDe(o)).toBe(2_000n);
      expect(await totalDe(o, tienda)).toBe(38_000n);
      expect(salida).not.toHaveProperty('descuentoQuitado');
      const [despues] = await lineasDe(o);
      expect(despues?.total_centavos ?? 0n).toBe(38_000n);
    },
  );

  it(
    'quitar una línea que deja la venta chica quita el descuento; quitar una que no lo mueve lo deja',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [
        { producto: 'A', cantidad: '5' },
        { producto: 'B', cantidad: '5' },
      ]); // $500 + $100 = $600; $50 es el 8.3 %
      exigirOk(await aplicar(tienda, o, 5_000), 'libre');
      const [grande, chica] = await lineasDe(o);

      // Se va la chica: $500 y $50 = 10 % justo, cabe.
      exigirOk(
        await comando(quitarLinea, {
          entrada: { ordenId: o, lineaId: chica?.id ?? '' },
          ambito: tienda.ambito,
          idempotencyKey: clave(),
        }),
        'quitar chica',
      );
      expect(await descuentoDe(o)).toBe(5_000n);
      expect(await totalDe(o, tienda)).toBe(45_000n);

      // Se va la grande: no queda nada que descontar... se agrega una chica antes y se quita la grande.
      exigirOk(
        await comando(agregarLinea, {
          entrada: { ordenId: o, productoId: tienda.productoB, cantidad: '5' },
          ambito: tienda.ambito,
          idempotencyKey: clave(),
        }),
        'agregar chica',
      );
      const salida = exigirOk(
        await comando(quitarLinea, {
          entrada: { ordenId: o, lineaId: grande?.id ?? '' },
          ambito: tienda.ambito,
          idempotencyKey: clave(),
        }),
        'quitar grande',
      );
      expect(await descuentoDe(o)).toBe(0n);
      expect(await totalDe(o, tienda)).toBe(10_000n);
      expect(salida).toMatchObject({ descuentoQuitado: { centavos: '5000' } });
    },
  );

  it(
    'agregar una línea (la venta crece) conserva el descuento y lo reparte también sobre la nueva',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 3_000), 'libre');

      const salida = exigirOk(
        await comando(agregarLinea, {
          entrada: { ordenId: o, productoId: tienda.productoB, cantidad: '5' },
          ambito: tienda.ambito,
          idempotencyKey: clave(),
        }),
        'agregar',
      );

      expect(salida).not.toHaveProperty('descuentoQuitado');
      expect(await descuentoDe(o)).toBe(3_000n);
      const [grande, nueva] = await lineasDe(o);
      // $3,000 sobre $600 (60,000): la grande carga 50,000/60,000 y la nueva 10,000/60,000.
      expect(grande?.descuento_centavos ?? 0n).toBe(2_500n);
      expect(nueva?.descuento_centavos ?? 0n).toBe(500n);
      expect(await totalDe(o, tienda)).toBe(57_000n);
    },
  );

  it(
    'el puesto de quien edita no lava el descuento: el dueño achica la cuenta de la cajera y el descuento libre de ELLA se quita',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 5_000), 'libre de la cajera');
      const [linea] = await lineasDe(o);
      const comoDueno: Ambito = { ...tienda.ambito, rol: 'dueno', empleoId: tienda.duenoId };

      const salida = exigirOk(await cambiar(tienda, o, linea?.id ?? '', '1', comoDueno), 'cambiar');

      expect(await descuentoDe(o)).toBe(0n);
      expect(salida).toMatchObject({ descuentoQuitado: { porque: 'ya_no_cabe_en_el_tope' } });
    },
  );

  it(
    'un descuento quitado NO se ajusta solo: volver a pedirlo sobre el tope de la cajera pide PIN',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 5_000), 'libre');
      const [linea] = await lineasDe(o);
      exigirOk(await cambiar(tienda, o, linea?.id ?? '', '1'), 'cambiar');

      expect(codigo(await aplicar(tienda, o, 5_000))).toBe('PUESTO_NO_OTORGABLE');
      expect(await descuentoDe(o)).toBe(0n);
    },
  );
});

describe('H-018 · con «siempre» el tope que cuenta es el de quien lo AUTORIZÓ', () => {
  it(
    'el gerente autoriza $150 sobre $500 (30 %); a $400 son el 37 % y se quita',
    { timeout: T },
    async () => {
      const o = await carrito(tiendaSiempre, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(
        await aplicar(
          tiendaSiempre,
          o,
          15_000,
          firma(tiendaSiempre, { id: tiendaSiempre.gerenteId, rol: 'gerente' }, 15_000),
        ),
        'con firma del gerente',
      );
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tiendaSiempre, o, linea?.id ?? '', '4'), 'cambiar');

      expect(await descuentoDe(o)).toBe(0n);
      expect(salida).toMatchObject({
        descuentoQuitado: { centavos: '15000', porque: 'ya_no_cabe_en_el_tope' },
      });
    },
  );

  it(
    'el dueño autoriza $180 sobre $500: a $400 (45 %) sigue cabiendo en SU tope y se conserva',
    { timeout: T },
    async () => {
      const o = await carrito(tiendaSiempre, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(
        await aplicar(
          tiendaSiempre,
          o,
          18_000,
          firma(tiendaSiempre, { id: tiendaSiempre.duenoId, rol: 'dueno' }, 18_000),
        ),
        'con firma del dueño',
      );
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tiendaSiempre, o, linea?.id ?? '', '4'), 'cambiar');

      expect(salida).not.toHaveProperty('descuentoQuitado');
      expect(await descuentoDe(o)).toBe(18_000n);
      expect(await totalDe(o, tiendaSiempre)).toBe(22_000n);
    },
  );

  it(
    'aunque el tope del dueño lo cubra, un descuento que se llevaría la venta entera se quita',
    { timeout: T },
    async () => {
      const o = await carrito(tiendaSiempre, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(
        await aplicar(
          tiendaSiempre,
          o,
          30_000,
          firma(tiendaSiempre, { id: tiendaSiempre.duenoId, rol: 'dueno' }, 30_000),
        ),
        'con firma del dueño',
      );
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tiendaSiempre, o, linea?.id ?? '', '3'), 'cambiar');

      expect(await descuentoDe(o)).toBe(0n);
      expect(salida).toMatchObject({ descuentoQuitado: { porque: 'lleva_la_venta_entera' } });
    },
  );
});

describe('H-018 · cafetería: agregar una bebida a una cuenta con descuento', () => {
  it(
    'la cuenta crece: el descuento se conserva y también se reparte sobre la bebida nueva',
    { timeout: T },
    async () => {
      const o = await carrito(cafeteria, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(cafeteria, o, 3_000), 'libre');

      const salida = exigirOk(
        await comando(agregarBebida, {
          entrada: { productoId: cafeteria.productoB, cantidad: '5' },
          ambito: cafeteria.ambito,
          idempotencyKey: clave(),
        }),
        'cafeteria.agregar_bebida',
      );

      expect(salida).not.toHaveProperty('descuentoQuitado');
      expect(await descuentoDe(o)).toBe(3_000n);
      const [grande, nueva] = await lineasDe(o);
      expect(grande?.descuento_centavos).toBe(2_500n);
      expect(nueva?.descuento_centavos).toBe(500n);
    },
  );
});

describe('H-018 · quién respalda el descuento', () => {
  it(
    'si se aplica otra vez, manda el ÚLTIMO autorizador: el gerente $150 y luego el dueño $180; a $400 sigue cabiendo en el del dueño',
    { timeout: T },
    async () => {
      const o = await carrito(tiendaSiempre, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(
        await aplicar(
          tiendaSiempre,
          o,
          15_000,
          firma(tiendaSiempre, { id: tiendaSiempre.gerenteId, rol: 'gerente' }, 15_000),
        ),
        'con firma del gerente',
      );
      exigirOk(
        await aplicar(
          tiendaSiempre,
          o,
          18_000,
          firma(tiendaSiempre, { id: tiendaSiempre.duenoId, rol: 'dueno' }, 18_000),
        ),
        'con firma del dueño',
      );
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tiendaSiempre, o, linea?.id ?? '', '4'), 'cambiar');

      expect(salida).not.toHaveProperty('descuentoQuitado');
      expect(await descuentoDe(o)).toBe(18_000n);
    },
  );

  it(
    'un descuento sin puesto que lo respalde (anterior a esta regla) no se conserva: se quita y se dice por qué',
    { timeout: T },
    async () => {
      const o = await carrito(tienda, [{ producto: 'A', cantidad: '5' }]);
      exigirOk(await aplicar(tienda, o, 2_000), 'libre');
      // Como si el descuento hubiera nacido antes de que la auditoría guardara el puesto.
      await sql`update auditoria set payload = payload - 'pidioRol' where entidad_id = ${o} and accion = 'venta.aplicar_descuento'`.execute(
        obtenerDb(),
      );
      const [linea] = await lineasDe(o);

      const salida = exigirOk(await cambiar(tienda, o, linea?.id ?? '', '4'), 'cambiar');

      expect(await descuentoDe(o)).toBe(0n);
      expect(salida).toMatchObject({
        descuentoQuitado: { centavos: '2000', porque: 'sin_quien_lo_respalde' },
      });
    },
  );
});
