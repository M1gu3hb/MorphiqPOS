import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb, type Transaccion } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { ContextoComando } from '../definicion.ts';
import { firmarAutorizacion } from '../identidad/supervisor.ts';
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
import { comando } from '../produccion.ts';
import {
  descuentoVigenteDe,
  puestosQueRespaldan,
  revaluarElDescuento,
} from '../venta/revaluar-descuento.ts';

import { convertirCotizacionEnNota } from './cotizacion-a-nota.ts';
import { crearCotizacion, registrarEnvio } from './cotizacion.ts';
import { crearNotaMostrador } from './nota-de-mostrador.ts';

/**
 * PAR-2.H017.10 · N2, N3, N4 y N6 del escéptico: el respaldo de un descuento que NACIÓ en una nota o en
 * una cotización se ejerce de verdad (se aplica el descuento por ese camino y se fuerza la revaluación
 * sobre esa orden), y la partida de la cotización lleva precio unitario × cantidad = subtotal. Más H6:
 * un monto que no cabe en un entero seguro falla con un error de dominio claro.
 */
const SECRETO = 'secreto_de_integracion_del_respaldo_de_la_nota_h017_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 180_000;
/** $175.00 la pieza: el 10 % de la cajera son $17.50. */
const PRECIO = 17_500n;

interface Ferreteria {
  readonly negocio: NegocioReal;
  readonly ambito: Ambito;
  readonly productoId: string;
  readonly duenoId: string;
}

let f: Ferreteria;

beforeAll(async () => {
  const negocio = await sembrarNegocio({
    nombre: 'Ferretería del respaldo',
    rol: 'cajero',
    giro: 'ferreteria',
    paquete: 'ferreteria',
  });
  const duenoId = await sembrarCompanero(negocio, { nombre: 'El Dueño', rol: 'dueno' });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const ambito = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const { productoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Cemento gris',
    precioCentavos: PRECIO,
    existencia: '100000',
  });
  await abrirCajaReal(ambito, 50_000);
  f = { negocio, ambito, productoId, duenoId };
}, T);

function firmaDelDueno(monto: number): string {
  return firmarAutorizacion(
    {
      org: f.negocio.organizacionId,
      supervisor: f.duenoId,
      rol: 'dueno',
      solicita: f.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: clave(),
      para: 'descuento',
      monto: String(monto),
    },
    SECRETO,
  );
}

async function cotizacionMandada(
  descuentoCentavos: number,
  precioCotizado = Number(PRECIO),
  cantidad = '1.0000',
): Promise<string> {
  const c = exigirOk(
    await comando(crearCotizacion, {
      entrada: {
        vigenciaDias: 15,
        nombreLibre: 'Ing. Loera',
        descuentoCentavos,
        lineas: [
          {
            productoId: f.productoId,
            descripcion: 'Cemento gris',
            cantidad,
            unidad: 'pieza',
            precioUnitarioCentavos: precioCotizado,
          },
        ],
      },
      ambito: f.ambito,
      idempotencyKey: clave(),
    }),
    'cotizacion.crear',
  );
  exigirOk(
    await comando(registrarEnvio, {
      entrada: { cotizacionId: c.cotizacionId, medio: 'mostrador' },
      ambito: f.ambito,
      idempotencyKey: clave(),
    }),
    'cotizacion.registrar_envio',
  );
  return c.cotizacionId;
}

const convertir = (cotizacionId: string, autorizacion?: string) =>
  comando(convertirCotizacionEnNota, {
    entrada: { cotizacionId, ...(autorizacion === undefined ? {} : { autorizacion }) },
    ambito: f.ambito,
    idempotencyKey: clave(),
  });

/** Vuelve a valorar el descuento de la orden, como lo haría cualquier comando que le cambie las líneas. */
async function revaluar(ordenId: string) {
  return conTransaccion(async (tx) => {
    const ctx: ContextoComando<Transaccion> = {
      ambito: f.ambito,
      correlationId: 'prueba-del-respaldo-de-la-nota',
      ahora: new Date(),
      tx,
      paso: (_nombre, fn) => fn(),
      auditar: () => undefined,
    };
    const antes = await descuentoVigenteDe(tx, f.negocio.organizacionId, ordenId);
    const r = await revaluarElDescuento(ctx, ordenId, antes);
    return { antes, ...r };
  });
}

