import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2.L6D · R4 y R7 · EL TICKET DICE DE QUÉ VENTA ES Y SALE REGISTRADO.
 *
 *   · R4: el papel lleva el id de la orden (`data-orden-id`), y con él `printDocument` registra la
 *     salida y marca la REIMPRESIÓN con una sola copia. Sin id, cada clic salía como original.
 *   · R7: «Imprimir ticket» dice su folio (por el formateador) y deja de ofrecerse cuando empieza
 *     otra venta; no se puede reimprimir la anterior creyendo que es la actual.
 *
 * Son pantallas de React: el contrato lee el código real SIN comentarios y se valida mutándolo.
 */

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sinComentarios = (codigo: string): string =>
  codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const leer = (ruta: string): string => sinComentarios(readFileSync(join(WEB, ruta), 'utf8'));

/** La llamada completa `nombre( … )`, con sus paréntesis balanceados. */
function llamada(codigo: string, nombre: string): string {
  const inicio = codigo.indexOf(`${nombre}(`);
  if (inicio === -1) throw new Error(`No hay llamada a ${nombre}`);
  let profundidad = 0;
  for (let i = inicio + nombre.length; i < codigo.length; i += 1) {
    if (codigo[i] === '(') profundidad += 1;
    if (codigo[i] === ')') {
      profundidad -= 1;
      if (profundidad === 0) return codigo.slice(inicio, i + 1);
    }
  }
  throw new Error(`La llamada a ${nombre} no cierra`);
}

describe('R4 · el ticket lleva el id de la orden', () => {
  it('TicketDeLaVenta arma la venta con el id de su orden', () => {
    const armado = llamada(leer('src/impresion/TicketDeLaVenta.tsx'), 'ventaDelTicket');
    expect(armado).toMatch(/\bordenId\b/);
  });

  it('el POS del restaurante arma la venta con el id de lo que cobró', () => {
    const armado = llamada(leer('heredado/pages/POS.jsx'), 'ventaDelTicket');
    expect(armado).toMatch(/\bcobro\.ordenId\b/);
  });
});

describe('R7 · «Imprimir ticket» dice de qué venta es', () => {
  const ultimo = (): string => {
    const codigo = leer('src/impresion/TicketDeLaVenta.tsx');
    return codigo.slice(codigo.indexOf('export function UltimoTicket'));
  };

  it('el botón lleva el folio, vestido por el formateador', () => {
    const codigo = leer('src/impresion/TicketDeLaVenta.tsx');
    const rotulador = codigo.slice(
      codigo.indexOf('function useRotuloDelTicket'),
      codigo.indexOf('export function UltimoTicket'),
    );
    expect(rotulador).toMatch(/rotulo: folioVisible\(ticket\.serie, ticket\.folio, config\)/);
    const cuerpo = ultimo();
    expect(cuerpo).toMatch(/const rotulo = useRotuloDelTicket\(ordenId\);/);
    expect(cuerpo).toMatch(/Imprimir ticket[\s\S]{0,80}rotulo/);
  });

  it('no se ofrece mientras haya otra venta en curso', () => {
    expect(ultimo()).toMatch(/if \(ordenId === null \|\| ventaNueva\) return null;/);
  });

  it.each(['src/cafeteria/Cobrar.tsx', 'src/abarrotes/Cobrar.tsx'])(
    '%s avisa si empezó otra venta',
    (ruta) => {
      expect(leer(ruta)).toMatch(/<UltimoTicket[^>]*ventaNueva=\{lineas\.length > 0\}/);
    },
  );
});
