import type { ConFolios } from '@morphiqpos/domain/venta';

import { useConfig } from '@/lib/ConfigContext';

import { foliosListos } from './folios-listos.ts';

/**
 * La configuración del negocio tal como la lee el formateador del folio (`folioVisible`): de ella
 * sale el prefijo. Sin proveedor o sin prefijo, `null`, y el folio sale idéntico al guardado.
 */
export function useFoliosDelNegocio(): ConFolios | null {
  const contexto = useConfig() as unknown as { readonly config?: ConFolios | null } | undefined;
  return contexto?.config ?? null;
}

/** `false` mientras la configuración del negocio carga: el prefijo aún no se sabe. */
export function useFoliosListos(): boolean {
  return foliosListos(useConfig() as unknown as { readonly isLoading?: boolean } | undefined);
}
