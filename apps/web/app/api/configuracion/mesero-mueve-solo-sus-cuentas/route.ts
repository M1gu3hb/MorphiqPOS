import { fijarMeseroMueveSoloSusCuentas } from '@morphiqpos/app/restaurante';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * PO-25 · «El mesero mueve sólo sus cuentas». Sólo el dueño o el administrador, con su entrada en la
 * auditoría (antes y después). Sin escribirla vale la de la plantilla del negocio.
 */
export const POST = manejadorDeComando(fijarMeseroMueveSoloSusCuentas);

export const runtime = 'nodejs';
