import { esErrorDominio } from '@morphiqpos/contracts';
import { describe, expect, it, vi } from 'vitest';

import { firmarAutorizacion } from '../identidad/supervisor.ts';
import { contextoFalso, crearBaseFalsa, type Fila } from '../restaurante/pruebas/base-falsa.ts';
import {
  ambitoDe,
  CARRITO_MOSTRADOR,
  EMPLEO,
  linea,
  ORG,
  ordenDeMostrador,
  PREDETERMINADOS,
} from '../restaurante/pruebas/sala.ts';

import { aplicarDescuento } from './descuento-de-mostrador.ts';

/**
 * H-006 · EL DESCUENTO «SOBRE EL TOPE» (la política `descuento_siempre_pide_pin` apagada).
 *
 * Es la regla que los giros de mostrador ya tenían (F-205, D-28 de la 2.4): cada puesto descuenta
 * SOLO hasta su tope; por encima, el PIN de un supervisor. Lo que se defiende aquí:
 *   · dentro del tope de quien pide no hace falta nada, y nada se inventa (ni autorizador, ni fila);
 *   · por encima, sin autorización, se rechaza con código de dominio;
 *   · la autorización se valida con todo lo que endureció Don Poncho, salvo que puede no traer cuenta
 *     (en el mostrador la orden nace en el mismo comando): si trae cuenta, es ESTA orden; si trae
 *     monto, es ESTE; sin monto no vale; se gasta al usarla; y el tope de quien autoriza cubre el
 *     descuento ENTERO;
 *   · la fila de `autorizaciones_descuento` lleva el tope REAL de quien pide (no ceros);
 *   · el mesero y la cocina no descuentan solos.
 * La política «siempre» (Don Poncho) vive en `descuento-de-mostrador.test.ts` y no se toca.
 */

const SECRETO = 'secreto_de_prueba_para_firmar_autorizaciones_2026';
vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: SECRETO }),
}));

// El gasto real del nonce se prueba contra Postgres (`descuento-sobre-el-tope.integracion.test.ts`):
// aquí se observa que se LLAMA, con la autorización leída.
const gastadas = vi.hoisted(() => ({ nonces: [] as string[], fallar: false }));
vi.mock('./autorizacion-de-un-uso.ts', async (original) => ({
  ...(await original<typeof import('./autorizacion-de-un-uso.ts')>()),
  gastarLaAutorizacion: (_tx: unknown, _org: string, carga: { n: string }) => {
    gastadas.nonces.push(carga.n);
    if (gastadas.fallar) {
      return Promise.reject(Object.assign(new Error('usada'), { codigo: 'AUTORIZACION_USADA' }));
    }
    return Promise.resolve();
  },
}));

const AHORA = new Date('2026-10-09T16:00:00.000Z');
const GERENTE = 'e2222222-2222-4222-8222-222222222222';
const OTRA_CAJERA = 'e3333333-3333-4333-8333-333333333333';
const OTRA_ORDEN = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

function topes(): Fila[] {
  return [
    { organizacion_id: ORG, rol: 'cajero', tope_centavos: 5_000n, tope_bp: 1_000 },
    { organizacion_id: ORG, rol: 'gerente', tope_centavos: 200_000n, tope_bp: 3_000 },
    { organizacion_id: ORG, rol: 'administrador', tope_centavos: 500_000n, tope_bp: 5_000 },
    { organizacion_id: ORG, rol: 'dueno', tope_centavos: 100_000_000n, tope_bp: 10_000 },
    { organizacion_id: ORG, rol: 'mesero', tope_centavos: 0n, tope_bp: 0 },
  ];
}

