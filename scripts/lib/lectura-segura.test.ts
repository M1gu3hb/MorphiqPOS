import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  exigirBaseQueSePuedeTocar,
  exigirConexionDirecta,
  leerEnSoloLectura,
} from './lectura-segura.mjs';

/** DP-15.1 (DP-D92) · Los guiones que leen una base real no tocan el pooler de la app. */

function clienteDePrueba(falla: string | null = null) {
  const enviadas: string[] = [];
  return {
    enviadas,
    query(texto: string): Promise<unknown> {
      enviadas.push(texto);
      if (falla !== null && texto.startsWith(falla)) return Promise.reject(new Error(falla));
      return Promise.resolve({ rows: [] });
    },
  };
}

describe('exigirConexionDirecta', () => {
  it('rechaza la cadena del pooler de transacción (6543)', () => {
    expect(() =>
      exigirConexionDirecta(
        'postgresql://app.ref:x@aws-0-us-east-2.pooler.supabase.com:6543/postgres',
      ),
    ).toThrow(/6543/);
  });

  it('acepta la de sesión (5432), la directa y la local', () => {
    expect(
      exigirConexionDirecta(
        'postgresql://postgres.ref:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
      ).port,
    ).toBe('5432');
    expect(
      exigirConexionDirecta('postgresql://postgres:x@db.ref.supabase.co:5432/postgres').hostname,
    ).toBe('db.ref.supabase.co');
    expect(exigirConexionDirecta('postgres://u:p@localhost:5436/pruebas').port).toBe('5436');
  });

  it('una cadena que falta o no es URL no pasa', () => {
    expect(() => exigirConexionDirecta(undefined)).toThrow(/falta/);
    expect(() => exigirConexionDirecta('no es una url')).toThrow(/falta/);
  });
});

describe('leerEnSoloLectura', () => {
  it('abre read only, lee y cierra con rollback', async () => {
    const cliente = clienteDePrueba();
    const leido = await leerEnSoloLectura(cliente, async (c) => {
      await c.query('select 1');
      return 'ok';
    });
    expect(leido).toBe('ok');
    expect(cliente.enviadas).toEqual([
      'begin transaction isolation level repeatable read read only',
      'select 1',
      'rollback',
    ]);
  });

  it('si la lectura falla, igual cierra con rollback y el error sube', async () => {
    const cliente = clienteDePrueba('select');
    await expect(
      leerEnSoloLectura(cliente, async (c) => {
        await c.query('select roto');
      }),
    ).rejects.toThrow('select');
    expect(cliente.enviadas.at(-1)).toBe('rollback');
  });
});

describe('los guiones del repo que leen una base real', () => {
  const GUIONES = ['exportar-negocio.mjs', 'huella-de-negocios.mjs', 'importar-negocio.mjs'];

  it.each(GUIONES)(
    '%s exige la base segura (directa y no Confetti) y no hace SET de sesión',
    (guion) => {
      const texto = readFileSync(new URL(`../${guion}`, import.meta.url), 'utf8');
      expect(texto).toContain('exigirBaseQueSePuedeTocar(');
      expect(texto).not.toMatch(/\bset\s+(?!local\b)(session\s+)?[a-z_]+\s*(=|to)\s/i);
    },
  );

  // La huella del maestro reparte el trabajo: el guion se conecta y `lib/huella.mjs` lee.
  it.each(['exportar-negocio.mjs', 'lib/huella.mjs'])('%s lee con leerEnSoloLectura', (guion) => {
    const texto = readFileSync(new URL(`../${guion}`, import.meta.url), 'utf8');
    expect(texto).toContain('leerEnSoloLectura(');
  });
});

/** PAR-2.L8 · H-024 · La base que un guion que escribe puede tocar: ni el pooler ni Confetti. */
describe('exigirBaseQueSePuedeTocar', () => {
  const CONFETTI = 'ivqcxdpqxwjxfohiswqb';

  it('rechaza el proyecto de Confetti, escrito de frente', () => {
    expect(() =>
      exigirBaseQueSePuedeTocar(`postgresql://postgres:x@db.${CONFETTI}.supabase.co:5432/postgres`),
    ).toThrow(/Confetti/);
  });

  it('rechaza el proyecto de Confetti escondido con %xx o en mayúsculas', () => {
    const escondido = CONFETTI.replace('ivq', '%69vq').toUpperCase();
    expect(() =>
      exigirBaseQueSePuedeTocar(
        `postgresql://postgres.${escondido}:x@aws.pooler.supabase.com:5432/postgres`,
      ),
    ).toThrow(/Confetti/);
  });

  it('rechaza una cadena con una codificación rota (lo ilegible cuenta como sí)', () => {
    expect(() => exigirBaseQueSePuedeTocar('postgresql://u:p%ZZ@localhost:5432/x')).toThrow(
      /Confetti|ilegible/,
    );
  });

  it('también rechaza el pooler de transacción', () => {
    expect(() => exigirBaseQueSePuedeTocar('postgresql://u:p@host.local:6543/x')).toThrow(/6543/);
  });

  it('acepta la base local y la de sesión de la compartida', () => {
    expect(exigirBaseQueSePuedeTocar('postgres://u:p@127.0.0.1:55433/par2_l8').port).toBe('55433');
    expect(
      exigirBaseQueSePuedeTocar(
        'postgresql://postgres.wyqmzhliurwyxuyxznpb:x@aws.pooler.supabase.com:5432/postgres',
      ).port,
    ).toBe('5432');
  });
});
