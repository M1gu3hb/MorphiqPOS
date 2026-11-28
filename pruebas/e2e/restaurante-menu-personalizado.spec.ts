import { expect, test, type Page } from '@playwright/test';

import {
  abrirElQrDeLaMesa,
  abrirLaMesa,
  armarElPedido,
  botonDeLaMesa,
  CARTA,
  comandasDeLaCuenta,
  prepararElPortalDelComensal,
  type TelefonoDelComensal,
  unidadesEsperadas,
  unidadesPorPlatillo,
} from './ayudantes/mesas-heredadas.ts';
import { enviarElPedidoDeLaMesa } from './ayudantes/pedido-de-la-mesa.ts';
import { Equipo } from './ayudantes/roles.ts';
import {
  cabecerasDeEscrituraDePrueba,
  consultarPuente,
  exigirDemostracion,
  vigilarFallos,
} from './ayudantes/sesion.ts';

/**
 * EL MENÚ PERSONALIZADO DEL PORTAL QR TAMBIÉN PIDE (DP-5, al día con DP-9.7).
 *
 * La dueña sube su menú —una página con su imagen— y le pone botones encima: los platillos que
 * esa página enseña. El comensal, en su teléfono y sin sesión, toca el platillo sobre la imagen
 * (sólo los de la página: lo que no tiene botón no se ofrece), elige la opción del platillo, y su
 * pedido llega a la cuenta de la mesa con la opción en la nota. Se lee del SERVIDOR, no de la
 * pantalla. (Hasta DP-9.7 la página traía debajo una lista por las categorías de su título,
 * DP-D18; esa lista ya no existe.)
 *
 * QA1-4 (DP-13.5): la mesera, desde su pantalla, tampoco manda la cerveza sin su opción
 * obligatoria. Antes el diálogo de opciones no se abría (el puente no trae las opciones).
 */

const SLUG = 'demo-acople-restaurante';
const MESA = 6;
const ZONA = 'Interior';
const MESERO = 'Lupita';
const PAGINA = 'Platos fuertes y cervezas';
const OPCION = { grupo: 'Temperatura', nombre: 'Bien fría' };

async function escribir(duena: Page, datos: Record<string, unknown>, ruta = '/api/datos/escribir') {
  const respuesta = await duena.request.post(ruta, {
    headers: cabecerasDeEscrituraDePrueba(),
    data: datos,
  });
  expect(respuesta.ok(), `${ruta}: ${await respuesta.text()}`).toBe(true);
}

