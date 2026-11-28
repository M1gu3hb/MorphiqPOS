import 'server-only';

import {
  ErrorDominio,
  PAQUETES_MOSTRADOR,
  plantillaDeOrganizacion,
  type Rol,
} from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { diasHastaLaVisita, sugerirPedido } from '@morphiqpos/domain/inventario';
import { sql } from 'kysely';
import { z } from 'zod';

import { alcanceDelCorte } from './alcance-del-corte.ts';
import { totalDeLasCancelacionesDelCorte, type TotalDeCancelaciones } from './cancelaciones.ts';
import { sinCostosSiNoLosVe } from './sin-costos.ts';
import { definirComando } from '../../definicion.ts';
import * as consultas from './consultas.ts';
import { devolucionesDelCorte, type DevolucionDelCorte } from './devoluciones.ts';
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
import * as mostrador from './extras-mostrador.ts';
import * as salon from './extras-salon.ts';
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
=======
import { ventasDelDiaConVariasCajas, type VentasDelDia } from './ventas-del-dia.ts';
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
import * as extras from './extras.ts';
import { retirosConPinDelCorte, type RetiroConPinDelCorte } from './retiros-con-pin.ts';
import { opcionesVendidas, type OpcionVendida } from './opciones-vendidas.ts';

/**
 * LA HOJA DEL CORTE (F-234, C.6 de la 2.4): todo lo que su PDF enseña, en una lectura.
 *
 * Las pantallas nuevas sólo exportaban CSV y el restaurante decía «descargar el PDF del
 * cierre» sin que existiera generador. Cada `02-DINERO-Y-CAJA.md` §9.3 describe su corte
 * sección por sección; éste es el dato de todas, y la pantalla de cada giro arma SU
 * documento con él (`apps/web/src/corte/`).
 *
 * ── Quién ve costos ──────────────────────────────────────────────────────
 * Dirección siempre; el cajero sólo si el negocio encendió `mostrar_costos_a_caja`. El
 * resto recibe los costos en nulo y el documento sale sin utilidad ni insumos, que es el
 * `sinCostos` del corte de Miguel. Cocina no entra: no es un rol de caja.
 *
 * ── Qué no hace ──────────────────────────────────────────────────────────
 * No calcula el esperado: lo lee de la sesión, que lo guardó al cerrar (D-16). Un corte
 * abierto lo trae en nulo y el documento lo dice.
 */

const ROLES_DE_CAJA = ['cajero', 'gerente', 'administrador', 'dueno'] as const;
const VEN_COSTOS: readonly Rol[] = ['dueno', 'administrador', 'gerente'];
const SELLOS_POR_PREMIO_POR_OMISION = 5;

export const entradaHojaDelCorte = z.object({ sesionCajaId: z.uuid() });

export interface NegocioDelCorte {
  readonly nombre: string;
  readonly direccion: string | null;
  readonly telefono: string | null;
  readonly correo: string | null;
  readonly rfc: string | null;
  readonly logoUrl: string | null;
  readonly marca: string;
  readonly pie: string | null;
  readonly descargarAlCerrar: boolean;
  /**
   * La tasa de la terminal bancaria, en puntos base SIN IVA, o nula si no se declaró. Con ella
   * el corte ESTIMA la comisión —y lo rotula—; sin ella no la inventa (C.10 de la 2.4).
   */
  readonly comisionTerminalBp: number | null;
}

/**
 * Una fila con su COSTO ocultable: `null` para quien no ve costos. El servidor lo
 * quita; esconderlo sólo en la pantalla dejaba el costo en la respuesta (auditoría
 * de la 2.4: merma de barra, consumo de la casa, sellos, garantías y el margen
 * objetivo llegaban completos a un cajero sin permiso).
 */
type ConCostoOculto<T extends { readonly costoCentavos: string }> = Omit<T, 'costoCentavos'> & {
  readonly costoCentavos: string | null;
};

