import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Checkbox } from './checkbox';
import { RadioGroup, RadioGroupItem } from './radio-group';
import { Switch } from './switch';

/**
 * PAR-2 · L6A-11 · EL ÁREA DE TOQUE MÍNIMA CON RATÓN (WCAG 2.5.8): 24 x 24 px.
 *
 * El interruptor, la casilla, el radio y el botón de cerrar de los diálogos se VEN de 14 a 18 px.
 * Con el dedo, `blancos-tactiles.css` ya les da 44 px; con el ratón quedaban por debajo de 24. Se les
 * da área con un pseudo-elemento transparente centrado (`after:`), de al menos 1.5rem, SIN cambiar el
 * tamaño que se ve: las clases de tamaño de siempre se quedan como están.
 *
 * La medida va en una variable (`--area-minima-de-toque`, 1.5rem por omisión) y no fija: las utilidades
 * de Tailwind van en una capa que gana a la de `blancos-tactiles.css`, así que un `after:size` fijo
 * HABRÍA bajado de 44 a 24 px el blanco táctil. Con el dedo, esa hoja pone la variable en 44 px.
 */
const PX_POR_REM = 16;
const MINIMO_EN_PX = 24;

/** El lado (en px) del área que pide `after:size-[max(100%,var(--area-minima-de-toque,Nrem))]`, o null si no la pide. */
function ladoDelAreaEnPx(clases: string): number | null {
  const hallada =
    /\bafter:size-\[max\(100%,var\(--area-minima-de-toque,(\d+(?:\.\d+)?)rem\)\)\]/.exec(clases);
  return hallada?.[1] === undefined ? null : Number.parseFloat(hallada[1]) * PX_POR_REM;
}

const clasesDe = (marcado: string, slot: string): string => {
  const etiqueta = new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(marcado)?.[0] ?? '';
  return /class="([^"]*)"/.exec(etiqueta)?.[1] ?? '';
};

const fuente = (archivo: string): string =>
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), archivo), 'utf8');

const centrada = (clases: string): boolean =>
  /\bafter:absolute\b/.test(clases) &&
  /\bafter:top-1\/2\b/.test(clases) &&
  /\bafter:left-1\/2\b/.test(clases) &&
  /\bafter:-translate-x-1\/2\b/.test(clases) &&
  /\bafter:-translate-y-1\/2\b/.test(clases);

describe('el área de toque de los controles pequeños', () => {
  const casos = [
    {
      nombre: 'el interruptor',
      clases: clasesDe(renderToStaticMarkup(<Switch />), 'switch'),
      seVe: ['data-[size=default]:h-[1.15rem]', 'data-[size=default]:w-8', 'data-[size=sm]:h-3.5'],
    },
    {
      nombre: 'la casilla',
      clases: clasesDe(renderToStaticMarkup(<Checkbox />), 'checkbox'),
      seVe: ['size-4'],
    },
    {
      nombre: 'el radio',
      clases: clasesDe(
        renderToStaticMarkup(
          <RadioGroup>
            <RadioGroupItem value="a" />
          </RadioGroup>,
        ),
        'radio-group-item',
      ),
      seVe: ['size-4', 'aspect-square'],
    },
    {
      nombre: 'el botón de cerrar del diálogo',
      clases: /data-slot="dialog-close"\s*className="([^"]*)"/.exec(fuente('dialog.tsx'))?.[1] ?? '',
      seVe: ["[&_svg:not([class*='size-'])]:size-4"],
    },
  ];

  it.each(casos)('$nombre llega a 24 x 24 px con un área centrada', ({ clases }) => {
    expect(clases, 'no se encontraron las clases del control').not.toBe('');
    const lado = ladoDelAreaEnPx(clases);
    expect(lado).not.toBeNull();
    expect(lado ?? 0).toBeGreaterThanOrEqual(MINIMO_EN_PX);
    expect(centrada(clases)).toBe(true);
    expect(clases).toMatch(/\b(relative|absolute)\b/);
  });

  it.each(casos)('$nombre se ve del mismo tamaño que antes', ({ clases, seVe }) => {
    for (const clase of seVe) expect(clases).toContain(clase);
  });
});
