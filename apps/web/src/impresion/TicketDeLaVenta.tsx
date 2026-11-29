'use client';

import { Button } from '@morphiqpos/ui/primitivas/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@morphiqpos/ui/primitivas/dialog';
import { Aviso, Esqueleto } from '@morphiqpos/ui/sistema';
import { folioVisible } from '@morphiqpos/domain/venta';
import { Printer } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import PreCuentaTicket from '@/components/tickets/PreCuentaTicket';
import { useConfig } from '@/lib/ConfigContext';
import { invocarComando } from '~/cliente/api';
import { sonar } from '~/sonidos/gestor';

import { imprimirElTicket } from './imprimir-el-ticket.ts';
import {
  cobroDelTicket,
  detallesDelTicket,
  ventaDelTicket,
  type TicketDelServidor,
} from './ticket-del-servidor.ts';

/** Lo que se lee del contexto heredado, que es JavaScript y el compilador no lo tipa. */
interface ConfiguracionDelNegocio {
  readonly config: Readonly<Record<string, unknown>> | null;
}

type Estado =
  | { readonly fase: 'leyendo' }
  | { readonly fase: 'fallo'; readonly mensaje: string }
  | {
      readonly fase: 'listo';
      readonly venta: Record<string, unknown>;
      readonly detalles: Record<string, unknown>[];
      readonly numero: string;
    };

export interface TicketDeLaVentaProps {
  /** La orden cobrada. `null` = cerrado. */
  readonly ordenId: string | null;
  readonly alCerrar: () => void;
}

/**
 * EL TICKET DE LA VENTA RECIÉN COBRADA, PARA CUALQUIER GIRO (PAR-2.L6C).
 *
 * Lee `venta.ticket` (los importes congelados de la orden), lo pinta con el mismo
 * `PreCuentaTicket` del restaurante y lo imprime por `imprimirElTicket`: el único camino. No
 * decide qué dice el papel —eso es del negocio y de `PreCuentaTicket`— ni cuánto cuesta algo.
 */
export function TicketDeLaVenta({ ordenId, alCerrar }: TicketDeLaVentaProps): ReactElement {
  const { config } = useConfig() as unknown as ConfiguracionDelNegocio;
  // Lo leído lleva su orden: al abrir OTRA, lo viejo no se pinta mientras llega lo nuevo.
  const [leido, setLeido] = useState<{ readonly ordenId: string; readonly estado: Estado } | null>(
    null,
  );
  const estado: Estado = leido?.ordenId === ordenId ? leido.estado : { fase: 'leyendo' };

  useEffect(() => {
    if (ordenId === null) return;
    const aviso = new AbortController();
    const setEstado = (nuevo: Estado): void => {
      setLeido({ ordenId, estado: nuevo });
    };
    invocarComando<TicketDelServidor>('/api/venta/ticket', { ordenId }, { signal: aviso.signal })
      .then((ticket) => {
        const numero = folioVisible(ticket.serie, ticket.folio, config, 'numero');
        setEstado({
          fase: 'listo',
          venta: ventaDelTicket(
            ticket,
            cobroDelTicket(ticket),
            folioVisible(ticket.serie, ticket.folio, config),
            null,
            null,
            ordenId,
          ),
          detalles: detallesDelTicket(ticket, null),
          numero,
        });
      })
      .catch((fallo: unknown) => {
        if (aviso.signal.aborted) return;
        setEstado({
          fase: 'fallo',
          mensaje: fallo instanceof Error ? fallo.message : 'No se pudo leer el ticket.',
        });
      });
    return () => {
      aviso.abort();
    };
  }, [ordenId, config]);

  return (
    <Dialog
      open={ordenId !== null}
      onOpenChange={(abierto) => {
        if (!abierto) alCerrar();
      }}
    >
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {estado.fase === 'listo' ? `Ticket ${estado.numero}` : 'Ticket'}
          </DialogTitle>
          <DialogDescription>
            Sale por la impresora de este aparato; sin ella, por el navegador.
          </DialogDescription>
        </DialogHeader>
        {estado.fase === 'leyendo' ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Leyendo el ticket"
            className="flex flex-col gap-(--espacio-2) py-(--espacio-8)"
          >
            <Esqueleto className="h-4 w-3/4" />
            <Esqueleto className="h-4 w-1/2" />
            <Esqueleto className="h-4 w-2/3" />
          </div>
        ) : null}
        {estado.fase === 'fallo' ? (
          <Aviso tono="peligro" titulo="No se pudo leer el ticket">
            {estado.mensaje}
          </Aviso>
        ) : null}
        {estado.fase === 'listo' ? (
          <div className="flex justify-center bg-fondo-sutil p-(--espacio-3)">
            <PreCuentaTicket
              venta={estado.venta}
              detalles={estado.detalles}
              mesa={undefined}
              config={config}
              codigo={undefined}
              puntos={undefined}
              pie={undefined}
              reimpresion={undefined}
              esFinal
            />
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={alCerrar}>
            Cerrar
          </Button>
          {estado.fase === 'listo' ? (
            <Button
              onClick={() => {
                sonar('ticket');
                imprimirElTicket(estado.numero);
              }}
            >
              <Printer aria-hidden="true" />
              Imprimir ticket
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * El folio de la venta para rotular el botón, vestido por el formateador. `null` mientras se lee o
 * si no se pudo (el botón dice entonces sólo «Imprimir ticket»: el diálogo lo dice completo).
 */
function useRotuloDelTicket(ordenId: string | null): string | null {
  const { config } = useConfig() as unknown as ConfiguracionDelNegocio;
  const [leido, setLeido] = useState<{ readonly ordenId: string; readonly rotulo: string } | null>(
    null,
  );
  useEffect(() => {
    if (ordenId === null) return;
    const aviso = new AbortController();
    invocarComando<TicketDelServidor>('/api/venta/ticket', { ordenId }, { signal: aviso.signal })
      .then((ticket) => {
        setLeido({ ordenId, rotulo: folioVisible(ticket.serie, ticket.folio, config) });
      })
      .catch((fallo: unknown) => {
        if (aviso.signal.aborted) return;
        console.error('[ticket] no se pudo leer el folio del ticket:', fallo);
      });
    return () => {
      aviso.abort();
    };
  }, [ordenId, config]);
  return leido?.ordenId === ordenId && leido.rotulo !== '' ? leido.rotulo : null;
}

/**
 * EL BOTÓN DEL ÚLTIMO TICKET: lo que cada pantalla de cobro monta con la orden que acaba de
 * cobrar (`null` mientras no haya cobrado nada: no pinta nada). Abre `TicketDeLaVenta`.
 *
 * Dice de qué venta es («Imprimir ticket N-12») y desaparece en cuanto empieza otra venta
 * (`ventaNueva`): no se puede reimprimir la anterior creyendo que es la actual.
 */
export function UltimoTicket({
  ordenId,
  ventaNueva = false,
}: {
  readonly ordenId: string | null;
  readonly ventaNueva?: boolean;
}): ReactElement | null {
  const [abierto, setAbierto] = useState<string | null>(null);
  const rotulo = useRotuloDelTicket(ordenId);
  if (ordenId === null || ventaNueva) return null;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setAbierto(ordenId);
        }}
      >
        <Printer aria-hidden="true" />
        Imprimir ticket{rotulo === null ? '' : ` ${rotulo}`}
      </Button>
      <TicketDeLaVenta
        ordenId={abierto}
        alCerrar={() => {
          setAbierto(null);
        }}
      />
    </>
  );
}
