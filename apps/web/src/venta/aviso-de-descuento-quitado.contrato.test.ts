import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2 · L6A-06..09 · EL AVISO DE «EL DESCUENTO SE QUITÓ» SE ANUNCIA: el cableado, leído.
 *
 * No hay entorno de DOM en las pruebas de esta capa, así que lo que sí se puede comprobar se lee del
 * código real (se valida mutando el archivo):
 *  · la región es una alerta asertiva siempre montada, FUERA de cualquier diálogo;
 *  · Radix (`aria-hidden`) no esconde las regiones con `aria-live` que ya estaban en la página: se
 *    lee en la dependencia instalada que lo hace. Si una actualización dejara de hacerlo, esto falla;
 *  · no roba el foco; se quita al cambiar de usuario; su botón mide 24 px y habla español;
 *  · `invocarComando` avisa al almacén cuando un comando termina bien (cobrar, vaciar, otra cuenta).
 */
const RAIZ_WEB = join(__dirname, '..', '..');
const RAIZ_REPO = join(RAIZ_WEB, '..', '..');

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const leer = (...ruta: string[]): string => sinComentarios(readFileSync(join(...ruta), 'utf8'));

const componente = leer(RAIZ_WEB, 'src', 'venta', 'AvisoDeDescuentoQuitado.tsx');

describe('la región del aviso', () => {
  it('usa la región de alerta asertiva, con nombre y siempre presente (no depende del aviso)', () => {
    expect(componente).toContain('{...REGION_DE_AVISOS}');
    expect(componente).toContain('aria-label={ETIQUETA_DE_LA_REGION_DE_AVISOS}');
    // El contenedor se pinta siempre; sólo su contenido depende del aviso.
    expect(componente).toMatch(/return \(\s*<div\s*\{\.\.\.REGION_DE_AVISOS\}/);
  });

  it('no roba el foco', () => {
    expect(componente).not.toMatch(/autoFocus|\.focus\(|tabIndex/);
  });

  it('su botón de cerrar habla español y mide 24 px como mínimo (44 con el dedo)', () => {
    expect(componente).toContain('aria-label={ETIQUETA_DE_CERRAR_EL_AVISO}');
    expect(componente).toContain('size-[1.5rem]');
    expect(componente).toContain('any-pointer-coarse:size-(--altura-tactil)');
  });

  it('se quita al cambiar de usuario o cerrar sesión', () => {
    expect(componente).toMatch(/usuarioAnterior\.current !== usuario\) soltarAviso\(\)/);
  });

  it('no usa colores fijos', () => {
    expect(componente).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgb\(|\bhsl\(/);
  });
});

describe('dónde está montada', () => {
  const proveedores = leer(RAIZ_WEB, 'src', 'proveedores', 'Proveedores.tsx');

  it('en los proveedores, una vez, junto al resto de los avisos y no dentro de un diálogo', () => {
    expect(proveedores).toContain('<AvisoDeDescuentoQuitado />');
    expect(proveedores.split('<AvisoDeDescuentoQuitado />')).toHaveLength(2);
    expect(proveedores).not.toMatch(/<(?:Dialog|AlertDialog|Sheet)\b/);
  });

  it('el avisador de sonner (los demás avisos) habla español', () => {
    expect(proveedores).toContain('containerAriaLabel="Avisos"');
    expect(proveedores).toContain("closeButtonAriaLabel: 'Cerrar aviso'");
  });

  it('el ayudante ya no usa sonner: su región era `aria-live="polite"` y sin rol', () => {
    const ayudante = leer(RAIZ_WEB, 'src', 'venta', 'avisar-descuento-quitado.ts');
    expect(ayudante).not.toMatch(/sonner|toast/);
    expect(ayudante).toContain('publicarAviso');
  });
});

describe('Radix no esconde la región', () => {
  it('aria-hidden, la dependencia con que Radix esconde lo de fuera de un diálogo, deja las regiones con aria-live', () => {
    const almacen = join(RAIZ_REPO, 'node_modules', '.pnpm');
    const carpeta = readdirSync(almacen).find((n) => n.startsWith('aria-hidden@'));
    expect(carpeta, 'aria-hidden no está instalado').toBeDefined();
    const dist = join(almacen, carpeta ?? '', 'node_modules', 'aria-hidden', 'dist', 'es2015');
    expect(existsSync(join(dist, 'index.js'))).toBe(true);
    const fuente = readFileSync(join(dist, 'index.js'), 'utf8');
    expect(fuente).toMatch(/querySelectorAll\('\[aria-live\], script'\)/);
  });
});

describe('cuándo deja de aplicar', () => {
  it('invocarComando avisa al almacén cuando un comando termina bien, antes de devolver la respuesta', () => {
    const api = leer(RAIZ_WEB, 'src', 'cliente', 'api.ts');
    const cuerpo = api.slice(api.indexOf('export async function invocarComando'));
    const lee = cuerpo.indexOf('await leerResultado<T>(respuesta)');
    const avisa = cuerpo.indexOf('alTerminarUnComando(ruta, entrada)');
    expect(lee).toBeGreaterThan(-1);
    expect(avisa).toBeGreaterThan(lee);
    expect(cuerpo.indexOf('return datos')).toBeGreaterThan(avisa);
  });
});
