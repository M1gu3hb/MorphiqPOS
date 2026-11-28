import { fijarDescuentoSiemprePidePin } from '@morphiqpos/app/venta';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * H-006 · «Todo descuento pide el PIN de un supervisor» (Configuración → Ventas y cobro). Sólo el
 * dueño o el administrador, como «Permitir descuentos», con su entrada en la auditoría (antes y
 * después). Apagado, cada puesto descuenta hasta su tope y sólo por encima pide el PIN.
 */
export const POST = manejadorDeComando(fijarDescuentoSiemprePidePin);

export const runtime = 'nodejs';
