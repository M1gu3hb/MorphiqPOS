/**
 * LA HOJA DEL CORTE, como la lee el navegador (C.6 de la 2.4, F-234).
 *
 * `caja.hoja_del_corte` devuelve el dato; aquí se arma el DOCUMENTO: una lista de
 * secciones en el orden que pide el `02-DINERO-Y-CAJA.md` §9.3 de cada giro. Es puro —ni
 * React ni red— para que el orden, lo que se omite y cada cuenta se prueben sin navegador.
 *
 * Tres reglas de los cinco documentos, que se cumplen aquí y no en cada giro:
 *   1 · «Ninguna sección en cero»: una tabla sin filas no aparece.
 *   2 · «Lo que es estimación se rotula como estimación»: el consumo teórico de insumo.
 *   3 · Los costos sólo si el servidor los mandó (`verCostos`): sin ellos, ni utilidad ni
 *       margen, y no se inventa un cero.
 */

import { RENGLON_DE_COMPRAS_Y_GASTOS } from '@morphiqpos/domain/gastos';
import { folioVisible } from '@morphiqpos/domain/venta';
import { nombreVisibleDelNegocio } from '../marca/nombre-visible.ts';
import { NOMBRE_DEL_CANAL } from './canales.ts';
import { textoDeLaLinea } from './linea-de-venta.ts';
import {
  RECETA_INCOMPLETA,
  SIN_RECETA,
  notaDeLasVentasConRecetaIncompleta,
  notaDeLasVentasSinReceta,
} from '../restaurante/margen-de-las-ventas.ts';

// ── Lo que llega del servidor (importes en centavos, como texto de bigint) ──────────

export interface SesionDeLaHoja {
  readonly id: string;
  readonly serie: string;
  readonly folio: string | null;
  /**
   * DP-21 · El folio ya como se lee, con el prefijo del negocio («CC-2» o «DPC-0102»): lo arma el
   * servidor con `folioVisible`, igual que los folios de todas las filas de la hoja.
   */
  readonly folioVisible?: string | null;
  readonly estado: string;
  readonly turno: string | null;
  readonly abiertaEn: string;
  readonly cerradaEn: string | null;
  readonly notasApertura: string | null;
  readonly notasCierre: string | null;
  readonly fondoInicialCentavos: string;
  readonly fondoEsperadoCentavos: string;
  readonly fondoMonedasCentavos: string;
  readonly fondoChicosCentavos: string;
  readonly fondoGrandesCentavos: string;
  readonly contadoCentavos: string | null;
  readonly retiradoCentavos: string | null;
  readonly esperadoCentavos: string | null;
  readonly diferenciaCentavos: string | null;
  readonly boteContadoCentavos: string | null;
  readonly saldoRecargasAperturaCentavos: string;
  readonly saldoRecargasCierreCentavos: string | null;
  readonly terminal: string | null;
  readonly sucursal: string;
  readonly abrio: string | null;
  readonly cerro: string | null;
}

export interface NegocioDeLaHoja {
  readonly nombre: string;
  readonly direccion: string | null;
  readonly telefono: string | null;
  readonly correo: string | null;
  readonly rfc: string | null;
  readonly logoUrl: string | null;
  readonly marca: string;
  readonly pie: string | null;
  readonly descargarAlCerrar: boolean;
  /** La tasa de la terminal en puntos base SIN IVA; nula si el negocio no la declaró. */
  readonly comisionTerminalBp: number | null;
}

/** DP-17 · Las cuentas del día por canal: `llevar` es para llevar; lo demás, mesas. */
export interface CanalDelDia {
  readonly grupo: 'mesas' | 'llevar';
  readonly cuentas: number;
  readonly totalCentavos: string;
}

/** «Mesas (12)», «Para llevar (2)»: la etiqueta del canal con sus cuentas. */
export const etiquetaDelCanal = (c: CanalDelDia): string =>
  `${c.grupo === 'llevar' ? 'Para llevar' : 'Mesas'} (${String(c.cuentas)})`;

/** DP-25 · Un pago de una venta del corte, como lo manda el servidor (`detalleDeVentas`). */
export interface PagoDeLaHoja {
  readonly id: string;
  readonly metodo: string;
  readonly montoCentavos: string;
  readonly propinaCentavos: string;
  readonly recibidoCentavos: string | null;
  readonly cambioCentavos: string;
  readonly estado: string;
  readonly creadoEn: string;
}

