import { ErrorDominio, PAQUETES, type Rol } from '@morphiqpos/contracts';
import { describe, expect, it, vi } from 'vitest';

import { Rechazo } from '../fallos.ts';
import { exigirPermisoParaCancelar } from './cancelar-con-permiso.ts';
import {
  CLAVE_CAJERO_CANCELA_CON_PIN,
  cajeroCancelaConPinEn,
} from './politica-del-pin-al-cancelar.ts';

/**
 * PO-01 · EL CAJERO CANCELA CON EL PIN DE UN GERENTE: política por plantilla, sin base de datos.
 * El servidor completo (con la auditoría y el cambio del dueño) está en
 * `politica-del-pin-al-cancelar.integracion.test.ts`.
 */

vi.mock('@morphiqpos/contracts', async (original) => ({
  ...(await original<typeof import('@morphiqpos/contracts')>()),
  validarEntorno: () => ({ SESSION_SECRET: 'secreto_de_la_prueba_unitaria_de_cancelar_2026' }),
}));

const ahora = new Date('2026-11-20T18:00:00.000Z');
const como = (rol: Rol) => ({ ahora, ambito: { organizacionId: 'org', empleoId: 'emp', rol } });
const ORDEN = '11111111-1111-4111-8111-111111111111';

describe('PO-01 · el valor por omisión según la plantilla', () => {
  it('restaurante: sí, como llegó con la paridad', () => {
    expect(cajeroCancelaConPinEn({}, 'restaurante', 'restaurante')).toBe(true);
  });

  it('los demás giros: no, como antes de la paridad (la caja cancelaba sin PIN)', () => {
    for (const paquete of PAQUETES.filter((p) => p !== 'restaurante')) {
      expect(cajeroCancelaConPinEn({}, paquete, paquete), paquete).toBe(false);
    }
  });

  it('lo escrito por el dueño manda, en los dos sentidos', () => {
    expect(
      cajeroCancelaConPinEn(
        { [CLAVE_CAJERO_CANCELA_CON_PIN]: false },
        'restaurante',
        'restaurante',
      ),
    ).toBe(false);
    expect(
      cajeroCancelaConPinEn({ [CLAVE_CAJERO_CANCELA_CON_PIN]: true }, 'tienda', 'tienda'),
    ).toBe(true);
  });

  it('un giro que no se reconoce cae en lo estricto (pide el PIN)', () => {
    expect(cajeroCancelaConPinEn({}, 'giro-inventado', 'tienda')).toBe(true);
  });
});

describe('PO-01 · exigirPermisoParaCancelar con la política apagada', () => {
  it('la caja cancela sin PIN y no queda nadie como «autorizó»', () => {
    expect(exigirPermisoParaCancelar(como('cajero'), ORDEN, undefined, false, false)).toBeNull();
  });

  it('con la política encendida (la de siempre) la caja sigue pidiendo el PIN', () => {
    expect(() => exigirPermisoParaCancelar(como('cajero'), ORDEN, undefined, false, true)).toThrow(
      ErrorDominio,
    );
  });

  it.each(['mesero', 'cocina', 'almacen'] as const)(
    '%s sigue sin poder cancelar aunque la política esté apagada',
    (rol) => {
      expect(() => exigirPermisoParaCancelar(como(rol), ORDEN, undefined, false, false)).toThrow(
        Rechazo,
      );
    },
  );
});
