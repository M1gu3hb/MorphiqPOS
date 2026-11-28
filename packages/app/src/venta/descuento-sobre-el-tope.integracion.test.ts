import type { Ambito, Paquete, Resultado } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { crearNotaMostrador } from '../ferreteria/nota-de-mostrador.ts';
import {
  abrirCajaReal,
  ambitoDe,
  armarVenta,
  clave,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarProducto,
  sembrarSucursal,
  type NegocioReal,
} from '../pruebas/negocio-real.ts';
import { comando } from '../produccion.ts';
import { descontarCuenta } from '../restaurante/descuento-de-cuenta.ts';
import {
  abrirLasCajas,
  ambitoDeCaja,
  pedirLaCuenta,
  sembrarSalon,
  sentarYPedir,
  type Salon,
} from '../restaurante/pruebas/salon-real.ts';
import { crearOrden, vaciarOrden } from './carrito.ts';
import { aplicarDescuento, topeDeDescuento } from './descuento-de-mostrador.ts';
import { fijarDescuentoSiemprePidePin } from './politica-de-descuento.ts';

/**
 * H-006 · LA POLÍTICA DE DESCUENTO POR NEGOCIO, contra Postgres.
 *
 * Con el valor por omisión de su giro, la tienda, la cafetería, la estética y la nota de la ferretería
 * descuentan solas hasta el tope de quien cobra (lo que siempre hicieron); el restaurante sigue
 * pidiendo el PIN de un supervisor SIEMPRE (Don Poncho). El interruptor cambia a un negocio sin tocar
 * a otro, y el PIN de arriba del tope se valida y se gasta igual en los tres caminos.
 *
 * El secreto con que se firma sale de `validarEntorno`: se sustituye sólo esa función.
 */

const SECRETO = 'secreto_de_integracion_de_la_politica_de_descuento_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const POR_COMANDOS = 120_000;
/** $84.00: el 5 % ($4.20) cabe en el tope de la cajera (10 % o $50); $20 no. */
const PRECIO = 8_400n;

interface Mostrador {
  readonly negocio: NegocioReal;
  readonly ambito: Ambito;
  readonly productoId: string;
  readonly gerenteId: string;
  readonly duenoId: string;
}

async function sembrarMostrador(
  giro: Paquete,
  nombre: string,
  precio = PRECIO,
): Promise<Mostrador> {
  const negocio = await sembrarNegocio({ nombre, rol: 'cajero', giro, paquete: giro });
  const gerenteId = await sembrarCompanero(negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const duenoId = await sembrarCompanero(negocio, { nombre: 'El Dueño', rol: 'dueno' });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const ambito = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const { productoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Producto del mostrador',
    precioCentavos: precio,
    existencia: '100',
  });
  return { negocio, ambito, productoId, gerenteId, duenoId };
}

function firma(
  m: { readonly negocio: NegocioReal },
  supervisor: { readonly id: string; readonly rol: string },
  montoCentavos: number | null,
  opciones: { readonly cuenta?: string; readonly n?: string } = {},
): string {
  return firmarAutorizacion(
    {
      org: m.negocio.organizacionId,
      supervisor: supervisor.id,
      rol: supervisor.rol,
      solicita: m.negocio.empleoId,
      exp: Math.floor(Date.now() / 1000) + 120,
      n: opciones.n ?? clave(),
      para: 'descuento',
      ...(opciones.cuenta === undefined ? {} : { cuenta: opciones.cuenta }),
      ...(montoCentavos === null ? {} : { monto: String(montoCentavos) }),
    },
    SECRETO,
  );
}

/** El código del dominio: `comando` lo entrega como `REGLA_DE_NEGOCIO` con su `regla`. */
function codigo<T>(resultado: Resultado<T>): string | null {
  if (resultado.ok) return null;
  const regla = (resultado.error.datos as { readonly regla?: unknown } | undefined)?.regla;
  return typeof regla === 'string' ? regla : resultado.error.codigo;
}

