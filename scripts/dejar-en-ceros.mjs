#!/usr/bin/env node
/**
 * DEJAR UN NEGOCIO EN CEROS, por los comandos de la aplicación (DP-18 · 1.6, PAR-2.L8 · H-024).
 *
 *   node --conditions=react-server scripts/dejar-en-ceros.mjs --org <slug> --persona "<dueño>" \
 *     --desde AAAA-MM-DD --ventas <n>
 *       ENSAYO por omisión: imprime a quién tocaría y lo que haría; no escribe.
 *   … --aplicar --confirmo <slug> --negocio-id <uuid>
 *       lo hace (el ID es el que imprimió el ensayo).
 *
 * Antes de que un negocio opere, lo vendido es de prueba. Esto:
 *   1. comprueba que TODO lo que encuentra es de prueba: ninguna cuenta, caja, corte, pago ni
 *      movimiento de caja anterior al día `--desde` (zona del negocio), y no más cuentas cobradas que
 *      `--ventas`; si algo no cuadra, se niega y no escribe nada;
 *   2. purga las ventas (`mantenimiento.purgar_ventas`, revirtiendo el inventario que movieron);
 *   3. borra las cajas y sus cortes (`mantenimiento.purgar_seccion` «cortes»);
 *   4. reinicia los folios (`mantenimiento.reiniciar_folios`) a su «Primer folio» de Configuración y
 *      comprueba y dice cuál es el siguiente;
 *   5. deja la auditoría como está (y le suma estos pasos, firmados por el dueño de `--persona`).
 * Las compras, los gastos, el catálogo, las personas, las mesas y la configuración no se tocan.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): sirve a una demo o a un negocio nuevo, NUNCA a uno de los
 * cuatro reales. Un negocio que ya opera de verdad (`operacion_desde` y una cuenta posterior, DP-21 ·
 * H1) se niega también en ensayo: lo cobrado ya no se borra con ningún guion.
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';

const GUION = {
  nombre: 'dejar-en-ceros',
  clases: ['demo', 'nuevo'],
  destruyeDinero: true,
  uso:
    'dejar-en-ceros.mjs --org <slug> --persona "<dueño>" --desde AAAA-MM-DD --ventas <n> ' +
    '[--aplicar --confirmo <slug> --negocio-id <uuid>]',
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComoPlataforma }) => {
  const argumento = (nombre) => {
    const i = process.argv.indexOf(`--${nombre}`);
    return i === -1 ? null : (process.argv[i + 1] ?? null);
  };
  const desde = argumento('desde');
  const ventas = argumento('ventas');
  if (banderas.persona === null || desde === null || ventas === null) {
    throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !/^\d+$/.test(ventas)) {
    throw new ErrorDeGuarda('USO', '--desde va como AAAA-MM-DD y --ventas es un número entero.');
  }

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { purgarVentas, purgarSeccionDelHistorico } =
    await import('../packages/app/src/mantenimiento/index.ts');
  const { reiniciarFolios, loQueHayParaDejarEnCeros, motivosParaNoDejarEnCeros } =
    await import('../packages/app/src/mantenimiento/en-ceros.ts');
  const { foliosEn } = await import('../packages/app/src/configuracion/folios-del-negocio.ts');

  // 1 · Sólo datos de prueba.
  const hay = await loQueHayParaDejarEnCeros(db, negocio.id, desde);
  console.log(`«${negocio.nombre}» desde el ${desde} (zona del negocio):`);
  for (const [que, n] of Object.entries(hay.conteos)) console.log(`  ${que}: ${String(n)}`);
  const motivos = motivosParaNoDejarEnCeros(hay, Number(ventas));
  if (motivos.length > 0) {
    throw new ErrorDeGuarda(
      'NO_ES_DE_PRUEBA',
      `No es sólo lo de prueba (${motivos.join('; ')}): no se escribe nada.`,
    );
  }
  if (!aplicar) {
    console.log(
      `◦ Ensayo: purgaría ${String(hay.conteos.cuentas)} cuentas (revirtiendo inventario), ` +
        `borraría ${String(hay.conteos.cajas)} cajas con sus cortes y reiniciaría los folios a su «Primer folio». ` +
        'La auditoría se queda. Para hacerlo: ' +
        `--aplicar --confirmo ${negocio.slug} --negocio-id ${negocio.id}`,
    );
    return;
  }

  const ambito = await actuarComoPlataforma(banderas.persona);
  const confirmacionNombreNegocio = negocio.nombre;
  const marca = `${negocio.id}:${desde}:${ventas}`;

  // 2 · Las ventas de prueba, con el inventario que movieron de vuelta.
  const v = await comando(purgarVentas, {
    ambito,
    entrada: { confirmacionNombreNegocio, revertirInventario: true },
    idempotencyKey: `dejar-en-ceros:ventas:${marca}`,
  });
  if (!v.ok) throw new Error(`purgar ventas: ${v.error.codigo} · ${v.error.mensaje}`);
  console.log(`✓ Ventas purgadas: ${JSON.stringify(v.datos.borrado)}`);

  // 3 · Las cajas y sus cortes (la que quedó abierta, también).
  const c = await comando(purgarSeccionDelHistorico, {
    ambito,
    entrada: { confirmacionNombreNegocio, seccion: 'cortes' },
    idempotencyKey: `dejar-en-ceros:cortes:${marca}`,
  });
  if (!c.ok) throw new Error(`purgar cajas: ${c.error.codigo} · ${c.error.mensaje}`);
  console.log(`✓ Cajas y cortes borrados: ${JSON.stringify(c.datos.borrado)}`);

  // 4 · Los folios, desde su «Primer folio».
  const f = await comando(reiniciarFolios, {
    ambito,
    entrada: { confirmacionNombreNegocio },
    idempotencyKey: `dejar-en-ceros:folios:${marca}`,
  });
  if (!f.ok) throw new Error(`reiniciar folios: ${f.error.codigo} · ${f.error.mensaje}`);
  console.log(`✓ Folios reiniciados: ${JSON.stringify(f.datos.borrado)}`);
  const configuracion = await db
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirst();
  const primeros = foliosEn(configuracion?.valores);
  const siguientes = await db
    .selectFrom('folios')
    .select(['serie', 'siguiente'])
    .where('organizacion_id', '=', negocio.id)
    .where('serie', 'in', ['A', 'CC'])
    .execute();
  const falta = [
    ['A', 'cuentas', primeros.primerFolioDeCuentas],
    ['CC', 'cortes', primeros.primerFolioDeCortes],
  ].filter(([serie, , primero]) =>
    siguientes.some((fila) => fila.serie === serie && fila.siguiente !== BigInt(primero)),
  );
  if (falta.length > 0) {
    throw new Error(`El siguiente folio no quedó en el «Primer folio»: ${JSON.stringify(falta)}`);
  }
  console.log(
    `✓ El siguiente folio de las cuentas es el ${String(primeros.primerFolioDeCuentas)} y el de los cortes el ${String(primeros.primerFolioDeCortes)}.`,
  );

  const despues = await loQueHayParaDejarEnCeros(db, negocio.id, desde);
  console.log(`✓ Hecho «${negocio.slug}»: ${JSON.stringify(despues.conteos)}`);
  if (Object.values(despues.conteos).some((n) => n !== 0)) {
    throw new Error('Quedaron datos de prueba después de dejar en ceros.');
  }
});
