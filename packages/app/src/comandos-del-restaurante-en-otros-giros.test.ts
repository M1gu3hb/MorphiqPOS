import type { Transaccion } from '@morphiqpos/data';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  modulosActivos,
  PAQUETES,
  PAQUETES_CON_PROPINAS,
  PAQUETES_TODOS,
  type Paquete,
} from '@morphiqpos/contracts';

import type { DefinicionComando } from './definicion.ts';
import { marcarAgotado } from './catalogo/agotado.ts';
import { ambitoDeCajero, ejecutorDeProduccion } from './pruebas/dobles.ts';
import { fijarPropina } from './propinas/fijar-propina.ts';
import { propinasPendientes } from './propinas/consultas.ts';
import { propinasDelRango } from './propinas/del-rango.ts';

/**
 * PAR-2 · L9C-1 · LOS COMANDOS DE SALA QUE PANTALLAS DE OTROS GIROS LLAMAN.
 *
 * Con la paridad entraron comandos declarados `PAQUETES_RESTAURANTE` que Registros, el Dashboard,
 * la Caja y Productos llaman en TODOS los giros: en cafetería, ferretería y estética contestaban
 * 403. La regla: si el giro TIENE el concepto, el comando se abre a su paquete; si no lo tiene, el
 * servidor sigue negando (y la pantalla no lo ofrece: `apps/web/.../tips-del-negocio.test.ts`).
 *
 * El concepto «propinas» lo dice el MÓDULO `propinas` de la plantilla, no una lista de giros.
 *
 * Cada caso corre el comando REAL con una entrada vacía A PROPÓSITO: el paquete y el puesto se
 * comprueban antes que la forma de la entrada, así que `PAQUETE_NO_INCLUYE` es que el filtro cortó
 * y `ENTRADA_INVALIDA` es que lo dejó pasar.
 */

const CLAVE = 'clave-de-idempotencia-0001';

async function codigo<E extends ZodType, R>(
  comando: DefinicionComando<Transaccion, E, R>,
  paquete: Paquete,
  rol: 'dueno' | 'gerente' | 'cajero' | 'mesero' | 'cocina',
): Promise<string> {
  const salida = await ejecutorDeProduccion(paquete)(comando, {
    entrada: {},
    ambito: ambitoDeCajero({ rol }),
    idempotencyKey: CLAVE,
  });
  return salida.ok ? 'ejecutó' : salida.error.codigo;
}

const CON_PROPINAS = PAQUETES.filter((p) => modulosActivos(p).has('propinas'));
const SIN_PROPINAS = PAQUETES.filter((p) => !modulosActivos(p).has('propinas'));

describe('L9C-1 · propinas: sólo donde el negocio tiene el concepto', () => {
  it('la lista de paquetes con propinas sale del módulo de la plantilla', () => {
    expect([...PAQUETES_CON_PROPINAS].sort()).toEqual([...CON_PROPINAS].sort());
    expect([...PAQUETES_CON_PROPINAS].sort()).toEqual(['cafeteria', 'estetica', 'restaurante']);
  });

  const lecturas: readonly (readonly [string, (paquete: Paquete) => Promise<string>])[] = [
    ['propinas.del_rango', (p) => codigo(propinasDelRango, p, 'dueno')],
    ['propinas.pendientes', (p) => codigo(propinasPendientes, p, 'gerente')],
    ['cuenta.fijar_propina', (p) => codigo(fijarPropina, p, 'cajero')],
  ];

  for (const [nombre, correr] of lecturas) {
    it(`${nombre} pasa el filtro de paquete en cafetería, estética y restaurante`, async () => {
      for (const paquete of CON_PROPINAS) {
        expect(await correr(paquete), `${nombre} en ${paquete}`).toBe('ENTRADA_INVALIDA');
      }
    });

    it(`${nombre} sigue negando (PAQUETE_NO_INCLUYE) en tienda y ferretería`, async () => {
      for (const paquete of SIN_PROPINAS) {
        expect(await correr(paquete), `${nombre} en ${paquete}`).toBe('PAQUETE_NO_INCLUYE');
      }
    });
  }

  it('abrir el paquete NO abre el puesto: el mesero y la cocina siguen sin ver las propinas', async () => {
    for (const paquete of CON_PROPINAS) {
      expect(await codigo(propinasDelRango, paquete, 'mesero')).toBe('SIN_PERMISO');
      expect(await codigo(propinasDelRango, paquete, 'cajero')).toBe('SIN_PERMISO');
      expect(await codigo(propinasPendientes, paquete, 'cocina')).toBe('SIN_PERMISO');
      expect(await codigo(fijarPropina, paquete, 'mesero')).toBe('SIN_PERMISO');
    }
  });
});

describe('L9C-1 · agotado: cualquier giro con carta o catálogo', () => {
  it('el paquete del comando son todos', () => {
    expect([...marcarAgotado.paquetes].sort()).toEqual([...PAQUETES_TODOS].sort());
  });

  it('catalogo.marcar_agotado pasa el filtro de paquete en los cinco giros', async () => {
    for (const paquete of PAQUETES) {
      expect(await codigo(marcarAgotado, paquete, 'gerente'), paquete).toBe('ENTRADA_INVALIDA');
    }
  });

  it('abrirlo a todos los giros no abre el puesto: cajero y mesero siguen fuera', async () => {
    for (const paquete of PAQUETES) {
      expect(await codigo(marcarAgotado, paquete, 'cajero'), paquete).toBe('SIN_PERMISO');
      expect(await codigo(marcarAgotado, paquete, 'mesero'), paquete).toBe('SIN_PERMISO');
    }
  });
});
