'use client';
import { aCentavos, aPesos } from '../components/caja/dinero.js';
import { repartoDePropinasEn } from '@morphiqpos/contracts';
import { canAccessModule, getCurrentPackage } from '../lib/packageConfig.js';

/**
 * Utilidades para manejar propinas en todo el sistema.
 * Reglas:
 * - Las propinas NO son ingresos del restaurante.
 * - Nunca afectan: ventas, utilidad, costos, inventario, recetas, margen.
 * - Se separan por estado: pendiente (no liquidada) / liquidada.
 */

/**
 * True si las propinas se enseñan: el negocio no las apagó Y su plantilla tiene el módulo
 * `propinas` (el mismo que abre `propinas.del_rango` en el servidor). Sin configuración todavía,
 * no se esconde nada.
 */
export function tipsEnabled(config) {
  if (!config) return true;
  if (config.propinas_activas === false) return false;
  return canAccessModule('propinas', getCurrentPackage(config));
}

/**
 * True si el PORTAL del comensal enseña las propinas. Su configuración pública no trae la plantilla
 * (`paquete_modo` no viaja: publicaría el plan comercial), así que no puede usar el módulo de la
 * plantilla como `tipsEnabled`: decide con `propinas_activas`, que el servidor ya deriva para él.
 */
export function propinasEnElPortal(config) {
  if (!config) return true;
  return config.propinas_activas !== false;
}

/**
 * True si se enseña lo que REPARTE las propinas («Liquidar», el esquema): sólo donde el servidor
 * lo acepta (`repartoDePropinasEn`, la misma lista que declaran `propinas.liquidar` y
 * `propinas.guardar_esquema`). Cafetería y estética tienen propinas pero no ese reparto. Sin
 * configuración todavía, lo estricto: no se enseña.
 */
export function repartoDePropinasSeEnseña(config) {
  if (!config) return false;
  return tipsEnabled(config) && repartoDePropinasEn(getCurrentPackage(config));
}

const TIPOS_DE_PROPINA_PENDIENTE = ['pendiente', 'pendiente_cliente', 'decidir_en_caja'];

/**
 * Decide si el cajero todavía debe confirmar la propina antes de cobrar.
 *
 * Un monto manual que llega del QR requiere una confirmación. Al confirmar, la
 * caja marca `propina_origen: 'caja'`; esa marca explícita permite el cobro en
 * el siguiente intento sin volver a abrir el diálogo.
 */
export function requiereConfirmarPropinaAntesDeCobrar(venta, config) {
  if (!tipsEnabled(config)) return false;
  if (TIPOS_DE_PROPINA_PENDIENTE.includes(venta?.propina_tipo)) return true;
  return venta?.propina_tipo === 'monto_manual' && venta?.propina_origen !== 'caja';
}

/** Parsea CSV de porcentajes sugeridos. Default [5,10,15,20]. */
export function getPorcentajesSugeridos(config) {
  const raw = config?.propina_porcentajes_sugeridos;
  if (!raw || typeof raw !== 'string') return [5, 10, 15, 20];
  const list = raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 100);
  // Hasta 6, como promete la Configuración: lo que sobre no se pinta.
  return list.length > 0 ? list.slice(0, 6) : [5, 10, 15, 20];
}

/**
 * La propina por porcentaje de un importe, en pesos, AL CENTAVO EXACTO (DP-22, Fase D).
 *
 * Se calcula en centavos enteros y se redondea una sola vez, con el medio centavo hacia arriba, igual
 * que el servidor (`aplicarPorcentaje`). Antes cada pantalla hacía `Math.round(pesos * (pct / 100) * 100)
 * / 100` en punto flotante, y $28,771.50 al 15 % (4,315.725) daba $4,315.72 en vez de $4,315.73: un
 * centavo de menos en el diálogo de la Caja y en el portal.
 */
export function propinaPorPorcentaje(importePesos, porcentaje) {
  const base = aCentavos(importePesos);
  const pct = Number(porcentaje);
  if (!Number.isFinite(base) || !Number.isFinite(pct) || base <= 0 || pct <= 0) return 0;
  return aPesos(Math.round((base * pct) / 100));
}

/**
 * Importe de propina en pesos.
 *
 * Una venta pagada lo recibe de la proyección exacta de `pagos`. Antes del
 * cobro sólo existen el total y los puntos base de la orden, así que se deriva
 * el importe y se redondea una vez en centavos.
 */
