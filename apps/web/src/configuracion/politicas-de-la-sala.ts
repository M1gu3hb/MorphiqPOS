import { invocarComando } from '~/cliente/api';

/**
 * PO-25 y PO-01 · LAS DOS POLÍTICAS DE LA SALA, TAL COMO LAS DICE EL SERVIDOR.
 *
 * Las lee del documento del negocio y, si el dueño no las escribió, de la plantilla. La pantalla sólo
 * las refleja; lo que de verdad decide es el servidor al mover una cuenta o cancelar (R11).
 */
export const CLAVE_DE_LAS_POLITICAS_DE_LA_SALA = ['configuracion', 'politicas_de_la_sala'] as const;

export interface PoliticasDeLaSala {
  readonly meseroMueveSoloSusCuentas: boolean;
  readonly cajeroCancelaConPin: boolean;
}

export function leerPoliticasDeLaSalaDelServidor(senal?: AbortSignal): Promise<PoliticasDeLaSala> {
  return invocarComando<PoliticasDeLaSala>(
    '/api/configuracion/politicas-de-la-sala',
    {},
    senal === undefined ? {} : { signal: senal },
  );
}
