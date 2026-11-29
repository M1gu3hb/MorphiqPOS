#!/usr/bin/env node
/**
 * LOS APARATOS «CAJA N» PASAN A «APARATO N» (DP-21 · Bloque 5, PAR-2.L8 · H-024), por el comando de
 * la aplicación.
 *
 *   node --conditions=react-server scripts/renombrar-aparatos.mjs --org <slug> --persona "<dueño>"
 *       ENSAYO por omisión: cuenta lo que cambiaría; no escribe.
 *   … --aplicar --confirmo <slug>
 *       lo hace.
 *
 * Hasta DP-21 cada navegador o aparato que entraba se daba de alta como «Caja N». Desde DP-21 la
 * caja es un lugar de la sucursal con su nombre y un aparato nuevo nace como «Aparato N»; esto pone
 * al día los que ya existían (`mantenimiento.renombrar_aparatos`). Sólo cambia el NOMBRE: ni el
 * aparato, ni su cookie, ni sus sesiones, ni sus cortes. Uno con nombre propio («iMin mostrador») no
 * se toca, y el que ya tenga su «Aparato N» en la sucursal se deja como está.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): no borra dinero, así que sirve a demos, negocios nuevos y
 * reales, pero siempre con `--org` y `--confirmo`. El comando no tiene ruta HTTP: este guion es el camino.
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';

const GUION = {
  nombre: 'renombrar-aparatos',
  clases: ['demo', 'nuevo', 'real'],
  // Sobre un negocio real que cobra, escribir exige además su --negocio-id (PAR-2.L8 · H-5).
  exigeNegocioIdEnReal: true,
  uso: 'renombrar-aparatos.mjs --org <slug> --persona "<dueño>" [--aplicar --confirmo <slug>]',
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComoPlataforma }) => {
  if (banderas.persona === null) throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { renombrarAparatos } = await import('../packages/app/src/mantenimiento/index.ts');

  const aparatos = await db
    .selectFrom('terminales')
    .select(['nombre'])
    .where('organizacion_id', '=', negocio.id)
    .execute();
  const deAntes = aparatos.filter((a) => /^Caja [0-9]+$/.test(a.nombre));
  console.log(
    `«${negocio.nombre}»: ${String(aparatos.length)} aparato(s); ${String(deAntes.length)} se llaman «Caja N».`,
  );
  if (!aplicar) {
    console.log(
      `◦ Ensayo: pasarían a «Aparato N» hasta ${String(deAntes.length)} (el que ya tenga su «Aparato N» se deja). ` +
        `No se escribe nada. Para hacerlo: --aplicar --confirmo ${negocio.slug}`,
    );
    return;
  }
  if (deAntes.length === 0) {
    console.log('✓ No hay nada que renombrar.');
    return;
  }

  const ambito = await actuarComoPlataforma(banderas.persona);
  const r = await comando(renombrarAparatos, {
    ambito,
    entrada: { confirmacionNombreNegocio: negocio.nombre },
    idempotencyKey: `renombrar-aparatos:${negocio.id}:${String(deAntes.length)}`,
  });
  if (!r.ok) throw new Error(`renombrar aparatos: ${r.error.codigo} · ${r.error.mensaje}`);
  console.log(
    `✓ ${String(r.datos.renombrados)} aparato(s) pasaron a «Aparato N»; ${String(r.datos.omitidos)} se quedaron como estaban.`,
  );
});
