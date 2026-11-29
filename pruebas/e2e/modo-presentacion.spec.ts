import { spawnSync } from 'node:child_process';

import { expect, test, type Page } from '@playwright/test';

import { Equipo } from './ayudantes/roles.ts';
import { cabecerasDeEscrituraDePrueba, exigirDemostracion } from './ayudantes/sesion.ts';

/**
 * PAR-2 · L7 · EL MODO PRESENTACIÓN, DE PUNTA A PUNTA.
 *
 * El dueño general desbloquea la presentación con SU PIN, prepara el espejo del restaurante, lo
 * enciende y trabaja en él. Lo que esta prueba afirma es lo que no puede fallar delante de un
 * cliente: en el espejo NO hay botones de mantenimiento de plataforma (ni en la sesión ni en
 * Configuración) y un comando de plataforma lanzado a mano responde 403, porque la barrera es del
 * servidor y no del rótulo. Al apagarlo, la sesión vuelve al restaurante real.
 *
 * ── La concesión ──────────────────────────────────────────────────────────────
 * La demostración no trae dueño general: su concesión («presentacion_dueno_empleo» y
 * «presentacion_destinos») sólo se aprovisiona en el servidor. Aquí se le concede al dueño de la
 * demo, con su PIN de demostración, por SQL contra la base desechable de la prueba (nunca otra,
 * como `sqlLocal` de la QA final), y se retira al terminar.
 *
 * Corre en serie y AL FINAL de la tanda del restaurante: un espejo encendido invalida las
 * sesiones del restaurante real, y `finally` lo apaga pase lo que pase.
 */

const SLUG = 'demo-acople-restaurante';
const PIN_DEL_DUENO_DE_DEMO = '1234';
const ORG = `(select id from organizaciones where slug = '${SLUG}')`;

function sql(orden: string): string {
  const url = process.env['DATABASE_URL'] ?? '';
  if (!/^postgres:\/\/[^@]*@(localhost|127\.0\.0\.1):\d+\//.test(url)) {
    throw new Error('Esta prueba sólo concede la presentación en una base local desechable.');
  }
  const psql = process.env['MORPHIQPOS_PSQL'] ?? 'psql';
  const resultado = spawnSync(psql, [url, '-v', 'ON_ERROR_STOP=1', '-At', '-c', orden], {
    encoding: 'utf8',
  });
  if (resultado.status !== 0) throw new Error(`psql falló: ${resultado.stderr}`);
  return resultado.stdout.trim();
}

function concederLaPresentacion(): void {
  sql(
    `update configuracion c set valores = c.valores || jsonb_build_object(
       'presentacion_dueno_empleo', e.id::text,
       'presentacion_destinos', jsonb_build_array(
         jsonb_build_object('empleoId', e.id::text, 'organizacionId', e.organizacion_id::text)))
     from (select id, organizacion_id from empleos
            where organizacion_id = ${ORG} and rol = 'dueno' and activo order by created_at limit 1) e
     where c.organizacion_id = e.organizacion_id`,
  );
}

/**
 * Marca de plataforma a los dueños del restaurante real Y de su espejo: así el control es de
 * verdad (el real SÍ enseña el mantenimiento) y lo que se afirma del espejo no es «nadie lo
 * tenía», sino «aunque el dueño lo tenga, el espejo no lo enseña ni lo permite» (H-009, H-032).
 */
function marcarLaPlataforma(): void {
  sql(
    `update configuracion c set valores = c.valores || jsonb_build_object('plataforma',
       jsonb_build_object('empleos', coalesce((select jsonb_agg(e.id::text) from empleos e
          where e.organizacion_id = c.organizacion_id and e.rol = 'dueno' and e.activo), '[]'::jsonb)))
     where c.organizacion_id = ${ORG} or c.valores ->> 'presentacion_espejo_de' = (${ORG})::text`,
  );
}

function retirarLaConcesion(): void {
  sql(
    `update configuracion set valores = valores - 'presentacion_dueno_empleo' - 'presentacion_destinos' - 'plataforma'
       where organizacion_id = ${ORG}`,
  );
}

