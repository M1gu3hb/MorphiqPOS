#!/usr/bin/env node
/**
 * ACTIVAR (O QUITAR) EL BLOQUEO DESPUÉS DEL ARRANQUE (DP-21 · Bloque 6 · H1, PAR-2.L8 · H-024), por
 * los comandos de la aplicación.
 *
 *   node --conditions=react-server scripts/operacion-real.mjs --org <slug> --persona "<dueño>" [--quitar]
 *       ENSAYO por omisión: dice cómo está y qué haría; no escribe.
 *   … --aplicar --confirmo <slug>                        activa «ya se opera»
 *   … --quitar --aplicar --confirmo <slug> --negocio-id <uuid>   levanta el bloqueo (auditado)
 *
 * Sin `--quitar` es `mantenimiento.activar_operacion`: guarda la hora del SERVIDOR como
 * `operacion_desde`. Desde entonces, una sola cuenta creada después de esa hora hace que dejar en
 * ceros, reiniciar folios, purgar ventas o cortes y cambiar el «Primer folio» se nieguen: lo cobrado
 * ya no se borra. Activarla otra vez no la mueve. Activar es PROTECTOR: sirve también a un negocio
 * real.
 *
 * `--quitar` es `mantenimiento.quitar_bloqueo_de_operacion`: el usuario de plataforma (el guion lo
 * comprueba antes de escribir), con el nombre del negocio como confirmación; la auditoría guarda la fecha que tenía. Es el ÚNICO camino para levantar el
 * bloqueo y por eso exige también `--negocio-id`.
 *
 * Ninguno de los dos comandos tiene ruta HTTP: este guion, con acceso a la base, es el camino.
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';

const quitar = process.argv.includes('--quitar');
const GUION = {
  nombre: quitar ? 'operacion-real --quitar' : 'operacion-real',
  clases: ['demo', 'nuevo', 'real'],
  exigeNegocioId: quitar,
  uso:
    'operacion-real.mjs --org <slug> --persona "<dueño>" [--quitar] ' +
    '[--aplicar --confirmo <slug> [--negocio-id <uuid>]]',
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComoPlataforma }) => {
  if (banderas.persona === null) throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { activarOperacion, quitarBloqueoDeOperacion } =
    await import('../packages/app/src/mantenimiento/index.ts');
  const { operacionDesdeEn } =
    await import('../packages/app/src/configuracion/folios-del-negocio.ts');

  const config = await db
    .selectFrom('configuracion')
    .select(['valores', 'version'])
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirst();
  const hoy = operacionDesdeEn(config?.valores ?? null);
  console.log(
    `«${negocio.nombre}»: ${hoy === null ? 'todavía no opera de verdad (sin bloqueo)' : `opera desde ${hoy.toISOString()}`}.`,
  );
  if (!aplicar) {
    console.log(
      `◦ Ensayo: ${quitar ? 'quitaría el bloqueo' : 'activaría la operación'}. No se escribe nada. ` +
        `Para hacerlo: --aplicar --confirmo ${negocio.slug}${quitar ? ` --negocio-id ${negocio.id}` : ''}`,
    );
    return;
  }

  // Activar y QUITAR el bloqueo los firma el usuario de plataforma: quitarlo levanta la defensa de lo
  // cobrado (PAR-2.L8 · H-6).
  const ambito = await actuarComoPlataforma(banderas.persona);
  const llave = `operacion-real:${quitar ? 'quitar' : 'activar'}:${negocio.id}:${hoy === null ? 'sin' : hoy.toISOString()}:v${String(config?.version ?? 0)}`;
  if (quitar) {
    const r = await comando(quitarBloqueoDeOperacion, {
      ambito,
      entrada: { confirmacionNombreNegocio: negocio.nombre },
      idempotencyKey: llave,
    });
    if (!r.ok) throw new Error(`quitar el bloqueo: ${r.error.codigo} · ${r.error.mensaje}`);
    console.log(`✓ Bloqueo quitado (tenía: ${r.datos.teniaDesde ?? 'ninguno'}).`);
  } else {
    const r = await comando(activarOperacion, { ambito, entrada: {}, idempotencyKey: llave });
    if (!r.ok) throw new Error(`activar la operación: ${r.error.codigo} · ${r.error.mensaje}`);
    console.log(
      r.datos.yaEstaba
        ? `✓ Ya operaba desde ${r.datos.desde ?? '—'}: no se movió.`
        : `✓ Opera desde ${r.datos.desde ?? '—'}: lo cobrado ya no se borra.`,
    );
  }
});
