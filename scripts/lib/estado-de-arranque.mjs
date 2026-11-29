/**
 * DP-22 · CÓMO ESTÁ EL NEGOCIO PARA ABRIR: lo lee, en una transacción de sólo lectura, y dice qué
 * falta CONTRA EL PERFIL del negocio (`lib/perfil-de-negocio.mjs`; PAR-2.L8: aquí ya no hay valores
 * fijos de ningún cliente). Lo usa `scripts/dia-cero.mjs`.
 *
 * Sólo lee: la transacción se declara `read only` (vale para ESA transacción, no para la sesión:
 * nada queda pegado en la conexión, DP-D92).
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `kysely` es dependencia de `packages/data`, no de la raíz: se pide desde allá.
const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const { sql } = createRequire(join(RAIZ, 'packages', 'data', 'package.json'))('kysely');

/**
 * @param {import('kysely').Kysely<any>} db
 * @param {string} organizacionId
 */
export async function leerEstadoDeArranque(db, organizacionId) {
  // Lo que el negocio TIENE: lo escrito o, si nunca se escribió, lo de omisión de la aplicación (la
  // misma lectura que hacen los comandos), no el documento crudo.
  const { impuestoEn } =
    await import('../../packages/app/src/configuracion/impuesto-del-negocio.ts');
  const { foliosEn } = await import('../../packages/app/src/configuracion/folios-del-negocio.ts');
  const { nombresDeCajasEn } = await import('../../packages/app/src/caja/lugares.ts');
  return db.transaction().execute(async (tx) => {
    await sql`set transaction read only`.execute(tx);
    const numero = async (consulta) => Number((await consulta.execute(tx)).rows[0]?.n ?? 0);
    const de = (tabla) =>
      sql`select count(*) as n from ${sql.table(tabla)} where organizacion_id = ${organizacionId}`;

    const configuracion = await tx
      .selectFrom('configuracion')
      .select('valores')
      .where('organizacion_id', '=', organizacionId)
      .executeTakeFirst();
    const valores = configuracion?.valores ?? {};
    const operacionDesde =
      typeof valores['operacion_desde'] === 'string' ? valores['operacion_desde'] : null;

    const cuentas = await sql`
      select count(*)::int as cuentas,
             count(*) filter (where estado = 'pagada')::int as cobradas,
             min(created_at) as primera, max(created_at) as ultima,
             count(*) filter (where ${operacionDesde}::timestamptz is not null
                              and created_at > ${operacionDesde}::timestamptz)::int as posteriores
      from ordenes where organizacion_id = ${organizacionId}`.execute(tx);
    const cajasAbiertas = await sql`
      select t.nombre as aparato, s.abierta_en
      from sesiones_caja s join terminales t on t.id = s.terminal_id
      where s.organizacion_id = ${organizacionId} and s.estado = 'abierta'
      order by s.abierta_en`.execute(tx);
    const folios = await sql`
      select serie, siguiente::text as siguiente from folios
      where organizacion_id = ${organizacionId} and serie in ('A', 'CC') order by serie`.execute(
      tx,
    );
    const mesas = await sql`
      select count(*)::int as total, count(*) filter (where estado = 'libre')::int as libres
      from mesas where organizacion_id = ${organizacionId} and activa`.execute(tx);
    const sucursal = await sql`
      select cajas_simultaneas from sucursales
      where organizacion_id = ${organizacionId} order by created_at limit 1`.execute(tx);
    const almacenes = await sql`
      select nombre, principal from almacenes where organizacion_id = ${organizacionId}`.execute(
      tx,
    );
    const aparatos = await sql`
      select count(*)::int as total, count(*) filter (where nombre ~ '^Caja [0-9]+$')::int as viejos
      from terminales where organizacion_id = ${organizacionId}`.execute(tx);

    return {
      cuentas: cuentas.rows[0],
      cajasAbiertas: cajasAbiertas.rows,
      cajas: await numero(de('sesiones_caja')),
      comandas: await numero(de('comandas')),
      carritos: await numero(de('carritos_mesa')),
      folios: Object.fromEntries(folios.rows.map((fila) => [fila.serie, fila.siguiente])),
      mesas: mesas.rows[0],
      cupo: sucursal.rows[0]?.cajas_simultaneas ?? null,
      almacenes: almacenes.rows,
      aparatos: aparatos.rows[0],
      operacionDesde,
      impuesto: impuestoEn(valores),
      foliosConfigurados: foliosEn(valores),
      nombresDeCajas: nombresDeCajasEn(valores),
      silenciarAvisosDelAdministrador: valores['silenciar_notificaciones_admin'] !== false,
    };
  });
}

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Lo que impide abrir, contra el PERFIL del negocio. `conBloqueo` exige además que el bloqueo H1
 * esté activo (el día cero).
 *
 * @param {Awaited<ReturnType<typeof leerEstadoDeArranque>>} estado
 * @param {{
 *   folios: { prefijo: string | null, primerFolioDeCuentas: number, primerFolioDeCortes: number },
 *   impuesto: { puntosBase: number, incluidoEnPrecio: boolean },
 *   cajas: { simultaneas: number, nombres: string[] },
 *   almacen: string | null,
 *   silenciarAvisosDelAdministrador: boolean,
 *   exigirMesasLibres: boolean,
 * }} perfil
 * @param {{ conBloqueo?: boolean, conPrimerFolio?: boolean }} [opciones]
 * @returns {string[]}
 */