const respaldoDe = (ordenId: string) =>
  conTransaccion((tx) => puestosQueRespaldan(tx, f.negocio.organizacionId, [ordenId]));

describe('N2 y N4 · el descuento que nace en una cotización convertida tiene respaldo', () => {
  it(
    'libre (pidió la cajera): la revaluación lo conserva y el respaldo es el puesto de quien convirtió',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(1_000); // $10 de $175: el 5,7 %, bajo el tope de la cajera
      const n = exigirOk(await convertir(c), 'convertir');

      expect(await respaldoDe(n.ordenId)).toEqual([['cajero']]);
      const r = await revaluar(n.ordenId);
      expect(r.antes).toBe(1_000n);
      expect(r.descuentoQuitado).toBeNull();
      expect(r.respaldo).toEqual(['cajero']);
    },
  );

  it(
    'firmado por el dueño: el respaldo es el dueño y el 80 % se conserva',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(14_000);
      const n = exigirOk(await convertir(c, firmaDelDueno(14_000)), 'convertir con firma');

      expect(await respaldoDe(n.ordenId)).toEqual([['dueno']]);
      const r = await revaluar(n.ordenId);
      expect(r.descuentoQuitado).toBeNull();
      expect(r.respaldo).toEqual(['dueno']);
    },
  );
});

describe('N3 · el descuento que nace en una nota de mostrador tiene respaldo', () => {
  it('la nota con el descuento de la cajera: se conserva al revaluar', { timeout: T }, async () => {
    const nota = exigirOk(
      await comando(crearNotaMostrador, {
        entrada: {
          partidas: [{ productoId: f.productoId, cantidad: 1 }],
          descuento: { centavos: 1_000, motivo: 'Cliente frecuente' },
        },
        ambito: f.ambito,
        idempotencyKey: clave(),
      }),
      'ferreteria.crear_nota_mostrador',
    );

    expect(await respaldoDe(nota.ordenId)).toEqual([['cajero']]);
    const r = await revaluar(nota.ordenId);
    expect(r.antes).toBe(1_000n);
    expect(r.descuentoQuitado).toBeNull();
    expect(r.respaldo).toEqual(['cajero']);
  });
});

describe('N6 · la partida de la cotización cuadra: precio unitario × cantidad = subtotal', () => {
  it(
    'cotizada muy abajo del catálogo: la partida entra al precio de catálogo y su importe es el de catálogo',
    { timeout: T },
    async () => {
      // 3 piezas cotizadas a $35 (catálogo $175): lo cotizado vale $105 y el catálogo $525.
      const c = await cotizacionMandada(0, 3_500, '3.0000');
      const n = exigirOk(await convertir(c, firmaDelDueno(42_000)), 'convertir');

      const lineas = await obtenerDb()
        .selectFrom('orden_lineas')
        .select(['cantidad', 'precio_unitario_centavos', 'subtotal_centavos'])
        .where('orden_id', '=', n.ordenId)
        .execute();
      expect(lineas).toHaveLength(1);
      const linea = lineas[0];
      expect(linea?.precio_unitario_centavos).toBe(PRECIO);
      expect(linea?.subtotal_centavos).toBe(PRECIO * 3n);
      expect((linea?.precio_unitario_centavos ?? 0n) * 3n).toBe(linea?.subtotal_centavos);
    },
  );
});

describe('H6 · un descuento que no cabe en un entero seguro falla con un error de dominio claro', () => {
  it(
    'la cotización con un monto imposible no se convierte y dice por qué',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(0);
      await obtenerDb()
        .updateTable('cotizaciones')
        .set({ descuento_centavos: 2n ** 60n })
        .where('id', '=', c)
        .execute();

      const n = await convertir(c);

      expect(n.ok).toBe(false);
      expect(n.ok ? '' : n.error.mensaje).toContain('demasiado grande');
      const fila = await obtenerDb()
        .selectFrom('cotizaciones')
        .select('estado')
        .where('id', '=', c)
        .executeTakeFirstOrThrow();
      expect(fila.estado).toBe('enviada');
    },
  );
});
