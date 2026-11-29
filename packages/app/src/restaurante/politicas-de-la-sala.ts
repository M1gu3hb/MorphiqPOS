import 'server-only';

import { PAQUETES_TODOS } from '@morphiqpos/contracts';
import type { Transaccion } from '@morphiqpos/data';
import { z } from 'zod';

import { definirComando } from '../definicion.ts';
import { leerMeseroMueveSoloSusCuentas } from './politica-de-cuentas-ajenas.ts';
import { leerCajeroCancelaConPin } from './politica-del-pin-al-cancelar.ts';

/**
 * Lo que la pantalla de Configuración pregunta para pintar las dos políticas de la sala: PO-25 (el
 * mesero mueve sólo sus cuentas) y PO-01 (la caja cancela con el PIN de un gerente). La pantalla no
 * adivina el valor por omisión de la plantilla: lo dice el servidor, y sólo a quien puede cambiarlo
 * (dueño y administrador, como las demás políticas del negocio).
 */

export interface PoliticasDeLaSala {
  readonly meseroMueveSoloSusCuentas: boolean;
  readonly cajeroCancelaConPin: boolean;
}

export const entradaPoliticasDeLaSala = z.strictObject({});

export const leerPoliticasDeLaSala = definirComando<
  Transaccion,
  typeof entradaPoliticasDeLaSala,
  PoliticasDeLaSala
>({
  nombre: 'configuracion.politicas_de_la_sala',
  entidad: 'configuracion',
  escribe: false,
  roles: ['dueno', 'administrador'],
  paquetes: PAQUETES_TODOS,
  entrada: entradaPoliticasDeLaSala,
  async ejecutar(ctx) {
    const { organizacionId } = ctx.ambito;
    return {
      meseroMueveSoloSusCuentas: await ctx.paso('leer_mesero', () =>
        leerMeseroMueveSoloSusCuentas(ctx.tx, organizacionId),
      ),
      cajeroCancelaConPin: await ctx.paso('leer_caja', () =>
        leerCajeroCancelaConPin(ctx.tx, organizacionId),
      ),
    };
  },
});