/** Un negocio de la plantilla dada; `valores` es su documento de configuración. */
function baseDe(opciones: { giro?: string; valores?: Fila | null } = {}) {
  const giro = opciones.giro ?? 'tienda';
  const valores =
    opciones.valores === undefined ? { descuento_siempre_pide_pin: false } : opciones.valores;
  return crearBaseFalsa(
    {
      organizaciones: [{ id: ORG, giro, paquete: giro }],
      ordenes: [ordenDeMostrador('borrador')],
      orden_lineas: [linea({ orden_id: CARRITO_MOSTRADOR })],
      topes_descuento: topes(),
      autorizaciones_descuento: [],
      configuracion: valores === null ? [] : [{ organizacion_id: ORG, valores }],
    },
    { predeterminados: PREDETERMINADOS },
  );
}

function autorizacion(cambios: Partial<Parameters<typeof firmarAutorizacion>[0]> = {}): string {
  return firmarAutorizacion(
    {
      org: ORG,
      supervisor: GERENTE,
      rol: 'gerente',
      solicita: EMPLEO,
      exp: Math.floor(AHORA.getTime() / 1000) + 120,
      n: 'abcdef0123456789',
      // El diálogo del mostrador firma SIN cuenta (la orden aún no existía) y SIEMPRE con monto.
      para: 'descuento',
      monto: '2000',
      ...cambios,
    },
    SECRETO,
  );
}

async function fallo(promesa: Promise<unknown>): Promise<string> {
  const error = await promesa.then(() => null).catch((e: unknown) => e);
  return esErrorDominio(error) ? error.codigo : String(error);
}

function pedir(
  base: ReturnType<typeof baseDe>,
  rol: Parameters<typeof ambitoDe>[0],
  pedido: { descuentoCentavos: number; autorizacion?: string },
) {
  const ejecucion = contextoFalso(base.tx, ambitoDe(rol), AHORA);
  const resultado = aplicarDescuento.ejecutar(ejecucion.ctx, {
    ordenId: CARRITO_MOSTRADOR,
    motivo: 'cliente frecuente',
    ...pedido,
  });
  return { resultado, ejecucion };
}

describe('H-006 · dentro del tope de quien pide, sin PIN', () => {
  it('el cajero descuenta $5 (5 % de $100, bajo su tope) solo: sin autorizador, sin fila, y la auditoría lo dice', async () => {
    gastadas.nonces.length = 0;
    const base = baseDe();
    const { resultado, ejecucion } = pedir(base, 'cajero', { descuentoCentavos: 500 });

    const salida = await resultado;

    expect(salida).toEqual({
      descuentoCentavos: '500',
      totalCentavos: '9500',
      autorizadoPor: null,
    });
    expect(base.campo('orden_lineas', 'descuento_centavos')).toBe(500n);
    expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
    expect(gastadas.nonces).toEqual([]);
    expect(ejecucion.auditorias).toHaveLength(1);
    expect(ejecucion.auditorias[0]?.payload).toMatchObject({
      descuentoCentavos: '500',
      autorizadoPor: null,
      autorizadoRol: null,
      autorizacion: null,
    });
  });

  it('un tope que se pasa por UNA sola rama ya pide PIN: $60 en una venta de $1,000 pasa el importe del cajero', async () => {
    const base = crearBaseFalsa(
      {
        organizaciones: [{ id: ORG, giro: 'tienda', paquete: 'tienda' }],
        ordenes: [ordenDeMostrador('borrador')],
        orden_lineas: [
          linea({
            orden_id: CARRITO_MOSTRADOR,
            precio_unitario_centavos: 100_000n,
            subtotal_centavos: 100_000n,
            total_centavos: 100_000n,
          }),
        ],
        topes_descuento: topes(),
        autorizaciones_descuento: [],
        configuracion: [{ organizacion_id: ORG, valores: { descuento_siempre_pide_pin: false } }],
      },
      { predeterminados: PREDETERMINADOS },
    );
    const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 6_000 });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
  });

  it('el gerente y el dueño descuentan solos lo que cabe en SU tope, no en el de la cajera', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'gerente', { descuentoCentavos: 2_500 });
    expect((await resultado).autorizadoPor).toBeNull();

    const otra = baseDe();
    const { resultado: delDueno } = pedir(otra, 'dueno', { descuentoCentavos: 9_000 });
    expect((await delDueno).autorizadoPor).toBeNull();
  });

  it('con el valor por omisión del giro (tienda, sin escribir nada) es «sobre el tope»', async () => {
    const base = baseDe({ valores: null });
    const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 500 });
    expect((await resultado).autorizadoPor).toBeNull();
  });

  it('si el negocio es de la plantilla restaurante y no escribió nada, sigue pidiendo PIN siempre', async () => {
    const base = baseDe({ giro: 'restaurante', valores: null });
    const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 500 });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
  });
});

