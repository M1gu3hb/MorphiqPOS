import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

/**
 * LA PÁGINA EN LA QUE SE DIBUJA EL TICKET (PAR-2 · CI).
 *
 * El ticket de los cinco giros lleva la firma de Morphiq (`MarcaMorphiq`), un `<img>` con una ruta
 * de la aplicación (`/marca/morphiq-logo.png`). En una página `about:blank` esa ruta no resuelve:
 * la imagen no carga y `decode()` truena con «The source image cannot be decoded», así que el
 * arnés no llegaba ni a dibujar. La página tiene que tener un ORIGEN y servir `/marca/` desde
 * `apps/web/public`, que es de donde la sirve la aplicación: la prueba dibuja la firma de verdad,
 * no la quita.
 */
export const ORIGEN_DEL_ARNES = 'http://arnes.prueba';

const PUBLICO = join(process.cwd(), 'apps', 'web', 'public');
const TIPOS: Readonly<Record<string, string>> = { '.png': 'image/png', '.webp': 'image/webp' };

/** Sirve `/marca/*` desde `apps/web/public`: lo único de la aplicación que el ticket necesita. */
export async function servirLaMarca(page: Page): Promise<void> {
  await page.route(`${ORIGEN_DEL_ARNES}/marca/*`, async (ruta) => {
    const nombre = new URL(ruta.request().url()).pathname.replace(/^\/marca\//, '');
    const extension = nombre.slice(nombre.lastIndexOf('.'));
    const tipo = TIPOS[extension];
    if (tipo === undefined || nombre.includes('/') || nombre.includes('..')) {
      await ruta.fulfill({ status: 404 });
      return;
    }
    await ruta.fulfill({ contentType: tipo, body: readFileSync(join(PUBLICO, 'marca', nombre)) });
  });
}

/** Una página en blanco con origen propio y la marca servida. */
export async function abrirLaPaginaDelArnes(page: Page): Promise<void> {
  await servirLaMarca(page);
  await page.route(`${ORIGEN_DEL_ARNES}/`, (ruta) =>
    ruta.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="es"><body style="margin:0"></body></html>',
    }),
  );
  await page.goto(`${ORIGEN_DEL_ARNES}/`);
}