export interface HojaDelServidor {
  readonly verCostos: boolean;
  readonly negocio: NegocioDeLaHoja;
  readonly sesion: SesionDeLaHoja;
  readonly movimientos: readonly { tipo: string; montoCentavos: string; cuantos: number }[];
  /** DP-15.1 · Cada ajuste del cajón, con su motivo y quién lo hizo (`consultas.ajustesDelCorte`). */
  readonly ajustes: readonly {
    movimientoId: string;
    montoCentavos: string;
    motivo: string | null;
    quien: string | null;
    registradoEn: string;
  }[];
  /** DP-16 · Los retiros que llevaron el PIN de un gerente (`retirosConPinDelCorte`). */
  readonly retirosConPin?: readonly {
    movimientoId: string;
    montoCentavos: string;
    motivo: string | null;
    quien: string | null;
    autorizo: string | null;
    registradoEn: string;
  }[];
  /** DP-16 · Las opciones cobradas (`opcionesVendidas`); un servidor viejo no las manda. */
  readonly opciones?: readonly {
    grupo: string;
    opcion: string;
    veces: string;
    importeCentavos: string;
  }[];
  readonly conteo: readonly { denominacionCentavos: string; piezas: number }[];
  readonly metodos: readonly {
    metodo: string;
    ventasCentavos: string;
    propinasCentavos: string;
    pagos: number;
  }[];
  /** DP-15 (QA, J-H6) · Sólo en el corte que cierra el día: las ventas de todas sus cajas. */
  readonly ventasDelDia?: {
    readonly cajas: number;
    readonly tickets: number;
    readonly totalCentavos: string;
    readonly propinasCentavos: string;
    readonly metodos: readonly {
      metodo: string;
      ventasCentavos: string;
      propinasCentavos: string;
      pagos: number;
    }[];
    /** DP-17 · Mesas y para llevar, opciones y retiros con PIN del DÍA (un servidor viejo no). */
    readonly canales?: readonly CanalDelDia[];
    readonly opciones?: HojaDelServidor['opciones'];
    readonly retirosConPin?: HojaDelServidor['retirosConPin'];
  } | null;
  readonly resumen: {
    readonly tickets: number;
    readonly totalCentavos: string;
    readonly descuentoCentavos: string;
    readonly impuestosCentavos: string;
    readonly costoCentavos: string | null;
    /**
     * DP-13.2 · La base del margen, del servidor (`caja/corte/costo-conocido.ts`): lo vendido y lo
     * que costó en las cuentas con costo completo, y cuántas quedaron fuera.
     */
    readonly ventaConCostoCentavos: string;
    readonly costoConocidoCentavos: string | null;
    readonly ventasSinReceta: number;
    readonly ventasRecetaIncompleta: number;
  };
  readonly ventas: readonly {
    folio: string | null;
    cobradaEn: string | null;
    mesa: string | null;
    nombrePedido: string | null;
    /** DP-16 · El número del pedido para llevar (un servidor viejo no lo manda). */
    numeroPedido?: number | null;
    cliente: string | null;
    canal: string;
    productos: string | null;
    /** DP-15 · Las líneas con su peso vendido: el detalle las dice igual que el visor. */
    lineas?: readonly LineaDeLaVenta[] | null;
    totalCentavos: string;
    pago: string | null;
    atendio: string | null;
    /** DP-25 · Cada pago, por separado y en el orden del cobro (un servidor viejo no los manda). */
    pagos?: readonly PagoDeLaHoja[] | null;
  }[];
  readonly productos: readonly ProductoDeLaHoja[];
  readonly porPersona: readonly {
    nombre: string | null;
    ventas: number;
    importeCentavos: string;
    lineas: number;
    descuentoCentavos: string;
  }[];
  readonly gastos: readonly {
    categoria: string;
    descripcion: string;
    metodo: string;
    montoCentavos: string;
  }[];
  /**
   * DP-21 · Bloque 11 · Cada gasto y compra de contado que salió del cajón (de los mismos
   * movimientos que el efectivo esperado), con lo que salió en positivo.
   */
  readonly pagadosDeLaCaja: readonly {
    origen: 'gasto' | 'compra' | 'movimiento';
    categoria: string | null;
    descripcion: string;
    montoCentavos: string;
  }[];
  /**
   * Las cuentas canceladas y los platillos anulados, con QUIÉN canceló (no quien cobraba) y
   * `perdida` si ya estaban preparados o entregados (DP-12.4). `perdidaCentavos` es lo que valía
   * lo ya hecho, nada más (DP-13.2). Las pinta `cancelaciones.ts`.
   */
  readonly cancelaciones: readonly {
    tipo: 'orden' | 'linea';
    folio: string | null;
    hora: string | null;
    usuario: string | null;
    motivo: string | null;
    producto: string | null;
    montoCentavos: string;
    mesa: string | null;
    perdidaCentavos: string;
    perdida: boolean;
    /** DP-D179 · Quién la autorizó con su PIN; nulo si no hizo falta (o un servidor viejo). */
    autorizo?: string | null;
  }[];
  /**
   * DP-14.6 · TODAS las cancelaciones del corte, contadas y sumadas en SQL. La lista de arriba tiene
   * tope de filas: si no cupieron, el corte lo dice. Opcional por las hojas de antes.
   */
  readonly cancelacionesTotal?: {
    cuantas: number;
    montoCentavos: string;
    perdidaCentavos: string;
  };
  /** DP-13.2 · Hasta cuándo cuenta: el cierre o, con la caja abierta, la hora de la lectura. */
  readonly corteHasta: string;
  readonly parcial: boolean;
  /** DP-13.2 · Las cancelaciones de las cuentas de esta caja, o todas las del día (Cierre). */
  readonly alcanceDeCancelaciones: 'caja' | 'dia';
  readonly descuentosPorUsuario: readonly {
    usuario: string | null;
    ventas: number;
    montoCentavos: string;
  }[];
  /** Lo devuelto en esta caja (178, 182): resta de la venta del día en que se hace. */
  readonly devoluciones: readonly {
    folio: string | null;
    devueltaEn: string;
    metodo: string;
    montoCentavos: string;
    motivo: string;
    quien: string | null;
    regresoAlInventario: boolean;
    costoDevueltoCentavos: string | null;
  }[];
  readonly alertas: readonly AlertaDeLaHoja[];
  readonly insumos:
    | readonly {
        nombre: string;
        cantidad: string;
        unidad: string;
        costoUnitarioCentavos: string;
        costoCentavos: string;
        tipoInsumo: string;
      }[]
    | null;
  readonly salidasSinVenta: readonly {
    tipo: string;
    motivo: string | null;
    nombre: string;
    cantidad: string;
    unidad: string;
    costoCentavos: string | null;
    quien: string | null;
  }[];
  readonly extras: ExtrasDelServidor;
}

export interface AlertaDeLaHoja {
  readonly nombre: string;
  readonly existencia: string;
  readonly minimo: string;
  readonly critico: string;
  readonly unidad: string;
  readonly proveedor: string | null;
  readonly ventaDeCatorceDias: string;
  readonly ventaDeNoventaDias: string;
  readonly costoUnitarioCentavos: string | null;
  readonly unidadCompra: string | null;
  readonly diasHastaLaVisita: number | null;
  readonly presentacionesSugeridas: number;
  readonly diasQueAlcanza: number | null;
}

export interface ProductoDeLaHoja {
  readonly nombre: string;
  readonly categoria: string | null;
  readonly lineas: number;
  readonly cantidad: string;
  readonly unidad: string;
  readonly totalCentavos: string;
  readonly costoCentavos: string | null;
  /** DP-13.2 · Cuántas de sus líneas se vendieron sin costo: sin receta, o receta incompleta. */
  readonly lineasSinCosto: number;
  /** DP-14.6-2 · De ésas, las que no tienen receta del todo (el resto: un insumo en cero). */
  readonly lineasSinReceta: number;
  readonly esServicio: boolean;
  readonly familia: string | null;
  readonly linea: string | null;
  readonly margenObjetivoBp: number | null;
  readonly vendio: string | null;
}