export type ExtrasDelCorte =
  | {
      readonly plantilla: 'restaurante';
      readonly propinasPorMesero: readonly extras.PropinaDeMesero[];
    }
  | {
      readonly plantilla: 'cafeteria';
      readonly canales: readonly extras.VentaPorCanal[];
      readonly consumoPorCanal: readonly extras.ConsumoDelCanal[];
      readonly modificadores: readonly extras.ModificadorUsado[];
      readonly reparto: readonly extras.ParteDelReparto[];
      readonly mermaDeBarra: readonly ConCostoOculto<extras.MermaDeBarra>[];
      readonly consumoDeLaCasa: readonly ConCostoOculto<extras.ConsumoDeLaCasa>[];
      readonly sellos: Omit<
        extras.SellosDelTurno,
        'costoCanjesCentavos' | 'costoPremioCentavos'
      > & {
        readonly sellosPorPremio: number;
        readonly costoCanjesCentavos: string | null;
        readonly costoPremioCentavos: string | null;
      };
      readonly noRecogidos: readonly (Omit<extras.NoRecogido, 'costoCentavos'> & {
        readonly costoCentavos: string | null;
      })[];
    }
  | {
      readonly plantilla: 'tienda' | 'ferreteria';
      readonly cartera: mostrador.Cartera;
      readonly saldosMasViejos: readonly mostrador.SaldoViejo[];
      readonly cobrosDeCartera: readonly mostrador.CobroDeCartera[];
      readonly terceros: readonly mostrador.OperacionDeTerceros[];
      readonly salioSinCobrarse: readonly mostrador.SalioSinCobrarse[];
      readonly materialCortado: readonly mostrador.MaterialCortado[];
      readonly turnos: readonly mostrador.TurnoDelDia[];
      readonly compras: readonly mostrador.CompraDelDia[];
      readonly cuentasPorPagar: readonly mostrador.CuentaPorPagar[];
      readonly deudaConProveedoresCentavos: string;
      readonly garantias: readonly ConCostoOculto<mostrador.GarantiaAbierta>[];
      readonly autorizaciones: readonly mostrador.Autorizacion[];
      readonly faltantes: readonly (Omit<mostrador.Faltante, 'costoCentavos'> & {
        readonly costoCentavos: string | null;
      })[];
      readonly servicios: readonly mostrador.ServicioDeMostrador[];
    }
  | {
      readonly plantilla: 'estetica';
      readonly profesionales: readonly salon.LiquidacionDeProfesional[];
      readonly agenda: readonly salon.CitasDelDia[];
      readonly manana: readonly salon.CitaDeManana[];
      readonly anticipos: salon.AnticiposDelDia;
      readonly cabina: readonly (Omit<salon.ProductoDeCabina, 'costoCentavos'> & {
        readonly costoCentavos: string | null;
      })[];
      readonly serviciosSinFormula: number;
      readonly cortesias: readonly salon.CortesiaORehecho[];
      readonly contrapartidas: readonly salon.ContrapartidaDeComision[];
      readonly paquetes: salon.PaquetesDelDia;
    };

