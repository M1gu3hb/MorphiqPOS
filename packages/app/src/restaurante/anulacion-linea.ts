import 'server-only';

import { ErrorDominio, PAQUETES_RESTAURANTE } from '@morphiqpos/contracts';
import { anularLinea, repoComandos, type Transaccion } from '@morphiqpos/data';
import { MOTIVOS_ANULACION, partirLineaParaAnular } from '@morphiqpos/domain/venta';
import { z } from 'zod';

import { definirComando, type ContextoComando } from '../definicion.ts';
import { payloadDeAuditoria } from '../saneado.ts';
import { cotizar } from '../venta/cotizar.ts';
import {
  descuentoVigenteDe,
  revaluarElDescuento,
  type DescuentoQuitado,
} from '../venta/revaluar-descuento.ts';
import { ajustarComandasTrasAnular } from './ajustar-comandas-tras-anular.ts';
import { tomarCandadosDeCocina } from './candados-de-cocina.ts';
import { exigirPermisoParaCancelar, gastarElPermisoParaCancelar } from './cancelar-con-permiso.ts';
import { cancelarComandasSinPlatillos, moverLaMesaTrasCancelar } from './comandas-al-cobrar.ts';
import { ajustarLaMadreASusPartes } from './division-escrituras.ts';
import { mermaDelPlatilloAnulado } from './merma-por-cancelacion.ts';
import { cerrarOrdenCancelada } from './mesas-escrituras.ts';
import { cerrarLaParteCancelada } from './parte-cancelada.ts';
import { leerCajeroCancelaConPin } from './politica-del-pin-al-cancelar.ts';

/**
 * `restaurante.anular_linea` — F-324.
 *
 * ── El hueco que cierra ────────────────────────────────────────────────────
 * F-221 cancela la venta entera y F-202 descuenta la línea, pero ninguna
 * resuelve «de las tres hamburguesas, una salió mal y se repone». Hoy el mesero
 * borra la línea y la recaptura con dos, y en ese borrado desaparece el rastro
 * de que hubo un error, de quién fue y de cuánto costó.
 *
 * ── El motivo es obligatorio y está cerrado ────────────────────────────────
 * No es burocracia: cada motivo apunta a un responsable y a una cuenta
 * distinta. Un texto libre los mezcla y a fin de mes no se puede contestar
 * cuánto costó la cocina, cuánto la captura y cuánto se regaló.
 *
 * ── Lo que el cliente NO manda ─────────────────────────────────────────────
 * Ni un importe. Manda qué línea y cuánta cantidad; lo que deja de cobrarse lo
 * calcula el servidor partiendo los importes que ya tenía la línea, y los
 * totales de la cuenta se recalculan con la misma `cotizar` del cobro.
 */

const CANTIDAD = /^\d+(\.\d{1,4})?$/;

export const entradaAnularLinea = z.object({
  ordenId: z.uuid(),
  lineaId: z.uuid(),
  /**
   * Sin cantidad se anula la línea entera, que es el caso común.
   *
   * Texto y no número: `numeric(14,4)` son diezmilésimas y `0.1 + 0.2` no es
   * `0.3`. Un `z.number()` aquí metería coma flotante en el camino del dinero.
   */
  cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.').optional(),
  motivo: z.enum(MOTIVOS_ANULACION),
  nota: z.string().trim().min(1).max(200).optional(),
  /** DP-24 · El cajero siempre manda aquí la autorización del PIN de un gerente, administrador o dueño. */
  autorizacion: z.string().min(20).max(2000).optional(),
});

export interface ResultadoAnulacion {
  readonly ordenId: string;
  readonly lineaAnuladaId: string;
  readonly lineaVivaId: string | null;
  readonly importeAnuladoCentavos: string;
  readonly totalCentavos: string;
  readonly itemsCancelados: number;
  readonly itemsReducidos: number;
  /** H-039 · Era la última línea viva de una parte de una cuenta dividida: la parte quedó cancelada. */
  readonly parteCancelada?: true;
  /** H-018 · Si la cuenta traía un descuento y con lo que quedó ya no cupo en su tope, se quitó. */
  readonly descuentoQuitado?: DescuentoQuitado;
}

