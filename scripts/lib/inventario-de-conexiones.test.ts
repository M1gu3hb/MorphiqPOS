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

/**
 * PAR-2.L8C · L8E-2 · Las peticiones HTTP a la API REST o de administración de Supabase (`fetch` con la
 * URL del proyecto o la `service_role`) entran al inventario: la guarda de la URL REST se llama antes de
 * la primera petición y la URL que se usa es la que la guarda devolvió.
 */
describe('analizarConexiones · peticiones a la API de Supabase', () => {
  it('niega un fetch a la URL del proyecto sin guarda', () => {
    const r = veredicto(`
      const base = process.env['NEXT_PUBLIC_SUPABASE_URL'];
      const respuesta = await fetch(\`\${base}/rest/v1/\`, { headers: { apikey: clave } });
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/API de Supabase/);
  });

  it('niega la guarda de la URL llamada DESPUÉS del fetch', () => {
    const r = veredicto(`
      const respuesta = await fetch(\`\${base}/rest/v1/\`);
      const destino = exigirUrlRestPermitida(base);
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/DESPUÉS/);
  });

  it('niega la guarda cuyo resultado no es lo que se usa en el fetch', () => {
    const r = veredicto(`
      const destino = exigirUrlRestPermitida(base);
      const respuesta = await fetch(\`\${base}/rest/v1/\`);
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/guarda devolvió/);
  });

  it('aprueba la guarda antes y el fetch con lo que devolvió', () => {
    const r = veredicto(`
      const destino = exigirUrlRestPermitida(base);
      const respuesta = await fetch(\`\${destino.base}/rest/v1/\`);
    `);
    expect(r).toMatchObject({ abre: true, ok: true });
  });

  /** L8F-6 · TODA petición usa lo que la guarda devolvió, no sólo una. */
  it('niega una segunda petición con la URL cruda del entorno', () => {
    const r = veredicto(`
      const destino = exigirUrlRestPermitida(base);
      async function pedir(url, camino) {
        return fetch(url + '/rest/v1/' + camino);
      }
      await pedir(destino.base, 'a');
      await pedir(base, 'b');
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/guarda devolvió/);
  });

  it('aprueba una función de petición cuyas llamadas pasan todas por lo que devolvió la guarda', () => {
    const r = veredicto(`
      const destino = exigirUrlRestPermitida(base);
      async function pedir(url, camino) {
        return fetch(url + '/rest/v1/' + camino);
      }
      await pedir(destino.base, 'a');
      await pedir(destino.base, 'b');
    `);
    expect(r).toMatchObject({ abre: true, ok: true });
  });

  it('niega dos fetch sueltos si uno usa la URL cruda', () => {
    const r = veredicto(`
      const destino = exigirUrlRestPermitida(base);
      const uno = await fetch(\`\${destino.base}/rest/v1/\`);
      const dos = await fetch(\`\${base}/rest/v1/x\`);
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
  });

  it('un fetch a la web de la aplicación (sin Supabase) no entra', () => {
    expect(veredicto('const r = await fetch(`${BASE}/api/archivos/subir`);')).toMatchObject({
      abre: false,
    });
  });

  it('una guarda sólo comentada no cuenta', () => {
    const r = veredicto(`
      // const destino = exigirUrlRestPermitida(base);
      const respuesta = await fetch(\`\${base}/rest/v1/\`);
    `);
    expect(r.ok).toBe(false);
  });
});

/**
 * PAR-2.L8C · L8F-1 · El almacén de archivos entra al inventario: quien crea un cliente de
 * almacenamiento (`crearAlmacenArchivos`, `new S3Client`) llama antes a `exigirAlmacenPermitido` y crea
 * el cliente con el endpoint que la guarda devolvió, nunca con el del entorno.
 */
describe('analizarConexiones · almacén de archivos', () => {
  it.each(['crearAlmacenArchivos', 'new S3Client'])('niega %s sin guarda', (creador) => {
    const r = veredicto(`
      const almacen = ${creador}({ endpoint: process.env['STORAGE_ENDPOINT'] ?? '' });
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/almacén/);
  });

  it('niega la guarda llamada DESPUÉS de crear el almacén', () => {
    const r = veredicto(`
      const almacen = crearAlmacenArchivos({ endpoint: aprobado.endpoint });
      const aprobado = exigirAlmacenPermitido(process.env['STORAGE_ENDPOINT'], destino);
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/DESPUÉS/);
  });

  it('niega crear el almacén con el endpoint crudo del entorno aunque haya guarda', () => {
    const r = veredicto(`
      const aprobado = exigirAlmacenPermitido(process.env['STORAGE_ENDPOINT'], destino);
      const almacen = crearAlmacenArchivos({ endpoint: process.env['STORAGE_ENDPOINT'] ?? '' });
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
    expect(r.razon).toMatch(/endpoint que la guarda devolvió/);
  });

  it('niega UNA creación con el endpoint crudo aunque otra use el de la guarda', () => {
    const r = veredicto(`
      const aprobado = exigirAlmacenPermitido(process.env['STORAGE_ENDPOINT'], destino);
      const a = crearAlmacenArchivos({ endpoint: aprobado.endpoint });
      const b = crearAlmacenArchivos({ endpoint: ruta });
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
  });

  it('niega el endpoint de la guarda si el mismo cliente lee también STORAGE_ENDPOINT crudo', () => {
    const r = veredicto(`
      const aprobado = exigirAlmacenPermitido(process.env['STORAGE_ENDPOINT'], destino);
      const almacen = crearAlmacenArchivos({
        endpoint: process.env['STORAGE_ENDPOINT'] ?? aprobado.endpoint,
      });
    `);
    expect(r).toMatchObject({ abre: true, ok: false });
  });

  it('aprueba la guarda antes y el endpoint que devolvió', () => {
    const r = veredicto(`
      const aprobado = exigirAlmacenPermitido(process.env['STORAGE_ENDPOINT'], destino);
      const almacen = crearAlmacenArchivos({
        endpoint: aprobado.endpoint,
        bucket: process.env['STORAGE_BUCKET'] ?? '',
      });
    `);
    expect(r).toMatchObject({ abre: true, ok: true });
  });

  it('una guarda sólo comentada no cuenta', () => {
    const r = veredicto(`
      // const aprobado = exigirAlmacenPermitido(x, destino);
      const almacen = crearAlmacenArchivos({ endpoint: aprobado.endpoint });
    `);
    expect(r.ok).toBe(false);
  });
});