export interface HojaDelCorte {
  readonly verCostos: boolean;
  readonly negocio: NegocioDelCorte;
  readonly sesion: consultas.SesionDelCorte;
  /**
   * DP-13.2 · Hasta cuándo cuenta: el cierre, o, con la caja abierta, la hora en que se leyó. Un
   * corte parcial leído después cambia, y la hoja lo dice (`parcial`).
   */
  readonly corteHasta: Date;
  readonly parcial: boolean;
  /**
   * De qué cancelaciones habla (`alcance-del-corte.ts`): sólo las de las cuentas de esta caja, o,
   * en el Cierre del día, todas las de la sucursal desde el anterior.
   */
  readonly alcanceDeCancelaciones: 'caja' | 'dia';
  readonly movimientos: readonly consultas.MovimientoAgrupado[];
  /**
   * DP-15.1 · Cada ajuste del cajón con su motivo y quién lo hizo: lo que el corte «espera» por un
   * ajuste no es dinero que pasó, y no debe esconderse dentro del renglón agrupado.
   */
  readonly ajustes: readonly consultas.AjusteDelCorte[];
  /** DP-16 · Los retiros que llevaron el PIN de un gerente, con quién lo autorizó. */
  readonly retirosConPin: readonly RetiroConPinDelCorte[];
  readonly conteo: readonly consultas.PiezasContadas[];
  readonly metodos: readonly consultas.VentasPorMetodo[];
  /**
   * DP-15 (QA, J-H6) · Sólo en el corte que cierra un día de VARIAS cajas: las ventas de todas las
   * de su ventana. `resumen` sigue siendo el de esta caja (DP-D50).
   */
  readonly ventasDelDia: VentasDelDia | null;
  readonly resumen: Omit<consultas.ResumenDeVentas, 'costoCentavos' | 'costoConocidoCentavos'> & {
    readonly costoCentavos: string | null;
    readonly costoConocidoCentavos: string | null;
  };
  readonly ventas: readonly consultas.VentaDelDetalle[];
  readonly productos: readonly (Omit<
    consultas.ProductoVendido,
    'costoCentavos' | 'margenObjetivoBp'
  > & {
    readonly costoCentavos: string | null;
    /** Con el precio, el margen objetivo DA el costo: se oculta igual. */
    readonly margenObjetivoBp: number | null;
  })[];
  /** DP-16 · Las opciones cobradas: cuántas veces salió cada una y cuánto sumó o restó. */
  readonly opciones: readonly OpcionVendida[];
  readonly porPersona: readonly consultas.VentasDePersona[];
  readonly gastos: readonly consultas.GastoDelCorte[];
  /** DP-21 · Bloque 11 · Cada gasto y compra pagados del cajón: su suma es el renglón de la cascada. */
  readonly pagadosDeLaCaja: readonly consultas.PagadoDeLaCaja[];
  readonly cancelaciones: readonly consultas.Cancelacion[];
  /**
   * DP-14.6 · TODAS las cancelaciones del corte, contadas y sumadas en SQL: la lista de arriba tiene
   * tope de filas y, si no cupieron, el corte lo dice («se muestran X de N») en vez de cortar callado.
   */
  readonly cancelacionesTotal: TotalDeCancelaciones;
  /**
   * Lo devuelto EN ESTA CAJA, de ventas de hoy o de otro día: resta de la venta del día en
   * que se hace. El costo de lo que regresó al almacén sólo para quien ve costos.
   */
  readonly devoluciones: readonly (Omit<DevolucionDelCorte, 'costoDevueltoCentavos'> & {
    readonly costoDevueltoCentavos: string | null;
  })[];
  readonly descuentosPorUsuario: readonly consultas.DescuentoDeUsuario[];
  readonly alertas: readonly AlertaDelCorte[];
  /** Consumo teórico de insumo. `null` para quien no ve costos. */
  readonly insumos: readonly consultas.InsumoConsumido[] | null;
  readonly salidasSinVenta: readonly (Omit<consultas.SalidaSinVenta, 'costoCentavos'> & {
    readonly costoCentavos: string | null;
  })[];
  readonly extras: ExtrasDelCorte;
}

