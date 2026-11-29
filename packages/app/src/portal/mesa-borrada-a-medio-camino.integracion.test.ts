import { ErrorDominio } from '@morphiqpos/contracts';
import { conTransaccion, obtenerDb } from '@morphiqpos/data';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';

import { exigirOk } from '../pruebas/negocio-real.ts';
import { abrirMesaDesdeQR } from './mesa.ts';
import { enviarPedidoDesdeQR } from './pedido.ts';
import { crearSolicitudQR } from './solicitudes.ts';
import { TELEFONO_A, mesaConPortal } from './pruebas/mesa-con-portal.ts';

/**
 * H-053 · EL TELÉFONO QUE LLEGA DESPUÉS DEL RESETEO DEL DEMO, contra Postgres real.
 *
 * El reseteo borra las mesas; un sondeo o un comando del teléfono que ya había resuelto la mesa
 * (la leyó viva) escribe después y choca con la llave foránea (`23503`): el comensal veía un 500 en
 * vez del aviso de «este código ya no es válido».
 *
 * Determinista y sin dormir a ciegas: la prueba borra la mesa en una transacción propia SIN
 * confirmar (el comando todavía la ve viva), lanza el comando, espera a verlo parado en el candado
 * de la fila en `pg_stat_activity` y entonces confirma el borrado.
 */

async function hayAlguienEsperandoUnCandado(): Promise<boolean> {
  const { rows } = await sql<{ n: string }>`
    select count(*)::text as n
      from pg_stat_activity
     where datname = current_database()
       and wait_event_type = 'Lock'
  `.execute(obtenerDb());
  return Number(rows[0]?.n ?? 0) > 0;
}

async function esperarA(condicion: () => Promise<boolean>, mensaje: string): Promise<void> {
  for (let intento = 0; intento < 100; intento += 1) {
    if (await condicion()) return;
    await new Promise((listo) => setTimeout(listo, 50));
  }
  throw new Error(mensaje);
}

/** Lanza `accion` con la mesa ya marcada para borrar y la borra cuando `accion` está esperando. */
async function conLaMesaBorradaAMedias<T>(mesaId: string, accion: () => Promise<T>): Promise<T> {
  let enCurso: Promise<T> | undefined;
  await conTransaccion(async (reseteo) => {
    await reseteo.deleteFrom('mesas').where('id', '=', mesaId).execute();
    enCurso = accion();
    // Si la acción termina sin esperar, no tocó la mesa: no hay carrera que probar.
    await esperarA(hayAlguienEsperandoUnCandado, 'La acción no llegó a esperar a la mesa.');
  });
  if (enCurso === undefined) throw new Error('La acción no se lanzó.');
  return enCurso;
}

function regla(resultado: { ok: boolean; error?: { datos?: unknown } }): unknown {
  return (resultado.error?.datos as { regla?: string } | undefined)?.regla;
}

describe('la mesa se borra mientras el teléfono escribe (H-053)', () => {
  it('el sondeo (latido) responde «código no válido», no un fallo de llave foránea', async () => {
    const caso = await mesaConPortal();
    const error = await conLaMesaBorradaAMedias(caso.mesaId, () =>
      caso.mirar(TELEFONO_A).then(
        () => null,
        (e: unknown) => e,
      ),
    );
    expect(error).toBeInstanceOf(ErrorDominio);
    expect((error as ErrorDominio).codigo).toBe('QR_TOKEN_INVALIDO');
  });

  it('agregar al carrito responde «código no válido»', async () => {
    const caso = await mesaConPortal();
    const resultado = await conLaMesaBorradaAMedias(caso.mesaId, () =>
      caso.agregar(TELEFONO_A, caso.taco),
    );
    expect(resultado.ok).toBe(false);
    expect(regla(resultado)).toBe('QR_TOKEN_INVALIDO');
  });

  it('enviar el carrito responde «código no válido»', async () => {
    const caso = await mesaConPortal();
    await caso.abrir(1);
    exigirOk(await caso.agregar(TELEFONO_A, caso.taco), 'agregar');
    const resultado = await conLaMesaBorradaAMedias(caso.mesaId, () =>
      caso.enviar(TELEFONO_A, true),
    );
    expect(resultado.ok).toBe(false);
    expect(regla(resultado)).toBe('QR_TOKEN_INVALIDO');
  });

  it('llamar al mesero para confirmar responde «código no válido»', async () => {
    const caso = await mesaConPortal({ envian: 'mesero' });
    exigirOk(await caso.agregar(TELEFONO_A, caso.taco), 'agregar');
    const resultado = await conLaMesaBorradaAMedias(caso.mesaId, () => caso.llamar(TELEFONO_A));
    expect(resultado.ok).toBe(false);
    expect(regla(resultado)).toBe('QR_TOKEN_INVALIDO');
  });

  it('llamar al mesero (solicitud) responde «código no válido»', async () => {
    const caso = await mesaConPortal();
    const resultado = await conLaMesaBorradaAMedias(caso.mesaId, () =>
      caso.publico(crearSolicitudQR, { tipo: 'ayuda', dispositivo: TELEFONO_A }),
    );
    expect(resultado.ok).toBe(false);
    expect(regla(resultado)).toBe('QR_TOKEN_INVALIDO');
  });

  it('abrir la mesa desde el QR responde «código no válido»', async () => {
    const caso = await mesaConPortal();
    const resultado = await conLaMesaBorradaAMedias(caso.mesaId, () =>
      caso.publico(abrirMesaDesdeQR, {
        personas: 2,
        clienteNombre: '',
        notas: '',
        notasAlergias: '',
      }),
    );
    expect(resultado.ok).toBe(false);
    expect(regla(resultado)).toBe('QR_TOKEN_INVALIDO');
  });

  it('el pedido directo, con la cuenta y la mesa borradas por el reseteo, no es un fallo del servidor', async () => {
    const caso = await mesaConPortal();
    const { ventaId } = await caso.abrir(1);
    const resultado = await (async () => {
      let enCurso: ReturnType<typeof caso.publico> | undefined;
      await conTransaccion(async (reseteo) => {
        await reseteo.deleteFrom('ordenes').where('id', '=', ventaId).execute();
        await reseteo.deleteFrom('mesas').where('id', '=', caso.mesaId).execute();
        enCurso = caso.publico(enviarPedidoDesdeQR, {
          items: [{ productoId: caso.taco, cantidad: '1', notas: '' }],
          notaGeneral: '',
        });
        await esperarA(hayAlguienEsperandoUnCandado, 'El pedido no llegó a esperar a la cuenta.');
      });
      if (enCurso === undefined) throw new Error('El pedido no se lanzó.');
      return enCurso;
    })();
    expect(resultado.ok).toBe(false);
    expect(resultado.ok ? null : resultado.error.codigo).not.toBe('ERROR_INTERNO');
  });
});
