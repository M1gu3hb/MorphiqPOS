#!/usr/bin/env node
/**
 * MARCAR, QUITAR O PASAR AL USUARIO DE PLATAFORMA (DP-12.1, DP-13.3b, PAR-2.L8 · H-024), por los
 * comandos de la aplicación.
 *
 *   node --conditions=react-server scripts/marcar-plataforma.mjs --org <slug> --persona "<dueño>" \
 *     [--quitar | --reemplazar-por "<otra persona>"]
 *       ENSAYO por omisión: dice cómo está; no escribe.
 *   … --aplicar --confirmo <slug>
 *       lo hace.
 *
 * Sin opción de cambio, el empleo de dueño de `--persona` queda en
 * `configuracion.valores.plataforma`: sólo él ve y ejecuta los botones de mantenimiento que borran
 * en masa (`packages/app/src/mantenimiento/plataforma.ts`). Es `mantenimiento.marcar_plataforma`,
 * que marca a QUIEN LO EJECUTA y no tiene ruta HTTP: este guion es el único camino.
 *
 *   · `--quitar` le quita la marca a `--persona`.
 *   · `--reemplazar-por "<otra persona>"` se la quita a `--persona` y se la pasa a otro dueño
 *     activo del mismo negocio, en la misma transacción.
 *
 * Las dos son `mantenimiento.quitar_plataforma`, que sólo ejecuta quien YA es de plataforma. Correrlo
 * otra vez no cambia nada. La clave de idempotencia lleva el estado de partida.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): no borra dinero; sirve a demos, negocios nuevos y reales
 * (en cada cliente, la persona de plataforma es una decisión suya), siempre con `--org` y `--confirmo`.
 * `--persona` y `--reemplazar-por` son nombres de dueños que YA existen: el guion no crea personas ni PIN.
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';

const GUION = {
  nombre: 'marcar-plataforma',
  clases: ['demo', 'nuevo', 'real'],
  // Sobre un negocio real que cobra, escribir exige además su --negocio-id (PAR-2.L8 · H-5).
  exigeNegocioIdEnReal: true,
  uso:
    'marcar-plataforma.mjs --org <slug> --persona "<dueño>" ' +
    '[--quitar | --reemplazar-por "<otro dueño>"] [--aplicar --confirmo <slug>]',
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComo }) => {
  const i = process.argv.indexOf('--reemplazar-por');
  const reemplazarPor = i === -1 ? null : (process.argv[i + 1] ?? null);
  const quitar = process.argv.includes('--quitar');
  if (banderas.persona === null || (quitar && reemplazarPor !== null)) {
    throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);
  }

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { claveDePlataforma, empleosDePlataforma, marcarPlataforma, quitarPlataforma } =
    await import('../packages/app/src/mantenimiento/index.ts');

  const actor = await actuarComo(banderas.persona);
  let otro = null;
  if (reemplazarPor !== null) {
    try {
      otro = await actuarComo(reemplazarPor);
    } catch (error) {
      // Sólo «no hay ese dueño» se traduce; cualquier otra causa (la base, un permiso) sube con su mensaje.
      if (error instanceof ErrorDeGuarda && error.codigo === 'SIN_DUENO') {
        throw new ErrorDeGuarda(
          'SIN_DUENO',
          `«${reemplazarPor}» no es un dueño activo de «${negocio.slug}»: no se pasa la marca.`,
        );
      }
      throw error;
    }
  }

  const sucursal = await db
    .selectFrom('configuracion')
    .select(['valores', 'version'])
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirst();
  const antes = empleosDePlataforma(sucursal?.valores ?? null);
  const version = sucursal?.version ?? 0;
  console.log(
    `«${negocio.slug}»: ${String(antes.length)} empleo(s) de plataforma; «${banderas.persona}» ${antes.includes(actor.empleoId) ? 'ya lo es' : 'no lo es'}.`,
  );
  if (!aplicar) {
    console.log(`◦ Ensayo: no se escribe nada. Para hacerlo: --aplicar --confirmo ${negocio.slug}`);
    return;
  }

  const cambia = quitar || otro !== null;
  const plan = {
    accion: cambia ? 'quitar' : 'marcar',
    organizacionId: negocio.id,
    empleoId: actor.empleoId,
    ...(otro ? { reemplazarPor: otro.empleoId } : {}),
    antes,
    version,
  };
  const r = await comando(cambia ? quitarPlataforma : marcarPlataforma, {
    ambito: actor,
    entrada: cambia
      ? { empleado: actor.empleoId, ...(otro ? { reemplazarPor: otro.empleoId } : {}) }
      : {},
    idempotencyKey: claveDePlataforma(plan),
  });
  if (!r.ok) throw new Error(`${r.error.codigo} · ${r.error.mensaje}`);
  if (!cambia) {
    console.log(
      `✓ «${banderas.persona}» es el usuario de plataforma de «${negocio.slug}»${r.datos.yaLoEra ? ' (ya lo era)' : ''}.`,
    );
  } else {
    console.log(
      `✓ «${banderas.persona}» ya no es de plataforma en «${negocio.slug}»${r.datos.quitada ? '' : ' (no lo era)'}` +
        `${otro ? `; la marca pasó a «${reemplazarPor}»` : ''}. Quedan ${String(r.datos.empleos)}.`,
    );
  }
});
