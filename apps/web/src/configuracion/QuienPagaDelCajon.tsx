'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { Button } from '@morphiqpos/ui/primitivas/button';
import { Switch } from '@morphiqpos/ui/primitivas/switch';
import { Aviso, Esqueleto, Superficie } from '@morphiqpos/ui/sistema';
import { Wallet } from 'lucide-react';

import { invocarComando } from '~/cliente/api';
import {
  CLAVE_DE_LA_POLITICA_DEL_CAJON,
  leerPoliticaDelCajonDelServidor,
} from '~/venta/politica-del-cajon';

/**
 * A-64 y su enmienda · «Quién paga las compras con el efectivo del cajón» (Configuración → Caja).
 *
 * Los dos interruptores juntos: el del ALMACÉN y el del CAJERO. La gerencia paga siempre; mesero y cocina,
 * nunca. Sólo el dueño o el administrador (la tarjeta ni aparece para los demás; el servidor lo exige igual).
 * Sin escribirlos vale lo de la plantilla: en el restaurante, no; en los demás giros, sí. Lo que vale lo
 * dice el servidor (`/api/compras/politica-del-cajon`), no lo adivina la pantalla.
 */

interface Fila {
  readonly campo: 'almacenPaga' | 'cajeroPaga';
  readonly ruta: string;
  readonly titulo: string;
  readonly detalle: string;
}

const FILAS: readonly Fila[] = [
  {
    campo: 'almacenPaga',
    ruta: '/api/configuracion/almacen-paga-del-cajon',
    titulo: 'El almacén paga las compras con el efectivo del cajón',
    detalle:
      'Encendido, quien recibe la mercancía puede registrar una compra de contado y el dinero sale del cajón de la caja abierta (sin caja abierta no se registra). Apagado, el almacén la registra por transferencia o tarjeta, y en efectivo lo hace quien lleva la caja.',
  },
  {
    campo: 'cajeroPaga',
    ruta: '/api/configuracion/cajero-paga-del-cajon',
    titulo: 'El cajero paga las notas recibidas con el efectivo del cajón',
    detalle:
      'Encendido, el cajero que recibe una nota de contado la paga del cajón de la caja abierta. Apagado, la nota se recibe a crédito o la paga la gerencia. No le da al cajero ningún permiso nuevo: sólo cambia con qué dinero puede pagar lo que ya recibe.',
  },
];

function FilaDelInterruptor({
  fila,
  valor,
  fallida,
  ocupada,
  alCambiar,
}: {
  readonly fila: Fila;
  readonly valor: boolean | undefined;
  readonly fallida: boolean;
  readonly ocupada: boolean;
  readonly alCambiar: (valor: boolean) => void;
}) {
  const titulo = useId();
  return (
    <div className="flex items-start justify-between gap-(--espacio-4)">
      <div className="flex flex-col gap-(--espacio-1)">
        <span id={titulo} className="font-medium">
          {fila.titulo}
        </span>
        <p className="max-w-prose text-sm text-texto-sutil">{fila.detalle}</p>
      </div>
      {valor === undefined ? (
        fallida ? null : (
          <Esqueleto className="h-(--altura-control) w-11 rounded-full" />
        )
      ) : (
        <Switch
          checked={valor}
          disabled={ocupada}
          aria-labelledby={titulo}
          onCheckedChange={alCambiar}
        />
      )}
    </div>
  );
}

export function QuienPagaDelCajon() {
  const consultas = useQueryClient();
  const idTitulo = useId();
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const lectura = useQuery({
    queryKey: CLAVE_DE_LA_POLITICA_DEL_CAJON,
    queryFn: ({ signal }) => leerPoliticaDelCajonDelServidor(signal),
  });

  async function cambiar(ruta: string, paga: boolean): Promise<void> {
    if (guardando) return;
    setGuardando(true);
    setFallo(null);
    try {
      await invocarComando(ruta, { paga });
      await consultas.invalidateQueries({ queryKey: CLAVE_DE_LA_POLITICA_DEL_CAJON });
      await consultas.invalidateQueries({ queryKey: ['config'] });
    } catch (error: unknown) {
      setFallo(error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Superficie
      como="section"
      relleno={0}
      aria-labelledby={idTitulo}
      className="flex flex-col gap-(--espacio-4) p-(--espacio-4) sm:p-(--espacio-6)"
    >
      <h3 id={idTitulo} className="flex items-center gap-(--espacio-2) text-lg font-semibold">
        <Wallet aria-hidden className="size-5 shrink-0 text-primario" />
        Quién paga las compras con el efectivo del cajón
      </h3>
      <p className="max-w-prose text-sm text-texto-sutil">
        La gerencia siempre puede. Aquí decides si también el almacén y el cajero. Si nunca lo
        tocas, el restaurante lo trae apagado y los demás negocios, encendido.
      </p>
      {FILAS.map((fila) => (
        <FilaDelInterruptor
          key={fila.campo}
          fila={fila}
          valor={lectura.data?.[fila.campo]}
          fallida={lectura.isError}
          ocupada={guardando}
          alCambiar={(valor) => {
            void cambiar(fila.ruta, valor);
          }}
        />
      ))}
      {lectura.isError ? (
        <Aviso tono="peligro" titulo="No se pudo leer esta política del negocio.">
          <Button variant="outline" size="sm" onClick={() => void lectura.refetch()}>
            Reintentar
          </Button>
        </Aviso>
      ) : null}
      {fallo === null ? null : (
        <Aviso tono="peligro" titulo={fallo}>
          Se queda como estaba guardado para el negocio.
        </Aviso>
      )}
    </Superficie>
  );
}
