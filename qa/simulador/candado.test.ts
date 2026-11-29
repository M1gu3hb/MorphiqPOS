import { describe, expect, it } from 'vitest';

import { PROYECTOS_AJENOS } from '../../packages/contracts/src/negocios/index.ts';
import { exigirCopiaLocal } from './candado.ts';

const COPIA = 'postgres://morphiqpos@localhost:5460/qa_dp18_sim';

describe('el candado del simulador', () => {
  it('deja pasar la app local contra una copia local qa_…', () => {
    expect(() => {
      exigirCopiaLocal({ appUrl: 'http://localhost:32800', databaseUrl: COPIA, entorno: {} });
    }).not.toThrow();
    expect(() => {
      exigirCopiaLocal({ appUrl: 'http://127.0.0.1:32800/qr/x' });
    }).not.toThrow();
  });

  it('aborta con la URL de producción y con cualquier dominio que no sea esta máquina', () => {
    expect(() => {
      exigirCopiaLocal({ appUrl: 'https://morphiqpos.vercel.app/login-pos' });
    }).toThrow(/PRODUCCIÓN/);
    expect(() => {
      exigirCopiaLocal({ appUrl: 'https://MORPHIQPOS.vercel.app' });
    }).toThrow(/PRODUCCIÓN/);
    expect(() => {
      exigirCopiaLocal({ appUrl: 'https://morphiqpos-git-x.vercel.app' });
    }).toThrow(/no es esta máquina/);
    expect(() => {
      exigirCopiaLocal({ appUrl: 'https://cliente.example' });
    }).toThrow(/no es esta máquina/);
  });

  it('aborta si la base es la de producción, aunque venga por un túnel local', () => {
    expect(() => {
      exigirCopiaLocal({
        databaseUrl:
          'postgres://postgres.ivqcxdpqxwjxfohiswqb:x@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
      });
    }).toThrow(/ivqcxdpqxwjxfohiswqb/);
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres://u@localhost:5432/qa_ivqcxdpqxwjxfohiswqb' });
    }).toThrow(/proyecto real/);
    expect(() => {
      exigirCopiaLocal({
        databaseUrl: 'postgres://u@db.wyqmzhliurwyxuyxznpb.supabase.co:5432/postgres',
      });
    }).toThrow(/proyecto real/);
  });

  it('aborta con una base remota o que no es una copia de QA', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres://u@10.0.0.5:5432/qa_x' });
    }).toThrow(/no en esta máquina/);
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres://u@localhost:55433/dp_verify' });
    }).toThrow(/no es una copia de QA/);
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'no es url' });
    }).toThrow(/no es una URL/);
  });

  it('aborta dentro de Vercel', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: COPIA, entorno: { VERCEL: '1' } });
    }).toThrow(/Vercel/);
    expect(() => {
      exigirCopiaLocal({ databaseUrl: COPIA, entorno: { VERCEL_ENV: 'production' } });
    }).toThrow(/Vercel/);
  });
});

describe('E-6 · el candado nombra a los proyectos ajenos, escritos como se escriban', () => {
  const [CONFETTI = '', OTRO_CLIENTE = ''] = PROYECTOS_AJENOS;
  const conPorCiento = (ref: string): string =>
    ref.replace(/^./, (c) => `%${c.charCodeAt(0).toString(16)}`);

  it.each([
    ['el proyecto del otro cliente, de frente', `postgres://u@127.0.0.1:5432/qa_${OTRO_CLIENTE}`],
    [
      'el proyecto del otro cliente, en el usuario',
      `postgres://postgres.${OTRO_CLIENTE}@127.0.0.1:5432/qa_x`,
    ],
    [
      'el proyecto del otro cliente, en mayúsculas',
      `postgres://postgres.${OTRO_CLIENTE.toUpperCase()}@127.0.0.1:5432/qa_x`,
    ],
    [
      'el proyecto del otro cliente, con %xx',
      `postgres://postgres.${conPorCiento(OTRO_CLIENTE)}@127.0.0.1:5432/qa_x`,
    ],
    ['Confetti, con %xx', `postgres://postgres.${conPorCiento(CONFETTI)}@127.0.0.1:5432/qa_x`],
  ])('aborta con %s', (_que, databaseUrl) => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl });
    }).toThrow(/proyecto real/);
  });

  it('una codificación rota aborta, y dice que no se pudo leer (no «nombra el proyecto real»)', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres://postgres.%E0%A4%A@127.0.0.1:5432/qa_x' });
    }).toThrow(/no se pudo leer: codifica la contraseña/);
  });
});