interface Respuesta {
  readonly ok?: boolean;
  readonly datos?: Record<string, unknown>;
}

async function mandar(
  page: Page,
  ruta: string,
  cuerpo: Record<string, unknown>,
): Promise<{ status: number; cuerpo: Respuesta }> {
  const r = await page.request.post(ruta, {
    headers: cabecerasDeEscrituraDePrueba(),
    data: cuerpo,
  });
  return { status: r.status(), cuerpo: (await r.json().catch(() => ({}))) as Respuesta };
}

async function laSesion(page: Page): Promise<Record<string, unknown>> {
  const r = await page.request.get('/api/catalogo/sesion');
  expect(r.status()).toBe(200);
  const cuerpo = (await r.json()) as Respuesta;
  return cuerpo.datos ?? {};
}

test.describe.configure({ mode: 'serial' });

test.describe('modo presentación', () => {
  test.beforeAll(async ({ playwright }, info) => {
    await exigirDemostracion(playwright, info, SLUG);
    concederLaPresentacion();
  });

  test.afterAll(() => {
    retirarLaConcesion();
  });

  test('el espejo no enseña el mantenimiento de plataforma y el servidor lo niega con 403', async ({
    browser,
  }, info) => {
    test.setTimeout(8 * 60_000);
    const equipo = new Equipo(browser, SLUG);
    const duena = await equipo.pagina(info, 'dueno');
    let encendido = false;
    try {
      const desbloqueo = await mandar(duena, '/api/presentacion', {
        accion: 'desbloquear',
        pin: PIN_DEL_DUENO_DE_DEMO,
      });
      expect(desbloqueo.status, 'Desbloquear la presentación con el PIN del dueño').toBe(200);

      // Preparar el espejo: la primera vez siembra un restaurante entero, por tramos.
      await expect
        .poll(
          async () => {
            const paso = await mandar(duena, '/api/presentacion/modo', { accion: 'preparar' });
            expect(paso.status, JSON.stringify(paso.cuerpo)).toBe(200);
            return paso.cuerpo.datos?.['preparado'];
          },
          { timeout: 5 * 60_000, intervals: [1_000], message: 'El espejo no quedó preparado.' },
        )
        .toBe(true);

      marcarLaPlataforma();
      // Control: en el restaurante REAL el dueño marcado sí ve el mantenimiento.
      expect((await laSesion(duena))['es_plataforma']).toBe(true);

      const encender = await mandar(duena, '/api/presentacion/modo', { accion: 'encender' });
      expect(encender.status, JSON.stringify(encender.cuerpo)).toBe(200);
      encendido = true;

      // Dentro del espejo: la sesión lo sabe y no es de plataforma.
      const sesion = await laSesion(duena);
      expect(sesion['enPresentacion']).toBe(true);
      expect(sesion['es_plataforma']).toBe(false);

      // Configuración: ni la sección ni sus botones.
      await duena.goto('/configuracion');
      await expect(duena.getByRole('heading', { name: 'Configuración' }).first()).toBeVisible();
      await expect(duena.getByText('Reiniciar sistema para cliente')).toHaveCount(0);
      await expect(duena.getByRole('button', { name: /Mantenimiento/ })).toHaveCount(0);
      await expect(duena.getByRole('link', { name: /Mantenimiento/ })).toHaveCount(0);

      // Un comando de plataforma, a mano: el servidor lo niega aunque el botón no exista.
      // El mantenimiento tiene su propio freno (3 por hora y origen): se limpia para que 403 sea el
      // del permiso y no un 429 de las corridas anteriores (la base es desechable, ver `sql`).
      sql('delete from limite_tasa');
      const negado = await mandar(duena, '/api/mantenimiento/vaciar-mesas', {});
      expect(negado.status, 'vaciar-mesas desde el espejo').toBe(403);
    } finally {
      if (encendido) {
        const apagar = await mandar(duena, '/api/presentacion/modo', { accion: 'apagar' });
        expect(apagar.status, 'apagar la presentación').toBe(200);
      }
    }

    // De vuelta en el restaurante real.
    const real = await laSesion(duena);
    expect(real['enPresentacion']).toBe(false);
  });
});
