#!/usr/bin/env node
/**
 * LA CONFIGURACIÓN DE ARRANQUE DE UN NEGOCIO (DP-22 · Parte 11, PAR-2.L8), por los comandos de la
 * aplicación, a partir de un PERFIL.
 *
 *   node --conditions=react-server scripts/configurar-produccion.mjs --org <slug> \
 *     --persona "<dueño>" --perfil <ruta.json> [--primer-folio]
 *       ENSAYO por omisión: dice qué falta; no escribe.
 *   … --aplicar --confirmo <slug>
 *       lo hace.
 *
 * Nada de lo que esto escribe es de un cliente: el prefijo de folio, el primer folio, el IVA, las
 * cajas y sus nombres, el almacén, la propina y las políticas salen del `--perfil` (esquema en
 * `lib/perfil-de-negocio.mjs`; ejemplo neutro en `scripts/perfiles/ejemplo.json`, el de un cliente
 * vive fuera del repo). Con los MISMOS comandos que usan las pantallas de Configuración, firmados por
 * el dueño de `--persona` (cada uno deja su antes y su después en la auditoría) y sin teclear PIN:
 *   · IVA (`configuracion.fijar_impuesto`);
 *   · el prefijo de folio (`configuracion.fijar_folios`; el primer folio sólo con `--primer-folio`);
 *   · las cajas a la vez y sus nombres (`caja.fijar_cajas_simultaneas`, `caja.nombrar_cajas`);
 *   · el almacén principal, si la sucursal no tiene almacén (`inventario.crear_almacen`);
 *   · quién elige la propina, si el perfil lo trae (`configuracion.fijar_quien_elige_la_propina`);
 *   · la política de descuento, si el perfil la trae (`configuracion.descuento_siempre_pide_pin`);
 *   · el ticket y la precuenta con todos sus renglones, lo de omisión (`caja.fijar_papel_a_tu_gusto`).
 * «Silenciar notificaciones del administrador»: el guion lo COMPRUEBA contra el perfil y avisa; no lo
 * escribe (ese ajuste se guarda desde su tarjeta).
 *
 * Es idempotente: lee cómo está cada cosa y sólo manda el comando de lo que difiere. Termina con la
 * verificación, leyendo: si algo no quedó como debe, sale con error.
 *
 * LA GUARDA (`lib/guarda-de-negocio.mjs`): sirve a demos y a negocios nuevos; nunca a un real.
 */
import { correrGuion, ErrorDeGuarda } from './lib/guarda-de-negocio.mjs';
import { huella } from './lib/guion.mjs';
import { leerPerfil } from './lib/perfil-de-negocio.mjs';

const GUION = {
  nombre: 'configurar-produccion',
  clases: ['demo', 'nuevo'],
  uso:
    'configurar-produccion.mjs --org <slug> --persona "<dueño>" --perfil <ruta.json> ' +
    '[--primer-folio] [--aplicar --confirmo <slug>]',
};

const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

