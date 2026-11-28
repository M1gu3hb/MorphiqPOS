import { fijarCajeroPagaDelCajon } from '@morphiqpos/app/compras';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * A-64 (enmienda) · «El cajero paga las compras con el efectivo del cajón» (Configuración → Caja).
 * Sólo el dueño o el administrador, con su entrada en la auditoría (antes y después). Sin escribirla
 * vale la de la plantilla del negocio.
 */
export const POST = manejadorDeComando(fijarCajeroPagaDelCajon);

export const runtime = 'nodejs';
