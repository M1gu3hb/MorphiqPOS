import 'server-only';

import { ErrorDominio, validarEntorno, PAQUETES_TODOS } from '@morphiqpos/contracts';
import { repoSesion, type Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { definirComando } from '../definicion.ts';
import { PUEDE_OTORGAR } from './empleados.ts';
import { FORMA_PIN, hashearPin } from './pin.ts';
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
import { protegerDuenoGeneral } from './proteger-dueno-general.ts';
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
=======
import { copiaDelPin } from './pin-cifrado.ts';
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba

/**
 * Administrar accesos desde la aplicación (F1.1-C-05 y C-06).
 *
 * `db:bootstrap` crea el primer dueño y no vuelve a usarse. A partir de ahí,
 * dar de alta a un cajero tiene que poder hacerse desde la pantalla — si no,
 * cada cambio de plantilla exige una consola.
 *
 * Todo pasa por el envoltorio: rol comprobado en el servidor, transacción,
 * idempotencia y auditoría. Ocultar el botón no es autorización.
 *
 * **Ninguna respuesta contiene el PIN.**
 *
 * Aquí vivía también `generarCodigoDeTerminal`. Se retiró en T2 del port del
 * restaurante junto con el enrolamiento por código: una caja se da de alta sola
 * la primera vez que alguien entra con su PIN desde ese dispositivo.
 */

const SOLO_MANDOS = ['dueno', 'administrador'] as const;

/**
 * La pimienta se lee por invocación, no al cargar el módulo.
 *
 * Importar este archivo durante el build no debe exigir que el secreto exista;
 * ejecutarlo, sí. Es la misma razón por la que las rutas validan el entorno
 * dentro del manejador.
 */
function pimienta(): string {
  return validarEntorno(process.env).PIN_PEPPER;
}
export const entradaEstablecerPin = z.object({
  /** A quién. `empleoId` y no `identidadId`: es lo que ve quien administra. */
  empleado: z.uuid(),
  pin: z.string().regex(FORMA_PIN, 'El PIN son de 4 a 8 dígitos.'),
});

export const establecerPin = definirComando<
  Transaccion,
  typeof entradaEstablecerPin,
  { readonly establecido: true; readonly rotado: boolean }
>({
  nombre: 'identidad.establecer_pin',
  entidad: 'credencial_pin',
  escribe: true,
  roles: [...SOLO_MANDOS],
  paquetes: PAQUETES_TODOS,
  sinFrontera: {
    empleado:
      'El equipo es del negocio: el dueño y el administrador ponen el PIN de la gente de todas las sucursales, también desde la terminal de una.',
  },
  entrada: entradaEstablecerPin,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    await protegerDuenoGeneral(ctx.tx, ctx.ambito, entrada.empleado);

    // La identidad se busca DENTRO de la organización de quien manda. Sin este
    // filtro, conocer un uuid ajeno bastaría para ponerle PIN al cajero de otro
    // negocio: es BOLA de manual (gate PRS §11).
    const objetivo = await ctx.paso('localizar_empleado', () =>
      ctx.tx
        .selectFrom('empleos')
        .innerJoin('personas', 'personas.id', 'empleos.persona_id')
        .innerJoin('identidades', 'identidades.persona_id', 'personas.id')
        .select([
          'identidades.id as identidadId',
          'personas.nombre as nombre',
          'empleos.rol as rol',
        ])
        .where('empleos.id', '=', entrada.empleado)
        .where('empleos.organizacion_id', '=', organizacionId)
        .where('empleos.activo', '=', true)
        .where('identidades.activa', '=', true)
        .executeTakeFirst(),
    );

    if (objetivo === undefined) {
      throw new ErrorDominio('ACCESO_NO_ENCONTRADO', 'Ese empleado no existe o está dado de baja.');
    }

    // Ponerle el PIN a alguien es poder entrar como él. Sin esta guarda, un administrador le
    // ponía su PIN al dueño y entraba con todo lo del dueño: la misma escalada que
    // `guardar_empleado` cierra con `PUEDE_OTORGAR`, abierta por otra puerta. El PIN propio
    // sí se cambia.
    const propio = entrada.empleado === ctx.ambito.empleoId;
    if (!propio && !(PUEDE_OTORGAR[ctx.ambito.rol] ?? []).includes(objetivo.rol)) {
      throw new ErrorDominio(
        'PUESTO_NO_OTORGABLE',
        `Tu puesto no puede poner el PIN de un ${objetivo.rol}. Pídeselo al dueño.`,
        { rolObjetivo: objetivo.rol },
      );
    }

    const hash = await hashearPin(entrada.pin, pimienta());
    // DP-25 · La copia cifrada para que el dueño pueda verlo; sin llave, nula (y borra la vieja).
    const copia = copiaDelPin(entrada.pin, objetivo.identidadId);

    const previa = await ctx.tx
      .selectFrom('credenciales_pin')
      .select('id')
      .where('identidad_id', '=', objetivo.identidadId)
      .executeTakeFirst();

    if (previa === undefined) {
      await ctx.paso('crear_credencial', () =>
        ctx.tx
          .insertInto('credenciales_pin')
          .values({
            identidad_id: objetivo.identidadId,
            pin_hash: hash,
            algoritmo: 'argon2id',
            pin_cifrado: copia,
          })
          .execute(),
      );
    } else {
      await ctx.paso('rotar_credencial', () =>
        ctx.tx
          .updateTable('credenciales_pin')
          .set({
            pin_hash: hash,
            algoritmo: 'argon2id',
            pin_cifrado: copia,
            // Poner un PIN nuevo levanta el bloqueo: si no, quien se pasó de
            // intentos seguiría fuera con la credencial recién cambiada.
            intentos_fallidos: 0,
            bloqueada_hasta: null,
            rotada_en: ctx.ahora,
          })
          .where('id', '=', previa.id)
          .execute(),
      );
    }

    // DP-22 (hallazgo 10) · Cambiarle el PIN a OTRA persona cierra las sesiones que tenga abiertas:
    // si se lo cambian porque alguien lo vio, ese alguien no se queda dentro hasta que venza. El
    // propio no: quien lo cambia lo hace desde su sesión y no se saca a sí mismo.
    if (!propio && previa !== undefined) {
      await ctx.paso('revocar_sesiones', () =>
        repoSesion.revocarSesionesDeEmpleo(ctx.tx, organizacionId, entrada.empleado, ctx.ahora),
      );
    }

    // El payload lleva a quién y cuándo. NUNCA el PIN ni su hash: la auditoría
    // se consulta desde la aplicación y sería una segunda copia de la credencial.
    ctx.auditar({
      entidadId: objetivo.identidadId,
      payload: {
        empleoId: entrada.empleado,
        nombre: objetivo.nombre,
        rotado: previa !== undefined,
      },
    });

    return { establecido: true as const, rotado: previa !== undefined };
  },
});