export const hojaDelCorte = definirComando<Transaccion, typeof entradaHojaDelCorte, HojaDelCorte>({
  nombre: 'caja.hoja_del_corte',
  entidad: 'sesion_caja',
  escribe: false,
  roles: [...ROLES_DE_CAJA],
  paquetes: PAQUETES_MOSTRADOR,
  sucursal: { sesionCajaId: 'sesiones_caja' },
  entrada: entradaHojaDelCorte,
  async ejecutar(ctx, entrada) {
    const { organizacionId, rol } = ctx.ambito;
    const { tx } = ctx;

    const sesion = await ctx.paso('leer_sesion', () =>
      consultas.leerSesion(tx, organizacionId, entrada.sesionCajaId),
    );
    // Una sesión de otro negocio se ve igual que una que no existe.
    if (sesion === null) {
      throw new ErrorDominio('PUENTE_NO_ENCONTRADO', 'Ese corte no existe en este negocio.');
    }
    const crudo = await ctx.paso('leer_negocio', () => consultas.leerNegocio(tx, organizacionId));
    const valores = objetoDe(crudo.valores);
    const plantilla = plantillaDeOrganizacion(crudo.giro, crudo.paquete);
    const verCostos =
      VEN_COSTOS.includes(rol) || (rol === 'cajero' && valores['mostrar_costos_a_caja'] === true);

    const id = sesion.id;
    // Todo lo que se lee por ventana se lee hasta el MISMO instante: el cierre, o este momento.
    const alcance = await ctx.paso('leer_alcance', () =>
      alcanceDelCorte(tx, organizacionId, id, ctx.ahora),
    );
    if (alcance === null) {
      throw new ErrorDominio('PUENTE_NO_ENCONTRADO', 'Ese corte no existe en este negocio.');
    }
    const ventana = { ...sesion, cerradaEn: alcance.hasta };
    const [
      movimientos,
      ajustes,
      retirosConPin,
      conteo,
      metodos,
      resumen,
      ventas,
      productos,
      opciones,
      porPersona,
      gastos,
      pagadosDeLaCaja,
    ] = await ctx.paso('leer_tronco', () =>
      Promise.all([
        consultas.movimientosPorTipo(tx, organizacionId, id),
        consultas.ajustesDelCorte(tx, organizacionId, id),
        retirosConPinDelCorte(tx, organizacionId, id),
        consultas.conteoDelCierre(tx, organizacionId, id),
        consultas.ventasPorMetodo(tx, organizacionId, id),
        consultas.resumenDeVentas(tx, organizacionId, id),
        consultas.detalleDeVentas(tx, organizacionId, id),
        consultas.productosVendidos(tx, organizacionId, id),
        opcionesVendidas(tx, organizacionId, id),
        consultas.ventasPorPersona(tx, organizacionId, id),
        consultas.gastosDelCorte(tx, organizacionId, id),
        consultas.pagadosDeLaCaja(tx, organizacionId, id),
      ]),
    );
    const [
      cancelaciones,
      cancelacionesTotal,
      descuentosPorUsuario,
      alertas,
      insumos,
      salidas,
      devoluciones,
    ] = await ctx.paso('leer_control', () =>
      Promise.all([
        consultas.cancelacionesDelCorte(tx, organizacionId, alcance),
        totalDeLasCancelacionesDelCorte(tx, organizacionId, alcance),
        consultas.descuentosPorUsuario(tx, organizacionId, id),
        consultas.alertasDeInventario(tx, organizacionId, alcance.hasta),
        consultas.insumosConsumidos(tx, organizacionId, id),
        consultas.salidasSinVenta(tx, organizacionId, alcance),
        devolucionesDelCorte(tx, organizacionId, id),
      ]),
    );
    const delGiro = await ctx.paso('leer_extras', () =>
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
      extrasDe(
        tx,
        organizacionId,
        plantilla,
        sesion,
        valores,
        verCostos,
        sesion.cerradaEn ?? ctx.ahora,
      ),
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
      extrasDe(tx, organizacionId, plantilla, sesion),
=======
      extrasDe(tx, organizacionId, plantilla, ventana),
    );
    const delDia = await ctx.paso('leer_ventas_del_dia', () =>
      ventasDelDiaConVariasCajas(tx, organizacionId, alcance),
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
    );

    // La última pasada: sin un solo costo para quien no los ve, por campo que se
    // olvidara arriba (`sin-costos.ts`).
    return sinCostosSiNoLosVe(
      {
        verCostos,
        negocio: negocioDe(crudo.nombre, valores, sesion),
        sesion,
        corteHasta: alcance.hasta,
        parcial: sesion.cerradaEn === null,
        alcanceDeCancelaciones: alcance.cierraElDia ? 'dia' : 'caja',
        movimientos,
        ajustes,
        retirosConPin,
        conteo,
        metodos,
        ventasDelDia: delDia,
        resumen: {
          ...resumen,
          costoCentavos: verCostos ? resumen.costoCentavos : null,
          costoConocidoCentavos: verCostos ? resumen.costoConocidoCentavos : null,
        },
        ventas,
        productos: productos.map((p) => ({
          ...p,
          costoCentavos: verCostos ? p.costoCentavos : null,
          margenObjetivoBp: verCostos ? p.margenObjetivoBp : null,
        })),
        opciones,
        porPersona,
        gastos,
        pagadosDeLaCaja,
        cancelaciones,
        cancelacionesTotal,
        devoluciones: devoluciones.map((d) => ({
          ...d,
          costoDevueltoCentavos: verCostos ? d.costoDevueltoCentavos : null,
        })),
        descuentosPorUsuario,
        alertas: alertas.map((a) =>
          alertaDelCorte(verCostos ? a : { ...a, costoUnitarioCentavos: null }, alcance.hasta),
        ),
        insumos: verCostos ? insumos : null,
        salidasSinVenta: salidas.map((s) => ({
          ...s,
          costoCentavos: verCostos ? s.costoCentavos : null,
        })),
        extras: delGiro,
      },
      verCostos,
    );
  },
});

