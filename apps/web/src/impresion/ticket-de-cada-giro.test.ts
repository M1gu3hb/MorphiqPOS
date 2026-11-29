import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { invocarComando } from '~/cliente/api';

import { copiasAlImprimir } from './copias-al-imprimir.ts';
import { imprimirEnLaApp } from './imprimir-en-la-app.ts';
import { imprimirElTicket } from './imprimir-el-ticket.ts';
import { MESA_DE_TRABAJOS } from './trabajos.ts';
import { perfilPorOmision } from './termico/perfil.ts';

vi.mock('~/cliente/api', () => ({ invocarComando: vi.fn() }));
vi.mock('./copias-al-imprimir.ts', () => ({ copiasAlImprimir: vi.fn() }));
vi.mock('./imprimir-en-la-app.ts', () => ({ imprimirEnLaApp: vi.fn() }));

/**
 * PAR-2.L6C · EL TICKET DE CADA GIRO SALE POR EL MISMO CAMINO.
 *
 * El restaurante imprimía sin diálogo; los demás giros, ninguno de los dos. Todos llaman ahora a
 * `imprimirElTicket` (que es `printDocument`). Aquí, con el puente de la app SIMULADO:
 *
 *   · con puente, el ticket NO pasa por el diálogo: sale por la app con las copias que el negocio
 *     configuró y al ancho de su rollo (58 / 80);
 *   · sin puente, cae al diálogo del navegador, como hoy.
 */

const GIROS = [
  { giro: 'restaurante', rollo: 80, copias: 1 },
  { giro: 'cafetería', rollo: 58, copias: 2 },
  { giro: 'abarrotes', rollo: 80, copias: 3 },
  { giro: 'ferretería', rollo: 58, copias: 2 },
  { giro: 'estética', rollo: 80, copias: 1 },
] as const;

class FalsoElemento {
  getAttribute(): string | null {
    return null;
  }
}

const IMPRESORA = { conexion: 'spooler', nombre: 'POS' } as const;

function ticketEnPantalla(rollo: 58 | 80, ordenId: string | null = null): unknown {
  const lienzo = new FalsoElemento();
  return {
    className: `ticket-printable thermal-${String(rollo)}`,
    parentElement: null,
    closest: () => null,
    getAttribute: (atributo: string) =>
      ordenId === null
        ? null
        : atributo === 'data-orden-id'
          ? ordenId
          : atributo === 'data-documento'
            ? 'ticket'
            : null,
    setAttribute: () => undefined,
    removeAttribute: () => undefined,
    querySelector: (selector: string) => (selector === '[data-lienzo-termico]' ? lienzo : null),
  };
}

interface Entorno {
  readonly impresiones: () => number;
  readonly hojas: () => number;
}

function montarElEntorno(app: unknown, rollo: 58 | 80, ordenId: string | null = null): Entorno {
  let impresiones = 0;
  let hojas = 0;
  const ticket = ticketEnPantalla(rollo, ordenId);
  const ventana = {
    ...(app === null ? {} : { MorphiqApp: app }),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    print: () => {
      impresiones += 1;
    },
  };
  const html = {
    getAttribute: () => null,
    setAttribute: () => undefined,
    removeAttribute: () => undefined,
  };
  const documento = {
    title: '',
    documentElement: html,
    head: {
      appendChild: () => {
        hojas += 1;
      },
    },
    createElement: () => ({
      setAttribute: () => undefined,
      textContent: '',
      remove: () => undefined,
    }),
    querySelectorAll: () => [ticket],
  };
  vi.stubGlobal('window', ventana);
  vi.stubGlobal('document', documento);
  vi.stubGlobal('HTMLElement', FalsoElemento);
  return { impresiones: () => impresiones, hojas: () => hojas };
}

function appConPerfil(rollo: 58 | 80) {
  return {
    contrato: 1,
    ajustes: () => Promise.resolve({ perfil: perfilPorOmision(rollo, IMPRESORA) }),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(invocarComando).mockReset();
  vi.mocked(imprimirEnLaApp).mockReset();
  vi.mocked(imprimirEnLaApp).mockResolvedValue({ ok: true, estado: 'impreso' });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  MESA_DE_TRABAJOS.soltar('ticket:Ticket-N-1');
});

describe.each(GIROS)('el ticket de $giro', ({ rollo, copias }) => {
  it(`con la app sale directo: ${String(copias)} copia(s) en rollo de ${String(rollo)} mm, sin diálogo`, async () => {
    vi.mocked(copiasAlImprimir).mockResolvedValue({
      copias: { ticket: copias, precuenta: 1, corte: 1 },
      aviso: null,
    });
    const entorno = montarElEntorno(appConPerfil(rollo), rollo);

    imprimirElTicket('N-1');
    await vi.advanceTimersByTimeAsync(500);

    expect(imprimirEnLaApp).toHaveBeenCalledTimes(1);
    const [, perfil, documento] = vi.mocked(imprimirEnLaApp).mock.calls[0] ?? [];
    expect(perfil?.papelMm).toBe(rollo);
    expect(documento?.copias).toHaveLength(copias);
    expect(documento?.titulo).toBe('Ticket-N-1');
    // El diálogo del navegador ni se abrió.
    expect(entorno.impresiones()).toBe(0);
    expect(entorno.hojas()).toBe(0);
  });

  it('sin la app cae al diálogo del navegador, como siempre', async () => {
    // Una sola copia: las copias del navegador se prueban en `copias-al-imprimir.test.ts`.
    vi.mocked(copiasAlImprimir).mockResolvedValue({
      copias: { ticket: 1, precuenta: 1, corte: 1 },
      aviso: null,
    });
    const entorno = montarElEntorno(null, rollo);

    imprimirElTicket('N-1');
    await vi.advanceTimersByTimeAsync(500);

    expect(imprimirEnLaApp).not.toHaveBeenCalled();
    expect(entorno.impresiones()).toBe(1);
    expect(entorno.hojas()).toBe(1);
  });
});

/**
 * PAR-2.L6D · R4 · El papel lleva el id de su orden: la salida se REGISTRA y la reimpresión sale
 * con UNA sola copia (la original lleva las que configuró el negocio).
 */
describe('el ticket con el id de su orden', () => {
  afterEach(() => {
    MESA_DE_TRABAJOS.soltar('ticket:orden-77');
  });

  it.each([
    { reimpresion: false, copias: 3, salen: 3 },
    { reimpresion: true, copias: 3, salen: 1 },
  ])('registra la salida (reimpresión: $reimpresion) y saca $salen copia(s)', async (caso) => {
    vi.mocked(copiasAlImprimir).mockResolvedValue({
      copias: { ticket: caso.copias, precuenta: 1, corte: 1 },
      aviso: null,
    });
    vi.mocked(invocarComando).mockResolvedValue({
      numero: caso.reimpresion ? 2 : 1,
      reimpresion: caso.reimpresion,
      impresoEn: '2026-11-28T16:00:00.000Z',
    });
    montarElEntorno(appConPerfil(80), 80, 'orden-77');

    imprimirElTicket('N-1');
    await vi.advanceTimersByTimeAsync(500);

    expect(invocarComando).toHaveBeenCalledWith(
      '/api/venta/registrar-impresion',
      { ordenId: 'orden-77' },
      expect.anything(),
    );
    const [, , documento] = vi.mocked(imprimirEnLaApp).mock.calls[0] ?? [];
    expect(documento?.copias).toHaveLength(caso.salen);
  });
});