export type ExtrasDelServidor =
  | {
      readonly plantilla: 'restaurante';
      readonly propinasPorMesero: readonly {
        mesero: string | null;
        propinaCentavos: string;
        cuentas: number;
      }[];
    }
  | {
      readonly plantilla: 'cafeteria';
      readonly canales: readonly {
        canal: string;
        pedidos: number;
        unidades: string;
        importeCentavos: string;
      }[];
      readonly consumoPorCanal: readonly {
        canal: string;
        insumo: string;
        cantidad: string;
        unidad: string;
      }[];
      readonly modificadores: readonly { producto: string; opcion: string; veces: number }[];
      readonly reparto: readonly {
        persona: string | null;
        minutos: number | null;
        montoCentavos: string;
      }[];
      readonly mermaDeBarra: readonly {
        motivo: string | null;
        insumo: string;
        cantidad: string;
        unidad: string;
        /** `null` para quien no ve costos: el servidor lo quita (auditoría de la 2.4). */
        costoCentavos: string | null;
      }[];
      readonly consumoDeLaCasa: readonly {
        tipo: string;
        producto: string;
        cantidad: string;
        unidad: string;
        costoCentavos: string | null;
        autorizo: string | null;
        motivo: string;
      }[];
      readonly sellos: {
        readonly otorgados: number;
        readonly canjes: number;
        readonly costoCanjesCentavos: string | null;
        readonly sellosVivos: string;
        readonly clientesConSaldo: number;
        readonly costoPremioCentavos: string | null;
        readonly sellosPorPremio: number;
      };
      readonly noRecogidos: readonly {
        nombre: string;
        horaPrometida: string;
        totalCentavos: string;
        costoCentavos: string | null;
      }[];
    }
  | {
      readonly plantilla: 'tienda' | 'ferreteria';
      readonly cartera: {
        readonly otorgadoCentavos: string;
        readonly otorgados: number;
        readonly saldoCentavos: string;
        readonly vencidoCentavos: string;
        readonly clientesSobreLimite: number;
        readonly clientesBloqueados: number;
      };
      readonly saldosMasViejos: readonly { cliente: string; saldoCentavos: string; dias: number }[];
      readonly cobrosDeCartera: readonly {
        metodo: string;
        montoCentavos: string;
        abonos: number;
      }[];
      readonly terceros: readonly {
        tipo: string;
        operaciones: number;
        montoCentavos: string;
        comisionCentavos: string;
      }[];
      readonly salioSinCobrarse: readonly {
        tipo: 'remision' | 'nota_abierta';
        folio: string | null;
        cliente: string | null;
        firmo: string | null;
        importeCentavos: string;
      }[];
      readonly materialCortado: readonly {
        producto: string;
        cortes: number;
        medidaBase: string;
        mermaBase: string;
      }[];
      readonly turnos: readonly {
        folio: string;
        cortadoEn: string;
        responsable: string | null;
        contadoCentavos: string;
      }[];
      readonly compras: readonly {
        proveedor: string;
        totalCentavos: string;
        metodo: string | null;
        diasDeCredito: number | null;
        factura: string | null;
      }[];
      readonly cuentasPorPagar: readonly {
        proveedor: string;
        folio: string;
        venceEn: string;
        saldoCentavos: string;
      }[];
      readonly deudaConProveedoresCentavos: string;
      readonly garantias: readonly {
        producto: string;
        proveedor: string;
        piezas: number;
        estado: string;
        dias: number;
        costoCentavos: string | null;
      }[];
      readonly autorizaciones: readonly {
        hora: string;
        solicito: string | null;
        autorizo: string | null;
        rol: string;
        descuentoCentavos: string;
        topeCentavos: string;
        motivo: string;
        esDeCredito: boolean;
      }[];
      readonly faltantes: readonly {
        producto: string;
        esperado: string;
        contado: string;
        unidad: string;
        costoCentavos: string | null;
      }[];
      readonly servicios: readonly {
        tipo: string;
        servicios: number;
        importeCentavos: string;
        materialCentavos: string;
      }[];
    }
  | {
      readonly plantilla: 'estetica';
      readonly profesionales: readonly {
        profesional: string;
        servicios: number;
        baseCentavos: string;
        comisionCentavos: string;
        propinaRecibidaCentavos: string;
        propinaTerminalCentavos: string;
        propinaEntregadaCentavos: string;
        propinaPendienteCentavos: string;
      }[];
      readonly agenda: readonly { estado: string; citas: number }[];
      readonly manana: readonly {
        hora: string;
        clienta: string | null;
        servicios: string | null;
        profesional: string | null;
      }[];
      readonly anticipos: {
        readonly cobradosCentavos: string;
        readonly aplicadosCentavos: string;
        readonly retenidosCentavos: string;
        readonly vivosCentavos: string;
        readonly vivos: number;
      };
      readonly cabina: readonly {
        producto: string;
        cantidad: string;
        unidad: string;
        costoCentavos: string | null;
      }[];
      readonly serviciosSinFormula: number;
      readonly cortesias: readonly {
        folio: string;
        tipo: 'cortesia' | 'rehacer';
        clienta: string | null;
        profesional: string | null;
        motivo: string | null;
        minutos: number | null;
      }[];
      readonly contrapartidas: readonly {
        profesional: string;
        montoCentavos: string;
        motivo: string | null;
      }[];
      readonly paquetes: {
        readonly vendidos: number;
        readonly vendidosCentavos: string;
        readonly sesionesConsumidas: number;
        readonly sesionesPendientes: number;
        readonly porVencer: number;
      };
    };

// ── El documento: secciones ─────────────────────────────────────────────────

export type Valor =
  | { readonly tipo: 'dinero'; readonly centavos: number }
  | { readonly tipo: 'texto'; readonly texto: string }
  | { readonly tipo: 'porcentaje'; readonly puntosBase: number }
  | { readonly tipo: 'nada' };

export interface Celda {
  readonly etiqueta: string;
  readonly valor: Valor;
  readonly fuerte?: boolean;
}

export interface Columna {
  readonly titulo: string;
  readonly numerica?: boolean;
}

export type Seccion =
  | {
      readonly tipo: 'celdas';
      readonly titulo: string;
      readonly celdas: readonly Celda[];
      readonly nota?: string;
    }
  | {
      readonly tipo: 'tabla';
      readonly titulo: string;
      readonly columnas: readonly Columna[];
      readonly filas: readonly (readonly Valor[])[];
      readonly total?: readonly Valor[];
      readonly nota?: string;
      /** `perdida`: la tabla se pinta resaltada, porque son pesos que no volverán (DP-12.4). */
      readonly tono?: 'perdida';
    }
  | {
      readonly tipo: 'cascada';
      readonly titulo: string;
      readonly pasos: readonly { readonly etiqueta: string; readonly centavos: number }[];
      readonly resultado: { readonly etiqueta: string; readonly centavos: number | null };
    };

/** Una línea de una venta, como la sirve `caja.hoja_del_corte` (`consultas.detalleDeVentas`). */
export interface LineaDeLaVenta {
  readonly nombre: string;
  readonly cantidad: string | number;
  readonly unidad: string | null;
  readonly tipoVenta: string | null;
  readonly cantidadVariable: string | number | null;
  readonly unidadVariable: string | null;
}

/** Los productos de una venta en una celda: con el formato del visor; sin líneas, el texto del servidor. */
export function productosDeLaVenta(venta: HojaDelServidor['ventas'][number]): string | null {
  const lineas = venta.lineas;
  if (lineas === undefined || lineas === null || lineas.length === 0) return venta.productos;
  return lineas
    .map((l) =>
      textoDeLaLinea({
        nombre: l.nombre,
        cantidad: l.cantidad,
        tipo_venta_snapshot: l.tipoVenta,
        cantidad_variable_snapshot: l.cantidadVariable,
        unidad_variable_snapshot: l.unidadVariable,
      }),
    )
    .join(', ');
}