async function descontarMostrador(
  m: Mostrador,
  ordenId: string,
  descuentoCentavos: number,
  autorizacion?: string,
  ambito: Ambito = m.ambito,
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

/** Un carrito de una sola pieza: cada terminal tiene UN borrador y se reutiliza, así que se vacía. */
async function carrito(m: Mostrador): Promise<string> {
  const previo = await comando(crearOrden, {
    entrada: {},
    ambito: m.ambito,
    idempotencyKey: clave(),
  });
  exigirOk(
    await comando(vaciarOrden, {
      entrada: { ordenId: exigirOk(previo, 'venta.crear_orden').ordenId },
      ambito: m.ambito,
      idempotencyKey: clave(),
    }),
    'venta.vaciar_orden',
  );
  const { ordenId } = await armarVenta(m.ambito, [{ productoId: m.productoId, cantidad: '1' }]);
  return ordenId;
}

function fijar(m: Mostrador, rol: 'dueno' | 'gerente', siempre: boolean) {
  const empleoId = rol === 'dueno' ? m.duenoId : m.gerenteId;
  return comando(fijarDescuentoSiemprePidePin, {
    entrada: { siempre },
    ambito: { ...m.ambito, rol, empleoId },
    idempotencyKey: clave(),
  });
}

let tienda: Mostrador;
let otraTienda: Mostrador;
let cafeteria: Mostrador;
let estetica: Mostrador;
let ferreteria: Mostrador;

beforeAll(async () => {
  tienda = await sembrarMostrador('tienda', 'Tienda de la política');
  otraTienda = await sembrarMostrador('tienda', 'Otra tienda de la política');
  cafeteria = await sembrarMostrador('cafeteria', 'Cafetería de la política');
  estetica = await sembrarMostrador('estetica', 'Estética de la política');
  ferreteria = await sembrarMostrador('ferreteria', 'Ferretería de la política', 17_500n);
  await abrirCajaReal(ferreteria.ambito, 50_000);
}, POR_COMANDOS);

describe('H-006 · el valor por omisión de cada giro, sin escribir nada', () => {
  it.each([
    ['la tienda', () => tienda],
    ['la cafetería', () => cafeteria],
    ['la estética', () => estetica],
  ])(
    '%s: la cajera descuenta $4.20 sola, sin autorizador y sin fila de autorización',
    { timeout: POR_COMANDOS },
    async (_nombre, cual) => {
      const m = cual();
      const ordenId = await carrito(m);

      const salida = exigirOk(await descontarMostrador(m, ordenId, 420), 'venta.aplicar_descuento');

      expect(salida).toEqual({
        descuentoCentavos: '420',
        totalCentavos: '7980',
        autorizadoPor: null,
      });
      const filas = await obtenerDb()
        .selectFrom('autorizaciones_descuento')
        .select('id')
        .where('orden_id', '=', ordenId)
        .execute();
      expect(filas).toEqual([]);
    },
  );

  it(
    'la nota de la ferretería: la cajera negocia $10 (menos de su 10 %) y la nota nace descontada, sin PIN',
    { timeout: POR_COMANDOS },
    async () => {
      const nota = exigirOk(
        await comando(crearNotaMostrador, {
          entrada: {
            partidas: [{ productoId: ferreteria.productoId, cantidad: 1 }],
            descuento: { centavos: 1_000, motivo: 'cliente de la obra' },
          },
          ambito: ferreteria.ambito,
          idempotencyKey: clave(),
        }),
        'ferreteria.crear_nota_mostrador',
      );
      expect(nota.totalCentavos).toBe('16500');
    },
  );

  it(
    'lo que pasa del tope de la cajera sin autorización se rechaza en cada giro de mostrador',
    { timeout: POR_COMANDOS },
    async () => {
      for (const m of [tienda, cafeteria, estetica]) {
        const ordenId = await carrito(m);
        expect(codigo(await descontarMostrador(m, ordenId, 2_000))).toBe('PUESTO_NO_OTORGABLE');
      }
      const nota = await comando(crearNotaMostrador, {
        entrada: {
          partidas: [{ productoId: ferreteria.productoId, cantidad: 1 }],
          descuento: { centavos: 5_000, motivo: 'cliente de la obra' },
        },
        ambito: ferreteria.ambito,
        idempotencyKey: clave(),
      });
      expect(codigo(nota)).toBe('PUESTO_NO_OTORGABLE');
    },
  );
});

describe('H-006 · la pantalla lee la política del servidor (`venta.tope_de_descuento`)', () => {
  const leer = async (m: Mostrador) =>
    exigirOk(
      await comando(topeDeDescuento, { entrada: {}, ambito: m.ambito, idempotencyKey: clave() }),
      'venta.tope_de_descuento',
    ).siempreConPin;

  it('cada giro dice la suya sin que nadie escriba nada, y el tope es el de quien pregunta', async () => {
    expect(await leer(tienda)).toBe(false);
    expect(await leer(cafeteria)).toBe(false);
    expect(await leer(estetica)).toBe(false);
    expect(await leer(ferreteria)).toBe(false);
    const dicho = exigirOk(
      await comando(topeDeDescuento, {
        entrada: {},
        ambito: tienda.ambito,
        idempotencyKey: clave(),
      }),
      'venta.tope_de_descuento',
    );
    expect(dicho).toMatchObject({ topeCentavos: '5000', topeBp: 1000 });
  });

  it('la de un negocio que la escribió es la escrita, y el de al lado no se entera', async () => {
    const encendida = await sembrarMostrador('estetica', 'Estética con PIN siempre');
    const intacta = await sembrarMostrador('estetica', 'Estética sin tocar');
    exigirOk(await fijar(encendida, 'dueno', true), 'configuracion.descuento_siempre_pide_pin');
    expect(await leer(encendida)).toBe(true);
    expect(await leer(intacta)).toBe(false);
    // Y apagarla la deja en «sobre el tope», que es lo del giro.
    exigirOk(await fijar(encendida, 'dueno', false), 'configuracion.descuento_siempre_pide_pin');
    expect(await leer(encendida)).toBe(false);
  });
});

describe('H-006 · por encima del tope: el PIN, con la fila real y de un solo uso', () => {
  it(
    'la tienda: con el PIN de la gerente se aplica y la fila lleva el tope REAL de la cajera; usarla otra vez se rechaza',
    { timeout: POR_COMANDOS },
    async () => {
      const ordenId = await carrito(tienda);
      const token = firma(tienda, { id: tienda.gerenteId, rol: 'gerente' }, 2_000);

      const salida = exigirOk(
        await descontarMostrador(tienda, ordenId, 2_000, token),
        'venta.aplicar_descuento',
      );
      expect(salida.autorizadoPor).toBe(tienda.gerenteId);

      const fila = await obtenerDb()
        .selectFrom('autorizaciones_descuento')
        .select([
          'autoriza_empleo_id',
          'descuento_centavos',
          'tope_centavos',
          'tope_bp',
          'base_centavos',
        ])
        .where('orden_id', '=', ordenId)
        .executeTakeFirstOrThrow();
      expect(fila).toEqual({
        autoriza_empleo_id: tienda.gerenteId,
        descuento_centavos: 2_000n,
        tope_centavos: 5_000n,
        tope_bp: 1_000,
        base_centavos: 8_400n,
      });

      const otra = await carrito(tienda);
      expect(codigo(await descontarMostrador(tienda, otra, 2_000, token))).toBe(
        'AUTORIZACION_USADA',
      );
    },
  );

  it(
    'la firma de otra cuenta, de otro monto o sin monto se rechaza contra la base',
    { timeout: POR_COMANDOS },
    async () => {
      const ordenId = await carrito(cafeteria);
      const gerente = { id: cafeteria.gerenteId, rol: 'gerente' };
      const deOtraCuenta = firma(cafeteria, gerente, 2_000, { cuenta: clave() });
      const deOtroMonto = firma(cafeteria, gerente, 1_999);
      const sinMonto = firma(cafeteria, gerente, null);
      for (const mala of [deOtraCuenta, deOtroMonto, sinMonto]) {
        expect(codigo(await descontarMostrador(cafeteria, ordenId, 2_000, mala))).toBe(
          'PUESTO_NO_OTORGABLE',
        );
      }
      const buena = firma(cafeteria, gerente, 2_000, { cuenta: ordenId });
      exigirOk(
        await descontarMostrador(cafeteria, ordenId, 2_000, buena),
        'venta.aplicar_descuento',
      );
    },
  );

  it(
    'la nota de la ferretería: con el PIN pasa, y la MISMA autorización no sirve para una segunda nota',
    { timeout: POR_COMANDOS },
    async () => {
      const token = firma(ferreteria, { id: ferreteria.gerenteId, rol: 'gerente' }, 5_000);
      const nota = () =>
        comando(crearNotaMostrador, {
          entrada: {
            partidas: [{ productoId: ferreteria.productoId, cantidad: 1 }],
            descuento: { centavos: 5_000, motivo: 'cliente de la obra', autorizacion: token },
          },
          ambito: ferreteria.ambito,
          idempotencyKey: clave(),
        });

      const primera = exigirOk(await nota(), 'ferreteria.crear_nota_mostrador');
      expect(primera.totalCentavos).toBe('12500');
      expect(codigo(await nota())).toBe('AUTORIZACION_USADA');
    },
  );

  it(
    'el mesero y la cocina no descuentan solos: el mesero necesita PIN hasta para $1 y la cocina ni entra',
    { timeout: POR_COMANDOS },
    async () => {
      const ordenId = await carrito(tienda);
      const mesero = { ...tienda.ambito, rol: 'mesero' as const };
      const cocina = { ...tienda.ambito, rol: 'cocina' as const };
      expect(codigo(await descontarMostrador(tienda, ordenId, 100, undefined, mesero))).toBe(
        'PUESTO_NO_OTORGABLE',
      );
      const deCocina = await descontarMostrador(tienda, ordenId, 100, undefined, cocina);
      expect(deCocina.ok).toBe(false);
      expect(codigo(deCocina)).not.toBe('PUESTO_NO_OTORGABLE');
    },
  );
});

describe('H-006 · el restaurante sigue pidiendo PIN siempre, y el interruptor es por negocio', () => {
  let salon: Salon;
  let mesaLibre = 0;
  let duenoDelSalon = '';

  async function cuentaPedida(): Promise<string> {
    const { ordenId } = await sentarYPedir(salon, mesaLibre, [
      { platillo: 'arrachera', cantidad: '2' },
    ]);
    mesaLibre += 1;
    await pedirLaCuenta(salon, ordenId);
    return ordenId;
  }

  const desdeLaCaja = (ordenId: string, centavos: number) =>
    comando(descontarCuenta, {
      entrada: { ordenId, descuentoCentavos: centavos, motivo: 'Cliente frecuente' },
      ambito: ambitoDeCaja(salon),
      idempotencyKey: clave(),
    });

  beforeAll(async () => {
    salon = await sembrarSalon({ nombre: 'Restaurante de la política', mesas: 6 });
    duenoDelSalon = await sembrarCompanero(salon.negocio, { nombre: 'Don Poncho', rol: 'dueno' });
    await abrirLasCajas(salon);
  }, POR_COMANDOS);

  it(
    'sin escribir nada, la cajera no descuenta ni $1 sola',
    { timeout: POR_COMANDOS },
    async () => {
      const ordenId = await cuentaPedida();
      expect(codigo(await desdeLaCaja(ordenId, 100))).toBe('PUESTO_NO_OTORGABLE');
    },
  );

  it(
    'el dueño lo apaga en SU restaurante: la cajera descuenta dentro de su tope; otro negocio no se entera',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(
        await comando(fijarDescuentoSiemprePidePin, {
          entrada: { siempre: false },
          ambito: { ...ambitoDeCaja(salon), rol: 'dueno', empleoId: duenoDelSalon },
          idempotencyKey: clave(),
        }),
        'configuracion.descuento_siempre_pide_pin',
      );
      const ordenId = await cuentaPedida();
      exigirOk(await desdeLaCaja(ordenId, 100), 'restaurante.descontar_cuenta');
      // Y pasar de su tope sigue pidiendo PIN.
      const otra = await cuentaPedida();
      expect(codigo(await desdeLaCaja(otra, 60_000))).toBe('PUESTO_NO_OTORGABLE');
    },
  );

  it(
    'el dueño lo enciende en una tienda: ESA tienda pide PIN para $4.20 y la otra tienda sigue igual',
    { timeout: POR_COMANDOS },
    async () => {
      exigirOk(await fijar(otraTienda, 'dueno', true), 'configuracion.descuento_siempre_pide_pin');

      const enLaPrimera = await carrito(otraTienda);
      expect(codigo(await descontarMostrador(otraTienda, enLaPrimera, 420))).toBe(
        'PUESTO_NO_OTORGABLE',
      );
      const enLaOtra = await carrito(tienda);
      exigirOk(await descontarMostrador(tienda, enLaOtra, 420), 'venta.aplicar_descuento');
    },
  );

  it(
    'sólo el dueño y el administrador lo cambian, y queda en la auditoría con su antes y su después',
    { timeout: POR_COMANDOS },
    async () => {
      const delGerente = await fijar(cafeteria, 'gerente', true);
      expect(delGerente.ok).toBe(false);

      exigirOk(await fijar(cafeteria, 'dueno', true), 'configuracion.descuento_siempre_pide_pin');
      const rastro = await obtenerDb()
        .selectFrom('auditoria')
        .select('payload')
        .where('organizacion_id', '=', cafeteria.negocio.organizacionId)
        .where('accion', '=', 'configuracion.descuento_siempre_pide_pin')
        .execute();
      const hechos = rastro.map((r) => r.payload as Record<string, unknown>);
      expect(hechos.filter((p) => p['resultado'] === 'ok')).toEqual([
        expect.objectContaining({ antes: false, despues: true, rol: 'dueno' }),
      ]);
      // Y el intento del gerente quedó negado, no escrito.
      expect(hechos.filter((p) => p['resultado'] === 'denegado')).toEqual([
        expect.objectContaining({ rol: 'gerente' }),
      ]);

      const documento = await obtenerDb()
        .selectFrom('configuracion')
        .select('valores')
        .where('organizacion_id', '=', cafeteria.negocio.organizacionId)
        .executeTakeFirstOrThrow();
      expect(documento.valores).toMatchObject({ descuento_siempre_pide_pin: true });
      // Lo que el interruptor encendió, la cafetería lo vive: ya ni $4.20 solos.
      const ordenId = await carrito(cafeteria);
      expect(codigo(await descontarMostrador(cafeteria, ordenId, 420))).toBe('PUESTO_NO_OTORGABLE');
    },
  );
});