describe('H-006 · por encima del tope hace falta la autorización firmada', () => {
  it('sin autorización: rechazo con código de dominio y nada escrito', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 2_000 });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    expect(base.campo('orden_lineas', 'descuento_centavos')).toBe(0n);
    expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
  });

  it('con la del gerente, sin cuenta pero con monto: se aplica, se gasta y deja su fila con el tope REAL de la cajera', async () => {
    gastadas.nonces.length = 0;
    const base = baseDe();
    const { resultado, ejecucion } = pedir(base, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion(),
    });

    const salida = await resultado;

    expect(salida.autorizadoPor).toBe(GERENTE);
    expect(base.campo('ordenes', 'total_centavos')).toBe(8_000n);
    expect(gastadas.nonces).toEqual(['abcdef0123456789']);
    const [fila] = base.filas('autorizaciones_descuento');
    expect(fila).toMatchObject({
      solicita_empleo_id: EMPLEO,
      autoriza_empleo_id: GERENTE,
      autoriza_rol: 'gerente',
      descuento_centavos: 2_000n,
      // El tope PROPIO de quien pide, no ceros: aquí la cajera sí descuenta hasta su tope.
      tope_centavos: 5_000n,
      tope_bp: 1_000,
      base_centavos: 10_000n,
      orden_id: CARRITO_MOSTRADOR,
    });
    // La regla de la 180 tal cual está escrita en SQL (la base falsa no hace cumplir `check`).
    const descuento = fila?.['descuento_centavos'] as bigint;
    expect(
      descuento > (fila?.['tope_centavos'] as bigint) ||
        descuento * 10_000n >
          (fila?.['base_centavos'] as bigint) * BigInt(fila?.['tope_bp'] as number),
    ).toBe(true);
    expect(ejecucion.auditorias[0]?.payload).toMatchObject({
      autorizadoPor: GERENTE,
      autorizadoRol: 'gerente',
      autorizacion: 'abcdef0123456789',
    });
  });

  it('una firma que SÍ trae cuenta y es de esta orden también vale', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion({ cuenta: CARRITO_MOSTRADOR }),
    });
    expect((await resultado).autorizadoPor).toBe(GERENTE);
  });

  it('una firma de OTRA cuenta no vale', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion({ cuenta: OTRA_ORDEN }),
    });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
  });

  it('una firma de OTRO monto no vale (ni de más ni de menos)', async () => {
    for (const monto of ['1999', '2001', '200000']) {
      const base = baseDe();
      const { resultado } = pedir(base, 'cajero', {
        descuentoCentavos: 2_000,
        autorizacion: autorizacion({ monto }),
      });
      expect(await fallo(resultado), monto).toBe('PUESTO_NO_OTORGABLE');
    }
  });

  it('una firma SIN monto no vale, aunque traiga la cuenta', async () => {
    const base = baseDe();
    const sinMonto = firmarAutorizacion(
      {
        org: ORG,
        supervisor: GERENTE,
        rol: 'gerente',
        solicita: EMPLEO,
        exp: Math.floor(AHORA.getTime() / 1000) + 120,
        n: 'sin-monto-0001',
        cuenta: CARRITO_MOSTRADOR,
        para: 'descuento',
      },
      SECRETO,
    );
    const { resultado } = pedir(base, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: sinMonto,
    });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
  });

  it('una firma pedida por OTRA persona, vencida, de otro negocio, para otra cosa o alterada no vale', async () => {
    for (const mala of [
      autorizacion({ solicita: OTRA_CAJERA }),
      autorizacion({ exp: Math.floor(AHORA.getTime() / 1000) - 1 }),
      autorizacion({ org: 'ffffffff-ffff-4fff-8fff-ffffffffffff' }),
      autorizacion({ para: 'cancelacion' }),
      autorizacion({ rol: 'cajero' }),
      `${autorizacion().slice(0, -3)}AAA`,
    ]) {
      const base = baseDe();
      const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 2_000, autorizacion: mala });
      expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
      expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
    }
  });

  it('de alguien cuyo tope no cubre el descuento ENTERO, no se aplica', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'cajero', {
      descuentoCentavos: 4_000,
      autorizacion: autorizacion({ monto: '4000' }),
    });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
  });

  it('una autorización ya gastada se rechaza y no deja fila ni descuento', async () => {
    gastadas.fallar = true;
    try {
      const base = baseDe();
      const { resultado } = pedir(base, 'cajero', {
        descuentoCentavos: 2_000,
        autorizacion: autorizacion(),
      });
      await expect(resultado).rejects.toMatchObject({ codigo: 'AUTORIZACION_USADA' });
      expect(base.campo('orden_lineas', 'descuento_centavos')).toBe(0n);
    } finally {
      gastadas.fallar = false;
    }
  });

  it('el gerente que teclea su propio PIN no pasa de su propio tope: quien autoriza cubre el descuento entero con SU tope', async () => {
    const base = baseDe();
    const propia = autorizacion({ supervisor: EMPLEO, rol: 'gerente', monto: '4000' });
    const { resultado } = pedir(base, 'gerente', {
      descuentoCentavos: 4_000,
      autorizacion: propia,
    });
    // $40 de $100 pasa el 30 % del gerente; su propio PIN cubre hasta su tope (30 %): no alcanza.
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
  });
});