export function propinaDerivada(venta) {
  const yaElegida = Number(venta?.propina_monto);
  if (Number.isFinite(yaElegida) && yaElegida > 0) return yaElegida;
  if (venta?.propina_tipo !== 'porcentaje' && venta?.propina_tipo !== 'monto_manual') return 0;
  const porcentaje = Number(venta?.propina_porcentaje) || 0;
  if (porcentaje <= 0) return 0;
  return aPesos(Math.round((aCentavos(venta?.total) * porcentaje) / 100));
}

/**
 * DP-14 ronda 2 (QA2-A3) · Al releer la cuenta del cobro (tras aplicar o reemplazar un descuento), la
 * propina que el cajero ya ELIGIÓ en la caja se conserva: el porcentaje, sobre el total nuevo; un
 * monto a mano o «sin propina», tal cual. El servidor no la guarda hasta cobrar, así que la cuenta
 * releída la trae otra vez «pendiente» y el cobro la volvía a pedir. Sin elegirla en la caja (o si es
 * otra cuenta), manda lo que diga la cuenta releída.
 */
export function propinaAlReleer(anterior, releida) {
  if (anterior?.id !== releida?.id || anterior?.propina_origen !== 'caja') {
    return { propina_monto: propinaDerivada(releida) };
  }
  const porcentaje = Number(anterior.propina_porcentaje) || 0;
  const propina_monto =
    anterior.propina_tipo === 'porcentaje' && porcentaje > 0
      ? aPesos(Math.round((aCentavos(releida?.total) * porcentaje) / 100))
      : Number(anterior.propina_monto) || 0;
  return {
    propina_monto,
    propina_porcentaje: porcentaje,
    propina_tipo: anterior.propina_tipo,
    propina_origen: 'caja',
  };
}

/** Devuelve solo ventas pagadas con propina > 0. */
export function filtrarVentasConPropina(ventas) {
  const safe = Array.isArray(ventas) ? ventas : [];
  return safe.filter((v) => v?.estado === 'pagada' && propinaDerivada(v) > 0);
}

/** Suma de propinas de un array de ventas. */
export function sumarPropinas(ventas) {
  const safe = Array.isArray(ventas) ? ventas : [];
  return safe.reduce((s, v) => s + propinaDerivada(v), 0);
}

/** Filtra ventas dentro de un rango de fechas usando fecha_cierre. */
export function filtrarVentasEnRango(ventas, from, to) {
  const safe = Array.isArray(ventas) ? ventas : [];
  const ti = from instanceof Date ? from.getTime() : new Date(from).getTime();
  const tf = to instanceof Date ? to.getTime() : new Date(to).getTime();
  return safe.filter((v) => {
    const ref = v?.fecha_cierre || v?.fecha_apertura || v?.created_date;
    if (!ref) return false;
    const t = new Date(ref).getTime();
    return Number.isFinite(t) && t >= ti && t <= tf;
  });
}

/** Agrupa propinas por mesero. Devuelve array ordenado desc. */
export function agruparPropinasPorMesero(ventas) {
  const safe = Array.isArray(ventas) ? ventas : [];
  const map = {};
  safe.forEach((v) => {
    const monto = propinaDerivada(v);
    if (monto <= 0) return;
    const key = v?.usuario_mesero_id || '__sin_mesero__';
    if (!map[key]) {
      map[key] = {
        mesero_id: v?.usuario_mesero_id || null,
        mesero_nombre: v?.usuario_mesero_nombre || 'Sin mesero / venta directa',
        total: 0,
        num_ventas: 0,
        venta_ids: [],
      };
    }
    map[key].total += monto;
    map[key].num_ventas += 1;
    if (v?.id) map[key].venta_ids.push(v.id);
  });
  return Object.values(map).sort((a, b) => b.total - a.total);
}

