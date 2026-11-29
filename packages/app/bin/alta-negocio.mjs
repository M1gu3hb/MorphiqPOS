#!/usr/bin/env node
/**
 * Da de alta un negocio y su primera sucursal.
 *
 *   node --conditions=react-server scripts/alta-negocio.mjs \
 *     --slug mh-restaurante --nombre "Restaurante MH" --giro restaurante --paquete restaurante_pro
 *
 * `db:bootstrap` crea al dueño y su PIN, pero exige que la organización ya
 * exista: «aquí no se crean negocios». Hasta hoy la única forma de crear una
 * era una migración con SQL directo, que es exactamente lo que dejó `auditoria`
 * en cero durante tres sesiones. Esto lo hace con el rol de aplicación, que
 * tiene DML y no DDL — no es una migración, es un alta.
 *
 * Idempotente: si el slug ya existe, no duplica nada y lo dice.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
config({ path: [join(RAIZ, '.env.local'), join(RAIZ, '.env'), '.env.local', '.env'], quiet: true });

function bandera(nombre, porOmision) {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? porOmision : process.argv[i + 1];
}

const slug = bandera('slug');
const nombre = bandera('nombre');
const giro = bandera('giro', 'restaurante');
const paquete = bandera('paquete', 'restaurante_pro');
const sucursal = bandera('sucursal', 'Matriz');

if (slug === undefined || nombre === undefined) {
  console.error(
    'Uso: pnpm db:alta-negocio --slug <slug> --nombre "<nombre>" [--giro restaurante] [--paquete restaurante_pro] [--sucursal Matriz]',
  );
  process.exit(1);
}
// LA GUARDA (bloque B.4 de la 2.4): el alta es idempotente por slug, y sobre un negocio
// que ya cobra no tiene nada que dar de alta — sólo podría pisarle nombre, giro o
// plantilla. Los cuatro reales se niegan antes de abrir la base.
const { demoPorSlug, negocioReal } = await import('../../contracts/src/negocios/index.ts');
const real = negocioReal(slug);
// UNA DEMO NACE CON SU ID (auditoría de la 2.4). La lista de demos decide por ID, y un
// alta con id aleatorio dejaba a la demo fuera de su propia lista: en una base nueva
// —la de CI— la siembra no la encontraba y el reseteo la rechazaba como «no es una
// demo». Toda la matriz de navegador habría salido roja en su primera corrida.
const demo = demoPorSlug(slug);
if (real !== null) {
  console.error(
    `✗ «${slug}» es ${real.nombre}, un negocio REAL que cobra. No se da de alta otra vez.`,
  );
  process.exit(1);
}
if (!/^[a-z0-9-]{3,60}$/.test(slug)) {
  console.error('El slug son minúsculas, dígitos y guiones (3 a 60).');
  process.exit(1);
}

// PAR-2.L8C · L8C-1 · A QUÉ BASE ESCRIBE, decidido ANTES de conectar y dicho ANTES de escribir:
// la misma lista positiva que los demás guiones (la local o el proyecto del maestro; nunca el pooler
// de la app, un host fuera de la lista ni un proyecto de otro cliente).
const { exigirBaseQueSePuedeTocar } = await import('../../data/src/verificacion/base-permitida.ts');
try {
  console.log(`  Base: ${exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']).etiqueta}`);
} catch (error) {
  console.error(`
✗ No se escribe: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
const { conTransaccion, cerrarDb } = await import('@morphiqpos/data');

try {
  const resultado = await conTransaccion(async (tx) => {
    const existente = await tx
      .selectFrom('organizaciones')
      .select(['id', 'nombre', 'giro', 'paquete'])
      .where('slug', '=', slug)
      .executeTakeFirst();

    if (existente !== undefined && demo !== null && existente.id !== demo.id) {
      throw new Error(
        `«${slug}» ya existe con el id ${existente.id}, y la demo es la ${demo.id}. Con otro id ` +
          'ninguna guarda la reconoce como demo: no se siembra ni se resetea. Bórrala en una base desechable y vuelve a darla de alta.',
      );
    }
    const organizacion =
      existente ??
      (await tx
        .insertInto('organizaciones')
        .values(
          demo === null
            ? { nombre, slug, giro, paquete }
            : { id: demo.id, nombre, slug, giro, paquete },
        )
        .returning(['id', 'nombre', 'giro', 'paquete'])
        .executeTakeFirstOrThrow());

    const sucursalExistente = await tx
      .selectFrom('sucursales')
      .select(['id', 'nombre'])
      .where('organizacion_id', '=', organizacion.id)
      .executeTakeFirst();

    const primeraSucursal =
      sucursalExistente ??
      (await tx
        .insertInto('sucursales')
        .values({ organizacion_id: organizacion.id, nombre: sucursal })
        .returning(['id', 'nombre'])
        .executeTakeFirstOrThrow());

    return {
      organizacion,
      sucursal: primeraSucursal,
      reusada: existente !== undefined,
    };
  });

  console.log('');
  console.log(`  Negocio ....... ${resultado.organizacion.nombre} (${slug})`);
  console.log(`  Giro .......... ${resultado.organizacion.giro}`);
  console.log(`  Paquete ....... ${resultado.organizacion.paquete}`);
  console.log(`  Sucursal ...... ${resultado.sucursal.nombre}`);
  console.log(`  Estado ........ ${resultado.reusada ? 'ya existía, se reusó' : 'creado'}`);
  console.log('');
  console.log(`  Ahora: pnpm db:bootstrap --org ${slug} --persona "<nombre>" --pin <4-8 dígitos>`);
  console.log(`  Y en el entorno del despliegue: ORGANIZACION=${slug}`);
  console.log('');
} catch (error) {
  console.error('');
  console.error('✗ El alta falló. La base quedó como estaba.');
  console.error(`  ${error instanceof Error ? error.message : String(error)}`);
  console.error('');
  process.exitCode = 1;
} finally {
  await cerrarDb();
}