test.describe('el menú personalizado del portal QR', () => {
  test.use({ actionTimeout: 20_000, navigationTimeout: 30_000 });

  test.beforeAll(async ({ playwright }, info) => {
    await exigirDemostracion(playwright, info, SLUG);
  });

  test('una página del menú subido lleva sus platillos, y desde ahí se pide con su opción', async ({
    browser,
  }, info) => {
    test.setTimeout(6 * 60_000);
    const equipo = new Equipo(browser, SLUG);
    const fallos: (() => void)[] = [];
    const telefonos: TelefonoDelComensal[] = [];

    try {
      const duena = await equipo.pagina(info, 'dueno');
      fallos.push(vigilarFallos(duena));
      const reseteo = await duena.request.post('/api/catalogo/demostracion/resetear', {
        headers: cabecerasDeEscrituraDePrueba(),
        data: { confirmacion: 'RESETEAR' },
      });
      expect(reseteo.status(), `resetear: ${await reseteo.text()}`).toBe(200);

      let token = '';
      await test.step('la dueña deja el portal en «menú subido», con su página y la opción de la cerveza', async () => {
        token = await prepararElPortalDelComensal(duena, {
          mesa: MESA,
          zona: ZONA,
          mesero: MESERO,
          pedidosDelComensal: true,
        });
        const base = new URL(info.project.use.baseURL ?? 'http://localhost:3200').origin;
        await escribir(duena, {
          entidad: 'MenuQRSeccion',
          operacion: 'create',
          datos: {
            nombre: PAGINA,
            imagen_url: `${base}/platillos/arrachera-al-carbon.webp`,
            orden: 0,
            activo: true,
          },
        });
        await escribir(duena, {
          entidad: 'ConfiguracionNegocio',
          operacion: 'update',
          datos: { portal_qr_modo_menu: 'menu_subido' },
        });
        const [cerveza] = await consultarPuente<{ id: string }>(duena, 'ProductoTerminado', {
          filtro: { nombre: CARTA.cerveza.nombre },
          limite: 1,
        });
        expect(cerveza, 'La siembra no trae la cerveza clara.').toBeDefined();
        const [arrachera] = await consultarPuente<{ id: string }>(duena, 'ProductoTerminado', {
          filtro: { nombre: CARTA.arrachera.nombre },
          limite: 1,
        });
        const [pagina] = await consultarPuente<{ id: string }>(duena, 'MenuQRSeccion', {
          filtro: { nombre: PAGINA },
          limite: 1,
        });
        const boton = (id: string, y: number, productoId?: string) => ({
          id,
          tipo: 'platillo',
          x: 10,
          y,
          ancho: 40,
          alto: 8,
          productoId,
          mostrarPrecio: true,
        });
        await escribir(duena, {
          entidad: 'ConfiguracionNegocio',
          operacion: 'update',
          datos: {
            portal_qr_botones: {
              [pagina?.id ?? '']: [
                boton('cerveza', 20, cerveza?.id),
                boton('arrachera', 40, arrachera?.id),
              ],
            },
          },
        });
        await escribir(
          duena,
          {
            productoId: cerveza?.id,
            grupos: [
              { nombre: OPCION.grupo, obligatorio: true, opciones: [{ nombre: OPCION.nombre }] },
            ],
          },
          '/api/catalogo/modificadores',
        );
      });

      let ordenId = '';
      let lupita: Page | null = null;
      await test.step('Lupita abre la mesa 6 para dos', async () => {
        lupita = await equipo.pagina(info, 'mesero');
        fallos.push(vigilarFallos(lupita));
        await lupita.goto('/');
        await lupita.waitForURL(/\/mesero$/);
        ordenId = (await abrirLaMesa(lupita, duena, MESA, 2)).ordenId;
      });

      await test.step('el comensal ve la página con SUS platillos y pide la cerveza bien fría', async () => {
        const comensal = await abrirElQrDeLaMesa(browser, info, SLUG, token);
        telefonos.push(comensal);
        const telefono = comensal.page;
        fallos.push(vigilarFallos(telefono));

        const carta = telefono.getByRole('article', { name: PAGINA });
        await expect(
          carta.getByRole('button', { name: `Agregar ${CARTA.arrachera.nombre}` }),
          'La página del menú subido no trae sus botones.',
        ).toBeVisible();
        await expect(
          telefono.getByRole('button', { name: `Agregar ${CARTA.limonada.nombre}` }),
          'La página ofrece un platillo que no tiene botón en ella.',
        ).toHaveCount(0);

        await carta.getByRole('button', { name: `Agregar ${CARTA.cerveza.nombre}` }).click();
        // El diálogo del platillo es una hoja propia (no `role=dialog`): se busca por su contenido.
        await telefono.getByText(OPCION.nombre, { exact: true }).click();
        // «Agregar · $55.00»: el de la hoja, no los «Agregar <platillo>» de la página.
        await telefono.getByRole('button', { name: /^Agregar\s*·/ }).click();
        const enviado = enviarElPedidoDeLaMesa(telefono, token);
        expect((await enviado).status(), 'El servidor rechazó el pedido del comensal.').toBe(200);
      });

      await test.step('en el servidor: la cerveza es de la cuenta de la mesa, con su opción en la nota', async () => {
        await expect
          .poll(async () => unidadesPorPlatillo(await comandasDeLaCuenta(duena, ordenId)), {
            message: 'El pedido desde la página no llegó a la cuenta de la mesa.',
          })
          .toEqual(unidadesEsperadas([{ nombre: CARTA.cerveza.nombre, veces: 1 }]));
        const lineas = await consultarPuente<{
          producto_nombre?: string;
          notas_producto?: string | null;
        }>(duena, 'DetalleVenta', { filtro: { venta_id: ordenId }, limite: 20 });
        const cerveza = lineas.find((l) => l.producto_nombre === CARTA.cerveza.nombre);
        expect(cerveza?.notas_producto ?? '', 'La opción elegida no viajó en la nota.').toContain(
          OPCION.nombre,
        );
      });

      await test.step('Lupita pide otra cerveza desde su pantalla: le pide la temperatura', async () => {
        const mesera = lupita;
        if (mesera === null) throw new Error('Lupita no abrió la mesa.');
        await armarElPedido(mesera, MESA, [{ nombre: CARTA.cerveza.nombre, veces: 1 }]);
        const personalizar = mesera.getByRole('dialog', { name: 'Personalizar producto' });
        await expect(
          personalizar,
          'La mesera agregó la cerveza sin que le pidieran su opción obligatoria.',
        ).toBeVisible();
        await personalizar.getByRole('button', { name: 'Agregar al pedido' }).click();
        await expect(
          personalizar.getByText(`Selecciona una opción en: ${OPCION.grupo}`),
          'Sin la opción obligatoria, el diálogo dejó agregar la cerveza.',
        ).toBeVisible();
        await personalizar.getByRole('button', { name: OPCION.nombre }).click();
        await personalizar.getByRole('button', { name: 'Agregar al pedido' }).click();
        await expect(personalizar).toHaveCount(0);

        const enviar = await botonDeLaMesa(mesera, MESA, 'Enviar a Cocina');
        const enviado = mesera.waitForResponse(
          (r) =>
            new URL(r.url()).pathname === '/api/restaurante/enviar-pedido' &&
            r.request().method() === 'POST',
        );
        await enviar.click();
        expect((await enviado).status(), 'El servidor rechazó el pedido de la mesera.').toBe(200);

        await expect
          .poll(async () => unidadesPorPlatillo(await comandasDeLaCuenta(duena, ordenId)), {
            message: 'La cerveza de la mesera no llegó a la cuenta.',
          })
          .toEqual(unidadesEsperadas([{ nombre: CARTA.cerveza.nombre, veces: 2 }]));
        const lineas = await consultarPuente<{
          producto_nombre?: string;
          notas_producto?: string | null;
        }>(duena, 'DetalleVenta', { filtro: { venta_id: ordenId }, limite: 20 });
        const notas = lineas
          .filter((l) => l.producto_nombre === CARTA.cerveza.nombre)
          .map((l) => l.notas_producto ?? '');
        expect(notas.length, 'Faltan cervezas en la cuenta.').toBeGreaterThan(0);
        for (const nota of notas) {
          expect(nota, 'Una cerveza salió a cocina sin su opción.').toContain(OPCION.nombre);
        }
      });

      for (const exigirSinFallos of fallos) exigirSinFallos();
      // La mesa 6 queda con su cuenta abierta: se deja la demo en limpio para la que siga (el
      // cierre del día de `restaurante.spec.ts` no se deja hacer con una cuenta abierta).
      const limpieza = await duena.request.post('/api/catalogo/demostracion/resetear', {
        headers: cabecerasDeEscrituraDePrueba(),
        data: { confirmacion: 'RESETEAR' },
      });
      expect(limpieza.status(), `resetear al final: ${await limpieza.text()}`).toBe(200);
    } finally {
      for (const t of telefonos) await t.cerrar();
      await equipo.cerrar();
    }
  });
});