/** Días de colchón sobre la visita del proveedor: el mismo del sugerido de compras. */
const DIAS_DE_COLCHON = 1;

export interface AlertaDelCorte extends consultas.Alerta {
  readonly diasHastaLaVisita: number | null;
  /** Presentaciones de compra que sugiere el mismo cálculo de «Entradas». */
  readonly presentacionesSugeridas: number;
  /** Cuántos días alcanza lo que queda al ritmo de un día como hoy. `null` sin consumo. */
  readonly diasQueAlcanza: number | null;
}

/**
 * Qué pedir y cuánto alcanza, con las MISMAS funciones del sugerido de compras
 * (`abarrotes/sugerencia.ts`): dos pantallas que dijeran cifras distintas para el mismo
 * insumo serían dos verdades.
 */
export function alertaDelCorte(alerta: consultas.Alerta, ahora: Date): AlertaDelCorte {
  const visita = diasHastaLaVisita(alerta.diaVisita ?? [], ahora);
  const factor =
    alerta.factorCompra !== null && Number(alerta.factorCompra) > 0 ? alerta.factorCompra : '1';
  const sugerencia = sugerirPedido({
    existenciaBase: alerta.existencia,
    stockMinimo: alerta.minimo,
    ventaDelPeriodoBase: alerta.ventaDeCatorceDias,
    diasDelPeriodo: 14,
    diasDeCobertura: (visita ?? 7) + DIAS_DE_COLCHON,
    factorCompra: factor,
  });
  const diario = Number(alerta.consumoDelMismoDia);
  return {
    ...alerta,
    diasHastaLaVisita: visita,
    presentacionesSugeridas: sugerencia.presentacionesSugeridas,
    diasQueAlcanza: diario > 0 ? Math.floor(Number(alerta.existencia) / diario) : null,
  };
}

