import { PROYECTOS_AJENOS } from '@morphiqpos/contracts/negocios';
import { describe, expect, it } from 'vitest';

import { consultarEn, exigirQueNoSeaElPooler } from './consulta-directa.ts';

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
