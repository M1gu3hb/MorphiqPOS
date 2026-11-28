import { describe, expect, it } from 'vitest';

import {
  faltasParaAbrir,
  siguienteFolioVisible,
  // @ts-expect-error el módulo es un .mjs sin tipos (como el resto de `scripts/lib`).
} from './estado-de-arranque.mjs';

/**
 * PAR-2.L8 · «Listo para abrir» lo dice el PERFIL del negocio, no el de otro cliente: un prefijo fijo,
 * los folios 1001 y 101 y las dos cajas ya no son valores fijos de la comprobación.
 */

interface Perfil {
  folios: { prefijo: string | null; primerFolioDeCuentas: number; primerFolioDeCortes: number };
  impuesto: { puntosBase: number; incluidoEnPrecio: boolean };
  cajas: { simultaneas: number; nombres: string[] };
  almacen: string | null;
  silenciarAvisosDelAdministrador: boolean;
  exigirMesasLibres: boolean;
}
type Estado = Record<string, unknown>;
const faltas = faltasParaAbrir as (
  estado: Estado,
  perfil: Perfil,
  opciones?: { conBloqueo?: boolean },
) => string[];
const siguiente = siguienteFolioVisible as (estado: Estado) => string;

const PERFIL: Perfil = {
  folios: { prefijo: 'EJ', primerFolioDeCuentas: 1, primerFolioDeCortes: 1 },
  impuesto: { puntosBase: 1600, incluidoEnPrecio: true },
  cajas: { simultaneas: 1, nombres: ['Caja 1'] },
  almacen: 'Almacén principal',
  silenciarAvisosDelAdministrador: true,
  exigirMesasLibres: false,
};

/** Un negocio que cumple el PERFIL de arriba. */
const LISTO = (): Estado => ({
  cuentas: { cuentas: 0, cobradas: 0, posteriores: 0 },
  cajasAbiertas: [],
  cajas: 0,
  comandas: 0,
  carritos: 0,
  folios: {},
  mesas: { total: 0, libres: 0 },
  cupo: 1,
  almacenes: [{ nombre: 'Almacén principal', principal: true }],
  aparatos: { total: 1, viejos: 0 },
  operacionDesde: '2026-11-28T00:00:00Z',
  impuesto: { puntosBase: 1600, incluidoEnPrecio: true },
  foliosConfigurados: { prefijo: 'EJ', primerFolioDeCuentas: 1, primerFolioDeCortes: 1 },
  nombresDeCajas: ['Caja 1'],
  silenciarAvisosDelAdministrador: true,
});

describe('faltasParaAbrir con un perfil', () => {
  it('un negocio que cumple su perfil no tiene faltas', () => {
    expect(faltas(LISTO(), PERFIL, { conBloqueo: true })).toEqual([]);
  });

  it('no exige valores de otro cliente: sin prefijo fijo, sin 1001/101 y con una sola caja', () => {
    expect(faltas(LISTO(), PERFIL)).toEqual([]);
  });

  it('dice qué falta cuando el IVA, el prefijo o el primer folio no son los del perfil', () => {
    const estado = {
      ...LISTO(),
      impuesto: { puntosBase: 0, incluidoEnPrecio: true },
      foliosConfigurados: { prefijo: 'XX', primerFolioDeCuentas: 5, primerFolioDeCortes: 1 },
    };
    const f = faltas(estado, PERFIL).join(' | ');
    expect(f).toMatch(/IVA/);
    expect(f).toMatch(/prefijo/);
    expect(f).toMatch(/primer folio/);
  });

  it('el perfil con dos cajas exige el cupo y los nombres de dos cajas', () => {
    const dos: Perfil = { ...PERFIL, cajas: { simultaneas: 2, nombres: ['Barra', 'Salón'] } };
    const f = faltas(LISTO(), dos).join(' | ');
    expect(f).toMatch(/cupo/);
    expect(f).toMatch(/cajas no se llaman/);
  });

  it('las mesas sólo se exigen libres si el perfil lo pide', () => {
    const conMesas = { ...LISTO(), mesas: { total: 4, libres: 3 } };
    expect(faltas(conMesas, PERFIL)).toEqual([]);
    expect(faltas(conMesas, { ...PERFIL, exigirMesasLibres: true }).join(' ')).toMatch(/mesas/);
  });

  it('sin almacén en el perfil, no exige almacén principal', () => {
    const sinAlmacen = { ...LISTO(), almacenes: [] };
    expect(faltas(sinAlmacen, PERFIL).join(' ')).toMatch(/almacén/);
    expect(faltas(sinAlmacen, { ...PERFIL, almacen: null })).toEqual([]);
  });

  it('lo de siempre sigue exigido: cuentas, cajas abiertas y bloqueo', () => {
    const sucio = {
      ...LISTO(),
      cuentas: { cuentas: 2, cobradas: 1, posteriores: 0 },
      cajasAbiertas: [{ aparato: 'Aparato 1' }],
      operacionDesde: null,
    };
    const f = faltas(sucio, PERFIL, { conBloqueo: true }).join(' | ');
    expect(f).toMatch(/2 cuenta/);
    expect(f).toMatch(/caja\(s\) abierta/);
    expect(f).toMatch(/bloqueo/);
  });
});

describe('siguienteFolioVisible', () => {
  it('usa el prefijo configurado del negocio', () => {
    expect(
      siguiente({ folios: {}, foliosConfigurados: { prefijo: 'EJ', primerFolioDeCuentas: 7 } }),
    ).toBe('EJ-00007');
  });

  it('sin prefijo, el número a secas', () => {
    expect(siguiente({ folios: { A: '12' }, foliosConfigurados: { prefijo: null } })).toBe('12');
  });
});