/**
 * Quién anula un platillo ya enviado.
 *
 * DP-24 · Parte 2 · El MESERO ya no (había entrado en DP-12.4): lo que todavía no manda a cocina lo
 * quita de su carrito, sin comando; lo ya enviado lo quita la caja con el PIN de un gerente, o la
 * gerencia. El rechazo lo da el servidor: aquí, el rol; y `exigirPermisoParaCancelar`, la regla
 * (cajero siempre con PIN; gerente, administrador y dueño sin él). El motivo (cerrado, ver arriba)
 * sigue siendo obligatorio y la anulación queda con su nombre (`empleado_anula_id`); si el plato
 * ya había salido de cocina el corte lo saca aparte como PÉRDIDA. Cocina y almacén siguen fuera.
 * Sale de `ctx.ambito.rol`, de la sesión del servidor, nunca del cuerpo.
 */
const ROLES_DE_ANULACION = ['cajero', 'gerente', 'administrador', 'dueno'] as const;

/** Estados en los que una cuenta todavía se puede tocar. */
const EDITABLES = [
  'borrador',
  'confirmada',
  'en_preparacion',
  'lista',
  'cuenta_solicitada',
] as const;

export const anularLineaComando = definirComando<
  Transaccion,
  typeof entradaAnularLinea,
  ResultadoAnulacion