await correrGuion(GUION, async ({ db, negocio, aplicar, banderas, actuarComo }) => {
  const i = process.argv.indexOf('--perfil');
  const rutaDelPerfil = i === -1 ? null : (process.argv[i + 1] ?? null);
  const conPrimerFolio = process.argv.includes('--primer-folio');
  if (banderas.persona === null || rutaDelPerfil === null) {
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

  const { comando } = await import('../packages/app/src/produccion.ts');
  const { fijarImpuesto } = await import('../packages/app/src/configuracion/impuesto.ts');
  const { impuestoEn } = await import('../packages/app/src/configuracion/impuesto-del-negocio.ts');
  const { fijarFolios } = await import('../packages/app/src/configuracion/folios.ts');
  const { foliosEn } = await import('../packages/app/src/configuracion/folios-del-negocio.ts');
  const { fijarCajasSimultaneas } = await import('../packages/app/src/caja/cajas-a-la-vez.ts');
  const { nombrarCajas, nombresDeCajasEn } = await import('../packages/app/src/caja/lugares.ts');
  const { crearAlmacen } = await import('../packages/app/src/inventario/inventario.ts');
  const { fijarQuienEligeLaPropina, casillasDeQuienElige } =
    await import('../packages/app/src/propinas/quien-elige.ts');
  const { fijarPapelATuGusto, papelATuGustoEn } =
    await import('../packages/app/src/caja/papel-a-tu-gusto.ts');
  const { PAPEL_POR_OMISION, papelIgual } =
    await import('../packages/domain/src/venta/campos-del-papel.ts');
  const { fijarDescuentoSiemprePidePin, CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN } =
    await import('../packages/app/src/venta/politica-de-descuento.ts');

  const sucursal = await db
    .selectFrom('sucursales')
    .select('id')
    .where('organizacion_id', '=', negocio.id)
    .orderBy('created_at', 'asc')
    .executeTakeFirst();
  if (sucursal === undefined) {
    throw new ErrorDeGuarda('SIN_SUCURSAL', `«${negocio.slug}» no tiene sucursal.`);
  }

  /** Cómo está el negocio AHORA, leído de la base (lo mismo que leen los comandos). */
  const leer = async () => {
    const configuracion = await db
      .selectFrom('configuracion')
      .select('valores')
      .where('organizacion_id', '=', negocio.id)
      .executeTakeFirst();
    const valores = configuracion?.valores ?? {};
    const laSucursal = await db
      .selectFrom('sucursales')
      .select('cajas_simultaneas')
      .where('id', '=', sucursal.id)
      .executeTakeFirstOrThrow();
    const almacenes = await db
      .selectFrom('almacenes')
      .select(['nombre', 'principal'])
      .where('sucursal_id', '=', sucursal.id)
      .execute();
    const explicita = valores[CLAVE_DESCUENTO_SIEMPRE_PIDE_PIN];
    return {
      impuesto: impuestoEn(valores),
      folios: foliosEn(valores),
      cajas: laSucursal.cajas_simultaneas,
      nombresDeCajas: nombresDeCajasEn(valores).slice(0, perfil.cajas.simultaneas),
      almacenes,
      quienEligeLaPropina: casillasDeQuienElige(valores),
      descuentoSiemprePidePin: typeof explicita === 'boolean' ? explicita : null,
      papel: papelATuGustoEn(valores),
      silenciarAvisosDelAdministrador: valores['silenciar_notificaciones_admin'] !== false,
    };
  };

  /** Los pasos: qué falta, y el comando que lo deja como dice el perfil. */
  const pasosPara = (hoy) => {
    const pasos = [];
    const paso = (nombre, falta, definicion, entrada) =>
      pasos.push({ nombre, falta, definicion, entrada });
    paso(
      `IVA: ${String(perfil.impuesto.puntosBase / 100)} %${perfil.impuesto.incluidoEnPrecio ? ' incluido en el precio' : ' aparte'}`,
      !iguales(
        { puntosBase: hoy.impuesto.puntosBase, incluidoEnPrecio: hoy.impuesto.incluidoEnPrecio },
        perfil.impuesto,
      ),
      fijarImpuesto,
      perfil.impuesto,
    );
    paso(
      `Prefijo de folio ${perfil.folios.prefijo === null ? '(ninguno)' : `«${perfil.folios.prefijo}»`}`,
      hoy.folios.prefijo !== perfil.folios.prefijo,
      fijarFolios,
      { ...hoy.folios, prefijo: perfil.folios.prefijo },
    );
    paso(
      `${String(perfil.cajas.simultaneas)} caja(s) a la vez`,
      hoy.cajas !== perfil.cajas.simultaneas,
      fijarCajasSimultaneas,
      { cajas: perfil.cajas.simultaneas },
    );
    paso(
      `Las cajas se llaman ${perfil.cajas.nombres.map((n) => `«${n}»`).join(', ')}`,
      !iguales(hoy.nombresDeCajas, perfil.cajas.nombres.slice(0, perfil.cajas.simultaneas)),
      nombrarCajas,
      { nombres: perfil.cajas.nombres.slice(0, perfil.cajas.simultaneas) },
    );
    if (perfil.almacen !== null) {
      paso(`El almacén «${perfil.almacen}»`, hoy.almacenes.length === 0, crearAlmacen, {
        nombre: perfil.almacen,
      });
    }
    if (perfil.propina !== undefined) {
      paso(
        'Quién elige la propina',
        !iguales(hoy.quienEligeLaPropina, perfil.propina),
        fijarQuienEligeLaPropina,
        perfil.propina,
      );
    }
    if (perfil.politicas !== undefined) {
      paso(
        `Política de descuento: ${perfil.politicas.descuentoSiemprePidePin ? 'todo descuento pide PIN' : 'hasta el tope del puesto'}`,
        hoy.descuentoSiemprePidePin !== perfil.politicas.descuentoSiemprePidePin,
        fijarDescuentoSiemprePidePin,
        { siempre: perfil.politicas.descuentoSiemprePidePin },
      );
    }
    paso(
      'El ticket y la precuenta, con todos sus renglones',
      !papelIgual(hoy.papel, PAPEL_POR_OMISION),
      fijarPapelATuGusto,
      PAPEL_POR_OMISION,
    );
    if (conPrimerFolio) {
      const conPrimeros = {
        prefijo: perfil.folios.prefijo,
        primerFolioDeCuentas: perfil.folios.primerFolioDeCuentas,
        primerFolioDeCortes: perfil.folios.primerFolioDeCortes,
      };
      paso(
        `Primer folio: ${String(conPrimeros.primerFolioDeCuentas)} y ${String(conPrimeros.primerFolioDeCortes)}`,
        !iguales(hoy.folios, conPrimeros),
        fijarFolios,
        conPrimeros,
      );
    }
    return pasos;
  };

  const antes = await leer();
  const pasos = pasosPara(antes);
  console.log(`«${negocio.nombre}» (perfil ${rutaDelPerfil}):`);
  for (const { nombre, falta } of pasos)
    console.log(`  ${falta ? '◦ falta' : '✓ ya está'} · ${nombre}`);
  const silenciar = perfil.silenciarAvisosDelAdministrador;
  const avisoSilencio = antes.silenciarAvisosDelAdministrador !== silenciar;
  if (avisoSilencio) {
    console.log(
      `  ! «Silenciar notificaciones del administrador» está ${silenciar ? 'APAGADO' : 'ENCENDIDO'} y el perfil pide lo contrario: se cambia en Configuración → Sonidos y avisos.`,
    );
  }
  if (!aplicar) {
    const faltan = pasos.filter(({ falta }) => falta).length;
    console.log(
      `◦ Ensayo: mandaría ${String(faltan)} comando(s). No se escribe nada. Para hacerlo: --aplicar --confirmo ${negocio.slug}`,
    );
    return;
  }

  const ambito = await actuarComo(banderas.persona);
  for (const { nombre, falta, definicion, entrada } of pasos) {
    if (!falta) continue;
    const resultado = await comando(definicion, {
      ambito,
      entrada,
      idempotencyKey: `configurar-produccion:${definicion.nombre}:${huella(entrada)}`,
    });
    if (!resultado.ok) {
      // Lo anterior ya quedó guardado (cada comando es su transacción); una corrida nueva sigue aquí.
      throw new Error(`${nombre}: ${resultado.error.codigo} · ${resultado.error.mensaje}`);
    }
    console.log(`✓ ${nombre} (${definicion.nombre})`);
  }

  // La verificación: se vuelve a leer y no puede faltar nada.
  const despues = await leer();
  const pendientes = pasosPara(despues).filter(({ falta }) => falta);
  if (pendientes.length > 0 || despues.silenciarAvisosDelAdministrador !== silenciar) {
    for (const { nombre } of pendientes) console.error(`✗ No quedó: ${nombre}`);
    if (despues.silenciarAvisosDelAdministrador !== silenciar) {
      console.error('✗ «Silenciar notificaciones del administrador» no coincide con el perfil.');
    }
    process.exitCode = 1;
    return;
  }
  console.log(
    `✓ Configurado «${negocio.slug}»: IVA ${String(despues.impuesto.puntosBase / 100)} %, ` +
      `prefijo ${String(despues.folios.prefijo)}, ${String(despues.cajas)} caja(s) ` +
      `(${despues.nombresDeCajas.join(', ')}), primer folio ${String(despues.folios.primerFolioDeCuentas)} y ${String(despues.folios.primerFolioDeCortes)}.`,
  );
});
