/**
 * PAR-2.L8 · H-024 · LA GUARDA ÚNICA DE LOS GUIONES QUE ESCRIBEN EN UNA BASE.
 *
 * Los guiones de producción (dejar en ceros, limpiar ventas, reiniciar folios, renombrar aparatos,
 * marcar plataforma, activar «ya se opera», configurar el arranque) BORRAN O REESCRIBEN datos de un
 * negocio. En el heredado de un cliente servían a UN negocio; en el maestro hay cuatro negocios reales y cinco
 * demos en la misma base, y un slug equivocado no puede tocar a otro cliente. Todos pasan por aquí:
 *
 *   1. `--org <slug>` es OBLIGATORIO y no tiene valor por omisión.
 *   2. El negocio se resuelve por slug en la base y se confirma por su ID (y por la lista del
 *      maestro, `packages/contracts/src/negocios`: un slug con el ID de otro es un error).
 *   3. Se IMPRIME a quién se va a tocar (slug, nombre, giro, ventas, cajas, personas) ANTES de escribir.
 *   4. Sin `--aplicar` es ENSAYO: dice qué haría y no escribe. Para escribir hacen falta `--aplicar`
 *      Y `--confirmo <slug>` idéntico al `--org`. Si el guion borra dinero o ventas, además
 *      `--negocio-id <uuid>` igual al ID del negocio.
 *   5. Un negocio que ya opera (`operacion_desde` + una cuenta posterior, DP-21 · H1) no se deja en
 *      ceros ni se le purgan ventas con ningún guion; sólo `operacion-real --quitar` lo levanta.
 *   6. Cada guion declara a qué CLASE de negocio sirve: `demo` (las cinco de `DEMOS`), `real` (las
 *      cuatro de `NEGOCIOS_REALES`) o `nuevo` (el que se dio de alta y no está en ninguna lista, es
 *      decir, un cliente que aún arranca). La regla es POSITIVA: lo que no se declara, se niega. En
 *      el maestro todos son de alguien: no hay lista de «ajenos».
 *   7. La base: conexión directa o de sesión (nunca el pooler 6543) y nunca el proyecto de Confetti
 *      (`lectura-segura.mjs`).
 *
 * Aquí hay dos capas: la DECISIÓN (`evaluarGuarda`, pura, con pruebas) y el ARNÉS (`correrGuion`,
 * que lee la base, imprime y llama a la decisión). Ningún guion recibe un PIN por argumento.
 */
import { argumento, cargarArchivoDeEntorno, cargarEntorno } from './guion.mjs';
import { exigirBaseQueSePuedeTocar } from './lectura-segura.mjs';

export const CLASES_DE_NEGOCIO = ['demo', 'nuevo', 'real'];

