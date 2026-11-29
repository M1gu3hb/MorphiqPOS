import { randomUUID } from 'node:crypto';

import type { Ambito } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';

import { comando } from '../produccion.ts';
import {
  ambitoDe,
  clave,
  exigirOk,
  sembrarCompanero,
  sembrarNegocio,
  sembrarSucursal,
} from '../pruebas/negocio-real.ts';
import { guardarConfiguracionParcial, leerConfiguracion } from '../puente/configuracion.ts';
import {
  purgarSeccionDelHistorico,
  purgarVentas,
  reiniciarPruebas,
  reiniciarTodo,
  vaciarMesas,
} from './comandos.ts';
import { reiniciarFolios } from './en-ceros.ts';
import { activarOperacion } from './operacion-real.ts';
import { quitarPlataforma } from './plataforma-cambios.ts';
import { leerEsDePlataforma, marcarPlataforma } from './plataforma.ts';
import { renombrarAparatos } from './renombrar-aparatos.ts';

/**
 * DP-12.1 · LOS BOTONES QUE BORRAN EN MASA, SÓLO PARA EL USUARIO DE PLATAFORMA, contra Postgres.
 *
 * «Miguel · Morphiq» y el dueño del restaurante tienen el mismo rol. Lo que los distingue es la
 * marca de `configuracion.valores.plataforma`, que el dueño no puede escribir, y el servidor la
 * exige en los cinco comandos de mantenimiento: esconder el botón no es autorización (R11).
 */

const NOMBRE = 'Barbacoa de prueba';

async function negocioConDosDuenos() {
  const negocio = await sembrarNegocio({
    nombre: NOMBRE,
    rol: 'dueno',
    giro: 'restaurante',
    paquete: 'restaurante',
  });
  const { sucursalId } = await sembrarSucursal(negocio, { terminales: [] });
  const otroEmpleo = await sembrarCompanero(negocio, { nombre: 'Dueño del local', rol: 'dueno' });
  // `sembrarCompanero` no le da identidad (no entra): ésta sí la necesita para tener ámbito.
  const { persona_id } = await obtenerDb()
    .selectFrom('empleos')
    .select('persona_id')
    .where('id', '=', otroEmpleo)
    .executeTakeFirstOrThrow();
  const { id: identidadDelOtro } = await obtenerDb()
    .insertInto('identidades')
    .values({ persona_id })
    .returning('id')
    .executeTakeFirstOrThrow();
  const plataforma = ambitoDe(negocio, sucursalId, null);
  const dueno = { ...plataforma, empleoId: otroEmpleo, identidadId: identidadDelOtro };
  return { negocio, plataforma, dueno };
}

const confirmada = { confirmacionNombreNegocio: NOMBRE };

