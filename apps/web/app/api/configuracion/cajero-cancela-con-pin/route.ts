import { fijarCajeroCancelaConPin } from '@morphiqpos/app/restaurante';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * PO-01 · «La caja cancela con el PIN de un gerente». Sólo el dueño o el administrador, con su
 * entrada en la auditoría (antes y después). Sin escribirla vale la de la plantilla del negocio.
 */
export const POST = manejadorDeComando(fijarCajeroCancelaConPin);

export const runtime = 'nodejs';