export interface DocumentoDelCorte {
  /** «CORTE DE CAJA», «CORTE DE TURNO», «CORTE DEL DÍA»: lo que dice arriba a la derecha. */
  readonly titulo: string;
  readonly negocio: NegocioDeLaHoja;
  readonly folio: string;
  readonly secciones: readonly Seccion[];
  readonly firmaDeCaja: string;
  readonly responsable: string | null;
  readonly nombreDeArchivo: string;
}

// ── Piezas ──────────────────────────────────────────────────────────────────

export const dinero = (centavos: number | string | null): Valor =>
  centavos === null ? { tipo: 'nada' } : { tipo: 'dinero', centavos: Number(centavos) };
export const texto = (valor: string | number | null | undefined): Valor =>
  valor === null || valor === undefined || valor === ''
    ? { tipo: 'nada' }
    : { tipo: 'texto', texto: String(valor) };
export const porcentaje = (parte: number, todo: number): Valor =>
  todo === 0
    ? { tipo: 'nada' }
    : { tipo: 'porcentaje', puntosBase: Math.round((parte * 10_000) / todo) };

export const centavos = (valor: string | null | undefined): number =>
  valor === null || valor === undefined ? 0 : Number(valor);

/** Regla 1: una tabla sin filas no aparece. */
export function tablaSiHay(seccion: Extract<Seccion, { tipo: 'tabla' }>): readonly Seccion[] {
  return seccion.filas.length === 0 ? [] : [seccion];
}

const HORA = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' });
const FECHA_Y_HORA = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const hora = (iso: string | null): Valor =>
  iso === null ? { tipo: 'nada' } : texto(HORA.format(new Date(iso)));
export const fechaYHora = (iso: string | null): Valor =>
  iso === null ? { tipo: 'nada' } : texto(FECHA_Y_HORA.format(new Date(iso)));

/** Cómo se dice cada método de pago en el documento. */
export const METODO: Readonly<Record<string, string>> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
  fiado: 'Fiado',
  credito: 'Crédito (remisión)',
  puntos: 'Puntos',
  monedero: 'Monedero',
  cheque: 'Cheque',
};
export const nombreDelMetodo = (clave: string): string => METODO[clave] ?? clave;

/** Cómo se dice cada movimiento del cajón en la cascada del efectivo esperado. */
const MOVIMIENTO: Readonly<Record<string, string>> = {
  apertura: 'Fondo de apertura',
  venta: 'Ventas en efectivo',
  propina: 'Propina en efectivo',
  deposito: 'Depósitos',
  entrada_cambio: 'Entradas de cambio',
  abono: 'Abonos de cuenta',
  anticipo_cita: 'Anticipos de cita',
  retiro: 'Retiros',
  gasto: RENGLON_DE_COMPRAS_Y_GASTOS,
  devolucion: 'Devoluciones',
  ajuste: 'Ajustes',
};

// ── Las secciones comunes ───────────────────────────────────────────────────

export function folioDe(sesion: SesionDeLaHoja): string {
  if (sesion.folio === null) return 'sin folio';
  return sesion.folioVisible ?? folioVisible(sesion.serie, sesion.folio, null);
}

export function datosDelCorte(hoja: HojaDelServidor, tipo: string): Seccion {
  const s = hoja.sesion;
  const celdas: Celda[] = [
    { etiqueta: 'Apertura', valor: fechaYHora(s.abiertaEn) },
    { etiqueta: 'Cierre', valor: fechaYHora(s.cerradaEn) },
    { etiqueta: 'Abrió', valor: texto(s.abrio) },
    { etiqueta: 'Cerró', valor: texto(s.cerro) },
    { etiqueta: 'Sucursal', valor: texto(s.sucursal) },
    { etiqueta: 'Terminal', valor: texto(s.terminal) },
    { etiqueta: 'Estado', valor: texto(s.estado === 'cerrada' ? 'Cerrado' : 'Abierto') },
    { etiqueta: 'Tipo', valor: texto(tipo) },
  ];
  // DP-13.2 · Con la caja abierta, el corte cuenta hasta que se leyó: leído después, cambia.
  if (hoja.parcial) {
    celdas.push({ etiqueta: 'Corte parcial · hasta', valor: fechaYHora(hoja.corteHasta) });
  }
  if (s.turno !== null) celdas.push({ etiqueta: 'Turno', valor: texto(s.turno) });
  if (s.notasApertura !== null) {
    celdas.push({ etiqueta: 'Notas de apertura', valor: texto(s.notasApertura) });
  }
  if (s.notasCierre !== null) {
    celdas.push({ etiqueta: 'Notas de cierre', valor: texto(s.notasCierre) });
  }
  return { tipo: 'celdas', titulo: 'Datos del corte', celdas };
}

/** Lo que se dejó en el cajón: contado − retirado. `null` si el cierre no lo dijo. */
export function dejadoDe(sesion: SesionDeLaHoja): number | null {
  if (sesion.contadoCentavos === null || sesion.retiradoCentavos === null) return null;
  return centavos(sesion.contadoCentavos) - centavos(sesion.retiradoCentavos);
}

export function entradasDeCambio(hoja: HojaDelServidor): number {
  return hoja.movimientos
    .filter((m) => m.tipo === 'entrada_cambio')
    .reduce((suma, m) => suma + centavos(m.montoCentavos), 0);
}

/** Lo que los ajustes sumaron (o restaron) al efectivo que el corte espera. */
export function totalDeAjustes(hoja: HojaDelServidor): number {
  return hoja.ajustes.reduce((suma, a) => suma + centavos(a.montoCentavos), 0);
}

/**
 * DP-15.1 · Los ajustes, uno por uno. Cambian lo que el corte espera sin que haya pasado dinero;
 * si sólo estuvieran dentro del «efectivo esperado», la diferencia de la noche saldría limpia sin
 * que nadie supiera por qué. Un ajuste sin motivo (no debería existir) se dice con todas sus letras.
 */
export function ajustesDeCaja(hoja: HojaDelServidor): readonly Seccion[] {
  return tablaSiHay({
    tipo: 'tabla',
    titulo: 'Ajustes de caja · quién y por qué',
    columnas: [
      { titulo: 'Hora' },
      { titulo: 'Quién' },
      { titulo: 'Motivo' },
      { titulo: 'Monto', numerica: true },
    ],
    filas: hoja.ajustes.map((a) => [
      hora(a.registradoEn),
      texto(a.quien ?? 'Sin registrar'),
      texto(a.motivo === null || a.motivo.trim() === '' ? 'SIN MOTIVO' : a.motivo),
      dinero(a.montoCentavos),
    ]),
    total: [texto('TOTAL'), texto(''), texto(''), dinero(totalDeAjustes(hoja))],
    nota: 'Suman al efectivo esperado aunque no hayan movido dinero: revísalos junto con la diferencia.',
  });
}

