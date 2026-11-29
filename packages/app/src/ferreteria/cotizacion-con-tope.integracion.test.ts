import type { Ambito, Resultado } from '@morphiqpos/contracts';
import { obtenerDb } from '@morphiqpos/data';
import { beforeAll, describe, expect, it, vi } from 'vitest';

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
import { fijarDescuentoSiemprePidePin } from '../venta/politica-de-descuento.ts';
import { convertirCotizacionEnNota } from './cotizacion-a-nota.ts';
import { crearCotizacion, registrarEnvio } from './cotizacion.ts';

/**
 * H-017 · LA COTIZACIÓN DE LA FERRETERÍA NO SALTA EL TOPE (contra Postgres).
 *
 * Una cotización es una propuesta: puede llevar el descuento que se negoció. Pero cuando se vuelve
 * dinero (la nota en la caja) pasa por la MISMA regla que cualquier descuento (`descontarLaOrden`):
 * bajo el tope de quien la convierte, libre; por encima, la firma del supervisor por ESE monto, de
 * un solo uso. Antes, una cajera cotizaba al 80 % y la nota nacía descontada sin PIN.
 */

const SECRETO = 'secreto_de_integracion_de_h017_la_cotizacion_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

const T = 120_000;
/** $175.00 la pieza: el 10 % de la cajera son $17.50. */
const PRECIO = 17_500n;

interface Ferreteria {
  readonly negocio: NegocioReal;
  readonly ambito: Ambito;
  readonly productoId: string;
  readonly gerenteId: string;
  readonly duenoId: string;
}

async function sembrarFerreteria(nombre: string): Promise<Ferreteria> {
  const negocio = await sembrarNegocio({
    nombre,
    rol: 'cajero',
    giro: 'ferreteria',
    paquete: 'ferreteria',
  });
  const gerenteId = await sembrarCompanero(negocio, { nombre: 'La Gerente', rol: 'gerente' });
  const duenoId = await sembrarCompanero(negocio, { nombre: 'El Dueño', rol: 'dueno' });
  const sucursal = await sembrarSucursal(negocio, { terminales: ['Caja 1'] });
  const ambito = ambitoDe(negocio, sucursal.sucursalId, sucursal.terminales[0] ?? null);
  const { productoId } = await sembrarProducto(negocio, sucursal.almacenId, {
    nombre: 'Cemento gris',
    precioCentavos: PRECIO,
    existencia: '1000',
  });
  await abrirCajaReal(ambito, 50_000);
  return { negocio, ambito, productoId, gerenteId, duenoId };
}

