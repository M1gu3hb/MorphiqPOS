import { fijarAlmacenPagaDelCajon } from '@morphiqpos/app/compras';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * A-64 · «El almacén paga las compras del cajón» (Configuración → Compras). Sólo el dueño o el
 * administrador, con su entrada en la auditoría (antes y después). Sin escribirla vale la de la
 * plantilla del negocio.
 */
export const POST = manejadorDeComando(fijarAlmacenPagaDelCajon);

export const runtime = 'nodejs';
