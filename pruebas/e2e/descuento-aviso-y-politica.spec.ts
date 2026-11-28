import { expect, test } from '@playwright/test';

import { sesionDeLaCaja } from './ayudantes/conciliacion.ts';
import { pedirLaCuenta } from './ayudantes/cancelar-desde-la-mesa.ts';
import {
  abrirElCobro,
  abrirLaCaja,
  abrirLaMesa,
  alMapa,
  CARTA,
  comandar,
  cuentaEnElServidor,
  enPantalla,
  yaAbierto,
  type PlatilloPedido,
} from './ayudantes/mesas-heredadas.ts';
import { Equipo, personaDe } from './ayudantes/roles.ts';
import {
  cabecerasDeEscrituraDePrueba,
  exigirDemostracion,
  vigilarFallos,
} from './ayudantes/sesion.ts';

/**
 * PAR-2 · L7 · H-029 en el navegador: la política de descuento y el AVISO de «el descuento se quitó».
 *
 * 1 · «Todo descuento pide el PIN de un supervisor» (Configuración → Ventas y cobro): la dueña lo apaga y
 *     lo enciende con su interruptor y el servidor lo guarda (lo lee de vuelta).
 * 2 · EL AVISO en la caja del restaurante: la cajera descuenta $150 con el PIN de la gerente (29.5 %
 *     de $509.00, dentro de su 30 %) y quita el guacamole. La cuenta baja a $384.00 y $150 ya son el
 *     39 %: el servidor quita el descuento y la pantalla lo ANUNCIA como alerta (`role="alert"`), la
 *     alerta SIGUE ahí con un diálogo modal abierto (donde Radix esconde todo lo demás) y se quita
 *     sola al cobrar.
 *
 * Corre en serie y devuelve la demo a su estado (resetea al empezar y al terminar).
 */

const SLUG = 'demo-acople-restaurante';
const PEDIDO: readonly PlatilloPedido[] = [
  { nombre: CARTA.arrachera.nombre, veces: 1 },
  { nombre: CARTA.cerveza.nombre, veces: 1 },
  { nombre: CARTA.guacamole.nombre, veces: 1 },
];
const TOTAL = CARTA.arrachera.centavos + CARTA.cerveza.centavos + CARTA.guacamole.centavos;
const SIN_EL_GUACAMOLE = TOTAL - CARTA.guacamole.centavos;
const DESCUENTO_PESOS = '150';
const DESCUENTO_CENTAVOS = 15_000;
const MESA = 5;
const AVISO = 'El descuento se quitó porque la cuenta cambió: vuelve a aplicarlo.';
const TITULO_DEL_INTERRUPTOR = 'Todo descuento pide el PIN de un supervisor';

