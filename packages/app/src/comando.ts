import {
  esErrorDominio,
  type Ambito,
  type CodigoComando,
  type Resultado,
} from '@morphiqpos/contracts';
import type { ZodType } from 'zod';

import { auditar } from './auditoria.ts';
import { type ContextoComando, type DefinicionComando } from './definicion.ts';
import { fallo, mensajeDe, montoQueSePide, validar } from './errores.ts';
import {
  atenderReintento,
  PasoInexistente,
  Rechazo,
  Reintento,
  SinNovedad,
  SinRastro,
} from './fallos.ts';
import type { RepositorioComandos } from './repositorio.ts';
import { huella } from './saneado.ts';
import { dentroDeLaSucursal, fronteraDelAmbito } from './sucursal/frontera.ts';
import { claseDelFallo, registrar } from './observabilidad.ts';

export { definirComando } from './definicion.ts';
export type { ContextoComando, DefinicionComando } from './definicion.ts';
export type { RepositorioComandos } from './repositorio.ts';
export { mensajeDe };

/**
 * El envoltorio `comando()` — `04-ARQUITECTURA §3`.
 *
 * Resuelve, una sola vez y para todos: validación de la entrada, comprobación
 * de rol, comprobación de paquete, apertura de transacción, clave de
 * idempotencia, auditoría, correlation id y traducción de errores.
 * **Ningún comando reimplementa nada de eso.**
 *
 * ── Una sola transacción ───────────────────────────────────────────────────
 * Todo lo que toca la base ocurre dentro de la MISMA transacción: leer el
 * paquete, reclamar la clave, ejecutar el cuerpo, auditar y guardar la
 * respuesta. R10 dice «o confirma todo, o no persiste nada», y eso incluye al
 * propio envoltorio: si la auditoría fallara después de confirmar el cobro,
 * habría un cobro sin rastro.
 *
 * ── Por qué devuelve una unión y no lanza ──────────────────────────────────
 * Un `throw` obliga a cada ruta a un `try/catch`, y un `catch` es exactamente
 * donde se silencian los errores que R12 prohíbe silenciar. Con
 * `{ ok: false, error }`, ignorar el fallo es un error de tipos.
 */

export interface Dependencias<TX> {
  readonly repositorio: RepositorioComandos<TX>;
  readonly conTransaccion: <T>(fn: (tx: TX) => Promise<T>) => Promise<T>;
  readonly ahora?: () => Date;
  readonly nuevoId?: () => string;
}

export interface PeticionComando {
  readonly entrada: unknown;
  /** Del servidor, nunca del cuerpo de la petición (R16). */
  readonly ambito: Ambito;
  readonly idempotencyKey?: string;
  readonly correlationId?: string;
  /** Sólo para pruebas: interrumpe el paso con ese nombre. */
  readonly interrumpirEn?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLAVE_MINIMA = 8;

/**
 * Los SQLSTATE con que Postgres aborta UNA de dos transacciones que se cruzaron: interbloqueo
 * (40P01) y conflicto de serialización (40001). La que pierde no dejó nada —se revirtió entera, con
 * su clave de idempotencia y su auditoría—, así que repetirla es el remedio estándar, y es seguro
 * porque ningún comando hace nada fuera de su transacción.
 *
 * Antes salían como ERROR_INTERNO (500): en la jornada simulada de DP-18 (A12) la estación tocó
 * «Preparar» mientras el mesero quitaba un platillo de la misma orden y recibió un 500. Cualquier
 * otro error no se repite: no mejora repitiéndose y repetirlo sólo taparía el defecto.
 *
 * DP-25 · P4: también la espera de un candado que pasó de los 3 s (55P03). El `lock_timeout` se pone
 * al reclamar la clave y vale para TODA la transacción: con la laptop cargada, la estación que toca
 * una cuenta mientras la otra estación la tiene tomada esperaba más de 3 s, salía como 500 «Algo
 * falló» y el toque (ya pintado en pantalla) se perdía. Tampoco dejó nada; repetirla es seguro. Sólo
 * la espera de la CLAVE sigue siendo «comando en curso» (`reclamarClave` la atrapa antes).
 */
const CONFLICTOS_DE_CONCURRENCIA: ReadonlySet<string> = new Set(['40P01', '40001', '55P03']);
const INTENTOS_ANTE_CONCURRENCIA = 3;

function esConflictoDeConcurrencia(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    CONFLICTOS_DE_CONCURRENCIA.has(error.code)
  );
}