export function faltasParaAbrir(estado, perfil, opciones = {}) {
  const { conBloqueo = false, conPrimerFolio = true } = opciones;
  const faltas = [];
  const exigir = (bien, texto) => {
    if (!bien) faltas.push(texto);
  };
  exigir(estado.cuentas.cuentas === 0, `hay ${String(estado.cuentas.cuentas)} cuenta(s)`);
  exigir(
    estado.cajasAbiertas.length === 0,
    `hay ${String(estado.cajasAbiertas.length)} caja(s) abierta(s)`,
  );
  exigir(estado.cajas === 0, `quedan ${String(estado.cajas)} caja(s) con su corte`);
  exigir(estado.comandas === 0, `hay ${String(estado.comandas)} comanda(s)`);
  exigir(estado.carritos === 0, `hay ${String(estado.carritos)} carrito(s) del portal`);
  exigir(
    !perfil.exigirMesasLibres ||
      (estado.mesas.total > 0 && estado.mesas.libres === estado.mesas.total),
    `sólo ${String(estado.mesas.libres)} de ${String(estado.mesas.total)} mesas están libres`,
  );
  exigir(
    estado.impuesto?.puntosBase === perfil.impuesto.puntosBase &&
      estado.impuesto?.incluidoEnPrecio === perfil.impuesto.incluidoEnPrecio,
    'el IVA no es el del perfil',
  );
  exigir(
    estado.foliosConfigurados?.prefijo === perfil.folios.prefijo,
    `el prefijo de folio no es ${perfil.folios.prefijo === null ? 'ninguno' : `«${perfil.folios.prefijo}»`}`,
  );
  exigir(
    estado.cupo === perfil.cajas.simultaneas,
    `el cupo de cajas es ${String(estado.cupo)}, no ${String(perfil.cajas.simultaneas)}`,
  );
  exigir(
    igual(
      (estado.nombresDeCajas ?? []).slice(0, perfil.cajas.simultaneas),
      perfil.cajas.nombres.slice(0, perfil.cajas.simultaneas),
    ),
    'las cajas no se llaman como dice el perfil',
  );
  if (perfil.almacen !== null) {
    exigir(
      estado.almacenes.some((almacen) => almacen.principal === true),
      'no hay almacén principal',
    );
  }
  exigir(
    estado.aparatos.viejos === 0,
    `${String(estado.aparatos.viejos)} aparato(s) se llaman «Caja N»`,
  );
  exigir(
    estado.silenciarAvisosDelAdministrador === perfil.silenciarAvisosDelAdministrador,
    '«Silenciar notificaciones del administrador» no es como dice el perfil',
  );
  if (conPrimerFolio) {
    const { primerFolioDeCuentas, primerFolioDeCortes } = perfil.folios;
    exigir(
      estado.foliosConfigurados?.primerFolioDeCuentas === primerFolioDeCuentas &&
        estado.foliosConfigurados?.primerFolioDeCortes === primerFolioDeCortes,
      `el primer folio no es ${String(primerFolioDeCuentas)} (cuentas) y ${String(primerFolioDeCortes)} (cortes)`,
    );
    // Sin fila de folio todavía, el primer uso la crea en el «Primer folio»: también vale.
    const siguiente = (serie, primero) =>
      estado.folios[serie] === undefined || estado.folios[serie] === String(primero);
    exigir(
      siguiente('A', primerFolioDeCuentas),
      `el siguiente folio de cuentas es ${String(estado.folios['A'])}`,
    );
    exigir(
      siguiente('CC', primerFolioDeCortes),
      `el siguiente folio de cortes es ${String(estado.folios['CC'])}`,
    );
  }
  if (conBloqueo)
    exigir(estado.operacionDesde !== null, 'el bloqueo del arranque (H1) no está activo');
  return faltas;
}

/** El siguiente folio de cuentas, como se va a leer en el papel. */
export function siguienteFolioVisible(estado) {
  const numero = estado.folios['A'] ?? String(estado.foliosConfigurados?.primerFolioDeCuentas ?? 1);
  const prefijo = estado.foliosConfigurados?.prefijo;
  return prefijo ? `${prefijo}-${numero.padStart(5, '0')}` : numero;
}