/**
 * El arqueo: primero el fondo —el faltante que ya venía de anoche no es el de hoy—, luego
 * el efectivo, y en negritas lo que se deja, que es el fondo de mañana.
 */
export function arqueo(
  hoja: HojaDelServidor,
  titulo: string,
  opciones: { readonly desglose?: boolean } = {},
): readonly Seccion[] {
  const s = hoja.sesion;
  const cambio = entradasDeCambio(hoja);
  // El fondo esperado es el de la APERTURA (lo que se dejó anoche): las entradas de cambio no lo
  // tocan (DP-15, QA J-H7); entran al efectivo esperado por su movimiento.
  const esperadoAlAbrir = centavos(s.fondoEsperadoCentavos);
  const celdas: Celda[] = [
    { etiqueta: 'Fondo esperado', valor: dinero(esperadoAlAbrir) },
    { etiqueta: 'Fondo contado', valor: dinero(s.fondoInicialCentavos) },
    {
      etiqueta: 'Diferencia de apertura',
      valor: dinero(centavos(s.fondoInicialCentavos) - esperadoAlAbrir),
      fuerte: true,
    },
  ];
  const desglosado = centavos(s.fondoChicosCentavos) > 0 || centavos(s.fondoGrandesCentavos) > 0;
  if (opciones.desglose === true && desglosado) {
    celdas.push(
      { etiqueta: 'Fondo en monedas', valor: dinero(s.fondoMonedasCentavos) },
      { etiqueta: 'Fondo en billetes chicos', valor: dinero(s.fondoChicosCentavos) },
      { etiqueta: 'Fondo en billetes grandes', valor: dinero(s.fondoGrandesCentavos) },
    );
  }
  if (cambio > 0) celdas.push({ etiqueta: 'Entradas de cambio', valor: dinero(cambio) });
  // DP-15.1 · A la vista, antes del esperado: lo que un ajuste mueve no es dinero que pasó.
  // (El «cajón abierto sin venta» también se anota como ajuste, pero de CERO: no mueve el esperado,
  // y un renglón en ceros en el arqueo sólo estorba. En la sección de abajo sí sale.)
  if (hoja.ajustes.some((a) => centavos(a.montoCentavos) !== 0)) {
    celdas.push({ etiqueta: 'Ajustes de caja', valor: dinero(totalDeAjustes(hoja)) });
  }
  // DP-21 · Bloque 11: lo que los gastos y las compras en efectivo sacaron del cajón, a la vista
  // antes del esperado (es una de las cuentas que lo explican; la cascada de abajo las suma todas).
  const pagado = totalPagadoDeLaCaja(hoja);
  if (pagado > 0) {
    celdas.push({ etiqueta: RENGLON_DE_COMPRAS_Y_GASTOS, valor: dinero(-pagado) });
  }
  celdas.push(
    { etiqueta: 'Efectivo esperado', valor: dinero(s.esperadoCentavos) },
    { etiqueta: 'Efectivo contado', valor: dinero(s.contadoCentavos) },
    { etiqueta: 'Diferencia de efectivo', valor: dinero(s.diferenciaCentavos), fuerte: true },
    { etiqueta: 'Dinero dejado en caja', valor: dinero(dejadoDe(s)), fuerte: true },
  );
  const secciones: Seccion[] = [{ tipo: 'celdas', titulo, celdas }];
  const conteo = hoja.conteo.map((d) => [
    dinero(d.denominacionCentavos),
    texto(d.piezas),
    dinero(centavos(d.denominacionCentavos) * d.piezas),
  ]);
  secciones.push(
    ...tablaSiHay({
      tipo: 'tabla',
      titulo: 'Conteo por denominación',
      columnas: [
        { titulo: 'Denominación', numerica: true },
        { titulo: 'Piezas', numerica: true },
        { titulo: 'Importe', numerica: true },
      ],
      filas: conteo,
    }),
  );
  return secciones;
}

/** «De dónde salió el efectivo esperado»: una cascada, no una tabla. */
export function cascada(hoja: HojaDelServidor): readonly Seccion[] {
  if (hoja.movimientos.length === 0) return [];
  return [
    {
      tipo: 'cascada',
      titulo: 'De dónde salió el efectivo esperado',
      pasos: hoja.movimientos.map((m) => ({
        etiqueta: `${MOVIMIENTO[m.tipo] ?? m.tipo}${m.cuantos > 1 ? ` (${String(m.cuantos)})` : ''}`,
        centavos: centavos(m.montoCentavos),
      })),
      resultado: {
        etiqueta: 'Efectivo esperado',
        centavos:
          hoja.sesion.esperadoCentavos === null ? null : centavos(hoja.sesion.esperadoCentavos),
      },
    },
  ];
}

/** Lo que salió del cajón por gastos y compras de contado, en centavos y en positivo. */
export const totalPagadoDeLaCaja = (hoja: HojaDelServidor): number =>
  hoja.pagadosDeLaCaja.reduce((suma, p) => suma + centavos(p.montoCentavos), 0);

const ORIGEN_DEL_PAGO: Readonly<Record<string, string>> = {
  gasto: 'Gasto',
  compra: 'Compra',
  movimiento: 'Salida a mano',
};

/**
 * DP-21 · Bloque 11 · «Compras y gastos pagados de la caja»: cada uno, con su total, que es el MISMO
 * renglón de la cascada del efectivo esperado. Es lo que explica el efectivo; los «Gastos
 * operativos» de más abajo son los gastos vistos para la utilidad: no se restan dos veces.
 */
export function comprasYGastosPagadosDeLaCaja(hoja: HojaDelServidor): readonly Seccion[] {
  return tablaSiHay({
    tipo: 'tabla',
    titulo: RENGLON_DE_COMPRAS_Y_GASTOS,
    columnas: [{ titulo: 'Qué' }, { titulo: 'Descripción' }, { titulo: 'Monto', numerica: true }],
    filas: hoja.pagadosDeLaCaja.map((p) => [
      texto(ORIGEN_DEL_PAGO[p.origen] ?? p.origen),
      texto(p.descripcion),
      dinero(p.montoCentavos),
    ]),
    total: [texto('TOTAL'), texto(''), dinero(totalPagadoDeLaCaja(hoja))],
    nota: 'Salió del cajón: está dentro del efectivo esperado. Los gastos operativos de abajo son los mismos gastos vistos para la utilidad; no se restan dos veces.',
  });
}

export const totalDeGastos = (hoja: HojaDelServidor): number =>
  hoja.gastos.reduce((suma, g) => suma + centavos(g.montoCentavos), 0);

/** Todo lo devuelto en la caja, por cualquier método: lo que la venta neta resta. */
export const totalDevuelto = (hoja: HojaDelServidor): number =>
  hoja.devoluciones.reduce((suma, d) => suma + centavos(d.montoCentavos), 0);

