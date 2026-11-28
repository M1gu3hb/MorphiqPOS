#!/usr/bin/env node
/**
 * LIMPIAR LAS VENTAS DE PRUEBA (DP-12.1, PAR-2.L8 · H-024), por los comandos de la aplicación.
 *
 *   node --conditions=react-server scripts/limpiar-ventas-de-prueba.mjs --org <slug> \
 *     --persona "<dueño>" --mesa <n> --motivo "<texto>"
 *       ENSAYO por omisión: dice a quién tocaría y qué haría; no escribe.
 *   … --aplicar --confirmo <slug> --negocio-id <uuid>
 *       lo hace (el ID es el que imprimió el ensayo).
 *
 * Antes de que el negocio opere con el sistema, lo único vendido es de prueba. Esto:
 *   1. comprueba que SÓLO hay datos de prueba: 0 pagos, 0 cajas y, como mucho, una cuenta, la de
 *      `--mesa`, sin cobrar (o ya cancelada, si se corre otra vez);
 *   2. cancela esa cuenta con `restaurante.cancelar_orden` y el motivo dado (la mesa queda libre);
 *   3. purga las ventas con `mantenimiento.purgar_ventas`, con el nombre del negocio como
 *      confirmación y SIN revertir inventario (una cuenta que no se cobró no consumió nada).
 * Todo firmado por el dueño de `--persona`, con su auditoría. Si algo no cuadra, no escribe nada.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): sirve a una demo o a un negocio nuevo, NUNCA a uno de los
 * cuatro reales, y se niega con un negocio que ya opera (también en ensayo).
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';

const GUION = {
  nombre: 'limpiar-ventas-de-prueba',
  clases: ['demo', 'nuevo'],
  destruyeDinero: true,
  uso:
    'limpiar-ventas-de-prueba.mjs --org <slug> --persona "<dueño>" --mesa <n> --motivo "<texto>" ' +
    '[--aplicar --confirmo <slug> --negocio-id <uuid>]',
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComoPlataforma }) => {
  const argumento = (nombre) => {
    const i = process.argv.indexOf(`--${nombre}`);
    return i === -1 ? null : (process.argv[i + 1] ?? null);
  };
  const numeroMesa = argumento('mesa');
  const motivo = argumento('motivo');
  if (banderas.persona === null || numeroMesa === null || motivo === null) {
    throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);
  }

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { cancelarOrden } = await import('../packages/app/src/restaurante/index.ts');
  const { purgarVentas } = await import('../packages/app/src/mantenimiento/index.ts');

  /** Cuántas filas tiene la tabla para el negocio. */
  const cuantas = async (tabla) => {
    const fila = await db
      .selectFrom(tabla)
      .select((eb) => eb.fn.countAll().as('n'))
      .where('organizacion_id', '=', negocio.id)
      .executeTakeFirstOrThrow();
    return Number(fila.n);
  };

  // 1 · Sólo datos de prueba.
  const pagos = await cuantas('pagos');
  const cajas = await cuantas('sesiones_caja');
  const ordenes = await db
    .selectFrom('ordenes')
    .leftJoin('mesas', 'mesas.id', 'ordenes.mesa_id')
    .select([
      'ordenes.id',
      'ordenes.estado',
      'ordenes.total_centavos',
      'ordenes.created_at',
      'mesas.numero',
    ])
    .where('ordenes.organizacion_id', '=', negocio.id)
    .execute();
  console.log(
    `«${negocio.nombre}»: ${String(pagos)} pagos, ${String(cajas)} cajas, ${String(ordenes.length)} cuentas.`,
  );
  for (const o of ordenes) {
    console.log(
      `  cuenta ${o.id} · mesa ${String(o.numero)} · ${o.estado} · $${(Number(o.total_centavos) / 100).toFixed(2)} · ${new Date(o.created_at).toISOString()}`,
    );
  }
  const laDePrueba = ordenes.find((o) => String(o.numero) === String(numeroMesa));
  const motivos = [];
  if (pagos !== 0) motivos.push(`hay ${String(pagos)} pagos`);
  if (cajas !== 0) motivos.push(`hay ${String(cajas)} cajas`);
  if (ordenes.length > 1)
    motivos.push(`hay ${String(ordenes.length)} cuentas, no sólo la de prueba`);
  if (ordenes.length === 1 && laDePrueba === undefined) {
    motivos.push(`la única cuenta no es de la mesa ${numeroMesa}`);
  }
  if (laDePrueba !== undefined && laDePrueba.estado === 'pagada')
    motivos.push('la cuenta ya se cobró');
  if (motivos.length > 0) {
    throw new ErrorDeGuarda(
      'NO_ES_DE_PRUEBA',
      `No son sólo datos de prueba (${motivos.join('; ')}): no se escribe nada.`,
    );
  }

  if (!aplicar) {
    console.log(
      `◦ Ensayo: cancelaría ${laDePrueba ? `la cuenta de la mesa ${numeroMesa} («${motivo}»)` : 'nada (no hay cuenta)'} y purgaría las ventas sin revertir inventario. ` +
        `Para hacerlo: --aplicar --confirmo ${negocio.slug} --negocio-id ${negocio.id}`,
    );
    return;
  }

  const ambito = await actuarComoPlataforma(banderas.persona);

  // 2 · La cuenta de prueba, cancelada: la mesa queda libre.
  if (laDePrueba !== undefined) {
    const r = await comando(cancelarOrden, {
      ambito,
      entrada: { ordenId: laDePrueba.id, motivo },
      idempotencyKey: `limpiar-ventas-de-prueba:cancelar:${laDePrueba.id}`,
    });
    if (!r.ok) throw new Error(`cancelar: ${r.error.codigo} · ${r.error.mensaje}`);
    console.log(
      `✓ Cuenta de la mesa ${numeroMesa} cancelada${r.datos.yaEstabaCancelada ? ' (ya lo estaba)' : ''}; mesa liberada: ${String(r.datos.mesaLiberada)}.`,
    );
  }

  // 3 · Las ventas, purgadas, sin revertir inventario.
  const p = await comando(purgarVentas, {
    ambito,
    entrada: { confirmacionNombreNegocio: negocio.nombre, revertirInventario: false },
    idempotencyKey: `limpiar-ventas-de-prueba:purgar:${negocio.id}:${laDePrueba?.id ?? 'sin-cuenta'}`,
  });
  if (!p.ok) throw new Error(`purgar: ${p.error.codigo} · ${p.error.mensaje}`);
  console.log(`✓ Ventas purgadas: ${JSON.stringify(p.datos.borrado)}`);

  const mesa = await db
    .selectFrom('mesas')
    .select(['estado', 'orden_activa_id'])
    .where('organizacion_id', '=', negocio.id)
    .where('numero', '=', Number(numeroMesa))
    .where('activa', '=', true)
    .executeTakeFirst();
  const quedan = await cuantas('ordenes');
  console.log(
    `✓ Hecho «${negocio.slug}»: ${String(quedan)} cuentas; mesa ${numeroMesa} ${String(mesa?.estado)}${mesa?.orden_activa_id ? ' (¡con cuenta!)' : ''}.`,
  );
  if (quedan !== 0 || mesa?.estado !== 'libre' || mesa.orden_activa_id !== null) {
    throw new Error('Las ventas no quedaron en ceros o la mesa no quedó libre.');
  }
});