function firma(f: Ferreteria, quien: { id: string; rol: string }, monto: number): string {
  return firmarAutorizacion(
    {
      org: f.negocio.organizacionId,
      supervisor: quien.id,
      rol: quien.rol,
      solicita: f.negocio.empleoId,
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

/** Una cotización ya mandada, de UNA pieza de $175, con el descuento que se negoció. */
async function cotizacionMandada(
  f: Ferreteria,
  descuentoCentavos: number,
  precioCotizado = Number(PRECIO),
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
            cantidad: '1.0000',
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

function convertir(
  f: Ferreteria,
  cotizacionId: string,
  autorizacion?: string,
  ambito: Ambito = f.ambito,
) {
  return comando(convertirCotizacionEnNota, {
    entrada: { cotizacionId, ...(autorizacion === undefined ? {} : { autorizacion }) },
    ambito,
    idempotencyKey: clave(),
  });
}

async function estadoDe(cotizacionId: string): Promise<string> {
  const fila = await obtenerDb()
    .selectFrom('cotizaciones')
    .select('estado')
    .where('id', '=', cotizacionId)
    .executeTakeFirstOrThrow();
  return fila.estado;
}

async function notasDe(f: Ferreteria): Promise<number> {
  const filas = await obtenerDb()
    .selectFrom('notas_mostrador')
    .select('id')
    .where('organizacion_id', '=', f.negocio.organizacionId)
    .execute();
  return filas.length;
}

let sobreElTope: Ferreteria;
let siempre: Ferreteria;

beforeAll(async () => {
  sobreElTope = await sembrarFerreteria('Ferretería de H-017 sobre el tope');
  siempre = await sembrarFerreteria('Ferretería de H-017 con siempre');
  exigirOk(
    await comando(fijarDescuentoSiemprePidePin, {
      entrada: { siempre: true },
      ambito: { ...siempre.ambito, rol: 'dueno', empleoId: siempre.duenoId },
      idempotencyKey: clave(),
    }),
    'configuracion.descuento_siempre_pide_pin',
  );
}, T);

describe('H-017 · «sobre el tope»: la cotización se convierte con la regla de cualquier descuento', () => {
  it(
    'el ataque del escéptico: la cajera cotiza al 80 % y NO convierte sin PIN; la cotización sigue mandada y no nace nota',
    { timeout: T },
    async () => {
      const antes = await notasDe(sobreElTope);
      const c = await cotizacionMandada(sobreElTope, 14_000);

      const n = await convertir(sobreElTope, c);

      expect(codigo(n)).toBe('PUESTO_NO_OTORGABLE');
      // Y el rechazo dice CUÁNTO hay que autorizar: la pantalla pide el PIN por ese monto.
      expect(n.ok ? null : n.error.datos).toMatchObject({ descuentoCentavos: 14_000 });
      expect(await estadoDe(c)).toBe('enviada');
      expect(await notasDe(sobreElTope)).toBe(antes);
    },
  );

  it(
    'bajo el tope de la cajera ($10 de $175, el 5,7 %) la nota nace descontada, sin PIN y sin fila de autorización',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 1_000);

      const n = exigirOk(await convertir(sobreElTope, c), 'convertir');

      expect(n.totalCentavos).toBe('16500');
      const filas = await obtenerDb()
        .selectFrom('autorizaciones_descuento')
        .select('id')
        .where('orden_id', '=', n.ordenId)
        .execute();
      expect(filas).toEqual([]);
    },
  );

  it(
    'la firma del dueño por ESE monto la convierte; la misma firma no sirve en una segunda cotización',
    { timeout: T },
    async () => {
      const c1 = await cotizacionMandada(sobreElTope, 14_000);
      const c2 = await cotizacionMandada(sobreElTope, 14_000);
      const f = firma(sobreElTope, { id: sobreElTope.duenoId, rol: 'dueno' }, 14_000);

      const n = exigirOk(await convertir(sobreElTope, c1, f), 'convertir con firma');

      expect(n.totalCentavos).toBe('3500');
      expect(codigo(await convertir(sobreElTope, c2, f))).toBe('AUTORIZACION_USADA');
      expect(await estadoDe(c2)).toBe('enviada');
    },
  );

  it(
    'una firma por OTRO monto, o del gerente cuyo tope no cubre el 80 %, no convierte',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 14_000);
      const otroMonto = firma(sobreElTope, { id: sobreElTope.duenoId, rol: 'dueno' }, 13_999);
      const gerente = firma(sobreElTope, { id: sobreElTope.gerenteId, rol: 'gerente' }, 14_000);

      expect(codigo(await convertir(sobreElTope, c, otroMonto))).toBe('PUESTO_NO_OTORGABLE');
      expect(codigo(await convertir(sobreElTope, c, gerente))).toBe('PUESTO_NO_OTORGABLE');
      expect(await estadoDe(c)).toBe('enviada');
    },
  );

  it(
    'el tope que vale es el de quien CONVIERTE: el gerente convierte $50 (28 %) solo; $60 (34 %) pide PIN',
    { timeout: T },
    async () => {
      const comoGerente: Ambito = {
        ...sobreElTope.ambito,
        rol: 'gerente',
        empleoId: sobreElTope.gerenteId,
      };
      const cabe = await cotizacionMandada(sobreElTope, 5_000);
      const noCabe = await cotizacionMandada(sobreElTope, 6_000);

      exigirOk(await convertir(sobreElTope, cabe, undefined, comoGerente), 'convertir');
      expect(codigo(await convertir(sobreElTope, noCabe, undefined, comoGerente))).toBe(
        'PUESTO_NO_OTORGABLE',
      );
    },
  );

  it(
    'por rol: el mesero no convierte cotizaciones (denegado, la cotización sigue mandada)',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 1_000);

      const n = await convertir(sobreElTope, c, undefined, {
        ...sobreElTope.ambito,
        rol: 'mesero',
      });

      expect(n.ok).toBe(false);
      expect(await estadoDe(c)).toBe('enviada');
    },
  );

  it('una cotización SIN descuento se convierte como siempre', { timeout: T }, async () => {
    const c = await cotizacionMandada(sobreElTope, 0);

    const n = exigirOk(await convertir(sobreElTope, c), 'convertir');

    expect(n.totalCentavos).toBe('17500');
  });
});

describe('H-017 · el precio por debajo del catálogo también es descuento (lo que arma la pantalla)', () => {
  it(
    'la cajera cotiza la pieza a $35 (el catálogo dice $175) sin descuento global: no convierte sin PIN',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 0, 3_500);

      expect(codigo(await convertir(sobreElTope, c))).toBe('PUESTO_NO_OTORGABLE');
      expect(await estadoDe(c)).toBe('enviada');
    },
  );

  it(
    'con la firma del dueño por la diferencia ($140) la nota nace a lo cotizado, $35',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 0, 3_500);

      const n = exigirOk(
        await convertir(
          sobreElTope,
          c,
          firma(sobreElTope, { id: sobreElTope.duenoId, rol: 'dueno' }, 14_000),
        ),
        'convertir con firma',
      );

      expect(n.totalCentavos).toBe('3500');
    },
  );

  it(
    'un precio MAYOR al del catálogo se honra tal cual: no es descuento',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(sobreElTope, 0, 20_000);

      const n = exigirOk(await convertir(sobreElTope, c), 'convertir');

      expect(n.totalCentavos).toBe('20000');
    },
  );
});

describe('H-017 · «siempre»: todo descuento de la cotización pide la firma al convertirla', () => {
  it(
    'la cajera no convierte ni $1 de descuento sin PIN; con la firma del gerente por ese monto, sí',
    { timeout: T },
    async () => {
      const c = await cotizacionMandada(siempre, 100);

      expect(codigo(await convertir(siempre, c))).toBe('PUESTO_NO_OTORGABLE');
      expect(await estadoDe(c)).toBe('enviada');

      const n = exigirOk(
        await convertir(siempre, c, firma(siempre, { id: siempre.gerenteId, rol: 'gerente' }, 100)),
        'convertir con firma',
      );
      expect(n.totalCentavos).toBe('17400');
    },
  );
});