async function extrasDe(
  tx: Transaccion,
  organizacionId: string,
  plantilla: string,
  sesion: consultas.SesionDelCorte,
  valores: Readonly<Record<string, unknown>>,
  verCostos: boolean,
  ahora: Date,
): Promise<ExtrasDelCorte> {
  const id = sesion.id;
  const costo = (centavos: string): string | null => (verCostos ? centavos : null);
  if (plantilla === 'restaurante') {
    return {
      plantilla,
      propinasPorMesero: await extras.propinasPorMesero(tx, organizacionId, id),
    };
  }
  if (plantilla === 'cafeteria') {
    const [canales, consumoPorCanal, modificadores, reparto, mermaDeBarra, consumoDeLaCasa] =
      await Promise.all([
        extras.ventasPorCanal(tx, organizacionId, id),
        extras.consumoPorCanal(tx, organizacionId, id),
        extras.modificadoresUsados(tx, organizacionId, id),
        extras.repartoDelBote(tx, organizacionId, id),
        extras.mermaDeBarra(tx, organizacionId, id),
        extras.consumoDeLaCasa(tx, organizacionId, sesion),
      ]);
    const [sellos, noRecogidos] = await Promise.all([
      extras.sellosDelTurno(tx, organizacionId, sesion),
      extras.noRecogidos(tx, organizacionId, sesion),
    ]);
    const porPremio = valores['sellos_por_premio'];
    return {
      plantilla,
      canales,
      consumoPorCanal,
      modificadores,
      reparto,
      mermaDeBarra: mermaDeBarra.map((m) => ({ ...m, costoCentavos: costo(m.costoCentavos) })),
      consumoDeLaCasa: consumoDeLaCasa.map((c) => ({
        ...c,
        costoCentavos: costo(c.costoCentavos),
      })),
      sellos: {
        ...sellos,
        costoCanjesCentavos: costo(sellos.costoCanjesCentavos),
        costoPremioCentavos: costo(sellos.costoPremioCentavos),
        sellosPorPremio:
          typeof porPremio === 'number' && porPremio > 0
            ? porPremio
            : SELLOS_POR_PREMIO_POR_OMISION,
      },
      noRecogidos: noRecogidos.map((n) => ({ ...n, costoCentavos: costo(n.costoCentavos) })),
    };
  }
  if (plantilla === 'estetica') {
    const dia = await limitesDelDia(tx, organizacionId, sesion.abiertaEn);
    const [profesionales, agenda, manana, anticipos, cabina] = await Promise.all([
      salon.liquidacionPorProfesional(tx, organizacionId, sesion),
      salon.agendaDelDia(tx, organizacionId, sesion.sucursalId, dia.hoy, dia.manana),
      salon.citasDeManana(tx, organizacionId, sesion.sucursalId, dia.manana, dia.pasado),
      salon.anticiposDelDia(tx, organizacionId, id, sesion),
      salon.productoDeCabina(tx, organizacionId, sesion),
    ]);
    const [serviciosSinFormula, cortesias, contrapartidas, paquetes] = await Promise.all([
      salon.serviciosSinFormula(tx, organizacionId, sesion),
      salon.cortesiasYRehechos(tx, organizacionId, sesion),
      salon.contrapartidasDeComision(tx, organizacionId, sesion),
      salon.paquetesDelDia(tx, organizacionId, sesion),
    ]);
    return {
      plantilla,
      profesionales,
      agenda,
      manana,
      anticipos,
      cabina: cabina.map((c) => ({ ...c, costoCentavos: costo(c.costoCentavos) })),
      serviciosSinFormula,
      cortesias,
      contrapartidas,
      paquetes,
    };
  }
  const [cartera, saldosMasViejos, cobrosDeCartera, terceros, salioSinCobrarse, materialCortado] =
    await Promise.all([
      mostrador.carteraDelDia(tx, organizacionId, sesion),
      mostrador.saldosMasViejos(tx, organizacionId, sesion),
      mostrador.cobrosDeCartera(tx, organizacionId, id),
      mostrador.operacionesDeTerceros(tx, organizacionId, id),
      mostrador.salioSinCobrarse(tx, organizacionId, sesion),
      mostrador.materialCortado(tx, organizacionId, sesion),
    ]);
  const [turnos, compras, cuentasPorPagar, deuda, garantias, autorizaciones, faltantes, servicios] =
    await Promise.all([
      mostrador.turnosDelDia(tx, organizacionId, id),
      mostrador.comprasDelDia(tx, organizacionId, sesion),
      mostrador.cuentasPorPagar(tx, organizacionId, ahora),
      mostrador.deudaConProveedores(tx, organizacionId),
      mostrador.garantiasAbiertas(tx, organizacionId, ahora),
      mostrador.autorizacionesDelDia(tx, organizacionId, sesion),
      mostrador.faltantesDelConteo(tx, organizacionId, sesion),
      mostrador.serviciosDeMostrador(tx, organizacionId, id),
    ]);
  return {
    plantilla: plantilla === 'ferreteria' ? 'ferreteria' : 'tienda',
    cartera,
    saldosMasViejos,
    cobrosDeCartera,
    terceros,
    salioSinCobrarse,
    materialCortado,
    turnos,
    compras,
    cuentasPorPagar,
    deudaConProveedoresCentavos: deuda,
    garantias: garantias.map((g) => ({ ...g, costoCentavos: costo(g.costoCentavos) })),
    autorizaciones,
    faltantes: faltantes.map((f) => ({ ...f, costoCentavos: costo(f.costoCentavos) })),
    servicios,
  };
}

