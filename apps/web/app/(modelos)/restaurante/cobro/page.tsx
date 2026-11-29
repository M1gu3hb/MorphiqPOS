'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { TicketDeLaVenta } from '~/impresion/TicketDeLaVenta';
import { Cobro } from '~/restaurante/Cobro';

/**
 * El cobro de una cuenta cerrada, para el cajero.
 *
 * ── DOS CABOS SUELTOS QUE ESTA PÁGINA ATA ──────────────────────────────────
 * 1 · LA CUENTA. Montaba `<Cobro />` a secas, y el componente tomaba «la primera
 *     cuenta solicitada». Con la lista de Caja delante eso es una lotería: el
 *     cajero toca Mesa 7 y cobra la que estuviera primero. Ahora el
 *     identificador viaja en `?cuenta=` y la pantalla cobra ESA.
 * 2 · «IMPRIMIR TICKET». El botón que sale al terminar llamaba `onImprimir?.()` y
 *     nadie pasaba el callback: cobrabas y el ticket no se imprimía. Después
 *     abrió el diálogo del navegador con `window.print()` sobre TODA la página;
 *     ahora abre el ticket de ESA cuenta y lo imprime por el camino único
 *     (`imprimirElTicket`): con la app, directo y con las copias del negocio;
 *     sin ella, el diálogo del navegador.
 */
export const dynamic = 'force-dynamic';

export default function Pagina() {
  const parametros = useSearchParams();
  const cuenta = parametros.get('cuenta');
  const [ticketDe, setTicketDe] = useState<string | null>(null);

  const imprimir = (ordenId: string) => {
    setTicketDe(ordenId);
  };
  return (
    <>
      {cuenta === null || cuenta === '' ? (
        <Cobro onImprimir={imprimir} />
      ) : (
        <Cobro cuentaId={cuenta} onImprimir={imprimir} />
      )}
      <TicketDeLaVenta
        ordenId={ticketDe}
        alCerrar={() => {
          setTicketDe(null);
        }}
      />
    </>
  );
}
