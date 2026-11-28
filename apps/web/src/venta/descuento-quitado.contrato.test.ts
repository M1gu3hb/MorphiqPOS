import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * H-018 · LAS PANTALLAS DICEN QUE EL DESCUENTO SE QUITÓ, atado al uso.
 *
 * Donde ya se enseña el resultado de un comando que cambia las líneas de una cuenta (quitar un
 * platillo, unir mesas), el aviso del servidor sale como `toast.warning`. Contratos sobre el código
 * SIN comentarios y recortado a la función que importa; validados mutando el archivo real.
 */

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const leer = (...ruta: string[]) =>
  sinComentarios(readFileSync(join(__dirname, '..', ...ruta), 'utf8'));

/** `avisarSiSeQuitoElDescuento(r);` (PAR-2 · H-029: el aviso que se queda hasta cerrarse). */
const AVISA = /avisarSiSeQuitoElDescuento\((\w+)\);/;

describe('el aviso del descuento quitado llega a la pantalla', () => {
  it('quitar un platillo: se avisa con lo que contestó el comando, antes de cerrar', () => {
    const dialogo = leer('restaurante', 'AnularLineaDialog.tsx');
    const anular = dialogo.slice(
      dialogo.indexOf('async function anular()'),
      dialogo.indexOf('const estePlatillo'),
    );
    const llamada = AVISA.exec(anular);
    expect(llamada).not.toBeNull();
    expect(anular).toMatch(
      new RegExp(
        `const ${llamada?.[1] ?? 'x'} = await invocarComando\\('/api/restaurante/anular-linea'`,
      ),
    );
    expect(anular.indexOf('avisarSiSeQuitoElDescuento(')).toBeLessThan(
      anular.indexOf('onAnulada()'),
    );
  });

  it.each([
    ['agregar mesas a un grupo', 'AgregarMesasDialog.tsx'],
    ['unir mesas en el mapa', 'UnirMesasEnElMapa.tsx'],
  ])('%s: se avisa con lo que contestó el comando', (_nombre, archivo) => {
    const fuente = leer('restaurante', 'unir-mesas', archivo);
    const llamada = AVISA.exec(fuente);
    expect(llamada).not.toBeNull();
    expect(llamada?.[1]).toBe('resultado');
  });
});
