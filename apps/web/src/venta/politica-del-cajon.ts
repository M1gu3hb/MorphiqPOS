'use client';

import { useQuery } from '@tanstack/react-query';

import { invocarComando } from '~/cliente/api';

/**
 * A-64 · QUÉ PUESTOS (ALMACÉN, CAJERO) PAGAN LAS COMPRAS CON EL EFECTIVO DEL CAJÓN EN ESTE NEGOCIO.
 *
 * Lo dice el servidor (`compras.politica_del_cajon`), que la lee del documento de configuración y, si
 * no está escrita, de la plantilla del negocio. La pantalla sólo la refleja para ofrecer «Efectivo»; lo
 * que de verdad decide es el servidor al guardar (R11). Mientras no llega, nadie más que la gerencia paga: lo estricto.
 */
export const CLAVE_DE_LA_POLITICA_DEL_CAJON = ['compras', 'politica_del_cajon'] as const;

export interface PoliticaDelCajonDelServidor {
  readonly almacenPaga: boolean;
  readonly cajeroPaga: boolean;
}

export function leerPoliticaDelCajonDelServidor(
  senal?: AbortSignal,
): Promise<PoliticaDelCajonDelServidor> {
  return invocarComando<PoliticaDelCajonDelServidor>(
    '/api/compras/politica-del-cajon',
    {},
    senal === undefined ? {} : { signal: senal },
  );
}

export function usePoliticaDelCajon(): PoliticaDelCajonDelServidor {
  const consulta = useQuery({
    queryKey: CLAVE_DE_LA_POLITICA_DEL_CAJON,
    queryFn: ({ signal }) => leerPoliticaDelCajonDelServidor(signal),
    retry: false,
  });
  return {
    almacenPaga: consulta.data?.almacenPaga === true,
    cajeroPaga: consulta.data?.cajeroPaga === true,
  };
}
