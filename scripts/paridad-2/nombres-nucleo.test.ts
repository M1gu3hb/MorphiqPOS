import { describe, expect, it } from 'vitest';

import {
  buscarNombres,
  construirReglas,
  reemplazarSeguros,
  type TablaDeNombres,
} from './nombres-nucleo.mjs';

/**
 * PAR-2 · LOTE 1 · EL CODEMOD DE NOMBRES, en lo que decide: qué se reemplaza y qué NO.
 *
 * Lo peligroso de un reemplazo masivo no es lo que cambia sino lo que cambia de más: «prueba» es
 * también una palabra normal, `NEGOCIOS_REALES` conserva el nombre con otro contenido y el guion
 * de un identificador largo no debe quedar partido por uno corto que lo contiene.
 */
const TABLA: TablaDeNombres = {
  seguros: [
    { de: 'negocio-de-prueba', a: 'demostracion' },
    { de: 'resetearNegocioDePrueba', a: 'resetearDemo' },
    { de: 'entradaResetearNegocioDePrueba', a: 'entradaResetearDemo' },
    { de: 'prueba-restaurante', a: 'demo-acople-restaurante' },
    { de: '/api/pruebas/resetear', a: '/api/catalogo/demostracion/resetear' },
  ],
  contexto: [
    { de: 'NegocioDePrueba', a: 'NegocioConocido' },
    { de: 'prueba-restaurante-dos', a: null },
  ],
  sinPar: [{ de: 'GrupoDePrueba', donde: 'qa/simulador/' }],
  excepciones: [{ archivo: 'docs/historia.md', porque: 'cita los nombres de DP' }],
};

describe('reemplazarSeguros', () => {
  const reglas = construirReglas(TABLA);

  it('cambia el nombre completo en un import relativo', () => {
    const { texto, cambios } = reemplazarSeguros(
      "import { x } from '../negocio-de-prueba/resetear.ts';",
      reglas,
    );
    expect(texto).toBe("import { x } from '../demostracion/resetear.ts';");
    expect(cambios).toBe(1);
  });

  it('el identificador largo gana al corto que lo contiene', () => {
    const { texto } = reemplazarSeguros(
      'export const entradaResetearNegocioDePrueba = z.object({}); resetearNegocioDePrueba();',
      reglas,
    );
    expect(texto).toBe('export const entradaResetearDemo = z.object({}); resetearDemo();');
  });

  it('no parte un nombre que sólo lo contiene con guion (prueba-restaurante-dos)', () => {
    const { texto, cambios } = reemplazarSeguros("slug = 'prueba-restaurante-dos'", reglas);
    expect(texto).toBe("slug = 'prueba-restaurante-dos'");
    expect(cambios).toBe(0);
  });

  it('no toca un nombre pegado a otro por la izquierda con guion (mi-prueba-restaurante)', () => {
    expect(reemplazarSeguros('mi-prueba-restaurante', reglas).cambios).toBe(0);
  });

  it('no toca la palabra «prueba» cuando es la palabra', () => {
    const entrada = "it('prueba que el restaurante de prueba se resetea', () => {}); // x.test.ts";
    expect(reemplazarSeguros(entrada, reglas)).toEqual({ texto: entrada, cambios: 0 });
  });

  it('no toca un identificador que lo contiene por dentro', () => {
    const entrada = 'const miresetearNegocioDePruebaX = 1;';
    expect(reemplazarSeguros(entrada, reglas).cambios).toBe(0);
  });

  it('cambia la ruta de la API aunque lleve barras', () => {
    const { texto } = reemplazarSeguros("await request.post('/api/pruebas/resetear', {});", reglas);
    expect(texto).toBe("await request.post('/api/catalogo/demostracion/resetear', {});");
  });

  it('es idempotente: correrlo dos veces no cambia más', () => {
    const una = reemplazarSeguros("SLUG = 'prueba-restaurante'", reglas).texto;
    expect(reemplazarSeguros(una, reglas)).toEqual({ texto: una, cambios: 0 });
  });
});

describe('buscarNombres', () => {
  const reglas = construirReglas(TABLA);

  it('encuentra seguros y de contexto, con su línea', () => {
    const hallazgos = buscarNombres(
      'ok\nconst a: NegocioDePrueba = 1;\nimport "../negocio-de-prueba/x.ts";\n',
      'packages/app/src/a.ts',
      reglas,
    );
    expect(hallazgos.map((h) => [h.linea, h.nombre])).toEqual([
      [2, 'NegocioDePrueba'],
      [3, 'negocio-de-prueba'],
    ]);
  });

  it('encuentra el nombre sin par aunque no tenga reemplazo', () => {
    const hallazgos = buscarNombres("slug: 'prueba-restaurante-dos'", 'pruebas/e2e/x.ts', reglas);
    expect(hallazgos.map((h) => h.nombre)).toEqual(['prueba-restaurante-dos']);
  });

  it('un archivo de la lista de excepciones no se reporta', () => {
    expect(buscarNombres('negocio-de-prueba', 'docs/historia.md', reglas)).toEqual([]);
  });

  it('un nombre «sin par» permitido en su carpeta no se reporta; fuera de ella, sí', () => {
    const dentro = buscarNombres(
      'interface GrupoDePrueba {}',
      'qa/simulador/dia0/datos.ts',
      reglas,
    );
    const fuera = buscarNombres('interface GrupoDePrueba {}', 'packages/app/src/x.ts', reglas);
    expect(dentro).toEqual([]);
    expect(fuera.map((h) => h.nombre)).toEqual(['GrupoDePrueba']);
  });

  it('una ruta larga y el nombre corto que contiene cuentan una sola vez', () => {
    const reglasConRuta = construirReglas({
      ...TABLA,
      seguros: [
        ...TABLA.seguros,
        { de: 'packages/app/src/negocio-de-prueba', a: 'packages/app/src/demostracion' },
      ],
    });
    const h = buscarNombres('x = packages/app/src/negocio-de-prueba/a.ts', 'a.ts', reglasConRuta);
    expect(h.map((x) => x.nombre)).toEqual(['packages/app/src/negocio-de-prueba']);
  });

  it('no reporta lo que ya es del maestro', () => {
    expect(
      buscarNombres(
        "import { demoPorId } from '@morphiqpos/contracts/negocios'; // demostracion",
        'a.ts',
        reglas,
      ),
    ).toEqual([]);
  });
});
