import { leerPoliticaDelCajon } from '@morphiqpos/app/compras';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * A-64 · Si el almacén de ESTE negocio paga las compras con el efectivo del cajón. Sólo lectura: la
 * pantalla de compras lo pregunta para ofrecer o no «Efectivo»; el servidor lo decide al guardar.
 */
export const POST = manejadorDeComando(leerPoliticaDelCajon);

export const runtime = 'nodejs';