/** El costo de lo devuelto que REGRESÓ al almacén: deja de ser costo de ventas. */
const costoDevuelto = (hoja: HojaDelServidor): number =>
  hoja.devoluciones.reduce((suma, d) => suma + centavos(d.costoDevueltoCentavos), 0);

/**
 * El resumen financiero, sin propina. Con costos sólo si el servidor los mandó.
 *
 * Con devoluciones en la caja, el total de ventas se dice BRUTO —lo cobrado hoy, el
 * histórico no se toca—, después lo devuelto y la VENTA NETA, que es sobre la que se
 * calculan la utilidad y el margen (cierre de la 2.4).
 */
export function resumenFinanciero(
  hoja: HojaDelServidor,
  titulo: string,
  antesDeLosMetodos: readonly Celda[] = [],
  /** Gastos que el corte ESTIMA —la comisión de la terminal—: se dicen y se restan de la neta. */
  estimados: readonly { readonly etiqueta: string; readonly centavos: number }[] = [],
): Seccion {
  const r = hoja.resumen;
  const bruto = centavos(r.totalCentavos);
  const devuelto = totalDevuelto(hoja);
  const total = bruto - devuelto;
  const celdas: Celda[] = [
    { etiqueta: 'Total ventas', valor: dinero(bruto), fuerte: devuelto === 0 },
    ...(devuelto === 0
      ? []
      : [
          { etiqueta: 'Devoluciones', valor: dinero(-devuelto) },
          { etiqueta: 'Venta neta', valor: dinero(total), fuerte: true },
        ]),
    { etiqueta: 'Nº de tickets', valor: texto(r.tickets) },
    {
      etiqueta: 'Ticket promedio',
      valor: dinero(r.tickets === 0 ? 0 : Math.round(bruto / r.tickets)),
    },
    ...antesDeLosMetodos,
    ...hoja.metodos.map((m) => ({
      etiqueta: nombreDelMetodo(m.metodo),
      valor: dinero(m.ventasCentavos),
    })),
  ];
  if (centavos(r.descuentoCentavos) > 0) {
    celdas.push({ etiqueta: 'Descuentos', valor: dinero(r.descuentoCentavos) });
  }
  if (r.costoCentavos !== null) celdas.push(...margenDelCorte(hoja, total, estimados));
  return { tipo: 'celdas', titulo, celdas };
}

/**
 * DP-15 (QA, J-H6) · El Cierre del día con dos cajas: cada corte cuenta SUS cuentas (DP-D50) y el
 * del día, además, las de todas las cajas de su ventana. Sin esto la dueña que leía el Cierre creía
 * que el día vendió lo de la última caja.
 */
export function ventasDelDia(hoja: HojaDelServidor): readonly Seccion[] {
  const d = hoja.ventasDelDia;
  if (d === undefined || d === null) return [];
  return [
    {
      tipo: 'celdas',
      titulo: 'Ventas del día · todas las cajas',
      celdas: [
        { etiqueta: 'Total ventas', valor: dinero(d.totalCentavos), fuerte: true },
        { etiqueta: 'Nº de tickets', valor: texto(d.tickets) },
        { etiqueta: 'Cajas', valor: texto(d.cajas) },
        ...d.metodos.map((m) => ({
          etiqueta: nombreDelMetodo(m.metodo),
          valor: dinero(m.ventasCentavos),
        })),
        { etiqueta: 'Propinas', valor: dinero(d.propinasCentavos) },
        // DP-17 · Mesas y para llevar del DÍA, no sólo de la caja que cierra.
        ...(d.canales ?? []).map((c) => ({
          etiqueta: etiquetaDelCanal(c),
          valor: dinero(c.totalCentavos),
        })),
      ],
    },
  ];
}

/** El título del resumen: en el Cierre del día con varias cajas, dice que es el de ESTA caja. */
export function tituloDelResumen(hoja: HojaDelServidor): string {
  return hoja.ventasDelDia === undefined || hoja.ventasDelDia === null
    ? 'Resumen financiero (sin propinas)'
    : 'Resumen de esta caja (sin propinas)';
}

/**
 * DP-13.2 · El costo, la utilidad y el margen, SÓLO de las cuentas con costo completo. Una cuenta
 * sin receta (o con receta incompleta) se cobró con costo cero en esa parte, y sumarla inflaba el
 * margen: queda fuera y se dice cuántas. Si ninguna tiene costo completo, no hay margen que dar.
 */
function margenDelCorte(
  hoja: HojaDelServidor,
  total: number,
  estimados: readonly { readonly etiqueta: string; readonly centavos: number }[],
): readonly Celda[] {
  const r = hoja.resumen;
  const gastos = totalDeGastos(hoja);
  const estimado = estimados.reduce((s, e) => s + e.centavos, 0);
  const deLosGastos: Celda[] = [
    { etiqueta: 'Gastos operativos', valor: dinero(gastos) },
    ...estimados.map((e) => ({ etiqueta: e.etiqueta, valor: dinero(e.centavos) })),
  ];
  const sinReceta = r.ventasSinReceta;
  const incompletas = r.ventasRecetaIncompleta;
  if (sinReceta + incompletas === 0) {
    const costo = centavos(r.costoCentavos) - costoDevuelto(hoja);
    return [
      { etiqueta: 'Costo de ventas', valor: dinero(costo) },
      { etiqueta: 'Utilidad bruta', valor: dinero(total - costo) },
      { etiqueta: 'Margen', valor: porcentaje(total - costo, total) },
      ...deLosGastos,
      {
        etiqueta: 'Utilidad neta estimada',
        valor: dinero(total - costo - gastos - estimado),
        fuerte: true,
      },
    ];
  }
  const base = centavos(r.ventaConCostoCentavos);
  if (base === 0) {
    const desconocido = texto(sinReceta > 0 ? SIN_RECETA : RECETA_INCOMPLETA);
    return [
      { etiqueta: 'Costo de ventas', valor: desconocido },
      { etiqueta: 'Utilidad bruta', valor: desconocido },
      { etiqueta: 'Margen', valor: desconocido },
      ...deLosGastos,
      { etiqueta: 'Utilidad neta estimada', valor: desconocido, fuerte: true },
    ];
  }
  const costo = centavos(r.costoConocidoCentavos);
  const fuera = [
    sinReceta > 0 ? notaDeLasVentasSinReceta(sinReceta) : '',
    incompletas > 0 ? notaDeLasVentasConRecetaIncompleta(incompletas) : '',
  ]
    .filter((parte) => parte !== '')
    .join(' · ');
  return [
    { etiqueta: 'Costo de ventas (con costo)', valor: dinero(costo) },
    { etiqueta: 'Utilidad bruta (con costo)', valor: dinero(base - costo) },
    { etiqueta: 'Margen (con costo)', valor: porcentaje(base - costo, base) },
    { etiqueta: 'Fuera del margen', valor: texto(fuera) },
    ...deLosGastos,
    {
      etiqueta: 'Utilidad neta estimada (con costo)',
      valor: dinero(base - costo - gastos - estimado),
      fuerte: true,
    },
  ];
}