/**
 * Cuántas veces este proceso repitió un comando porque Postgres lo abortó por concurrencia. Con los
 * candados en un solo orden (`restaurante/candados-de-cocina.ts`) un cruce ya no debe ocurrir: este
 * número es la red de seguridad hecha visible, y las pruebas de H2 exigen que valga 0 con el orden
 * bueno. Sólo cuenta; no cambia lo que hace el reintento.
 */
let reintentosHechos = 0;
export function reintentosPorConcurrencia(): number {
  return reintentosHechos;
}

/** Corre `fn` y la repite (hasta 3 veces en total) si Postgres la abortó por concurrencia. */
async function conReintentoAnteConcurrencia<T>(fn: () => Promise<T>): Promise<T> {
  for (let intento = 1; ; intento += 1) {
    try {
      return await fn();
    } catch (error) {
      if (intento >= INTENTOS_ANTE_CONCURRENCIA || !esConflictoDeConcurrencia(error)) throw error;
      reintentosHechos += 1;
      // Una espera corta y desigual: si las dos se repitieran al mismo tiempo, se volverían a cruzar.
      await new Promise((listo) =>
        setTimeout(listo, 15 * intento + Math.floor(Math.random() * 25)),
      );
    }
  }
}

/** Rechazo decidido dentro de la transacción: aborta y viaja con su código. */
export function crearComando<TX>(deps: Dependencias<TX>) {
  const ahora = deps.ahora ?? (() => new Date());
  const nuevoId = deps.nuevoId ?? (() => crypto.randomUUID());
  const { repositorio, conTransaccion } = deps;

  return async function ejecutarComando<E extends ZodType, S>(
    definicion: DefinicionComando<TX, E, S>,
    peticion: PeticionComando,
  ): Promise<Resultado<S>> {
    const correlationId =
      peticion.correlationId !== undefined && UUID.test(peticion.correlationId)
        ? peticion.correlationId
        : nuevoId();

    const { ambito } = peticion;
    const instante = ahora();

    const registrarRechazo = async (
      codigo: CodigoComando,
      resultado: 'denegado' | 'conflicto' | 'error',
      entrada?: unknown,
    ): Promise<void> => {
      await auditar(repositorio, null, {
        definicion,
        ambito,
        correlationId,
        entidadId: null,
        payload: { resultado, codigo, ...(entrada === undefined ? {} : { entrada }) },
      });
    };

    // ── Rol ─────────────────────────────────────────────────────────────────
    // Antes de tocar la base y antes de mirar la entrada. Si el 400 llegara
    // primero, un rol sin permiso podría sondear el esquema de un comando
    // administrativo campo por campo, a base de entradas inválidas.
    if (!definicion.roles.includes(ambito.rol)) {
      await registrarRechazo('SIN_PERMISO', 'denegado');
      return { ok: false, error: fallo('SIN_PERMISO'), correlationId };
    }

    let entradaValidada: unknown;

    try {
      const datos = await conReintentoAnteConcurrencia(() =>
        conTransaccion(async (tx) => {
          // ── Paquete de la organización (A-42) ───────────────────────────────
          const paquete = await repositorio.leerPaquete(tx, ambito.organizacionId);
          // Fallar cerrado: si no se sabe qué contrató la organización, no se
          // ejecuta. Un paquete ilegible no es un permiso.
          if (paquete === null || !definicion.paquetes.includes(paquete)) {
            throw new Rechazo('PAQUETE_NO_INCLUYE', 'denegado');
          }

          // ── Perilla de módulo (F-016) ───────────────────────────────────────
          // Va DESPUÉS del paquete y ANTES de la entrada, por la misma razón que
          // el rol: un módulo apagado no debe poder sondear el esquema del
          // comando a base de entradas inválidas.
          //
          // Sólo se consulta si el comando declara módulo. Lo que ningún negocio
          // puede apagar —cobrar, abrir caja, entrar— no lo declara, y por tanto
          // no paga esta consulta.
          if (definicion.modulo !== undefined) {
            const activos = await repositorio.leerModulosActivos(tx, ambito.organizacionId);
            // Fallar cerrado, igual que con el paquete: una organización de la
            // que no se pudo leer el perfil no es una con todo encendido. La
            // cadena opcional dice eso mismo: si `activos` es `null`, la
            // comprobación vale `undefined` y el `!` la vuelve verdadera.
            if (!activos?.has(definicion.modulo)) {
              throw new Rechazo('PAQUETE_NO_INCLUYE', 'denegado');
            }
          }

          // ── Forma de la entrada ─────────────────────────────────────────────
          const validada = validar(definicion.entrada, peticion.entrada);
          if (!validada.ok) {
            // No se audita: es ruido de teclado y de clientes viejos.
            throw new Rechazo('ENTRADA_INVALIDA', null, validada.error);
          }
          entradaValidada = validada.datos;

          // ── Clave de idempotencia (R10) ─────────────────────────────────────
          // Sólo para lo que ESCRIBE. Una lectura no tiene nada que no repetir, y guardarle
          // la respuesta la congelaba: Cobrar abortaba su `caja.estado` al navegar, el
          // cliente conservaba la clave del intento sin respuesta y la lectura siguiente
          // —ya con la caja abierta— recibía la foto vieja, «la caja está cerrada» (bloque D
          // de la 2.4). Para una lectura, la clave que traiga se ignora.
          const clave = definicion.escribe ? peticion.idempotencyKey : undefined;
          if (definicion.escribe && (clave === undefined || clave.length < CLAVE_MINIMA)) {
            throw new Rechazo('IDEMPOTENCIA_REQUERIDA', null);
          }

          if (clave !== undefined) {
            const previa = await repositorio.leerEjecucion(
              tx,
              ambito.organizacionId,
              definicion.nombre,
              clave,
            );
            if (previa !== null) throw new Reintento(previa);

            const reclamacion = await repositorio.reclamarClave(tx, {
              organizacionId: ambito.organizacionId,
              comando: definicion.nombre,
              idempotencyKey: clave,
              huellaEntrada: huella(validada.datos),
              identidadId: ambito.identidadId,
              correlationId,
            });
            // `duplicada` aquí significa que otra ejecución confirmó mientras
            // ésta esperaba en el índice único. Se resuelve como reintento.
            if (reclamacion === 'duplicada') {
              const confirmada = await repositorio.leerEjecucion(
                tx,
                ambito.organizacionId,
                definicion.nombre,
                clave,
              );
              if (confirmada !== null) throw new Reintento(confirmada);
              throw new Rechazo('COMANDO_EN_CURSO', 'conflicto');
            }
            if (reclamacion === 'ocupada') throw new Rechazo('COMANDO_EN_CURSO', 'conflicto');
          }

          // ── Frontera por sucursal (D-36) ────────────────────────────────────
          // Después del rol, del paquete y de la forma, como todo lo que lee la base. Un id
          // de OTRA sucursal, para quien opera en ésta, no existe: llega al cuerpo cambiado
          // por uno que no existe en ninguna parte, y el comando contesta lo mismo que a un
          // id al azar. Lo que se audita sigue siendo lo que se pidió.
          const frontera =
            definicion.sucursal === undefined
              ? null
              : fronteraDelAmbito(ambito, definicion.escribe);
          const entrada =
            definicion.sucursal === undefined || frontera === null
              ? validada.datos
              : await dentroDeLaSucursal(
                  definicion.sucursal,
                  validada.datos,
                  (tabla, ids) =>
                    repositorio.fueraDeLaSucursal(
                      tx,
                      ambito.organizacionId,
                      frontera.sucursalId,
                      tabla,
                      ids,
                    ),
                  nuevoId,
                );

          // ── Cuerpo ──────────────────────────────────────────────────────────
          const rastro: { entidadId: string | null; payload: Record<string, unknown> }[] = [];
          const pasosVistos = new Set<string>();

          const ctx: ContextoComando<TX> = {
            ambito,
            correlationId,
            ahora: instante,
            tx,
            async paso(nombre, fn) {
              pasosVistos.add(nombre);
              if (peticion.interrumpirEn === nombre) {
                throw new Error(`paso interrumpido a propósito: ${nombre}`);
              }
              return fn();
            },
            auditar(entrada) {
              rastro.push(entrada);
            },
          };

          const salida = await definicion.ejecutar(ctx, entrada);

          // Si se pidió interrumpir un paso y el comando terminó sin ejecutarlo,
          // el nombre está mal escrito. Dejarlo pasar haría que la prueba de
          // inyección afirmara una atomicidad que nadie probó.
          if (peticion.interrumpirEn !== undefined && !pasosVistos.has(peticion.interrumpirEn)) {
            throw new PasoInexistente(peticion.interrumpirEn);
          }

          // ── Auditoría del éxito, DENTRO de la transacción ───────────────────
          if (definicion.escribe) {
            const primero = rastro[0];
            if (primero === undefined) throw new SinRastro(definicion.nombre);
            await auditar(repositorio, tx, {
              definicion,
              ambito,
              correlationId,
              entidadId: primero.entidadId,
              payload: { resultado: 'ok', entrada: validada.datos, ...primero.payload },
            });
          }

          if (clave !== undefined) {
            await repositorio.completarEjecucion(tx, {
              organizacionId: ambito.organizacionId,
              comando: definicion.nombre,
              idempotencyKey: clave,
              respuesta: salida,
              ahora: instante,
            });
          }

          return salida;
        }),
      );

      return { ok: true, datos, correlationId, reintento: false };
    } catch (error) {
      if (error instanceof Reintento) {
        return atenderReintento<S>(error.previa, {
          huellaEntrada: huella(entradaValidada),
          correlationId,
          contar: () =>
            repositorio.registrarReintento(
              ambito.organizacionId,
              definicion.nombre,
              peticion.idempotencyKey ?? '',
            ),
        });
      }

      // «No me tocaba» (DP-12.6): la transacción ya se revirtió —sin auditoría ni clave— y el
      // cliente recibe un éxito con lo que el comando dijo. El tipo de `datos` es el de la salida
      // del comando que lo lanzó: ningún otro lanza esta señal.
      if (error instanceof SinNovedad) {
        return { ok: true, datos: error.datos as S, correlationId, reintento: false };
      }

      if (error instanceof Rechazo) {
        if (error.auditable !== null) {
          await registrarRechazo(error.codigo, error.auditable);
        }
        return { ok: false, error: error.error ?? fallo(error.codigo), correlationId };
      }

      if (esErrorDominio(error)) {
        return {
          ok: false,
          error: {
            codigo: 'REGLA_DE_NEGOCIO',
            mensaje: error.message,
            datos: { regla: error.codigo, ...montoQueSePide(error) },
          },
          correlationId,
        };
      }

      await registrarRechazo('ERROR_INTERNO', 'error');
      // Al cliente no va el mensaje original: revela nombres de tablas e
      // índices. El correlation id es lo que une esto con la auditoría.
      //
      // ── Y al REGISTRO va la clase del fallo y su SQLSTATE ────────────────
      // Aquí no iba nada más que el nombre del comando, y eso deja un
      // ERROR_INTERNO que no se puede diagnosticar: el comentario decía «el
      // mensaje original se queda en el servidor» y el mensaje original no se
      // quedaba en ninguna parte. Se añaden las DOS cosas que nombran el fallo
      // sin llevarse nada de dentro: el nombre de la clase del error y, si es
      // de Postgres, su código SQLSTATE —cinco caracteres del estándar, como
      // `23503` (clave foránea) o `23514` (check)—. Ni el mensaje, ni la
      // restricción, ni un solo valor de la entrada.
      registrar({
        nivel: 'error',
        modulo: 'comando',
        correlationId,
        organizacionId: ambito.organizacionId,
        mensaje: `${definicion.nombre} fallo. ${claseDelFallo(error)}`,
      });
      return { ok: false, error: fallo('ERROR_INTERNO'), correlationId };
    }
  };
}
