/**
 * DP-15.1 (DP-D92) y PAR-2.L8 (H-030) · A QUÉ BASE ENTRA UN GUION, Y CÓMO LEE.
 *
 * La app entra a la base por el pooler de transacción (Supavisor, puerto 6543): una conexión del
 * servidor la usan muchos clientes, uno tras otro. Lo que un guion deje pegado en ella —un `SET` de
 * sesión, una transacción que no se cerró— lo hereda la siguiente petición de la app. Así, el 08 y
 * el 09-11, unos guiones de revisión con `set default_transaction_read_only = on` dejaron al
 * limitador y al carrito del portal fallando con `25006` (DP-D91, DP-D92).
 *
 * Por eso un guion que toca una base:
 * 1. entra SÓLO a una base de la lista POSITIVA: la local (cualquier puerto menos el 6543) o el
 *    proyecto del maestro por la conexión directa o la de sesión (5432). Todo lo demás se niega
 *    ANTES de conectar, con un mensaje que dice qué se permite;
 * 2. no entra jamás a un proyecto de otro cliente, ni para leer (`PROYECTOS_AJENOS`), escrito como
 *    se escriba;
 * 3. lee la cadena como la lee el driver (`pg-connection-string`, la misma librería de `pg`), no con
 *    `URL`: en la consulta, `?port=` y `?host=` mandan sobre la URL, y la guarda tiene que ver el
 *    host y el puerto RESULTANTES. Cualquier parámetro fuera de una lista blanca corta se niega;
 * 4. lee dentro de UNA transacción `read only` y la cierra con `rollback` en un `finally`.
 *
 * La decisión vive en UN módulo (`packages/data/src/verificacion/base-permitida.ts`, H-038): éste lo
 * reexporta y le suma la lectura en sólo lectura. Todo guion que abre una conexión pasa por
 * `exigirBaseQueSePuedeTocar`.
 */
import {
  exigirAlmacenPermitido,
  exigirBaseQueSePuedeTocar,
  exigirConexionDirecta,
  exigirMismoProyectoQueLaBase,
  nombraAlProyecto,
  PUERTO_DEL_POOLER_DE_TRANSACCION,
} from '../../packages/data/src/verificacion/base-permitida.ts';

/**
 * PAR-2.L8C · L8E-3 · Lo que un guion DICE de la base antes de tocarla: `host:puerto/base`, sin
 * usuario ni contraseña (la etiqueta del destino que la guarda ya interpretó).
 *
 * @param {{ etiqueta: string }} destino
 */
export function decirLaBase(destino) {
  console.log(`Base: ${destino.etiqueta}`);
}

/**
 * Lo mismo cuando la base es el proyecto vinculado del maestro (la CLI de Supabase), no una cadena.
 *
 * @param {string} ref
 */
export function decirElProyectoVinculado(ref) {
  console.log(`Base: proyecto vinculado del maestro (${ref})`);
}

/**
 * PAR-2.L8C · L8F-1 · Lo que un guion DICE del almacén de archivos antes de leerlo o escribirlo:
 * `Archivos: <ref>.supabase.co` o `Archivos: host:puerto` (sin credenciales ni ruta).
 *
 * @param {{ etiqueta: string }} almacen
 */
export function decirElAlmacen(almacen) {
  console.log(`Archivos: ${almacen.etiqueta}`);
}

export {
  exigirAlmacenPermitido,
  exigirBaseQueSePuedeTocar,
  exigirConexionDirecta,
  exigirMismoProyectoQueLaBase,
  nombraAlProyecto,
  PUERTO_DEL_POOLER_DE_TRANSACCION,
};

/**
 * Corre `leer` dentro de una transacción de sólo lectura y la cierra con `rollback` siempre.
 *
 * @template T
 * @param {{ query: (texto: string) => Promise<unknown> }} cliente  un `pg.Client` ya conectado.
 * @param {(cliente: any) => Promise<T>} leer
 * @param {{ aislamiento?: 'read committed' | 'repeatable read' }} [opciones]
 * @returns {Promise<T>}
 */
export async function leerEnSoloLectura(cliente, leer, opciones = {}) {
  const aislamiento = opciones.aislamiento ?? 'repeatable read';
  await cliente.query(`begin transaction isolation level ${aislamiento} read only`);
  try {
    return await leer(cliente);
  } finally {
    // Sólo se leyó: `rollback` cierra igual que `commit`. Si ni él contesta, se dice y se sigue;
    // quien llama cierra la conexión, y con ella cualquier cosa que quedara abierta.
    await cliente.query('rollback').catch((error) => {
      console.error(`  (rollback: ${String(error)})`);
    });
  }
}