/** DP-13.2 · El costo de un producto se sabe sólo si TODAS sus líneas lo traían. */
function costoDelProducto(p: ProductoDeLaHoja): readonly Valor[] {
  if (p.lineasSinCosto > 0) {
    const desconocido = texto(p.lineasSinReceta >= p.lineas ? SIN_RECETA : RECETA_INCOMPLETA);
    return [desconocido, desconocido];
  }
  return [dinero(p.costoCentavos), dinero(centavos(p.totalCentavos) - centavos(p.costoCentavos))];
}

/** El IVA que la terminal cobra SOBRE su comisión, en puntos base. */
const IVA_SOBRE_COMISION_BP = 1_600;

/**
 * LA COMISIÓN ESTIMADA DE LA TERMINAL (`02-DINERO-Y-CAJA` de cafetería §7).
 *
 * Sobre el total cobrado con tarjeta, PROPINA INCLUIDA —la terminal cobra sobre lo que pasa
 * por ella—, a la tasa declarada, más el IVA sobre la comisión. Es gasto, nunca un descuento
 * de la venta, y es ESTIMACIÓN: el cargo real llega días después. Nula sin tasa declarada.
 */
export function comisionDeTerminal(hoja: HojaDelServidor): number | null {
  const tasa = hoja.negocio.comisionTerminalBp;
  if (tasa === null) return null;
  const tarjeta = hoja.metodos.find((m) => m.metodo === 'tarjeta');
  const base =
    tarjeta === undefined
      ? 0
      : centavos(tarjeta.ventasCentavos) + centavos(tarjeta.propinasCentavos);
  return Math.round((base * tasa * (10_000 + IVA_SOBRE_COMISION_BP)) / 100_000_000);
}

/** «3.6 % + IVA»: la tasa como se dice. */
export function tasaEnPalabras(bp: number): string {
  return `${(bp / 100).toLocaleString('es-MX', { maximumFractionDigits: 2 })} % + IVA`;
}

export const totalDePropinas = (hoja: HojaDelServidor): number =>
  hoja.metodos.reduce((suma, m) => suma + centavos(m.propinasCentavos), 0);

/** Ventas, propinas y total por método: sólo si hubo propinas. */
export function metodosConPropina(hoja: HojaDelServidor): readonly Seccion[] {
  if (totalDePropinas(hoja) === 0) return [];
  const filas = hoja.metodos.map((m) => [
    texto(nombreDelMetodo(m.metodo)),
    dinero(m.ventasCentavos),
    dinero(m.propinasCentavos),
    dinero(centavos(m.ventasCentavos) + centavos(m.propinasCentavos)),
  ]);
  const ventas = hoja.metodos.reduce((suma, m) => suma + centavos(m.ventasCentavos), 0);
  const propinas = totalDePropinas(hoja);
  return [
    {
      tipo: 'tabla',
      titulo: 'Métodos de pago · ventas, propinas y total',
      columnas: [
        { titulo: 'Método' },
        { titulo: 'Ventas', numerica: true },
        { titulo: 'Propinas', numerica: true },
        { titulo: 'Total', numerica: true },
      ],
      filas,
      total: [texto('TOTAL'), dinero(ventas), dinero(propinas), dinero(ventas + propinas)],
    },
  ];
}

/** Detalle de ventas: con la referencia que se recuerda y la cantidad real de cada producto. */
export function detalleDeVentas(
  hoja: HojaDelServidor,
  referencia: {
    readonly titulo: string;
    readonly de: (v: HojaDelServidor['ventas'][number]) => string | null;
  },
  conCanal = false,
  /** DP-16 · Otra lista y otro título (las mesas y los pedidos para llevar van aparte). */
  parte?: { readonly titulo: string; readonly ventas: HojaDelServidor['ventas'] },
): readonly Seccion[] {
  const ventas = parte?.ventas ?? hoja.ventas;
  const columnas: Columna[] = [
    { titulo: 'Folio' },
    { titulo: 'Hora' },
    { titulo: referencia.titulo },
  ];
  if (conCanal) columnas.push({ titulo: 'Canal' });
  columnas.push({ titulo: 'Productos' }, { titulo: 'Total', numerica: true }, { titulo: 'Pago' });
  return tablaSiHay({
    tipo: 'tabla',
    titulo: `${parte?.titulo ?? 'Detalle de ventas'} (${String(ventas.length)})`,
    columnas,
    filas: ventas.map((v) => [
      texto(v.folio),
      hora(v.cobradaEn),
      texto(referencia.de(v)),
      ...(conCanal ? [texto(CANAL[v.canal] ?? v.canal)] : []),
      texto(productosDeLaVenta(v)),
      dinero(v.totalCentavos),
      texto(v.pago === null ? null : v.pago.split(' + ').map(nombreDelMetodo).join(' + ')),
    ]),
  });
}

/** DP-16 · «Aquí», no «En taza»: el mismo nombre en el corte, Registros y el CSV. */
export const CANAL: Readonly<Record<string, string>> = NOMBRE_DEL_CANAL;

/** Productos vendidos: líneas y cantidad real, y costo y utilidad si se ven costos. */
export function productosVendidos(
  hoja: HojaDelServidor,
  titulo = 'Productos vendidos',
  cuales: readonly ProductoDeLaHoja[] = hoja.productos,
): readonly Seccion[] {
  const conCostos = hoja.verCostos;
  const columnas: Columna[] = [
    { titulo: 'Producto' },
    { titulo: 'Líneas', numerica: true },
    { titulo: 'Cantidad real', numerica: true },
    { titulo: 'Total', numerica: true },
  ];
  if (conCostos)
    columnas.push({ titulo: 'Costo', numerica: true }, { titulo: 'Utilidad', numerica: true });
  return tablaSiHay({
    tipo: 'tabla',
    titulo,
    columnas,
    filas: cuales.map((p) => [
      texto(p.nombre),
      texto(p.lineas),
      texto(`${p.cantidad} ${p.unidad}`),
      dinero(p.totalCentavos),
      ...(conCostos ? costoDelProducto(p) : []),
    ]),
  });
}

/** Regla 2: el consumo de insumo es TEÓRICO, y el título lo dice. */
export function insumosConsumidos(
  hoja: HojaDelServidor,
  titulo = 'Ingredientes e insumos consumidos (teórico, según recetas)',
  cuales = hoja.insumos ?? [],
): readonly Seccion[] {
  if (hoja.insumos === null) return [];
  return tablaSiHay({
    tipo: 'tabla',
    titulo,
    columnas: [
      { titulo: 'Insumo' },
      { titulo: 'Cantidad', numerica: true },
      { titulo: 'Unidad' },
      { titulo: 'Costo unitario', numerica: true },
      { titulo: 'Costo total', numerica: true },
    ],
    filas: cuales.map((i) => [
      texto(i.nombre),
      texto(i.cantidad),
      texto(i.unidad),
      dinero(i.costoUnitarioCentavos),
      dinero(i.costoCentavos),
    ]),
  });
}