test.describe('el descuento: su política y el aviso de que se quitó (PAR-2 · H-029)', () => {
  test.use({ actionTimeout: 20_000, navigationTimeout: 30_000 });

  test.beforeAll(async ({ playwright }, info) => {
    await exigirDemostracion(playwright, info, SLUG);
  });

  test('el interruptor «todo descuento pide PIN» se guarda en el servidor', async ({
    browser,
  }, info) => {
    test.setTimeout(6 * 60_000);
    const equipo = new Equipo(browser, SLUG);
    const duena = await equipo.pagina(info, 'dueno');
    const fallos = [vigilarFallos(duena)];
    const politicaDelServidor = async (): Promise<boolean> => {
      const respuesta = await duena.request.post('/api/venta/tope-de-descuento', {
        headers: cabecerasDeEscrituraDePrueba(),
        data: {},
      });
      expect(respuesta.status()).toBe(200);
      const cuerpo = (await respuesta.json()) as { datos: { siempreConPin: boolean } };
      return cuerpo.datos.siempreConPin;
    };
    const interruptor = () => duena.getByRole('switch', { name: TITULO_DEL_INTERRUPTOR });
    const cambiar = async (nuevoValor: boolean) => {
      await duena.goto('/configuracion?seccion=ventas-y-cobro');
      await expect(interruptor()).toBeVisible();
      if ((await interruptor().isChecked()) === nuevoValor) return;
      const guardado = duena.waitForResponse(
        (r) => new URL(r.url()).pathname === '/api/configuracion/descuento-siempre-pide-pin',
      );
      await interruptor().click();
      expect((await guardado).status(), 'El servidor no guardó la política.').toBe(200);
      await expect(interruptor()).toHaveCount(1);
      await expect(interruptor()).toBeEnabled();
    };
    const respuesta = await duena.request.post('/api/catalogo/demostracion/resetear', {
      headers: cabecerasDeEscrituraDePrueba(),
      data: { confirmacion: 'RESETEAR' },
      timeout: 120_000,
    });
    expect(respuesta.status(), `resetear: ${await respuesta.text()}`).toBe(200);
    try {
      await test.step('apagado: persiste al recargar y el servidor lo dice', async () => {
        await cambiar(false);
        await duena.reload();
        await expect(interruptor()).not.toBeChecked();
        expect(await politicaDelServidor(), 'El servidor sigue exigiendo PIN siempre.').toBe(false);
      });
      await test.step('encendido: persiste al recargar', async () => {
        await cambiar(true);
        await duena.reload();
        await expect(interruptor()).toBeChecked();
        expect(await politicaDelServidor(), 'El servidor no exige PIN siempre.').toBe(true);
      });
    } finally {
      await cambiar(true);
    }
    for (const exigirSinFallos of fallos) exigirSinFallos();
  });

  test('el descuento que el servidor quita se anuncia, sigue con un diálogo abierto y se va al cobrar', async ({
    browser,
  }, info) => {
    test.setTimeout(8 * 60_000);
    const equipo = new Equipo(browser, SLUG);
    const duena = await equipo.pagina(info, 'dueno');
    const reiniciar = async () => {
      const respuesta = await duena.request.post('/api/catalogo/demostracion/resetear', {
        headers: cabecerasDeEscrituraDePrueba(),
        data: { confirmacion: 'RESETEAR' },
        timeout: 120_000,
      });
      expect(respuesta.status(), `resetear: ${await respuesta.text()}`).toBe(200);
    };
    await reiniciar();
    const rosa = await equipo.pagina(info, 'cajero');
    const lupita = await equipo.pagina(info, 'mesero');
    const fallos = [vigilarFallos(rosa), vigilarFallos(lupita)];
    await rosa.goto('/');
    await rosa.waitForURL(/\/caja$/);
    await lupita.goto('/');
    await lupita.waitForURL(/\/mesero$/);
    if ((await sesionDeLaCaja(rosa)) === null) await abrirLaCaja(rosa, 150_000);
    const gerente = personaDe(SLUG, 'gerente');

    const { ordenId } = await abrirLaMesa(lupita, duena, MESA, 2);
    await comandar(lupita, MESA, PEDIDO);
    await alMapa(lupita);
    await pedirLaCuenta(lupita, ordenId);

    const cobro = await abrirElCobro(rosa, MESA);
    const alerta = rosa.getByRole('alert', { name: 'Avisos' });
    const avisoVisible = rosa.getByRole('alert').getByText(AVISO);
    await expect(
      alerta,
      'La región de avisos tiene que estar montada desde el principio.',
    ).toHaveCount(1);
    await expect(avisoVisible).toHaveCount(0);

    await test.step('la cajera descuenta $150 con el PIN de la gerente', async () => {
      await cobro.getByRole('button', { name: 'Descuento', exact: true }).click();
      const dialogo = rosa.getByRole('dialog', { name: 'Descuento' });
      await dialogo.locator('#descuento-importe').fill(DESCUENTO_PESOS);
      await dialogo.locator('#descuento-motivo').fill('Cliente frecuente');
      await dialogo
        .getByRole('group', { name: 'Quién autoriza' })
        .getByRole('button', { name: gerente.nombre })
        .click();
      await dialogo.locator('#descuento-pin').fill(gerente.pin);
      await dialogo.getByRole('button', { name: 'Autorizar' }).click();
      await expect(dialogo.getByText(`Autorizó ${gerente.nombre}.`)).toBeVisible();
      const aplicado = rosa.waitForResponse(
        (r) => new URL(r.url()).pathname === '/api/restaurante/descontar-cuenta',
      );
      await dialogo.getByRole('button', { name: 'Aplicar el descuento' }).click();
      expect((await aplicado).status()).toBe(200);
      await expect
        .poll(async () => (await cuentaEnElServidor(duena, ordenId)).totalCentavos)
        .toBe(TOTAL - DESCUENTO_CENTAVOS);
      await expect(dialogo).toBeHidden();
      await expect(avisoVisible, 'Con el descuento vigente no hay nada que avisar.').toHaveCount(0);
    });

    await test.step('quitar el guacamole deja el descuento en el 39 %: el servidor lo quita y la pantalla lo anuncia', async () => {
      await cobro.getByRole('button', { name: `Quitar ${CARTA.guacamole.nombre}` }).click();
      const quitar = rosa.getByRole('dialog', { name: `Quitar ${CARTA.guacamole.nombre}` });
      await yaAbierto(quitar);
      await quitar.getByRole('radio', { name: 'Me equivoqué al tomar la orden' }).check();
      await quitar
        .getByRole('group', { name: 'Quién autoriza' })
        .getByRole('button', { name: gerente.nombre })
        .click();
      await quitar.locator('#anular-linea-pin').fill(gerente.pin);
      await quitar.getByRole('button', { name: 'Autorizar' }).click();
      await expect(quitar.getByText(`Autorizó ${gerente.nombre}.`)).toBeVisible();
      const anulada = rosa.waitForResponse(
        (r) => new URL(r.url()).pathname === '/api/restaurante/anular-linea',
      );
      await quitar.getByRole('button', { name: 'Quitar de la cuenta' }).click();
      expect((await anulada).status(), 'El servidor no quitó el guacamole.').toBe(200);
      await expect(quitar).toBeHidden();
      // Se ANUNCIA: una alerta con el texto del servidor, no un toast que se pierde.
      await expect(avisoVisible).toBeVisible();
      await expect(alerta).toHaveAttribute('aria-live', 'assertive');
      // La cuenta se cobra sin el descuento que ya no cabía: no se ajustó solo a otro monto.
      const cuenta = await cuentaEnElServidor(duena, ordenId);
      expect(cuenta.totalCentavos, 'El descuento no se quitó en el servidor.').toBe(
        SIN_EL_GUACAMOLE,
      );
      await expect(cobro.getByText(enPantalla(SIN_EL_GUACAMOLE)).first()).toBeVisible();
    });

    await test.step('con un diálogo modal abierto la alerta sigue ahí, y sin robar el foco', async () => {
      await cobro.getByRole('button', { name: 'Descuento', exact: true }).click();
      const dialogo = rosa.getByRole('dialog', { name: 'Descuento' });
      await expect(dialogo).toBeVisible();
      await expect(
        avisoVisible,
        'El aviso quedó escondido (`aria-hidden`) detrás del diálogo modal.',
      ).toBeVisible();
      const foco = await rosa.evaluate(
        () => document.activeElement?.closest('[data-region-de-avisos]') !== null,
      );
      expect(foco, 'El aviso le robó el foco al diálogo.').toBe(false);
      await rosa.keyboard.press('Escape');
      await expect(dialogo).toBeHidden();
      await expect(avisoVisible).toBeVisible();
    });

    await test.step('al cobrar la cuenta, el aviso se quita solo', async () => {
      await cobro.getByRole('button', { name: 'Efectivo', exact: true }).click();
      await cobro.getByPlaceholder('0.00').fill('500.00');
      await cobro.getByRole('button', { name: /^Cobrar \$/ }).click();
      await expect(rosa.getByRole('dialog').filter({ hasText: 'TICKET DE PAGO' })).toBeVisible();
      await expect(avisoVisible).toHaveCount(0);
      expect((await cuentaEnElServidor(duena, ordenId)).estado).toBe('pagada');
    });

    for (const exigirSinFallos of fallos) exigirSinFallos();
    await reiniciar();
  });
});
