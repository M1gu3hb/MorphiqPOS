'use client';

import { Aviso } from '@morphiqpos/ui/sistema';
import { TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

import { usePOSAuth } from '@/lib/POSAuthContext';

import {
  ETIQUETA_DE_CERRAR_EL_AVISO,
  ETIQUETA_DE_LA_REGION_DE_AVISOS,
  REGION_DE_AVISOS,
  leerAviso,
  soltarAviso,
  suscribirAlAviso,
} from './aviso-de-descuento-quitado';

/**
 * PAR-2 · L6A-06..09 · EL AVISO DE «EL DESCUENTO SE QUITÓ», anunciado de verdad.
 *
 * La región es una ALERTA asertiva (`aviso-de-descuento-quitado.ts`), SIEMPRE montada y con
 * `aria-live`: Radix esconde (`aria-hidden`) todo lo que queda fuera de un diálogo modal abierto,
 * salvo las regiones con `aria-live` que ya estaban en la página. Por eso se monta una sola vez, en
 * los proveedores, y no depende de que haya un aviso: el texto entra después y se lee.
 *
 * No roba el foco (no hay `autoFocus` ni se llama a `focus()`), se queda hasta que deja de aplicar y
 * se quita solo al cambiar de usuario o cerrar sesión. Su botón de cerrar mide 24 px como mínimo
 * (WCAG 2.5.8) y 44 con el dedo. Sus colores son los tokens del sistema: nada fijo.
 */
export function AvisoDeDescuentoQuitado() {
  const aviso = useSyncExternalStore(suscribirAlAviso, leerAviso, () => null);
  const { posUser } = usePOSAuth();
  const usuario = (posUser as { readonly id?: string } | null)?.id ?? null;
  const usuarioAnterior = useRef(usuario);

  useEffect(() => {
    // Cambiar de usuario o cerrar sesión: el aviso era de otra persona y de otra cuenta.
    if (usuarioAnterior.current !== usuario) soltarAviso();
    usuarioAnterior.current = usuario;
  }, [usuario]);

  return (
    <div
      {...REGION_DE_AVISOS}
      aria-label={ETIQUETA_DE_LA_REGION_DE_AVISOS}
      data-region-de-avisos
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-end p-(--espacio-3)"
    >
      {aviso === null ? null : (
        <div data-aviso-de-descuento-quitado className="pointer-events-auto w-full max-w-sm">
          {/* La región de arriba ya es la alerta: el aviso no se anuncia dos veces. */}
          <Aviso
            tono="atencion"
            anuncio="ninguno"
            icono={<TriangleAlert />}
            titulo={aviso.texto}
            accion={
              <button
                type="button"
                aria-label={ETIQUETA_DE_CERRAR_EL_AVISO}
                onClick={soltarAviso}
                className="relative inline-flex size-[1.5rem] shrink-0 items-center justify-center rounded-xs outline-none hover:bg-acento-suave focus-visible:ring-2 focus-visible:ring-anillo any-pointer-coarse:size-(--altura-tactil)"
              >
                <X aria-hidden className="size-4" />
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
