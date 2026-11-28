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
    [
      'una codificación rota (lo ilegible cuenta como que sí)',
      'postgres://postgres.%E0%A4%A@127.0.0.1:5432/qa_x',
    ],
  ])('aborta con %s', (_que, databaseUrl) => {
    expect(() => {
      exigirCopiaLocal({ databaseUrl });
    }).toThrow(/proyecto real/);
  });
});