>({
  nombre: 'restaurante.anular_linea',
  entidad: 'orden',
  escribe: true,
  roles: [...ROLES_DE_ANULACION],
  paquetes: PAQUETES_RESTAURANTE,
  sucursal: { ordenId: 'ordenes', lineaId: 'orden_lineas' },
  entrada: entradaAnularLinea,
  async ejecutar(ctx, entrada) {
    const { organizacionId, empleoId } = ctx.ambito;

    const orden = await ctx.paso('cargar_orden', () =>
      ctx.tx
        .selectFrom('ordenes')
        .select([
          'id',
          'estado',
          'mesa_id',
          'sucursal_id',
          'version',
          'orden_padre_id',
          'total_centavos',
        ])
        .where('organizacion_id', '=', organizacionId)
        .where('id', '=', entrada.ordenId)
        // El candado de la cuenta: anular recalcula el total sobre las líneas que quedan, y
        // un pedido que entra a la vez no puede pisar ese total (`datos.ts`, `ordenDeMesa`).
        .forUpdate()
        .executeTakeFirst(),
    );

    if (orden === undefined) {
      throw new ErrorDominio('ORDEN_NO_ENCONTRADA', 'Esa cuenta no existe en este negocio.');
    }
    if (!(EDITABLES as readonly string[]).includes(orden.estado)) {
      // Una cuenta ya cobrada NO se anula: se devuelve. Son dos caminos
      // distintos porque uno mueve dinero de vuelta al cliente y el otro no, y
      // fundirlos daría una segunda puerta a los reembolsos sin su control.
      throw new ErrorDominio(
        'ORDEN_NO_EDITABLE',
        'Esa cuenta ya no se edita: una cobrada se devuelve, una cancelada ya no existe.',
        { estado: orden.estado },
      );
    }

    // H2 · El resto de los candados, en el orden de siempre (`candados-de-cocina.ts`): cuenta (ya
    // tomada) → comandas del platillo → platos → líneas. Lo mismo que toma «Preparar», en la misma
    // dirección, para que dos toques cruzados se esperen en vez de interbloquearse.
    await ctx.paso('candados', () =>
      tomarCandadosDeCocina(ctx.tx, {
        organizacionId,
        ordenIds: [orden.id],
        comandas: { de: 'las-lineas', lineaIds: [entrada.lineaId] },
        lineaIds: [entrada.lineaId],
      }),
    );

    // DP-24 · El cajero, siempre con el PIN de un gerente; la gerencia, sin él; el mesero, no.
    // DP-25 · Y esa firma es de UN uso: quita este platillo y se gasta.
    const cajeroPidePin = await ctx.paso('politica_del_pin', () =>
      leerCajeroCancelaConPin(ctx.tx, organizacionId),
    );
    const permiso = await ctx.paso('permiso', () =>
      Promise.resolve(
        exigirPermisoParaCancelar(ctx, orden.id, entrada.autorizacion, false, cajeroPidePin),
      ),
    );
    await ctx.paso('gastar_autorizacion', () =>
      gastarElPermisoParaCancelar(ctx.tx, organizacionId, permiso),
    );
    const autorizadoPor = permiso?.supervisor ?? null;

    // H-018 · Lo que valía el descuento ANTES de anular: la cuenta se achica, el descuento se revalora.
    const descuentoAntes = await descuentoVigenteDe(ctx.tx, organizacionId, orden.id);

    const linea = await ctx.paso('cargar_linea', () =>
      ctx.tx
        .selectFrom('orden_lineas')
        .select([
          'id',
          'cantidad',
          'subtotal_centavos',
          'descuento_centavos',
          'total_centavos',
          'anulada_en',
        ])
        .where('organizacion_id', '=', organizacionId)
        .where('orden_id', '=', orden.id)
        .where('id', '=', entrada.lineaId)
        .executeTakeFirst(),
    );

    if (linea === undefined) {
      throw new ErrorDominio('LINEA_NO_ENCONTRADA', 'Esa línea no es de esta cuenta.');
    }
    if (linea.anulada_en !== null) {
      throw new ErrorDominio('ORDEN_NO_EDITABLE', 'Esa línea ya está anulada.');
    }

    const partida = partirLineaParaAnular(
      {
        cantidad: linea.cantidad,
        subtotalCentavos: linea.subtotal_centavos,
        descuentoCentavos: linea.descuento_centavos,
        totalCentavos: linea.total_centavos,
      },
      entrada.cantidad,
    );

    // DP-13.3 · Si el platillo ya estaba hecho, lo anulado sale del almacén como merma.
    await ctx.paso('merma_por_cancelacion', () =>
      mermaDelPlatilloAnulado(
        { tx: ctx.tx, organizacionId, empleoId },
        {
          ordenId: orden.id,
          lineaId: entrada.lineaId,
          cantidad: partida.anulada.cantidad,
          motivo: `platillo anulado (${entrada.motivo})`,
        },
      ),
    );

    const escrita = await ctx.paso('anular', () =>
      anularLinea(ctx.tx, {
        organizacionId,
        sucursalId: orden.sucursal_id,
        ordenId: orden.id,
        lineaId: entrada.lineaId,
        mesaId: orden.mesa_id,
        porcionAnulada: partida.anulada,
        porcionRestante: partida.restante,
        motivo: entrada.motivo,
        nota: entrada.nota ?? null,
        empleadoId: empleoId,
        ahora: ctx.ahora,
      }),
    );

    // DP-15 · F1 · Si era el único platillo vivo de su comanda, la comanda sale de la estación,
    // y la mesa se mueve según lo que quede (la revisión de código).
    const canceladas = await ctx.paso('cerrar_comandas_vacias', () =>
      cancelarComandasSinPlatillos(ctx.tx, organizacionId, entrada.lineaId),
    );
    if (canceladas.length > 0) {
      await ctx.paso('mover_la_mesa', () =>
        moverLaMesaTrasCancelar(ctx.tx, {
          organizacionId,
          canceladas,
          empleoId,
          ahora: ctx.ahora,
        }),
      );
    }

    // Hallazgo 7 · Las comandas que siguen vivas se ajustan a lo que les queda: si el plato que
    // faltaba era el que se quitó y el otro ya estaba listo, la comanda queda lista y la mesa
    // espera la entrega, igual que si la cocina hubiera marcado el último plato.
    await ajustarComandasTrasAnular(ctx.tx, (nombre, fn) => ctx.paso(nombre, fn), {
      organizacionId,
      lineaId: entrada.lineaId,
      empleoId,
      ahora: ctx.ahora,
    });

    const { descuentoQuitado } = await revaluarElDescuento(ctx, orden.id, descuentoAntes);

    // Los totales se recalculan desde las líneas VIVAS, con la misma `cotizar`
    // del cobro. Restarle el importe anulado al total guardado sería un segundo
    // sitio donde se calcula un total, que es la señal 4 de desviación
    // arquitectónica de `04-ARQUITECTURA §9`.
    const { totales } = await ctx.paso('recalcular_totales', () =>
      cotizar(ctx.tx, organizacionId, orden.id),
    );

    // L4-02 (R2-01) · Lo anulado que se informa y se audita es EL VALOR DE LO ANULADO: el subtotal
    // de la porción anulada de la línea, antes de descuentos, siempre >= 0 (el mismo número en la
    // respuesta, la auditoría, Registros y el corte). Lo que le pasó al total de la cuenta —que con
    // un descuento fijo que la revaluación quita puede SUBIR— va aparte, en la auditoría.
    const importeAnulado = partida.anulada.subtotalCentavos;

    await ctx.paso('guardar_totales', () =>
      ctx.tx
        .updateTable('ordenes')
        .set({
          subtotal_centavos: totales.subtotalCentavos,
          descuento_centavos: totales.descuentoCentavos,
          impuestos_centavos: totales.impuestosCentavos,
          total_centavos: totales.totalCentavos,
          costo_total_centavos: totales.costoTotalCentavos,
          utilidad_centavos: totales.utilidadCentavos,
          margen_bp: totales.margenBp,
          version: orden.version + 1,
          updated_at: ctx.ahora,
        })
        .where('organizacion_id', '=', organizacionId)
        .where('id', '=', orden.id)
        .execute(),
    );

    // H-034 · Una parte de una cuenta dividida: la madre vale lo que suman sus partes, y la base lo
    // exige al confirmar (`division_cuadra`). Sin esto, quitar un platillo de una parte reventaba.
    // H-039 · Y si la parte se quedó sin una sola línea viva se cierra sola, por el mismo camino de
    // «cancelar una parte» (que ya ajusta a la madre y a la mesa), con el permiso que ya se exigió.
    const madreId = orden.orden_padre_id;
    let parteCerrada = false;
    if (madreId !== null) {
      parteCerrada = (await lineasVivas(ctx.tx, organizacionId, orden.id)) === 0;
      if (parteCerrada) {
        await ctx.paso('cerrar_la_parte_vacia', () =>
          cerrarLaParteSinLineas(ctx, {
            madreId,
            parteId: orden.id,
            estadoPrevio: orden.estado,
            lineaId: entrada.lineaId,
            autorizadoPor,
          }),
        );
      } else {
        await ctx.paso('ajustar_la_madre', () =>
          ajustarLaMadreASusPartes(ctx.tx, organizacionId, madreId, ctx.ahora),
        );
      }
    }

    ctx.auditar({
      entidadId: orden.id,
      payload: {
        lineaId: entrada.lineaId,
        motivo: entrada.motivo,
        cantidadAnulada: partida.anulada.cantidad,
        importeAnuladoCentavos: importeAnulado.toString(),
        totalAntesCentavos: orden.total_centavos.toString(),
        totalDespuesCentavos: totales.totalCentavos.toString(),
        entera: partida.restante === null,
        itemsCancelados: escrita.itemsCancelados,
        itemsReducidos: escrita.itemsReducidos,
        ...(descuentoQuitado === null ? {} : { descuentoQuitado }),
        ...(parteCerrada ? { parteCerrada: 'sin_lineas' } : {}),
        autorizadoPor,
        // DP-25 · La firma gastada: `gastarLaAutorizacion` la busca aquí y no la deja reusar.
        ...(permiso === null ? {} : { autorizacion: permiso.n }),
      },
    });

    return {
      ordenId: orden.id,
      lineaAnuladaId: escrita.lineaAnuladaId,
      lineaVivaId: escrita.lineaVivaId,
      importeAnuladoCentavos: importeAnulado.toString(),
      totalCentavos: totales.totalCentavos.toString(),
      itemsCancelados: escrita.itemsCancelados,
      itemsReducidos: escrita.itemsReducidos,
      ...(parteCerrada ? { parteCancelada: true } : {}),
      ...(descuentoQuitado === null ? {} : { descuentoQuitado }),
    };
  },
});

