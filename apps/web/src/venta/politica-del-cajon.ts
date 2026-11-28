'use client';

import { useQuery } from '@tanstack/react-query';

import { invocarComando } from '~/cliente/api';

/**
 * A-64 · SI EL ALMACÉN DE ESTE NEGOCIO PAGA LAS COMPRAS CON EL EFECTIVO DEL CAJÓN.
 *
 * Lo dice el servidor (`compras.politica_del_cajon`), que la lee del documento de configuración y, si
 * no está escrita, de la plantilla del negocio. La pantalla sólo la refleja para ofrecer «Efectivo»; lo
 * que de verdad decide es el servidor al guardar (R11). Mientras no llega, el almacén NO paga: lo estricto.
 */
export const CLAVE_DE_LA_POLITICA_DEL_CAJON = ['compras', 'politica_del_cajon'] as const;

export function leerPoliticaDelCajonDelServidor(
  senal?: AbortSignal,
): Promise<{ readonly almacenPaga: boolean }> {
  return invocarComando<{ readonly almacenPaga: boolean }>(
    '/api/compras/politica-del-cajon',
    {},
    senal === undefined ? {} : { signal: senal },
  );
}

export function useAlmacenPagaDelCajon(): boolean {
  const consulta = useQuery({
    queryKey: CLAVE_DE_LA_POLITICA_DEL_CAJON,
    queryFn: ({ signal }) => leerPoliticaDelCajonDelServidor(signal),
    retry: false,
  });
  return consulta.data?.almacenPaga === true;
}
