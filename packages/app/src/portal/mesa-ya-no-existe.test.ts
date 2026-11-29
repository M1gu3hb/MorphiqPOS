import { describe, expect, it } from 'vitest';

import { laMesaYaNoExiste } from './errores-sql.ts';

const error = (code: string, constraint?: string) =>
  Object.assign(new Error('x'), { code, constraint });

describe('laMesaYaNoExiste (H-053)', () => {
  it('es cierto para la llave del latido hacia la mesa', () => {
    expect(laMesaYaNoExiste(error('23503', 'dispositivos_mesa_mesa_id_fkey'))).toBe(true);
  });

  it('no traduce la violación de otra llave foránea', () => {
    expect(laMesaYaNoExiste(error('23503', 'carrito_mesa_lineas_producto_id_fkey'))).toBe(false);
  });

  it('no traduce una violación sin nombre de llave', () => {
    expect(laMesaYaNoExiste(error('23503'))).toBe(false);
  });

  it('no traduce otro código aunque el nombre coincida', () => {
    expect(laMesaYaNoExiste(error('23505', 'dispositivos_mesa_mesa_id_fkey'))).toBe(false);
  });

  it('no traduce lo que no es un error de base', () => {
    expect(laMesaYaNoExiste('texto')).toBe(false);
    expect(laMesaYaNoExiste(null)).toBe(false);
  });
});
