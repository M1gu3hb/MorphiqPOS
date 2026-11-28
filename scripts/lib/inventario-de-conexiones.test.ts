import { describe, expect, it } from 'vitest';

import { analizarConexiones } from './inventario-de-conexiones.mjs';

/**
 * PAR-2.L8C · L8C-10 · El analizador del inventario, con guiones de juguete: ve lo que debe aprobar
 * y, sobre todo, lo que debe negar (una guarda tardía, con otra cadena, sólo comentada, o una
 * herramienta de base de datos lanzada sin guarda).
 */
const veredicto = (fuente: string) => analizarConexiones(fuente);

describe('analizarConexiones', () => {
  it('aprueba la guarda ANTES de conectar con la misma cadena', () => {
    const r = veredicto(`
      const destino = exigirBaseQueSePuedeTocar(cadena);
      const cliente = new Client({ connectionString: cadena });
    `);
    expect(r).toMatchObject({ abre: true, ok: true });
  });

  it('niega la guarda llamada DESPUÉS de conectar', () => {
    const r = veredicto(`
      const cliente = new Client({ connectionString: cadena });
      exigirBaseQueSePuedeTocar(cadena);
    `);
    expect(r.ok).toBe(false);
    expect(r.razon).toMatch(/DESPUÉS/);
  });

  it('niega la guarda con OTRA cadena', () => {
    const r = veredicto(`
      exigirBaseQueSePuedeTocar('postgres://127.0.0.1/x');
      const cliente = new Client({ connectionString: process.env.DATABASE_URL });
    `);
    expect(r.ok).toBe(false);
    expect(r.razon).toMatch(/distinta/);
  });

  it('niega la guarda que sólo está en un comentario', () => {
    const r = veredicto(`
      // exigirBaseQueSePuedeTocar(cadena);
      /* exigirBaseQueSePuedeTocar(cadena); */
      const cliente = new Client({ connectionString: cadena });
    `);
    expect(r.ok).toBe(false);
    expect(r.razon).toMatch(/ninguna guarda/);
  });

  it('con el cliente de la aplicación (que lee DATABASE_URL) basta la guarda con esa variable', () => {
    expect(
      veredicto(`
        exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']);
        await conTransaccion(async () => {});
      `),
    ).toMatchObject({ abre: true, ok: true });
    expect(
      veredicto(`
        exigirBaseQueSePuedeTocar(process.env.DATABASE_URL);
        await conTransaccion(async () => {});
      `),
    ).toMatchObject({ ok: true });
    expect(
      veredicto(`
        exigirBaseQueSePuedeTocar('postgres://127.0.0.1/x');
        await conTransaccion(async () => {});
      `).ok,
    ).toBe(false);
  });

  it('ve las herramientas lanzadas con spawn o execFile: psql, pg_dump y supabase', () => {
    for (const herramienta of ['psql', 'pg_dump', 'supabase']) {
      const sinGuarda = veredicto(`spawnSync('${herramienta}', [url, '-c', 'select 1']);`);
      expect(sinGuarda, herramienta).toMatchObject({ abre: true, ok: false });
      const conGuarda = veredicto(`
        exigirBaseQueSePuedeTocar(url);
        execFileSync('${herramienta}', [url, '-c', 'select 1']);
      `);
      expect(conGuarda, herramienta).toMatchObject({ abre: true, ok: true });
    }
  });

  it('cada tipo de conexión necesita SU guarda antes: una previa de otro tipo no basta', () => {
    const r = veredicto(`
      exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']);
      await conTransaccion(async () => {});
      const cliente = new Client({ connectionString: otra });
      exigirBaseQueSePuedeTocar(otra);
      await cliente.connect(otra);
    `);
    expect(r.ok).toBe(false);
  });

  it('una herramienta lanzada con una cadena distinta de la guardada se niega', () => {
    const r = veredicto(`
      exigirBaseQueSePuedeTocar(cadenaA);
      spawnSync('psql', [cadenaB, '-c', 'select 1']);
    `);
    expect(r.ok).toBe(false);
    expect(r.razon).toMatch(/distinta/);
  });

  it('una herramienta lanzada con la cadena guardada se aprueba', () => {
    expect(
      veredicto(`
        exigirBaseQueSePuedeTocar(cadenaA);
        spawnSync('psql', [cadenaA, '-c', 'select 1']);
      `).ok,
    ).toBe(true);
  });

  it('un guion que no abre nada no se inventaría', () => {
    expect(veredicto(`console.log('hola');`)).toMatchObject({ abre: false, ok: true });
  });

  it('un guion que ya conecta por consultarEn (la guarda va dentro) se aprueba', () => {
    expect(veredicto(`await consultarEn(cadena, 'select 1');`)).toMatchObject({
      abre: true,
      ok: true,
    });
  });

  it('el proyecto vinculado del CLI se guarda con exigirProyectoVinculadoDelMaestro', () => {
    expect(
      veredicto(`
        exigirProyectoVinculadoDelMaestro(proyecto);
        spawnSync('supabase', ['db', 'query', '--project-ref', proyecto]);
      `),
    ).toMatchObject({ ok: true });
  });
});

describe('analizarConexiones: las llamadas del ejecutor y comprobarConexion abren conexión (L8D-10)', () => {
  it.each([
    'await ejecutor.migrar({ ensayo });',
    'await ejecutor.migrarVinculado({ projectRef });',
    'await ejecutor.emitirTanda({ archivo });',
    'const conexion = await cliente.comprobarConexion();',
  ])('%s sin guarda se niega', (llamada) => {
    expect(veredicto(llamada)).toMatchObject({ abre: true, ok: false });
  });

  it('la misma llamada con la guarda antes se aprueba', () => {
    expect(
      veredicto(`
        exigirBaseQueSePuedeTocar(process.env['DATABASE_URL']);
        await cliente.comprobarConexion();
      `),
    ).toMatchObject({ abre: true, ok: true });
  });
});
