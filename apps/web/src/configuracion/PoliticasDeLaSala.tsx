'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { Button } from '@morphiqpos/ui/primitivas/button';
import { Switch } from '@morphiqpos/ui/primitivas/switch';
import { Aviso, Esqueleto, Superficie } from '@morphiqpos/ui/sistema';
import { ShieldCheck, Users } from 'lucide-react';

import { invocarComando } from '~/cliente/api';
import {
  CLAVE_DE_LAS_POLITICAS_DE_LA_SALA,
  leerPoliticasDeLaSalaDelServidor,
  type PoliticasDeLaSala,
} from './politicas-de-la-sala';

/**
 * PO-25 y PO-01 · Las dos políticas de la sala, como el resto de las políticas del negocio
 * (Configuración): sólo el dueño o el administrador las ven y las cambian (el servidor lo exige
 * igual). Sin escribirlas vale lo de la plantilla; lo que vale lo dice el servidor
 * (`/api/configuracion/politicas-de-la-sala`), la pantalla no lo adivina.
 *
 *   · «El mesero mueve sólo las cuentas que atiende» (`mesero_mueve_solo_sus_cuentas`).
 *   · «La caja cancela con el PIN de un gerente» (`cajero_cancela_con_pin_de_gerente`).
 */

interface Politica {
  readonly titulo: string;
  readonly explicacion: string;
  readonly ruta: string;
  /** El campo que el comando recibe con el sí/no. */
  readonly campo: 'solo' | 'pide';
  readonly valor: (politicas: PoliticasDeLaSala) => boolean;
  readonly Icono: typeof Users;
}

const MESERO: Politica = {
  titulo: 'El mesero mueve sólo las cuentas que atiende',
  explicacion:
    'Encendido, un mesero sólo cambia de mesa, une o agrega a la unión las cuentas que él atiende (o las mesas que tiene asignadas); la gerencia y la caja mueven cualquiera. Apagado, cualquier mesero mueve la cuenta de otro. Si nunca lo tocas, el restaurante lo trae encendido.',
  ruta: '/api/configuracion/mesero-mueve-solo-sus-cuentas',
  campo: 'solo',
  valor: (politicas) => politicas.meseroMueveSoloSusCuentas,
  Icono: Users,
};

const CAJA: Politica = {
  titulo: 'La caja cancela con el PIN de un gerente',
  explicacion:
    'Encendido, la caja sólo cancela una cuenta o quita un platillo ya enviado con la firma de un gerente, administrador o dueño. Apagado, la caja lo hace sin PIN. En ningún caso se abre al mesero, la cocina ni el almacén. Si nunca lo tocas, el restaurante lo trae encendido.',
  ruta: '/api/configuracion/cajero-cancela-con-pin',
  campo: 'pide',
  valor: (politicas) => politicas.cajeroCancelaConPin,
  Icono: ShieldCheck,
};

function TarjetaDePolitica({ politica }: { readonly politica: Politica }) {
  const consultas = useQueryClient();
  const idTitulo = useId();
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const lectura = useQuery({
    queryKey: CLAVE_DE_LAS_POLITICAS_DE_LA_SALA,
    queryFn: ({ signal }) => leerPoliticasDeLaSalaDelServidor(signal),
  });
  const { Icono } = politica;

  async function cambiar(valor: boolean): Promise<void> {
    if (guardando) return;
    setGuardando(true);
    setFallo(null);
    try {
      await invocarComando(politica.ruta, { [politica.campo]: valor });
      await consultas.invalidateQueries({ queryKey: CLAVE_DE_LAS_POLITICAS_DE_LA_SALA });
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
      <div className="flex items-start justify-between gap-(--espacio-4)">
        <div className="flex flex-col gap-(--espacio-1)">
          <h3 id={idTitulo} className="flex items-center gap-(--espacio-2) text-lg font-semibold">
            <Icono aria-hidden className="size-5 shrink-0 text-primario" />
            {politica.titulo}
          </h3>
          <p className="max-w-prose text-sm text-texto-sutil">{politica.explicacion}</p>
        </div>
        {lectura.data === undefined ? (
          lectura.isError ? null : (
            <Esqueleto className="h-(--altura-control) w-11 rounded-full" />
          )
        ) : (
          <Switch
            checked={politica.valor(lectura.data)}
            disabled={guardando}
            aria-labelledby={idTitulo}
            onCheckedChange={(valor) => {
              void cambiar(valor);
            }}
          />
        )}
      </div>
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

export function MeseroMueveSoloSusCuentas() {
  return <TarjetaDePolitica politica={MESERO} />;
}

export function CajaCancelaConPin() {
  return <TarjetaDePolitica politica={CAJA} />;
}
