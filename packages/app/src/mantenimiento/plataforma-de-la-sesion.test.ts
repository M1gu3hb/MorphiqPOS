import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  contextoQueMuestraMantenimiento,
  esDePlataformaEnLaSesion,
} from './plataforma-de-la-sesion.ts';

/**
 * PAR-2 · H-009 · `es_plataforma` en la sesión: las dos rutas que lo calculan dicen lo mismo, y lo
 * seguro. En el espejo de la presentación o en una sesión delegada es `false`; y el servidor de los
 * comandos de mantenimiento no depende de ese campo (R11): lo vuelve a exigir con el ámbito.
 */

const NEGOCIO = '11111111-1111-4111-8111-111111111111';
const EMPLEO = '22222222-2222-4222-8222-222222222222';

function lector(respuesta: boolean) {
  const llamadas: string[] = [];
  return {
    llamadas,
    leer: (organizacionId: string, empleoId: string): Promise<boolean> => {
      llamadas.push(`${organizacionId}/${empleoId}`);
      return Promise.resolve(respuesta);
    },
  };
}

describe('esDePlataformaEnLaSesion', () => {
  it('en una sesión normal dice lo que dice la base', async () => {
    const si = lector(true);
    const no = lector(false);
    const contexto = { enPresentacion: false, delegada: false };
    expect(await esDePlataformaEnLaSesion(contexto, NEGOCIO, EMPLEO, si.leer)).toBe(true);
    expect(await esDePlataformaEnLaSesion(contexto, NEGOCIO, EMPLEO, no.leer)).toBe(false);
    expect(si.llamadas).toEqual([`${NEGOCIO}/${EMPLEO}`]);
  });

  it('en el espejo de la presentación es false aunque la persona sea de plataforma, sin ni preguntar', async () => {
    const si = lector(true);
    expect(
      await esDePlataformaEnLaSesion(
        { enPresentacion: true, delegada: false },
        NEGOCIO,
        EMPLEO,
        si.leer,
      ),
    ).toBe(false);
    expect(si.llamadas).toEqual([]);
  });

  it('en una sesión delegada es false aunque la persona sea de plataforma, sin ni preguntar', async () => {
    const si = lector(true);
    expect(
      await esDePlataformaEnLaSesion(
        { enPresentacion: false, delegada: true },
        NEGOCIO,
        EMPLEO,
        si.leer,
      ),
    ).toBe(false);
    expect(si.llamadas).toEqual([]);
  });

  it('cualquiera de los dos contextos basta para esconder los botones', () => {
    expect(contextoQueMuestraMantenimiento({ enPresentacion: false, delegada: false })).toBe(true);
    expect(contextoQueMuestraMantenimiento({ enPresentacion: true, delegada: true })).toBe(false);
  });
});

/** El código de un archivo sin comentarios ni espacios sobrantes. */
function codigoDe(ruta: string): string {
  return readFileSync(join(process.cwd(), ...ruta.split('/')), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s+/g, ' ');
}

describe('las dos rutas que calculan es_plataforma', () => {
  const ENTRAR = codigoDe('apps/web/app/api/auth/entrar/route.ts');
  const SESION = codigoDe('apps/web/app/api/catalogo/sesion/route.ts');

  it('las dos pasan por el mismo cálculo y ninguna lee la base por su cuenta', () => {
    for (const ruta of [ENTRAR, SESION]) {
      expect(ruta).toContain('es_plataforma: await esDePlataformaEnLaSesion(');
      expect(ruta).not.toMatch(/\bleerEsDePlataforma\b/);
    }
  });

  it('la entrada dice «en presentación» cuando la sesión nació en el espejo', () => {
    expect(ENTRAR).toMatch(
      /esDePlataformaEnLaSesion\( \{ enPresentacion: enPresentacion !== null, delegada: false \}/,
    );
  });

  it('la que describe la sesión mira el espejo y la delegación de la sesión', () => {
    expect(SESION).toMatch(
      /esDePlataformaEnLaSesion\( \{ enPresentacion: sesion\.enPresentacion, delegada: sesion\.presentador !== undefined \}/,
    );
  });
});

describe('el servidor de los comandos de mantenimiento no depende de ese rótulo (R11)', () => {
  const COMANDOS = readFileSync(join(import.meta.dirname, 'comandos.ts'), 'utf8');
  const CAMBIOS = readFileSync(join(import.meta.dirname, 'plataforma-cambios.ts'), 'utf8');

  it('ningún comando lee es_plataforma ni la lectura de la sesión', () => {
    for (const fuente of [COMANDOS, CAMBIOS]) {
      const codigo = fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(codigo).not.toMatch(/es_plataforma|esDePlataformaEnLaSesion|leerEsDePlataforma/);
    }
  });

  it('los cinco comandos que borran en masa exigen la plataforma con el ámbito de la sesión', () => {
    const exigencias = COMANDOS.match(/await exigirPlataforma\(ctx\.tx, ctx\.ambito\)/g) ?? [];
    const comandos = COMANDOS.match(/= definirComando</g) ?? [];
    expect(comandos).toHaveLength(5);
    expect(exigencias).toHaveLength(5);
  });
});
