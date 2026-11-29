import { leerPoliticasDeLaSala } from '@morphiqpos/app/restaurante';

import { manejadorDeComando } from '~/servidor/ruta';

/**
 * PO-25 y PO-01 · Las dos políticas de la sala tal como valen en ESTE negocio (la plantilla si el
 * dueño no las escribió). Sólo lectura y sólo para el dueño y el administrador: la pantalla de
 * Configuración lo pregunta para pintar sus interruptores.
 */
export const POST = manejadorDeComando(leerPoliticasDeLaSala);

export const runtime = 'nodejs';