/**
 * Desglose EXACTO por método de pago — sin reparto proporcional.
 *
 * Reglas:
 * - Ventas por método: vienen directamente de monto_efectivo / monto_tarjeta /
 *   monto_transferencia, MENOS la propina_<metodo> exacta cuando existe (porque
 *   monto_<metodo> incluye la propina cobrada en ese método).
 * - Propinas por método: usan propina_efectivo / propina_tarjeta /
 *   propina_transferencia que se capturan exactos en el momento del cobro.
 * - Total por método = ventas + propinas (lo que físicamente se recibió).
 *
 * Compatibilidad con ventas antiguas (sin propina_<metodo>):
 *   a) Si solo hay UN método de pago, toda la propina se atribuye a ese método.
 *      Esto es contablemente correcto: en una venta de un solo método no hay
 *      ambigüedad — el cliente pagó propina por el mismo medio.
 *   b) Si la venta es mixta antigua sin desglose exacto, NO se reparte
 *      proporcionalmente. La propina se atribuye al `metodo_pago` declarado
 *      (o efectivo si está vacío) y se marca con `tiene_propina_sin_metodo: true`
 *      para que la UI pueda señalarlo si lo desea.
 */
export function desgloseMetodosPagoExacto(ventas) {
  const safe = Array.isArray(ventas) ? ventas : [];
  const resultado = {
    efectivo: { ventas: 0, propinas: 0, total: 0 },
    tarjeta: { ventas: 0, propinas: 0, total: 0 },
    transferencia: { ventas: 0, propinas: 0, total: 0 },
    propinas_sin_metodo: 0, // diagnóstico: cuánto vino de ventas antiguas mixtas sin desglose exacto
  };

  safe.forEach((v) => {
    const ventaReal = Number(v?.total) || 0;
    const propina = propinaDerivada(v);
    if (ventaReal <= 0 && propina <= 0) return;

    const ef = Number(v?.monto_efectivo) || 0;
    const ta = Number(v?.monto_tarjeta) || 0;
    const tr = Number(v?.monto_transferencia) || 0;

    // ¿La venta YA trae el desglose exacto de propinas por método?
    const tieneDesglose =
      v?.propina_efectivo !== undefined ||
      v?.propina_tarjeta !== undefined ||
      v?.propina_transferencia !== undefined;

    let pEf = Number(v?.propina_efectivo) || 0;
    let pTa = Number(v?.propina_tarjeta) || 0;
    let pTr = Number(v?.propina_transferencia) || 0;

    if (!tieneDesglose && propina > 0) {
      // Compatibilidad: ventas antiguas. NO repartimos proporcionalmente.
      const metodosUsados = [
        ef > 0 ? 'efectivo' : null,
        ta > 0 ? 'tarjeta' : null,
        tr > 0 ? 'transferencia' : null,
      ].filter(Boolean);
      if (metodosUsados.length === 1) {
        // Pago de un solo método: toda la propina a ese método (exacto).
        if (metodosUsados[0] === 'efectivo') pEf = propina;
        else if (metodosUsados[0] === 'tarjeta') pTa = propina;
        else pTr = propina;
      } else {
        // Mixto antiguo sin desglose: atribuir al metodo_pago declarado o efectivo.
        const m = v?.metodo_pago;
        if (m === 'tarjeta') pTa = propina;
        else if (m === 'transferencia') pTr = propina;
        else pEf = propina;
        resultado.propinas_sin_metodo += propina;
      }
    }

    // Ventas reales por método = lo cobrado en ese método MENOS su propina exacta.
    // (monto_<metodo> en POS guarda lo que físicamente entró en ese método,
    // que incluye la propina cobrada en ese método.)
    resultado.efectivo.ventas += Math.max(0, ef - pEf);
    resultado.tarjeta.ventas += Math.max(0, ta - pTa);
    resultado.transferencia.ventas += Math.max(0, tr - pTr);

    resultado.efectivo.propinas += pEf;
    resultado.tarjeta.propinas += pTa;
    resultado.transferencia.propinas += pTr;
  });

  resultado.efectivo.total = resultado.efectivo.ventas + resultado.efectivo.propinas;
  resultado.tarjeta.total = resultado.tarjeta.ventas + resultado.tarjeta.propinas;
  resultado.transferencia.total = resultado.transferencia.ventas + resultado.transferencia.propinas;

  return resultado;
}

/**
 * @deprecated — se conserva como alias para compatibilidad de imports.
 * Internamente usa `desgloseMetodosPagoExacto` (sin reparto proporcional).
 */
export function desgloseMetodosPagoConPropinas(ventas) {
  return desgloseMetodosPagoExacto(ventas);
}