describe('H-006 · el mesero no descuenta solo (R11)', () => {
  it('ni $1: su tope es cero y necesita la autorización de un supervisor', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'mesero', { descuentoCentavos: 100 });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    expect(base.campo('orden_lineas', 'descuento_centavos')).toBe(0n);
  });

  it('con la firma de un gerente sí (como siempre fue)', async () => {
    const base = baseDe();
    const { resultado } = pedir(base, 'mesero', {
      descuentoCentavos: 500,
      autorizacion: autorizacion({ monto: '500' }),
    });
    expect((await resultado).autorizadoPor).toBe(GERENTE);
  });
});

describe('H-006 · la rama «siempre» no se relajó: sigue atando la firma a la cuenta', () => {
  it('una firma sin cuenta —aunque traiga el monto— no vale en un restaurante', async () => {
    const base = baseDe({ giro: 'restaurante', valores: null });
    const { resultado } = pedir(base, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion(),
    });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
  });

  // H-019 · La prueba que estaba aquí («una tienda que lo encendió exige la cuenta») confundía
  // «pide PIN siempre» con «la firma va atada a la cuenta»: en el mostrador la orden nace después
  // del PIN. Su sucesora está abajo, en las cuatro combinaciones.
  it('en «siempre» hasta $1 de la cajera pide autorización', async () => {
    const base = baseDe({ valores: { descuento_siempre_pide_pin: true } });
    const { resultado } = pedir(base, 'cajero', { descuentoCentavos: 100 });
    expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
  });
});

/**
 * H-019 · «PIDE PIN SIEMPRE» Y «LA FIRMA VA ATADA A LA CUENTA» SON DOS COSAS.
 *
 * La firma va atada a la cuenta sólo donde la cuenta existe antes del PIN (la plantilla restaurante).
 * En el mostrador la orden nace después del PIN: su diálogo firma sin cuenta, también cuando el
 * negocio encendió «todo descuento pide PIN». Las cuatro combinaciones, cada una con su prueba.
 */
