import 'server-only';

import { PAQUETES_TODOS, plantillaDeOrganizacion, type Rol } from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { plantillaReconocida } from '../compras/politica-del-cajon.ts';
import { definirComando } from '../definicion.ts';
import { Rechazo } from '../fallos.ts';
import { guardarConfiguracionParcial } from '../puente/configuracion.ts';
import { comoDocumento, leerDocumentoDelNegocio } from './politica-del-negocio.ts';

/**
 * PO-25 · EL MESERO MUEVE SÓLO SUS CUENTAS, y lo decide el servidor (R11).
 *
 * Cambiar de mesa, unir y agregar a la unión exigen que el mesero sea quien atiende la cuenta: la
 * persona asignada a la mesa si el negocio asigna mesas, o la que la atiende (la que la abrió si
 * nadie estaba asignada). La gerencia y la caja mueven cualquiera. Antes sólo lo cuidaba la
 * pantalla (`puede-mover-la-cuenta.ts`), y el servidor dejaba mover la cuenta de un compañero.
 *
 * Es política del negocio (A-62), escrita en `configuracion.valores` (sin columna ni migración) y
 * cambiada sólo por el dueño o el administrador, con su comando y su auditoría. Valor por omisión
 * según la plantilla: restaurante, sí (como llegó); los demás giros, no. Un giro o paquete que no se
 * reconoce cae en lo estricto (sí). Dividir ya es de caja y dirección, sin mesero.
 */

export const CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS = 'mesero_mueve_solo_sus_cuentas';
const CLAVE_ASIGNACION_DE_MESAS = 'asignacion_mesas_activa';

export const MENSAJE_CUENTA_AJENA = 'Esa cuenta la atiende otra persona: no puedes moverla.';

/** ¿Está en vigor la regla en ESTE negocio? Lo escrito (un sí/no) manda; si no, la plantilla. */
export function meseroMueveSoloSusCuentasEn(
  valores: unknown,
  giro: unknown,
  paquete: unknown,
): boolean {
  const escrito = comoDocumento(valores)[CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS];
  if (typeof escrito === 'boolean') return escrito;
  if (!plantillaReconocida(giro, paquete)) return true;
  return plantillaDeOrganizacion(giro, paquete) === 'restaurante';
}

interface Negocio {
  readonly solo: boolean;
  readonly asignaMesas: boolean;
}

async function leerNegocio(tx: Transaccion, organizacionId: string): Promise<Negocio> {
  const negocio = await leerDocumentoDelNegocio(tx, organizacionId);
  if (negocio === null) return { solo: true, asignaMesas: false };
  return {
    solo: meseroMueveSoloSusCuentasEn(negocio.valores, negocio.giro, negocio.paquete),
    asignaMesas: negocio.valores[CLAVE_ASIGNACION_DE_MESAS] === true,
  };
}

/** La política vigente, leída en la transacción del comando. Negocio que no se encuentra: lo estricto. */
export async function leerMeseroMueveSoloSusCuentas(
  tx: Transaccion,
  organizacionId: string,
): Promise<boolean> {
  return (await leerNegocio(tx, organizacionId)).solo;
}

export interface PeticionDeMover {
  readonly organizacionId: string;
  readonly rol: Rol;
  readonly empleoId: string;
  /** Las mesas que se mueven; si es de un grupo unido, se pasa también su principal. */
  readonly mesaIds: readonly string[];
  /**
   * Cambiar de mesa mueve LA cuenta: su mesa tiene que ser de quien la mueve. Unir y agregar también
   * juntan mesas libres, sin nadie que las atienda: esas no son de otro y se dejan pasar.
   */
  readonly mesasLibresSePermiten?: boolean;
}

/**
 * Si quien mueve es un mesero y la regla está en vigor, TODAS las mesas tienen que ser suyas; si no,
 * `SIN_PERMISO` (403) y no se escribe nada. Mesa sin responsable: no es suya (falla cerrado).
 */
export async function exigirQueSeaSuCuenta(
  tx: Transaccion,
  peticion: PeticionDeMover,
): Promise<void> {
  if (peticion.rol !== 'mesero') return;
  const negocio = await leerNegocio(tx, peticion.organizacionId);
  if (!negocio.solo) return;
  const mesas = await tx
    .selectFrom('mesas')
    .select(['id', 'empleado_atiende_id', 'empleado_asignado_id', 'orden_activa_id'])
    .where('organizacion_id', '=', peticion.organizacionId)
    .where('id', 'in', [...peticion.mesaIds])
    .execute();
  const todasSuyas =
    mesas.length === new Set(peticion.mesaIds).size &&
    mesas.every((mesa) => {
      // Con asignación de mesas manda quien está asignado; si nadie lo está, es de quien la atiende.
      const responsable = negocio.asignaMesas
        ? (mesa.empleado_asignado_id ?? mesa.empleado_atiende_id)
        : mesa.empleado_atiende_id;
      if (responsable === null) {
        // Libre de verdad: sin responsable Y sin cuenta viva (la del portal QR no es de nadie aún).
        return peticion.mesasLibresSePermiten === true && mesa.orden_activa_id === null;
      }
      return responsable === peticion.empleoId;
    });
  if (!todasSuyas) {
    throw new Rechazo('SIN_PERMISO', 'denegado', {
      codigo: 'SIN_PERMISO',
      mensaje: MENSAJE_CUENTA_AJENA,
    });
  }
}

export const entradaFijarMeseroMueveSoloSusCuentas = z.object({ solo: z.boolean() });

/** Sólo el dueño o el administrador, como el resto de las políticas del negocio. */
const QUIEN_DECIDE = ['dueno', 'administrador'] as const;

export const fijarMeseroMueveSoloSusCuentas = definirComando<
  Transaccion,
  typeof entradaFijarMeseroMueveSoloSusCuentas,
  { readonly solo: boolean }
>({
  nombre: 'configuracion.mesero_mueve_solo_sus_cuentas',
  entidad: 'configuracion',
  escribe: true,
  roles: [...QUIEN_DECIDE],
  paquetes: PAQUETES_TODOS,
  entrada: entradaFijarMeseroMueveSoloSusCuentas,
  async ejecutar(ctx, entrada) {
    const { organizacionId } = ctx.ambito;
    const antes = await ctx.paso(
      'leer',
      async () => (await leerNegocio(ctx.tx, organizacionId)).solo,
    );
    await ctx.paso('guardar', () =>
      guardarConfiguracionParcial(
        ctx.tx,
        organizacionId,
        { [CLAVE_MESERO_MUEVE_SOLO_SUS_CUENTAS]: entrada.solo },
        { desdeComando: true },
      ),
    );
    ctx.auditar({ entidadId: null, payload: { antes, despues: entrada.solo } });
    return { solo: entrada.solo };
  },
});
