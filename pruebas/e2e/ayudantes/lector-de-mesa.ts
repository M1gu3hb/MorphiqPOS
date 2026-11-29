import { expect, type Page } from '@playwright/test';

/**
 * «ESCANEAR QR» SIN CÁMARA: el lector del mesero ofrece elegir la mesa de una lista (DP-13.2).
 *
 * El lector abre mirando la cámara, con el botón «Elegir la mesa» al pie. Si la cámara falla —y en el
 * navegador de las pruebas falla siempre: no hay—, el lector pasa ÉL SOLO a la lista, y ese mismo botón
 * deja de llamarse «Elegir la mesa» (pasa a «Usar cámara»).
 *
 * ── La carrera que esto cierra (H-061) ──────────────────────────────────────────────────────────────
 * Las cuatro copias que había de este ayudante miraban si el botón estaba y, si estaba, lo tocaban:
 *
 *     if (await elegir.isVisible()) await elegir.click();
 *
 * Son dos pasos, y el lector puede cambiar entre uno y otro. En la CI cambió: «¿se ve?» contestó que sí,
 * 2 ms después falló la cámara, y el toque se quedó sus 20 s esperando un botón que ya no existía. El
 * producto estaba bien (la lista estaba a la vista); la que perdía era la prueba.
 *
 * Aquí no se decide con una foto vieja: se reintenta el par completo («si no está la lista, toca el
 * botón; ahora, ¿está la lista?») hasta que la lista está, llegue por el toque o por el lector.
 */

/** Lo que se le da a UN intento: tocar el botón (si sigue ahí) y ver la lista. */
const PLAZO_DE_UN_INTENTO_MS = 2_000;
/** El techo de todos los intentos: el de una acción de estas pruebas. */
const PLAZO_TOTAL_MS = 20_000;

/** Deja a la vista la lista de mesas del lector YA ABIERTO, llegue por donde llegue. */
export async function pasarALaListaDelLector(pagina: Page, mesa: number): Promise<void> {
  const deLaLista = pagina.getByRole('button', { name: `Mesa ${String(mesa)}`, exact: true });
  const elegir = pagina.getByRole('button', { name: 'Elegir la mesa' });
  await expect(async () => {
    if (!(await deLaLista.isVisible())) await elegir.click({ timeout: PLAZO_DE_UN_INTENTO_MS });
    await expect(deLaLista).toBeVisible({ timeout: PLAZO_DE_UN_INTENTO_MS });
  }).toPass({ timeout: PLAZO_TOTAL_MS });
}

/** El mesero toca «Escanear QR» y elige la mesa de la lista. */
export async function elegirLaMesaEnElLector(mesero: Page, mesa: number): Promise<void> {
  await mesero.getByRole('button', { name: 'Escanear QR' }).click();
  await pasarALaListaDelLector(mesero, mesa);
  await mesero.getByRole('button', { name: `Mesa ${String(mesa)}`, exact: true }).click();
}