describe('H-019 · las cuatro combinaciones (siempre / sobre el tope × atada / no atada)', () => {
  const SIEMPRE = { descuento_siempre_pide_pin: true };
  const SOBRE_EL_TOPE = { descuento_siempre_pide_pin: false };

  it('restaurante «siempre» (valor del giro restaurante), atada: hasta $1 pide firma; sin cuenta no vale; con la cuenta sí', async () => {
    const sola = baseDe({ giro: 'restaurante', valores: null });
    expect(await fallo(pedir(sola, 'cajero', { descuentoCentavos: 100 }).resultado)).toBe(
      'PUESTO_NO_OTORGABLE',
    );

    const sinCuenta = baseDe({ giro: 'restaurante', valores: null });
    expect(
      await fallo(
        pedir(sinCuenta, 'cajero', { descuentoCentavos: 2_000, autorizacion: autorizacion() })
          .resultado,
      ),
    ).toBe('PUESTO_NO_OTORGABLE');

    const buena = baseDe({ giro: 'restaurante', valores: null });
    const { resultado } = pedir(buena, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion({ cuenta: CARRITO_MOSTRADOR }),
    });
    expect((await resultado).autorizadoPor).toBe(GERENTE);
    expect(buena.filas('autorizaciones_descuento')[0]).toMatchObject({
      tope_centavos: 0n,
      tope_bp: 0,
    });
  });

  it('restaurante «sobre el tope», atada: bajo el tope libre; sobre el tope, sin cuenta no vale y con la cuenta sí', async () => {
    const libre = baseDe({ giro: 'restaurante', valores: SOBRE_EL_TOPE });
    expect(
      (await pedir(libre, 'cajero', { descuentoCentavos: 500 }).resultado).autorizadoPor,
    ).toBeNull();

    const sinCuenta = baseDe({ giro: 'restaurante', valores: SOBRE_EL_TOPE });
    expect(
      await fallo(
        pedir(sinCuenta, 'cajero', { descuentoCentavos: 2_000, autorizacion: autorizacion() })
          .resultado,
      ),
    ).toBe('PUESTO_NO_OTORGABLE');
    expect(sinCuenta.filas('autorizaciones_descuento')).toHaveLength(0);

    const conCuenta = baseDe({ giro: 'restaurante', valores: SOBRE_EL_TOPE });
    const { resultado } = pedir(conCuenta, 'cajero', {
      descuentoCentavos: 2_000,
      autorizacion: autorizacion({ cuenta: CARRITO_MOSTRADOR }),
    });
    expect((await resultado).autorizadoPor).toBe(GERENTE);
  });

  it('mostrador «sobre el tope», no atada (como hoy): sin cuenta vale, con la de esta orden vale, con otra no', async () => {
    const libre = baseDe({ valores: SOBRE_EL_TOPE });
    expect(
      (await pedir(libre, 'cajero', { descuentoCentavos: 500 }).resultado).autorizadoPor,
    ).toBeNull();

    const sinCuenta = baseDe({ valores: SOBRE_EL_TOPE });
    expect(
      (
        await pedir(sinCuenta, 'cajero', {
          descuentoCentavos: 2_000,
          autorizacion: autorizacion(),
        }).resultado
      ).autorizadoPor,
    ).toBe(GERENTE);

    const otra = baseDe({ valores: SOBRE_EL_TOPE });
    expect(
      await fallo(
        pedir(otra, 'cajero', {
          descuentoCentavos: 2_000,
          autorizacion: autorizacion({ cuenta: OTRA_ORDEN }),
        }).resultado,
      ),
    ).toBe('PUESTO_NO_OTORGABLE');
  });

  describe('mostrador «siempre», no atada (EL CASO QUE FALLABA)', () => {
    it.each([
      ['tienda', 'tienda'],
      ['cafetería', 'cafeteria'],
      ['ferretería', 'ferreteria'],
      ['estética', 'estetica'],
    ])('%s: todo descuento pide firma, y la firma SIN cuenta vale', async (_n, giro) => {
      gastadas.nonces.length = 0;
      const sola = baseDe({ giro, valores: SIEMPRE });
      expect(await fallo(pedir(sola, 'cajero', { descuentoCentavos: 100 }).resultado)).toBe(
        'PUESTO_NO_OTORGABLE',
      );

      const base = baseDe({ giro, valores: SIEMPRE });
      const { resultado } = pedir(base, 'cajero', {
        descuentoCentavos: 2_000,
        autorizacion: autorizacion(),
      });
      expect((await resultado).autorizadoPor).toBe(GERENTE);
      expect(gastadas.nonces).toEqual(['abcdef0123456789']);
      // El tope propio de quien pide es CERO en «siempre»: nadie descuenta solo.
      expect(base.filas('autorizaciones_descuento')[0]).toMatchObject({
        tope_centavos: 0n,
        tope_bp: 0,
        descuento_centavos: 2_000n,
      });
    });

    it('sin cuenta sigue atada al monto, a la persona y a esta orden: otro monto, otra orden, otra cosa, otra persona, sin monto o ya gastada, no', async () => {
      for (const mala of [
        autorizacion({ monto: '1999' }),
        autorizacion({ cuenta: OTRA_ORDEN }),
        autorizacion({ para: 'cajon' }),
        autorizacion({ solicita: OTRA_CAJERA }),
      ]) {
        const base = baseDe({ valores: SIEMPRE });
        const { resultado } = pedir(base, 'cajero', {
          descuentoCentavos: 2_000,
          autorizacion: mala,
        });
        expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
        expect(base.filas('autorizaciones_descuento')).toHaveLength(0);
      }
      const sinMonto = firmarAutorizacion(
        {
          org: ORG,
          supervisor: GERENTE,
          rol: 'gerente',
          solicita: EMPLEO,
          exp: Math.floor(AHORA.getTime() / 1000) + 120,
          n: 'sin-monto-0002',
          para: 'descuento',
        },
        SECRETO,
      );
      const base = baseDe({ valores: SIEMPRE });
      expect(
        await fallo(
          pedir(base, 'cajero', { descuentoCentavos: 2_000, autorizacion: sinMonto }).resultado,
        ),
      ).toBe('PUESTO_NO_OTORGABLE');

      gastadas.fallar = true;
      try {
        const usada = baseDe({ valores: SIEMPRE });
        await expect(
          pedir(usada, 'cajero', { descuentoCentavos: 2_000, autorizacion: autorizacion() })
            .resultado,
        ).rejects.toMatchObject({ codigo: 'AUTORIZACION_USADA' });
      } finally {
        gastadas.fallar = false;
      }
    });

    it('el tope de quien autoriza cubre todo: un gerente (30 %) no firma el 40 %', async () => {
      const base = baseDe({ valores: SIEMPRE });
      const { resultado } = pedir(base, 'cajero', {
        descuentoCentavos: 4_000,
        autorizacion: autorizacion({ monto: '4000' }),
      });
      expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    });

    it('un negocio que no se encuentra cae en lo estricto: la firma sin cuenta no vale', async () => {
      const base = crearBaseFalsa(
        {
          organizaciones: [],
          ordenes: [ordenDeMostrador('borrador')],
          orden_lineas: [linea({ orden_id: CARRITO_MOSTRADOR })],
          topes_descuento: topes(),
          autorizaciones_descuento: [],
          configuracion: [],
        },
        { predeterminados: PREDETERMINADOS },
      );
      const { resultado } = pedir(base, 'cajero', {
        descuentoCentavos: 2_000,
        autorizacion: autorizacion(),
      });
      expect(await fallo(resultado)).toBe('PUESTO_NO_OTORGABLE');
    });
  });
});