/** Banderas que ya no existen o que llevarían un secreto: se niegan con su motivo. */
const PROHIBIDAS = {
  '--en-serio': 'ahora se escribe con --aplicar --confirmo <slug>',
  '--pin': 'los guiones no reciben PIN: lo cambia su dueño desde la aplicación',
  '--ventas-confirmadas': 'bandera inexistente',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** El error que el arnés convierte en un `✗ …` y un código de salida. */
export class ErrorDeGuarda extends Error {
  /** @param {string} codigo @param {string} mensaje */
  constructor(codigo, mensaje) {
    super(mensaje);
    this.name = 'ErrorDeGuarda';
    this.codigo = codigo;
  }
}

/**
 * Las banderas comunes de la línea de comandos. Un valor que empieza con `--` no se toma como valor.
 *
 * @param {readonly string[]} argv  sin `node` ni el guion.
 */
export function leerBanderas(argv) {
  const valores = (nombre) => {
    const salida = [];
    argv.forEach((texto, i) => {
      const siguiente = argv[i + 1];
      if (texto === `--${nombre}` && siguiente !== undefined && !siguiente.startsWith('--')) {
        salida.push(siguiente);
      }
    });
    return salida;
  };
  const uno = (nombre) => valores(nombre)[0] ?? null;
  return {
    org: uno('org'),
    aplicar: argv.includes('--aplicar'),
    ensayo: argv.includes('--ensayo'),
    confirmo: valores('confirmo'),
    negocioId: uno('negocio-id'),
    persona: uno('persona'),
    entorno: uno('entorno'),
    ayuda: argv.includes('--ayuda'),
    prohibidas: argv.filter((texto) => Object.hasOwn(PROHIBIDAS, texto)),
  };
}

const normalizar = (valor) =>
  String(valor ?? '')
    .trim()
    .toLocaleLowerCase('en-US');

/**
 * ¿De qué clase es un negocio de la base? Por ID primero (nadie lo cambia) y se cruza con el slug:
 * un slug de la lista con el ID de otro, o el ID de la lista con otro slug (renombrado), es una
 * incoherencia que se niega. Ante la duda, cuenta como real.
 *
 * @param {{ id: string, slug: string }} negocio
 * @param {{ DEMOS: readonly { id: string, slug: string }[], NEGOCIOS_REALES: readonly { id: string, slug: string }[] }} listas
 * @returns {{ clase: 'demo' | 'real' | 'nuevo', incoherencia: string | null }}
 */
export function clasificarNegocio(negocio, listas) {
  const id = normalizar(negocio.id);
  const slug = normalizar(negocio.slug);
  const buscar = (lista) => ({
    porId: lista.find((n) => normalizar(n.id) === id) ?? null,
    porSlug: lista.find((n) => normalizar(n.slug) === slug) ?? null,
  });
  const real = buscar(listas.NEGOCIOS_REALES);
  const demo = buscar(listas.DEMOS);
  const enReal = real.porId !== null || real.porSlug !== null;
  const enDemo = demo.porId !== null || demo.porSlug !== null;

  const incoherencias = [];
  for (const [clase, hallado] of [
    ['real', real],
    ['demo', demo],
  ]) {
    if (hallado.porId === null && hallado.porSlug !== null) {
      incoherencias.push(
        `el slug «${negocio.slug}» es de ${hallado.porSlug.nombre ?? hallado.porSlug.slug} (${clase}) pero el ID no coincide`,
      );
    }
    if (hallado.porId !== null && hallado.porSlug === null) {
      incoherencias.push(
        `el ID es de ${hallado.porId.nombre ?? hallado.porId.slug} (${clase}, «${hallado.porId.slug}») pero el slug es «${negocio.slug}»`,
      );
    }
  }
  if (enReal && enDemo) incoherencias.push('está a la vez en la lista de reales y en la de demos');
  const clase = enReal ? 'real' : enDemo ? 'demo' : 'nuevo';
  return { clase, incoherencia: incoherencias.length === 0 ? null : incoherencias.join('; ') };
}

/** El texto de uso común: lo que se le dice a quien corre un guion sin `--org`. */
export function textoDeUso(guion) {
  const lineas = [
    `Uso: ${guion.uso ?? `${guion.nombre}.mjs --org <slug> [opciones]`}`,
    '  --org <slug>        OBLIGATORIO: el negocio al que va. No hay valor por omisión.',
    '  (sin más)           ENSAYO: lee, imprime a quién tocaría y qué haría; no escribe.',
    '  --aplicar           escribe. Exige además --confirmo <slug> (idéntico al de --org)',
  ];
  if (guion.destruyeDinero === true || guion.exigeNegocioId === true) {
    lineas.push('                      y --negocio-id <uuid> (el ID que imprime el ensayo).');
  } else {
    lineas.push('                      .');
  }
  if (guion.destruyeDinero === true) {
    lineas.push(
      '  Un negocio que ya opera (hay cuentas posteriores al arranque) no se toca con este guion.',
    );
  }
  lineas.push(`  Sirve a negocios de clase: ${guion.clases.join(', ')}.`);
  return lineas.join('\n');
}

const NOMBRE_DE_CLASE = {
  real: 'un negocio REAL que cobra',
  demo: 'una demo',
  nuevo: 'un negocio nuevo (aún no declarado en `packages/contracts/src/negocios`)',
};

/**
 * LA DECISIÓN. Pura: recibe lo ya leído y dice si se puede y en qué modo.
 *
 * @param {{
 *   guion: { nombre: string, clases: readonly string[], destruyeDinero?: boolean, exigeNegocioId?: boolean, uso?: string },
 *   banderas: ReturnType<typeof leerBanderas>,
 *   negocio: { id: string, slug: string, nombre?: string } | null,
 *   clase: string,
 *   incoherencia: string | null,
 *   opera: boolean,
 * }} entrada
 * @returns {{ ok: true, aplicar: boolean } | { ok: false, codigo: string, mensaje: string }}
 */
export function evaluarGuarda({ guion, banderas, negocio, clase, incoherencia, opera }) {
  const no = (codigo, mensaje) => ({ ok: false, codigo, mensaje });
  if (banderas.prohibidas.length > 0) {
    const detalle = banderas.prohibidas.map((b) => `${b}: ${PROHIBIDAS[b]}`).join('; ');
    return no('BANDERA_PROHIBIDA', `Bandera no admitida (${detalle}).`);
  }
  if (banderas.org === null || banderas.org === '') {
    return no(
      'FALTA_ORG',
      `Falta --org <slug>: ningún guion que escribe adivina a qué negocio va.\n${textoDeUso(guion)}`,
    );
  }
  if (negocio === null) {
    return no('NEGOCIO_NO_EXISTE', `«${banderas.org}» no existe en esta base: no se toca nada.`);
  }
  if (incoherencia !== null) {
    return no(
      'NEGOCIO_INCOHERENTE',
      `«${negocio.slug}» no cuadra con la lista de negocios del maestro (${incoherencia}). No se toca.`,
    );
  }
  if (!guion.clases.includes(clase)) {
    return no(
      'CLASE_NO_PERMITIDA',
      `«${negocio.slug}» es ${NOMBRE_DE_CLASE[clase] ?? clase}, y ${guion.nombre} sólo sirve a ` +
        `negocios de clase ${guion.clases.join(' o ')}. No se toca.`,
    );
  }
  if (guion.destruyeDinero === true && opera) {
    return no(
      'YA_OPERA',
      `«${negocio.slug}» ya opera de verdad (hay cuentas posteriores al arranque): lo cobrado no se ` +
        'borra con ningún guion. Sólo `operacion-real --quitar`, con su propia confirmación, levanta el bloqueo.',
    );
  }
  if (banderas.ensayo && banderas.aplicar) {
    return no('ENSAYO_Y_APLICAR', 'No se puede pedir --ensayo y --aplicar a la vez.');
  }
  if (!banderas.aplicar) return { ok: true, aplicar: false };

  if (banderas.confirmo.length === 0) {
    return no(
      'FALTA_CONFIRMO',
      `Para escribir hace falta --confirmo ${negocio.slug} (el mismo slug de --org).`,
    );
  }
  if (banderas.confirmo.some((c) => c !== negocio.slug)) {
    return no(
      'CONFIRMO_NO_COINCIDE',
      `--confirmo no coincide con «${negocio.slug}»: se escribe exactamente el slug del negocio al que va.`,
    );
  }
  if (guion.destruyeDinero === true || guion.exigeNegocioId === true) {
    if (banderas.negocioId === null) {
      return no(
        'FALTA_NEGOCIO_ID',
        `Este guion cambia dinero o ventas: además hace falta --negocio-id ${negocio.id}.`,
      );
    }
    if (
      !UUID.test(normalizar(banderas.negocioId)) ||
      normalizar(banderas.negocioId) !== normalizar(negocio.id)
    ) {
      return no(
        'NEGOCIO_ID_NO_COINCIDE',
        `--negocio-id no es el ID de «${negocio.slug}»: no se escribe nada.`,
      );
    }
  }
  return { ok: true, aplicar: true };
}

/** La base de la que se habla, sin credencial: el host, el puerto y el nombre. */
export function dondeEstaLaBase(cadena) {
  try {
    const url = new URL(cadena);
    return `${url.hostname}:${url.port || '5432'}${url.pathname}`;
  } catch {
    return '(base ilegible)';
  }
}

/** Las líneas con las que el guion dice a quién va a tocar, antes de escribir. */
export function describirNegocio({ negocio, clase, conteos, base, aplicar, guion }) {
  return [
    `Base: ${base} · ${guion.nombre} · ${aplicar ? 'APLICAR' : 'ENSAYO (no escribe)'}`,
    `Negocio: «${negocio.nombre}» · slug ${negocio.slug} · ID ${negocio.id} · giro ${negocio.giro} · clase ${clase}`,
    `Tiene: ${String(conteos.ventas)} venta(s) · ${String(conteos.cajas)} caja(s) con corte · ${String(conteos.personas)} persona(s) activa(s)`,
  ];
}

/**
 * EL ARNÉS. Lee la base, resuelve el negocio, imprime a quién va a tocar y llama a la decisión.
 * `trabajo` recibe `{ db, negocio, clase, aplicar, banderas, persona, ambito }`. Cualquier
 * `ErrorDeGuarda` (o error) termina el guion con `✗` y un código de salida distinto de cero.
 *
 * @param {Parameters<typeof evaluarGuarda>[0]['guion'] & { uso?: string }} guion
 * @param {(contexto: any) => Promise<void>} trabajo
 * @param {{ argv?: readonly string[] }} [opciones]
 */
export async function correrGuion(guion, trabajo, opciones = {}) {
  const argv = opciones.argv ?? process.argv.slice(2);
  let cerrar = null;
  try {
    const banderas = leerBanderas(argv);
    if (banderas.ayuda) {
      console.log(textoDeUso(guion));
      return;
    }
    const previo = evaluarGuarda({
      guion,
      banderas,
      negocio: { id: '', slug: banderas.org ?? '' },
      clase: guion.clases[0] ?? 'nuevo',
      incoherencia: null,
      opera: false,
    });
    // Lo que se puede decidir sin leer la base (sin --org, banderas prohibidas) se dice ya.
    if (!previo.ok && ['FALTA_ORG', 'BANDERA_PROHIBIDA'].includes(previo.codigo)) {
      throw new ErrorDeGuarda(previo.codigo, previo.mensaje);
    }
    if (banderas.entorno !== null) cargarArchivoDeEntorno(banderas.entorno);
    else cargarEntorno();
    const cadena = process.env['DATABASE_URL'] ?? '';
    exigirBaseQueSePuedeTocar(cadena);
    // Nunca el proyecto vinculado del CLI: los guiones van a ESTA base y a ninguna otra.
    delete process.env['MORPHIQPOS_SUPABASE_PROJECT_REF'];

    const listas = await import('../../packages/contracts/src/negocios/index.ts');
    const { obtenerDb, cerrarDb } = await import('../../packages/data/src/cliente.ts');
    const { exigirQueNoHayaOperacionReal } =
      await import('../../packages/app/src/mantenimiento/operacion-real.ts');
    cerrar = cerrarDb;
    const db = obtenerDb();

    const negocio = await db
      .selectFrom('organizaciones')
      .select(['id', 'slug', 'nombre', 'giro'])
      .where('slug', '=', banderas.org)
      .executeTakeFirst();
    const { clase, incoherencia } =
      negocio === undefined
        ? { clase: 'nuevo', incoherencia: null }
        : clasificarNegocio(negocio, listas);
    const base = dondeEstaLaBase(cadena);

    let conteos = { ventas: 0, cajas: 0, personas: 0 };
    let opera = false;
    if (negocio !== undefined) {
      conteos = await contarLoQueTiene(db, negocio.id);
      try {
        await exigirQueNoHayaOperacionReal(db, negocio.id, new Date());
      } catch {
        opera = true;
      }
    }

    const veredicto = evaluarGuarda({
      guion,
      banderas,
      negocio: negocio ?? null,
      clase,
      incoherencia,
      opera,
    });
    if (negocio !== undefined) {
      // A quién va, ANTES de cualquier veredicto: también cuando se niega.
      for (const linea of describirNegocio({
        negocio,
        clase,
        conteos,
        base,
        aplicar: veredicto.ok && veredicto.aplicar,
        guion,
      })) {
        console.log(linea);
      }
      console.log(`Opera ya (cuentas posteriores al arranque): ${opera ? 'SÍ' : 'no'}`);
    }
    if (!veredicto.ok) throw new ErrorDeGuarda(veredicto.codigo, veredicto.mensaje);

    await trabajo({
      db,
      negocio,
      clase,
      opera,
      aplicar: veredicto.aplicar,
      banderas,
      persona: banderas.persona ?? argumento('persona'),
      actuarComo: (persona) => actuarComo(db, negocio, persona),
      actuarComoPlataforma: (persona) => actuarComoPlataforma(db, negocio, persona),
    });
  } catch (error) {
    if (error instanceof ErrorDeGuarda) {
      console.error(`✗ ${error.message}`);
      process.exitCode = error.codigo === 'FALTA_ORG' ? 2 : 1;
    } else {
      console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  } finally {
    if (cerrar !== null) await cerrar();
  }
}

/** Cuántas ventas, cajas con corte y personas activas tiene el negocio. */
async function contarLoQueTiene(db, organizacionId) {
  const cuantas = async (tabla, donde = (c) => c) => {
    const fila = await donde(
      db
        .selectFrom(tabla)
        .select((eb) => eb.fn.countAll().as('n'))
        .where('organizacion_id', '=', organizacionId),
    ).executeTakeFirstOrThrow();
    return Number(fila.n);
  };
  return {
    ventas: await cuantas('ordenes'),
    cajas: await cuantas('sesiones_caja'),
    personas: await cuantas('empleos', (c) => c.where('activo', '=', true)),
  };
}

/**
 * El ámbito de un comando firmado por el dueño activo de `--persona` en ESTE negocio: su sucursal
 * principal, su empleo y su identidad. Nunca un PIN.
 */
export async function actuarComo(db, negocio, persona) {
  if (persona === null || persona === undefined || persona === '') {
    throw new ErrorDeGuarda(
      'FALTA_PERSONA',
      'Falta --persona "<nombre del dueño>": quien firma los comandos en la auditoría.',
    );
  }
  const sucursal = await db
    .selectFrom('sucursales')
    .select('id')
    .where('organizacion_id', '=', negocio.id)
    .orderBy('created_at', 'asc')
    .executeTakeFirst();
  const actor = await db
    .selectFrom('empleos')
    .innerJoin('personas', 'personas.id', 'empleos.persona_id')
    .innerJoin('identidades', 'identidades.persona_id', 'personas.id')
    .select(['empleos.id as empleoId', 'identidades.id as identidadId'])
    .where('empleos.organizacion_id', '=', negocio.id)
    .where('empleos.rol', '=', 'dueno')
    .where('empleos.activo', '=', true)
    .where('personas.nombre', '=', persona)
    .executeTakeFirst();
  if (sucursal === undefined || actor === undefined) {
    throw new ErrorDeGuarda(
      'SIN_DUENO',
      `«${negocio.slug}» sin sucursal o sin «${persona}» como dueño activo.`,
    );
  }
  return {
    organizacionId: negocio.id,
    sucursalId: sucursal.id,
    terminalId: null,
    identidadId: actor.identidadId,
    empleoId: actor.empleoId,
    rol: 'dueno',
  };
}

/**
 * Como actuarComo, pero exige que la persona sea el usuario de PLATAFORMA del negocio: los comandos
 * de mantenimiento que borran o renombran sólo los ejecuta él. Se comprueba ANTES de escribir, para
 * que un guion de varios pasos no deje el primero hecho y el segundo negado.
 */
export async function actuarComoPlataforma(db, negocio, persona) {
  const ambito = await actuarComo(db, negocio, persona);
  const { empleosDePlataforma } = await import('../../packages/app/src/mantenimiento/index.ts');
  const configuracion = await db
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', negocio.id)
    .executeTakeFirst();
  if (!empleosDePlataforma(configuracion?.valores ?? null).includes(ambito.empleoId)) {
    throw new ErrorDeGuarda(
      'SIN_PLATAFORMA',
      `«${persona}» no es el usuario de plataforma de «${negocio.slug}»: este guion no escribe nada. ` +
        `Primero: marcar-plataforma.mjs --org ${negocio.slug} --persona "${persona}" --aplicar --confirmo ${negocio.slug}`,
    );
  }
  return ambito;
}