describe('PAR-2.L8 · B-1 · el candado lee la cadena como el driver y exige base LOCAL', () => {
  it.each([
    [
      '?host= que manda sobre el host de la URL',
      'postgres://u:p@127.0.0.1:55433/qa_x?host=evil.invalid',
    ],
    [
      '?host= hacia un proyecto real',
      'postgres://u:p@localhost/qa_x?host=db.abcdefghijklmnopqrst.supabase.co',
    ],
    ['?hostaddr=', 'postgres://u:p@127.0.0.1:55433/qa_x?hostaddr=10.0.0.1'],
    ['?port=6543 (el pooler de la app)', 'postgres://u:p@127.0.0.1:55433/qa_x?port=6543'],
    ['?options=', 'postgres://u:p@127.0.0.1:55433/qa_x?options=-c%20search_path%3Dx'],
    ['?service=', 'postgres://u:p@localhost/qa_x?service=otro'],
    ['varios hosts', 'postgres://u:p@127.0.0.1,evil.invalid/qa_x'],
    ['el pooler 6543 en la URL', 'postgres://u:p@127.0.0.1:6543/qa_x'],
  ])('aborta con %s', (_que, databaseUrl) => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl, entorno: {} });
    }).toThrow(/Candado del simulador/);
  });

  it('aborta si PGHOST o PGOPTIONS del entorno encaminan la conexión', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres:///qa_x', entorno: { PGHOST: 'evil.invalid' } });
    }).toThrow(/Candado del simulador/);
    expect(() => {
      exigirCopiaLocal({ databaseUrl: COPIA, entorno: { PGOPTIONS: '-c x=1' } });
    }).toThrow(/Candado del simulador/);
  });

  it('aborta con el maestro: aunque la guarda de los guiones lo admita, el simulador sólo usa una copia LOCAL', () => {
    expect(() => {
      exigirCopiaLocal({
        databaseUrl: 'postgres://postgres:p@db.wyqmzhliurwyxuyxznpb.supabase.co:5432/qa_x',
      });
    }).toThrow(/Candado del simulador/);
  });

  it('la copia local de siempre sigue pasando, con sslmode', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: `${COPIA}?sslmode=disable`, entorno: {} });
    }).not.toThrow();
  });

  it('el mensaje no repite texto de la cadena (la contraseña con ?)', () => {
    try {
      exigirCopiaLocal({ databaseUrl: 'postgres://u:CLAVE?FALSA@127.0.0.1/qa_x', entorno: {} });
    } catch (error) {
      expect(String(error)).not.toContain('FALSA');
      return;
    }
    throw new Error('debía abortar');
  });
});

describe('PAR-2.L8C · BP34 · la base que el driver usaría si la cadena no trae una', () => {
  it('una URL sin base cae al usuario, pero PGDATABASE manda sobre él: el candado ve la resultante', () => {
    // Sin la caída a PGDATABASE, la base sería `qa_x` (el usuario) y pasaría; el driver entraría a `postgres`.
    expect(() => {
      exigirCopiaLocal({
        databaseUrl: 'postgres://qa_x:p@127.0.0.1:55433',
        entorno: { PGDATABASE: 'postgres' },
      });
    }).toThrow(/no es una copia de QA/);
  });

  it('sin PGDATABASE, la URL sin base cae al usuario qa_…', () => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl: 'postgres://qa_x:p@127.0.0.1:55433', entorno: {} });
    }).not.toThrow();
  });
});

/** PAR-2.L8C · L8C-7 · El candado también dice «no se pudo leer» (no «nombra el proyecto real»). */
describe('el candado y una contraseña que no se puede leer', () => {
  it.each([
    ['un % mal codificado', 'postgres://u:CLA%zzVE@127.0.0.1:55433/qa_x'],
    ['un ? sin codificar', 'postgres://u:CLA?VE@127.0.0.1:55433/qa_x'],
    ['un # sin codificar', 'postgres://u:CLA#VE@127.0.0.1:55433/qa_x'],
    ['un / sin codificar', 'postgres://u:CLA/VE@127.0.0.1:55433/qa_x'],
  ])('con %s', (_que, databaseUrl) => {
    let mensaje = '';
    try {
      exigirCopiaLocal({ databaseUrl, entorno: {} });
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toMatch(/la cadena no se pudo leer: codifica la contraseña/i);
    expect(mensaje).not.toMatch(/proyecto real|otro cliente/i);
    expect(mensaje).not.toContain('CLA');
  });
});