/** El día del negocio en su zona horaria: hoy, mañana y pasado, a medianoche local. */
async function limitesDelDia(
  tx: Transaccion,
  organizacionId: string,
  instante: Date,
): Promise<{ readonly hoy: Date; readonly manana: Date; readonly pasado: Date }> {
  const { rows } = await sql<{ hoy: Date; manana: Date; pasado: Date }>`
    select (date_trunc('day', ${instante}::timestamptz at time zone o.zona_horaria)
              at time zone o.zona_horaria)                                    as "hoy",
           ((date_trunc('day', ${instante}::timestamptz at time zone o.zona_horaria) + interval '1 day')
              at time zone o.zona_horaria)                                    as "manana",
           ((date_trunc('day', ${instante}::timestamptz at time zone o.zona_horaria) + interval '2 day')
              at time zone o.zona_horaria)                                    as "pasado"
      from organizaciones o
     where o.id = ${organizacionId}
  `.execute(tx);
  const fila = rows[0];
  if (fila === undefined) throw new Error('La organización del corte no existe.');
  return fila;
}

function objetoDe(valor: unknown): Readonly<Record<string, unknown>> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}

function textoDe(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : null;
}

/**
 * Los datos del encabezado. El nombre es el de `organizaciones`, como en toda la
 * facturación; dirección y teléfono caen a los de la sucursal si la configuración no los
 * trae, porque un corte sin de quién es no se puede mandar al contador.
 */
export function negocioDe(
  nombre: string,
  valores: Readonly<Record<string, unknown>>,
  sesion: Pick<consultas.SesionDelCorte, 'sucursalDireccion' | 'sucursalTelefono'>,
): NegocioDelCorte {
  return {
    nombre,
    direccion: textoDe(valores['direccion']) ?? sesion.sucursalDireccion,
    telefono: textoDe(valores['telefono']) ?? sesion.sucursalTelefono,
    correo: textoDe(valores['correo']),
    rfc: textoDe(valores['rfc']),
    logoUrl: textoDe(valores['logo_pdf_url']) ?? textoDe(valores['logo_url']),
    marca: textoDe(valores['platform_brand']) ?? 'POS Don Poncho',
    // DP-21 · Bloque 14: el «Texto legal o pie general» (`footer_text`) sale en el pie del corte, antes
    // del pie de los PDF.
    pie:
      [textoDe(valores['footer_text']), textoDe(valores['pdf_footer'])]
        .filter((parte): parte is string => parte !== null)
        .join(' · ') || null,
    descargarAlCerrar: valores['descargar_pdf_corte_auto'] !== false,
    comisionTerminalBp: tasaDe(valores['comision_terminal_bp']),
  };
}

function tasaDe(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 0 && valor <= 1000
    ? valor
    : null;
}
