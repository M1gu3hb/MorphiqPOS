import { PROYECTO_DEL_MAESTRO, PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import {
  consultarEn,
  consultarViva,
  exigirQueNoSeaElPooler,
  leerDelEntorno,
  proyectoAlQueEntra,
} from './consulta-directa.ts';

/**
 * DP-16 (1.5) · `consultarEn` no entra por el pooler de transacción (6543), igual que
 * `exigirConexionDirecta` de `scripts/lib/lectura-segura.mjs` (DP-D92).
 */
describe('consultarEn y el pooler de transacción', () => {
  it('rechaza una cadena del puerto 6543 sin llegar a conectarse', async () => {
    await expect(
      consultarEn('postgresql://usuario:clave@aws-0.pooler.supabase.com:6543/postgres', 'select 1'),
    ).rejects.toThrow(/6543/);
  });

  it('la conexión directa o de sesión (5432) pasa la guarda', () => {
    expect(() => {
      exigirQueNoSeaElPooler('postgresql://usuario:clave@db.ejemplo.supabase.co:5432/postgres');
    }).not.toThrow();
    expect(() => {
      exigirQueNoSeaElPooler('postgresql://u:p@localhost:5438/mpos');
    }).not.toThrow();
  });

  it('sólo el puerto cuenta: un 6543 en la contraseña o en la ruta no es el pooler', () => {
    expect(() => {
      exigirQueNoSeaElPooler('postgresql://u:p6543@h:5432/db6543');
    }).not.toThrow();
  });
});

/**
 * PAR-2.L8 · B-3 · `consultarEn` entra por la MISMA lista positiva que los guiones: la cadena se lee
 * como la lee el driver (no con `new URL`) y lo que no está en la lista se niega antes de conectar.
 */
describe('consultarEn pasa por la lista positiva de las bases', () => {
  it('?port=6543 en la consulta tampoco entra por el pooler', () => {
    expect(() => {
      exigirQueNoSeaElPooler('postgres://u:p@h.invalid/db?port=6543');
    }).toThrow(/parámetro|6543/);
  });

  it('un PGPORT=6543 del entorno tampoco', () => {
    expect(() => {
      exigirQueNoSeaElPooler('postgres://u:p@h.invalid/db', { PGPORT: '6543' });
    }).toThrow(/6543/);
  });

  it.each([
    ['un host que no está en la lista', 'postgres://u:p@h.invalid:5432/x', /no está en la lista/],
    [
      '?host= que manda sobre la URL',
      'postgres://u:p@127.0.0.1:5432/x?host=h.invalid',
      /parámetro/,
    ],
    [
      'el proyecto de otro cliente',
      `postgres://postgres.${PROYECTOS_AJENOS[1] ?? ''}:p@h.invalid:5432/x`,
      /otro cliente/,
    ],
  ])('se niega antes de conectar con %s', async (_que, cadena, mensaje) => {
    await expect(consultarEn(cadena, 'select 1')).rejects.toThrow(mensaje);
  });

  it('nunca llega a abrir un socket: el error es el de la guarda, no el de la red', async () => {
    await expect(consultarEn('postgres://u:p@h.invalid:5432/x', 'select 1')).rejects.not.toThrow(
      /ENOTFOUND|ECONNREFUSED|getaddrinfo/,
    );
  });
});

/**
 * PAR-2.L8C · L8C-4 · `consultarViva` decide el proyecto por el DESTINO RESULTANTE de la guarda
 * (`origen === 'maestro'`), no por el sufijo del usuario: un usuario `x.<ref del maestro>` con host
 * LOCAL no pasa por el maestro, y la verificación «contra producción» no lee una base local.
 */
describe('consultarViva decide el proyecto por el destino resultante', () => {
  const MAESTRO = PROYECTO_DEL_MAESTRO;

  async function conCadena(cadena: string, esperado: string) {
    const antes = process.env['MORPHIQPOS_DB_VERIFICACION'];
    process.env['MORPHIQPOS_DB_VERIFICACION'] = cadena;
    try {
      return await consultarViva('select 1', { proyectoEsperado: esperado });
    } finally {
      if (antes === undefined) delete process.env['MORPHIQPOS_DB_VERIFICACION'];
      else process.env['MORPHIQPOS_DB_VERIFICACION'] = antes;
    }
  }

  it('un usuario x.<ref del maestro> con host LOCAL se cancela ANTES de conectar', async () => {
    // El puerto 1 no tiene a nadie: si la verificación siguiera, el error sería ECONNREFUSED.
    await expect(
      conCadena(`postgres://morphiqpos.${MAESTRO}:p@127.0.0.1:1/qa_x`, MAESTRO),
    ).rejects.toThrow(/Verificación cancelada/);
  });

  it('el proyecto del maestro por la conexión directa sí se reconoce como el maestro', () => {
    expect(
      proyectoAlQueEntra(`postgres://postgres:p@db.${MAESTRO}.supabase.co:5432/postgres`),
    ).toBe(MAESTRO);
  });

  it('el maestro por el pooler de sesión (usuario postgres.<ref>) también', () => {
    expect(
      proyectoAlQueEntra(
        `postgres://postgres.${MAESTRO}:p@aws-0-us-east-1.pooler.supabase.com:5432/postgres`,
      ),
    ).toBe(MAESTRO);
  });

  it.each([
    ['una base local', 'postgres://u:p@127.0.0.1:55433/x'],
    ['un usuario con el ref del maestro y host local', `postgres://x.${MAESTRO}:p@127.0.0.1:1/x`],
    ['una cadena ilegible', 'no es una cadena'],
    [
      'el pooler de transacción',
      `postgres://postgres.${MAESTRO}:p@aws-0-us-east-1.pooler.supabase.com:6543/postgres`,
    ],
  ])('%s no es el maestro', (_que, cadena) => {
    expect(proyectoAlQueEntra(cadena)).toBeUndefined();
  });
});

/**
 * PAR-2.L8C · L8F-3 · Una variable del proceso DEFINIDA pero vacía es «ausente a propósito» (la misma
 * regla que `dotenv` y que `db:migrate`): no cae al `.env`. Sin definir, sí se lee el archivo.
 */
describe('leerDelEntorno: la variable vacía no cae al .env', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'consulta-directa-env-'));
  afterAll(() => {
    rmSync(raiz, { recursive: true, force: true });
  });
  writeFileSync(join(raiz, '.env'), 'DATABASE_URL=postgres://u:p@127.0.0.1:1/db\nOTRA=valor\n');

  it('con la variable sin definir lee el archivo', () => {
    expect(leerDelEntorno('DATABASE_URL', {}, raiz)).toBe('postgres://u:p@127.0.0.1:1/db');
  });

  it('con la variable definida y vacía NO lee el archivo', () => {
    expect(leerDelEntorno('DATABASE_URL', { DATABASE_URL: '' }, raiz)).toBeUndefined();
  });

  it('con la variable definida y con valor manda la del proceso', () => {
    expect(leerDelEntorno('DATABASE_URL', { DATABASE_URL: 'x' }, raiz)).toBe('x');
  });

  it('otra variable vacía no tapa a las demás', () => {
    expect(leerDelEntorno('OTRA', { DATABASE_URL: '' }, raiz)).toBe('valor');
  });
});