export function gastos(hoja: HojaDelServidor, titulo = 'Gastos operativos'): readonly Seccion[] {
  return tablaSiHay({
    tipo: 'tabla',
    titulo,
    columnas: [
      { titulo: 'Categoría' },
      { titulo: 'Descripción' },
      { titulo: 'Pago' },
      { titulo: 'Monto', numerica: true },
    ],
    filas: hoja.gastos.map((g) => [
      texto(g.categoria),
      texto(g.descripcion),
      texto(nombreDelMetodo(g.metodo)),
      dinero(g.montoCentavos),
    ]),
    total: [texto('TOTAL'), texto(''), texto(''), dinero(totalDeGastos(hoja))],
  });
}

export const esCritica = (a: AlertaDeLaHoja): boolean => Number(a.existencia) <= Number(a.critico);

/** Inventario bajo: crítico o bajo, con la recomendación para mañana. */
export function inventarioBajo(
  hoja: HojaDelServidor,
  titulo = 'Inventario bajo o crítico',
  columnas: readonly Columna[] = [
    { titulo: 'Insumo' },
    { titulo: 'Existencia', numerica: true },
    { titulo: 'Mínimo', numerica: true },
    { titulo: 'Estado' },
    { titulo: 'Recomendación' },
  ],
  fila: (a: AlertaDeLaHoja) => readonly Valor[] = (a) => [
    texto(a.nombre),
    texto(`${a.existencia} ${a.unidad}`),
    texto(`${a.minimo} ${a.unidad}`),
    texto(esCritica(a) ? 'Crítico' : 'Bajo'),
    texto(esCritica(a) ? 'Comprar urgente' : 'Comprar pronto'),
  ],
  alertas: readonly AlertaDeLaHoja[] = hoja.alertas,
): readonly Seccion[] {
  return tablaSiHay({ tipo: 'tabla', titulo, columnas, filas: alertas.map(fila) });
}

export function descuentosPorUsuario(hoja: HojaDelServidor): readonly Seccion[] {
  return tablaSiHay({
    tipo: 'tabla',
    titulo: 'Descuentos otorgados, por usuario',
    columnas: [
      { titulo: 'Usuario' },
      { titulo: 'Ventas', numerica: true },
      { titulo: 'Monto', numerica: true },
    ],
    filas: hoja.descuentosPorUsuario.map((d) => [
      texto(d.usuario),
      texto(d.ventas),
      dinero(d.montoCentavos),
    ]),
  });
}

/** Merma y consumo de la casa: el dinero que salió sin venta. */
export function salidasSinVenta(hoja: HojaDelServidor, titulo: string): readonly Seccion[] {
  const conCostos = hoja.verCostos;
  const columnas: Columna[] = [
    { titulo: 'Producto' },
    { titulo: 'Cantidad', numerica: true },
    { titulo: 'Motivo' },
    { titulo: 'Quién' },
  ];
  if (conCostos) columnas.push({ titulo: 'Costo', numerica: true });
  return tablaSiHay({
    tipo: 'tabla',
    titulo,
    columnas,
    filas: hoja.salidasSinVenta.map((s) => [
      texto(s.nombre),
      texto(`${s.cantidad} ${s.unidad}`),
      texto(
        s.tipo === 'merma'
          ? (s.motivo ?? 'Merma')
          : `Consumo de la casa${s.motivo === null ? '' : ` · ${s.motivo}`}`,
      ),
      texto(s.quien),
      ...(conCostos ? [dinero(s.costoCentavos)] : []),
    ]),
  });
}

/** Venta y margen por categoría (o por línea, en la ferretería). */
export function ventaPorCategoria(
  hoja: HojaDelServidor,
  titulo: string,
  rotulo: string,
): readonly Seccion[] {
  // DP-13.2: un producto vendido sin costo no suma costo cero; la categoría lo dice.
  const porCategoria = new Map<
    string,
    { venta: number; costo: number; conCosto: number; sinCosto: number; conReceta: number }
  >();
  for (const p of hoja.productos) {
    const clave = p.categoria ?? 'Sin categoría';
    const actual = porCategoria.get(clave) ?? {
      venta: 0,
      costo: 0,
      conCosto: 0,
      sinCosto: 0,
      conReceta: 0,
    };
    const conocido = p.lineasSinCosto === 0;
    porCategoria.set(clave, {
      venta: actual.venta + centavos(p.totalCentavos),
      costo: actual.costo + (conocido ? centavos(p.costoCentavos) : 0),
      conCosto: actual.conCosto + (conocido ? 1 : 0),
      sinCosto: actual.sinCosto + (conocido ? 0 : 1),
      // Un producto desconocido que SÍ tiene receta (con un insumo en cero) no es «sin receta».
      conReceta: actual.conReceta + (!conocido && p.lineasSinReceta < p.lineas ? 1 : 0),
    });
  }
  const costoYMargen = (c: {
    venta: number;
    costo: number;
    conCosto: number;
    sinCosto: number;
    conReceta: number;
  }) => {
    if (c.sinCosto === 0) return [dinero(c.costo), porcentaje(c.venta - c.costo, c.venta)];
    const desconocido = texto(
      c.conCosto === 0 && c.conReceta === 0 ? SIN_RECETA : RECETA_INCOMPLETA,
    );
    return [desconocido, desconocido];
  };
  const total = centavos(hoja.resumen.totalCentavos);
  const conCostos = hoja.verCostos;
  const columnas: Columna[] = [{ titulo: rotulo }, { titulo: 'Venta', numerica: true }];
  if (conCostos)
    columnas.push({ titulo: 'Costo', numerica: true }, { titulo: 'Margen', numerica: true });
  columnas.push({ titulo: '% del día', numerica: true });
  return tablaSiHay({
    tipo: 'tabla',
    titulo,
    columnas,
    filas: [...porCategoria.entries()]
      .sort((a, b) => b[1].venta - a[1].venta)
      .map(([nombre, categoria]) => [
        texto(nombre),
        dinero(categoria.venta),
        ...(conCostos ? costoYMargen(categoria) : []),
        porcentaje(categoria.venta, total),
      ]),
  });
}

/**
 * El nombre del archivo: negocio, tipo y folio, sin acentos ni espacios. El negocio va como
 * se IMPRIME (sin «Demo del acople · …»): el PDF que se manda por correo lleva ese nombre.
 */
export function nombreDeArchivo(negocio: string, tipo: string, folio: string): string {
  const limpio = `${nombreVisibleDelNegocio(negocio)}-${tipo}-${folio}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return `${limpio}.pdf`;
}
