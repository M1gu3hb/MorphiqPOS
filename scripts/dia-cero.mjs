#!/usr/bin/env node
/**
 * EL DÍA CERO: la víspera de abrir un negocio (DP-22 · Parte 11, PAR-2.L8 · H-024).
 *
 *   node --conditions=react-server scripts/dia-cero.mjs --org <slug> --persona "<dueño>" \
 *     --perfil <ruta.json> --desde AAAA-MM-DD
 *       ENSAYO por omisión: dice cómo está y lo que haría; no escribe.
 *   … --aplicar --confirmo <slug> --negocio-id <uuid> [--ventas <n>]
 *       lo hace (si no hay cuentas que borrar; con cuentas, `--ventas <n>` igual al número que dijo
 *       el ensayo: quien lo corre confirma así que sabe cuántas son).
 *
 * Después de la prueba física en los POS, deja el negocio listo para su primer día de verdad. Es
 * idempotente: se puede correr las veces que haga falta y una segunda corrida no cambia nada. En este
 * orden:
 *   1. comprueba que el negocio no opere ya de verdad (H1) y que no haya cajas abiertas;
 *   2. si quedaron cuentas de la prueba, las borra por los comandos de la aplicación
 *      (`dejar-en-ceros.mjs`): sólo con `--ventas <n>` y sólo si ninguna es anterior a `--desde`
 *      (la fecha del día en que el negocio quedó limpio por última vez; no tiene valor por omisión);
 *   3. deja la configuración de arranque y el primer folio como dice el PERFIL
 *      (`configurar-produccion.mjs --primer-folio`) y los aparatos como «Aparato N»;
 *   4. activa el bloqueo del arranque con la hora del servidor (`operacion-real.mjs`): desde ese
 *      momento lo cobrado ya no se borra;
 *   5. verifica, leyendo: 0 cuentas, 0 cajas, 0 comandas, 0 carritos, el siguiente folio, la
 *      configuración y el bloqueo, contra el perfil.
 * Si algo no cuadra (una caja abierta, cuentas anteriores a `--desde`, otro número de cuentas, o el
 * negocio ya opera), NO borra nada: lo dice y termina con error.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): sirve a una demo o a un negocio nuevo, nunca a uno de los
 * cuatro reales; sin `--org` se niega (no hay negocio por omisión); a cada guion hijo le pasa la misma
 * confirmación.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';
import {
  faltasParaAbrir,
  leerEstadoDeArranque,
  siguienteFolioVisible,
} from './lib/estado-de-arranque.mjs';
import { leerPerfil } from './lib/perfil-de-negocio.mjs';

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)));
const GUION = {
  nombre: 'dia-cero',
  clases: ['demo', 'nuevo'],
  destruyeDinero: true,
  uso:
    'dia-cero.mjs --org <slug> --persona "<dueño>" --perfil <ruta.json> --desde AAAA-MM-DD ' +
    '[--ventas <n>] [--aplicar --confirmo <slug> --negocio-id <uuid>]',
};

const decir = (estado) => {
  console.log(
    `  cuentas: ${String(estado.cuentas.cuentas)} (cobradas ${String(estado.cuentas.cobradas)}) · ` +
      `cajas abiertas: ${String(estado.cajasAbiertas.length)} · cajas con corte: ${String(estado.cajas)} · ` +
      `comandas: ${String(estado.comandas)} · carritos: ${String(estado.carritos)} · ` +
      `mesas libres: ${String(estado.mesas.libres)} de ${String(estado.mesas.total)}`,
  );
  console.log(
    `  siguiente folio: ${siguienteFolioVisible(estado)} · ` +
      `bloqueo del arranque: ${estado.operacionDesde ?? 'sin activar'}`,
  );
};

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas }) => {
  const dado = (nombre) => {
    const i = process.argv.indexOf(`--${nombre}`);
    return i === -1 ? null : (process.argv[i + 1] ?? null);
  };
  const rutaDelPerfil = dado('perfil');
  const desde = dado('desde');
  const ventas = dado('ventas');
  if (banderas.persona === null || rutaDelPerfil === null || desde === null) {
    throw new ErrorDeGuarda('USO', `Uso: ${GUION.uso}`);
  }
  const cargado = leerPerfil(rutaDelPerfil, { org: negocio.slug });
  if (!cargado.ok) {
    throw new ErrorDeGuarda(
      'PERFIL_INVALIDO',
      `Perfil inválido:\n  ${cargado.errores.join('\n  ')}`,
    );
  }
  const { perfil } = cargado;

  /** Corre un guion del repo con el mismo entorno y la misma confirmación; si falla, se detiene. */
  const correr = (guion, ...argumentos) => {
    const resultado = spawnSync(
      process.execPath,
      [
        '--conditions=react-server',
        join(RAIZ, 'scripts', guion),
        '--org',
        negocio.slug,
        '--persona',
        banderas.persona,
        '--aplicar',
        '--confirmo',
        negocio.slug,
        '--negocio-id',
        negocio.id,
        // La declaración de «en arranque» (PAR-2.L8 · H-031) viaja a cada paso: cada guion hijo pasa
        // por la misma guarda y no deduce nada.
        ...(banderas.negocioEnArranque === null
          ? []
          : ['--negocio-en-arranque', banderas.negocioEnArranque]),
        ...argumentos,
      ],
      { cwd: RAIZ, env: process.env, stdio: 'inherit' },
    );
    if (resultado.status !== 0) {
      throw new Error(
        `${guion} terminó con error: el día cero se detiene aquí. Lo anterior ya quedó hecho; al corregir, se vuelve a correr.`,
      );
    }
  };

  const antes = await leerEstadoDeArranque(db, negocio.id);
  console.log('Cómo está:');
  decir(antes);

  // 1 · Lo que detiene todo, sin borrar nada.
  if (antes.operacionDesde !== null && antes.cuentas.posteriores > 0) {
    throw new ErrorDeGuarda(
      'YA_OPERA',
      `El negocio YA OPERA: hay ${String(antes.cuentas.posteriores)} cuenta(s) posteriores al arranque (${antes.operacionDesde}). No se borra nada.`,
    );
  }
  if (antes.cajasAbiertas.length > 0) {
    const donde = antes.cajasAbiertas.map((caja) => caja.aparato).join(', ');
    throw new ErrorDeGuarda(
      'CAJA_ABIERTA',
      `Hay caja(s) abierta(s) en: ${donde}. Ciérralas en el POS y vuelve a correr. No se borra nada.`,
    );
  }
  const hayQueBorrar =
    antes.cuentas.cuentas > 0 || antes.cajas > 0 || antes.comandas > 0 || antes.carritos > 0;
  if (hayQueBorrar && aplicar && ventas !== String(antes.cuentas.cobradas)) {
    throw new ErrorDeGuarda(
      'VENTAS_NO_COINCIDEN',
      `Hay ${String(antes.cuentas.cobradas)} cuenta(s) cobradas de la prueba. Para borrarlas, repite con: --ventas ${String(antes.cuentas.cobradas)}. No se borra nada.`,
    );
  }

  if (!aplicar) {
    console.log('◦ Ensayo. Aplicando haría:');
    console.log(
      hayQueBorrar
        ? `  1. borrar la prueba (${String(antes.cuentas.cuentas)} cuentas, ${String(antes.cajas)} cajas) con: --ventas ${String(antes.cuentas.cobradas)}`
        : '  1. nada que borrar',
    );
    console.log(
      `  2. dejar la configuración de arranque y el primer folio como dice el perfil (${String(perfil.folios.primerFolioDeCuentas)} y ${String(perfil.folios.primerFolioDeCortes)})`,
    );
    console.log(
      `  3. ${antes.operacionDesde === null ? 'activar el bloqueo del arranque' : 'dejar el bloqueo como está'}`,
    );
    const faltas = faltasParaAbrir(antes, perfil, { conBloqueo: true });
    console.log(
      faltas.length === 0 ? '✓ Ya está listo para abrir.' : `  Hoy falta: ${faltas.join('; ')}.`,
    );
    console.log(`  Para hacerlo: --aplicar --confirmo ${negocio.slug} --negocio-id ${negocio.id}`);
    return;
  }

  // 2 a 4 · Por los guiones de siempre (cada uno, por los comandos de la aplicación).
  if (hayQueBorrar) {
    correr('dejar-en-ceros.mjs', '--desde', desde, '--ventas', String(antes.cuentas.cobradas));
  }
  correr('configurar-produccion.mjs', '--perfil', rutaDelPerfil, '--primer-folio');
  correr('renombrar-aparatos.mjs');
  correr('operacion-real.mjs');

  // 5 · La verificación, leyendo.
  const despues = await leerEstadoDeArranque(db, negocio.id);
  console.log('Cómo quedó:');
  decir(despues);
  const faltas = faltasParaAbrir(despues, perfil, { conBloqueo: true });
  if (faltas.length > 0) throw new Error(`No quedó listo: ${faltas.join('; ')}.`);
  console.log(
    `✓ Día cero hecho: «${negocio.slug}» en ceros, el siguiente folio es ${siguienteFolioVisible(despues)} y lo cobrado desde ahora ya no se borra.`,
  );
});