const MOTIVO_PARTE_SIN_LINEAS = 'Parte sin líneas: se anularon todas';

async function lineasVivas(
  tx: Transaccion,
  organizacionId: string,
  ordenId: string,
): Promise<number> {
  const filas = await tx
    .selectFrom('orden_lineas')
    .select('id')
    .where('organizacion_id', '=', organizacionId)
    .where('orden_id', '=', ordenId)
    .where('anulada_en', 'is', null)
    .execute();
  return filas.length;
}

/**
 * H-039 · La parte ya no tiene líneas vivas: se cancela como al «cancelar una parte» y se ajustan
 * la madre y la mesa. La cocina ya se movió al anular cada línea (`cerrar_comandas_vacias`).
 *
 * R2-03 · Y deja su propia entrada de cancelación en la auditoría (`restaurante.cancelar_orden`,
 * con el motivo, la cuenta de la que es parte, quien autorizó y la línea cuya anulación la cerró;
 * el mismo `correlation_id` que la anulación): el reporte la encuentra por el mismo camino que una
 * cancelación a mano y sabe que no es otra cancelación aparte (`cerradaPorAnulacion`).
 */
async function cerrarLaParteSinLineas(
  ctx: ContextoComando<Transaccion>,
  datos: {
    readonly madreId: string;
    readonly parteId: string;
    readonly estadoPrevio: string;
    readonly lineaId: string;
    readonly autorizadoPor: string | null;
  },
): Promise<void> {
  const { organizacionId, empleoId } = ctx.ambito;
  const filas = await cerrarOrdenCancelada(ctx.tx, {
    organizacionId,
    ordenId: datos.parteId,
    motivo: MOTIVO_PARTE_SIN_LINEAS,
    empleoId,
    ahora: ctx.ahora,
  });
  if (filas !== 1) {
    throw new ErrorDominio(
      'ORDEN_NO_EDITABLE',
      'Esa cuenta cambió mientras se anulaba: alguien la cobró o la canceló antes. Revísala.',
    );
  }
  await cerrarLaParteCancelada(ctx.tx, {
    organizacionId,
    madreId: datos.madreId,
    parteId: datos.parteId,
    empleoId,
    ahora: ctx.ahora,
  });
  await repoComandos.escribirAuditoria(ctx.tx, {
    organizacionId,
    identidadId: ctx.ambito.identidadId,
    terminalId: ctx.ambito.terminalId,
    accion: 'restaurante.cancelar_orden',
    entidad: 'orden',
    entidadId: datos.parteId,
    correlationId: ctx.correlationId,
    payload: payloadDeAuditoria({
      v: 1,
      comando: 'restaurante.cancelar_orden',
      rol: ctx.ambito.rol,
      empleoId,
      sucursalId: ctx.ambito.sucursalId,
      motivo: MOTIVO_PARTE_SIN_LINEAS,
      estadoPrevio: datos.estadoPrevio,
      parteDeLaCuenta: datos.madreId,
      autorizadoPor: datos.autorizadoPor,
      cerradaPorAnulacion: true,
      lineaAnulada: datos.lineaId,
    }),
  });
}