describe('los cinco comandos de mantenimiento exigen al usuario de plataforma', () => {
  it('sin la marca, ningún dueño los ejecuta: 403 SIN_PERMISO', async () => {
    const { plataforma, dueno } = await negocioConDosDuenos();
    for (const ambito of [plataforma, dueno]) {
      const intentos = [
        await comando(vaciarMesas, { ambito, entrada: {}, idempotencyKey: clave() }),
        await comando(purgarSeccionDelHistorico, {
          ambito,
          entrada: { ...confirmada, seccion: 'ventas' },
          idempotencyKey: clave(),
        }),
        await comando(purgarVentas, { ambito, entrada: confirmada, idempotencyKey: clave() }),
        await comando(reiniciarPruebas, { ambito, entrada: confirmada, idempotencyKey: clave() }),
        await comando(reiniciarTodo, { ambito, entrada: confirmada, idempotencyKey: clave() }),
      ];
      for (const r of intentos) {
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.codigo).toBe('SIN_PERMISO');
      }
    }
  });

  it('marcado, el de plataforma sí; el otro dueño sigue sin poder', async () => {
    const { negocio, plataforma, dueno } = await negocioConDosDuenos();
    const marca = exigirOk(
      await comando(marcarPlataforma, { ambito: plataforma, entrada: {}, idempotencyKey: clave() }),
      'marcar',
    );
    expect(marca).toEqual({ empleoId: negocio.empleoId, yaLoEra: false });
    // Otra vez, con otra clave: la misma lista, sin duplicar.
    const otraVez = exigirOk(
      await comando(marcarPlataforma, { ambito: plataforma, entrada: {}, idempotencyKey: clave() }),
      'marcar otra vez',
    );
    expect(otraVez.yaLoEra).toBe(true);

    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(true);
    expect(await leerEsDePlataforma(negocio.organizacionId, dueno.empleoId)).toBe(false);

    exigirOk(
      await comando(purgarVentas, {
        ambito: plataforma,
        entrada: confirmada,
        idempotencyKey: clave(),
      }),
      'purgar como plataforma',
    );
    exigirOk(
      await comando(vaciarMesas, { ambito: plataforma, entrada: {}, idempotencyKey: clave() }),
      'vaciar mesas como plataforma',
    );
    exigirOk(
      await comando(reiniciarTodo, {
        ambito: plataforma,
        entrada: confirmada,
        idempotencyKey: clave(),
      }),
      'reiniciar todo como plataforma',
    );
    const delDueno = await comando(purgarVentas, {
      ambito: dueno,
      entrada: confirmada,
      idempotencyKey: clave(),
    });
    expect(delDueno.ok).toBe(false);
    if (!delDueno.ok) expect(delDueno.error.codigo).toBe('SIN_PERMISO');
  });

  it('el dueño no se puede poner la marca por Configuración, y la lectura no la enseña', async () => {
    const { negocio, plataforma, dueno } = await negocioConDosDuenos();
    exigirOk(
      await comando(marcarPlataforma, { ambito: plataforma, entrada: {}, idempotencyKey: clave() }),
      'marcar',
    );
    await expect(
      conTransaccion((tx) =>
        guardarConfiguracionParcial(tx, negocio.organizacionId, {
          plataforma: { empleos: [dueno.empleoId] },
        }),
      ),
    ).rejects.toMatchObject({ codigo: 'PUENTE_CAMPO_INVALIDO' });
    const leida = await leerConfiguracion(negocio.organizacionId);
    expect(leida).not.toHaveProperty('plataforma');
    // Guardar otra cosa no borra la marca (el documento se mezcla).
    await conTransaccion((tx) =>
      guardarConfiguracionParcial(tx, negocio.organizacionId, { nombre_sistema: 'POS' }),
    );
    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(true);
    expect(await leerEsDePlataforma(negocio.organizacionId, dueno.empleoId)).toBe(false);
  });
});

/**
 * PAR-2 · H-032 (R11) · LA PLATAFORMA SE NIEGA EN EL SERVIDOR DESDE UN ESPEJO O UNA SESIÓN DELEGADA.
 *
 * Con la marca puesta en el empleo, un comando de plataforma sigue negándose si la sesión es de un
 * espejo de presentación o es delegada (el dueño general actuando en un negocio). Se decide en
 * `exigirPlataforma`, con el ámbito que sale de la SESIÓN, nunca con algo que mande el cliente.
 */

/** Los nueve comandos que exigen plataforma, con una entrada válida cada uno. */
function comandosDePlataforma(ambito: Ambito, otroEmpleo: string) {
  const ejecutar = async (
    c: { readonly nombre: string },
    entrada: object,
  ): Promise<{
    readonly nombre: string;
    readonly ok: boolean;
    readonly codigo: string | null;
    readonly mensaje: string | null;
  }> => {
    const r = (await comando(c as never, { ambito, entrada, idempotencyKey: clave() })) as {
      ok: boolean;
      error?: { codigo: string; mensaje?: string };
    };
    return {
      nombre: c.nombre,
      ok: r.ok,
      codigo: r.ok ? null : (r.error?.codigo ?? null),
      mensaje: r.ok ? null : (r.error?.mensaje ?? null),
    };
  };
  return [
    () => ejecutar(vaciarMesas, {}),
    () => ejecutar(purgarSeccionDelHistorico, { ...confirmada, seccion: 'ventas' }),
    () => ejecutar(purgarVentas, confirmada),
    () => ejecutar(reiniciarPruebas, confirmada),
    () => ejecutar(reiniciarTodo, confirmada),
    () => ejecutar(reiniciarFolios, confirmada),
    () => ejecutar(activarOperacion, {}),
    () => ejecutar(renombrarAparatos, confirmada),
    () => ejecutar(quitarPlataforma, { empleado: otroEmpleo }),
  ];
}

