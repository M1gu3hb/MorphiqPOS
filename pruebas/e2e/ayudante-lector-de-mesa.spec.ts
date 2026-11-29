import { expect, test, type Locator, type Page } from '@playwright/test';

import { elegirLaMesaEnElLector } from './ayudantes/lector-de-mesa.ts';

/**
 * H-061 · EL AYUDANTE «ELEGIR LA MESA EN EL LECTOR», PROBADO CONTRA SÍ MISMO.
 *
 * Un ayudante de pruebas que pierde una carrera pone roja la CI sin que la aplicación tenga nada: le pasó a
 * `portal-dp13.spec.ts` (corrida 46288924138). Según su traza: «¿se ve "Elegir la mesa"?» contestó que sí
 * a los 283 ms; a los 285 falló la cámara y el lector pasó solo a la lista (el botón dejó de llamarse así);
 * a los 291 la prueba fue a tocarlo y esperó sus 20 s un botón que ya no existía.
 *
 * Aquí no hace falta la aplicación: una página de mentira hace de lector (mismo botón que cambia de nombre,
 * misma lista) y la cámara «falla» en el momento que cada prueba decide. La carrera de la CI se pone A
 * PROPÓSITO: la cámara falla justo después del primer «¿se ve?».
 *
 * La última prueba corre el ayudante de ANTES contra ese mismo momento y exige que pierda: si un día el
 * modelo deja de reproducir la carrera, esa prueba se pone roja y las de arriba dejan de valer.
 */

const MESA = 5;

/** El lector, reducido a lo que el ayudante toca: el botón del pie que cambia de nombre y la lista. */
const LECTOR_DE_MENTIRA = `
  <button id="abrir">Escanear QR</button>
  <div id="lector" hidden>
    <div id="cuerpo"></div>
    <button id="pie"></button>
  </div>
  <script>
    let enLista = false;
    const pintar = () => {
      document.getElementById('pie').textContent = enLista ? 'Usar cámara' : 'Elegir la mesa';
      document.getElementById('cuerpo').innerHTML = enLista
        ? '<button>Mesa 4</button><button>Mesa 5</button>'
        : '<p>Apunta la cámara al QR de la mesa</p>';
    };
    // Como el lector de verdad (handleCameraError): si la cámara falla, pasa él solo a la lista.
    window.fallaLaCamara = () => { enLista = true; pintar(); };
    document.getElementById('abrir').onclick = () => {
      document.getElementById('lector').hidden = false;
      pintar();
      if (window.sinCamaraAlAbrir) window.fallaLaCamara();
    };
    // El botón del pie alterna, como el de verdad; volver a la cámara donde no hay vuelve a fallar.
    document.getElementById('pie').onclick = () => {
      enLista = !enLista;
      pintar();
      if (!enLista && window.sinCamara) setTimeout(window.fallaLaCamara, 30);
    };
    document.getElementById('cuerpo').onclick = (evento) => {
      if (evento.target.tagName !== 'BUTTON') return;
      window.elegida = evento.target.textContent;
      document.getElementById('lector').hidden = true;
    };
  </script>
`;

interface VentanaDelLector {
  fallaLaCamara: () => void;
  sinCamara?: boolean;
  sinCamaraAlAbrir?: boolean;
  elegida?: string;
}

async function abrirElLector(
  pagina: Page,
  camara: 'funciona' | 'falla al abrir' | 'falla cuando la prueba diga',
): Promise<void> {
  await pagina.setContent(LECTOR_DE_MENTIRA);
  await pagina.evaluate((como) => {
    const ventana = window as unknown as VentanaDelLector;
    ventana.sinCamara = como !== 'funciona';
    ventana.sinCamaraAlAbrir = como === 'falla al abrir';
  }, camara);
}

function mesaElegida(pagina: Page): Promise<string | undefined> {
  return pagina.evaluate(() => (window as unknown as VentanaDelLector).elegida);
}

/**
 * La misma página, salvo que la cámara falla justo DESPUÉS del primer «¿se ve?» que pregunte quien la use:
 * el momento exacto de la traza de la CI, puesto a propósito.
 */
function conLaCamaraFallandoTrasMirar(pagina: Page): Page {
  let yaFallo = false;
  const vigilar = (localizador: Locator): Locator =>
    new Proxy(localizador, {
      get(objetivo, clave, receptor) {
        if (clave !== 'isVisible') return Reflect.get(objetivo, clave, receptor) as unknown;
        return async (...argumentos: Parameters<Locator['isVisible']>): Promise<boolean> => {
          const seVe = await objetivo.isVisible(...argumentos);
          if (!yaFallo) {
            yaFallo = true;
            await pagina.evaluate(() => {
              (window as unknown as VentanaDelLector).fallaLaCamara();
            });
          }
          return seVe;
        };
      },
    });
  return new Proxy(pagina, {
    get(objetivo, clave, receptor) {
      if (clave !== 'getByRole') return Reflect.get(objetivo, clave, receptor) as unknown;
      return (...argumentos: Parameters<Page['getByRole']>): Locator =>
        vigilar(objetivo.getByRole(...argumentos));
    },
  });
}

/** Lo que el ayudante de antes espera su botón aquí (en las specs eran los 20 s de una acción). */
const ESPERA_DEL_DE_ANTES_MS = 1_500;

/** El ayudante de ANTES, como estaba en las cuatro copias: mirar y luego tocar. */
async function mirarYLuegoTocar(mesero: Page, mesa: number): Promise<void> {
  await mesero.getByRole('button', { name: 'Escanear QR' }).click();
  const deLaLista = mesero.getByRole('button', { name: `Mesa ${String(mesa)}`, exact: true });
  const elegir = mesero.getByRole('button', { name: 'Elegir la mesa' });
  await expect(deLaLista.or(elegir)).toBeVisible();
  if (await elegir.isVisible()) await elegir.click({ timeout: ESPERA_DEL_DE_ANTES_MS });
  await deLaLista.click();
}

test.describe('H-061 · elegir la mesa en el lector, falle la cámara cuando falle', () => {
  test('con la cámara funcionando: toca «Elegir la mesa» y luego la mesa', async ({ page }) => {
    await abrirElLector(page, 'funciona');
    await elegirLaMesaEnElLector(page, MESA);
    expect(await mesaElegida(page)).toBe('Mesa 5');
  });

  test('con la lista ya a la vista (la cámara falló al abrir): elige sin tocar el botón del pie', async ({
    page,
  }) => {
    await abrirElLector(page, 'falla al abrir');
    await elegirLaMesaEnElLector(page, MESA);
    expect(await mesaElegida(page)).toBe('Mesa 5');
  });

  test('la carrera de la CI: la cámara falla entre mirar y tocar, y aun así elige la mesa', async ({
    page,
  }) => {
    await abrirElLector(page, 'falla cuando la prueba diga');
    await elegirLaMesaEnElLector(conLaCamaraFallandoTrasMirar(page), MESA);
    expect(await mesaElegida(page)).toBe('Mesa 5');
  });

  test('el ayudante de antes pierde esa misma carrera (si no, el modelo ya no la reproduce)', async ({
    page,
  }) => {
    await abrirElLector(page, 'falla cuando la prueba diga');
    await expect(mirarYLuegoTocar(conLaCamaraFallandoTrasMirar(page), MESA)).rejects.toThrow(
      `Timeout ${String(ESPERA_DEL_DE_ANTES_MS)}ms exceeded`,
    );
    expect(await mesaElegida(page)).toBeUndefined();
  });
});