async function documentoDe(organizacionId: string): Promise<string> {
  const fila = await obtenerDb()
    .selectFrom('configuracion')
    .select('valores')
    .where('organizacion_id', '=', organizacionId)
    .executeTakeFirstOrThrow();
  return JSON.stringify(fila.valores);
}

async function negocioMarcado() {
  const base = await negocioConDosDuenos();
  exigirOk(
    await comando(marcarPlataforma, {
      ambito: base.plataforma,
      entrada: {},
      idempotencyKey: clave(),
    }),
    'marcar',
  );
  return base;
}

const MENSAJE_DE_SESION_AJENA =
  'El mantenimiento de plataforma no se hace desde una sesión delegada ni desde el espejo de la presentación.';

/** Vuelve la configuración de un negocio la de un espejo (lo que lee la sesión). */
async function comoEspejo(organizacionId: string, deQuien: string): Promise<void> {
  await sql`update configuracion
               set valores = valores || jsonb_build_object('presentacion_espejo_de', ${deQuien}::text)
             where organizacion_id = ${organizacionId}`.execute(obtenerDb());
}

describe('H-032 · la plataforma se niega desde un espejo o una sesión delegada', () => {
  it('(a) un espejo de presentación con el empleo gemelo marcado: SIN_PERMISO en cada comando y el espejo no cambia', async () => {
    const { negocio, plataforma, dueno } = await negocioMarcado();
    // El espejo es el negocio cuya configuración dice de cuál es espejo (lo que lee la sesión).
    await comoEspejo(negocio.organizacionId, randomUUID());
    const antes = await documentoDe(negocio.organizacionId);
    for (const intento of comandosDePlataforma(plataforma, dueno.empleoId)) {
      const r = await intento();
      expect(r, r.nombre).toMatchObject({
        ok: false,
        codigo: 'SIN_PERMISO',
        mensaje: MENSAJE_DE_SESION_AJENA,
      });
    }
    expect(await documentoDe(negocio.organizacionId)).toBe(antes);
    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(false);
  });

  it('(b) una sesión delegada con el empleo marcado: SIN_PERMISO en cada comando', async () => {
    const { negocio, plataforma, dueno } = await negocioMarcado();
    const presentador = { empleoId: randomUUID(), identidadId: randomUUID() };
    const delegada: Ambito = { ...plataforma, presentador };
    const antes = await documentoDe(negocio.organizacionId);
    for (const intento of comandosDePlataforma(delegada, dueno.empleoId)) {
      const r = await intento();
      expect(r, r.nombre).toMatchObject({
        ok: false,
        codigo: 'SIN_PERMISO',
        mensaje: MENSAJE_DE_SESION_AJENA,
      });
    }
    expect(await documentoDe(negocio.organizacionId)).toBe(antes);
    // Marcarse a sí mismo tampoco es cosa de una sesión delegada.
    const marca = await comando(marcarPlataforma, {
      ambito: { ...dueno, presentador },
      entrada: {},
      idempotencyKey: clave(),
    });
    expect(marca).toMatchObject({
      ok: false,
      error: { codigo: 'SIN_PERMISO', mensaje: MENSAJE_DE_SESION_AJENA },
    });
  });

  it('(e) E9 · `marcar_plataforma` también se niega en un espejo, y no escribe la marca', async () => {
    const { negocio, dueno } = await negocioConDosDuenos();
    // Un negocio recién sembrado no tiene documento de configuración: se crea antes de volverlo espejo.
    await conTransaccion((tx) =>
      guardarConfiguracionParcial(tx, negocio.organizacionId, { nombre_sistema: 'POS' }),
    );
    await comoEspejo(negocio.organizacionId, randomUUID());
    const antes = await documentoDe(negocio.organizacionId);
    const marca = await comando(marcarPlataforma, {
      ambito: dueno,
      entrada: {},
      idempotencyKey: clave(),
    });
    expect(marca).toMatchObject({
      ok: false,
      error: { codigo: 'SIN_PERMISO', mensaje: MENSAJE_DE_SESION_AJENA },
    });
    expect(await documentoDe(negocio.organizacionId)).toBe(antes);
  });

  it('(f) E7 · un espejo con la clave VACÍA no es espejo: la plataforma sigue pudiendo', async () => {
    const { negocio, plataforma } = await negocioMarcado();
    await comoEspejo(negocio.organizacionId, '');
    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(true);
    const r = await comando(vaciarMesas, {
      ambito: plataforma,
      entrada: {},
      idempotencyKey: clave(),
    });
    expect(r).toMatchObject({ ok: true });
  });

  it('(g) E7 · el empleo se busca EN la organización que se pregunta: otra organización dice que no', async () => {
    const { negocio, plataforma } = await negocioMarcado();
    const otro = await negocioConDosDuenos();
    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(true);
    expect(await leerEsDePlataforma(otro.negocio.organizacionId, plataforma.empleoId)).toBe(false);
    // Ni con el ámbito de la otra organización y el empleo marcado de ésta.
    const mezclado: Ambito = { ...otro.plataforma, empleoId: plataforma.empleoId };
    const r = await comando(vaciarMesas, {
      ambito: mezclado,
      entrada: {},
      idempotencyKey: clave(),
    });
    expect(r).toMatchObject({ ok: false, error: { codigo: 'SIN_PERMISO' } });
  });

  it('(c) el usuario de plataforma en su sesión directa sigue pudiendo, en los nueve comandos', async () => {
    const { negocio, plataforma, dueno } = await negocioMarcado();
    for (const intento of comandosDePlataforma(plataforma, dueno.empleoId)) {
      const r = await intento();
      // `quitar_plataforma` de un empleo que no la tiene también es `ok` (idempotente).
      expect(r, r.nombre).toMatchObject({ ok: true });
    }
    // Lo hizo de verdad: el último comando quitó la marca al otro dueño y no a quien la tiene.
    expect(await leerEsDePlataforma(negocio.organizacionId, plataforma.empleoId)).toBe(true);
  });

  it('(d) un dueño de un negocio cliente sin la marca: SIN_PERMISO en los nueve comandos', async () => {
    const { dueno } = await negocioConDosDuenos();
    for (const intento of comandosDePlataforma(dueno, dueno.empleoId)) {
      const r = await intento();
      expect(r, r.nombre).toMatchObject({ ok: false, codigo: 'SIN_PERMISO' });
    }
  });
});

describe('M10 · la marca se lee de ESTE empleo, no de cualquiera del negocio', () => {
  it('un empleo marcado y desactivado (SQL suelto) no es de plataforma aunque otro dueño del negocio esté activo', async () => {
    const { negocio, dueno } = await negocioConDosDuenos();
    // Se marca al SEGUNDO dueño: el primero (el del negocio) queda activo y sin marca.
    exigirOk(
      await comando(marcarPlataforma, { ambito: dueno, entrada: {}, idempotencyKey: clave() }),
      'marcar al segundo dueño',
    );
    expect(await leerEsDePlataforma(negocio.organizacionId, dueno.empleoId)).toBe(true);
    await sql`update empleos set activo = false where id = ${dueno.empleoId}`.execute(obtenerDb());

    expect(await leerEsDePlataforma(negocio.organizacionId, dueno.empleoId)).toBe(false);
    const intento = await comando(purgarVentas, {
      ambito: dueno,
      entrada: confirmada,
      idempotencyKey: clave(),
    });
    expect(intento).toMatchObject({ ok: false, error: { codigo: 'SIN_PERMISO' } });
  });
});
