import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { TARJETAS } from './secciones.ts';

/**
 * H-006 · EL INTERRUPTOR «TODO DESCUENTO PIDE EL PIN DE UN SUPERVISOR», atado a su uso.
 *
 * Contratos estáticos sobre el código SIN comentarios y recortado a lo que importa. Cada uno se
 * validó mutando el archivo real (ver `docs/paridad-2/lotes/H-006.md`).
 */

const RAIZ_WEB = join(__dirname, '..', '..');

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const leer = (...ruta: string[]) => sinComentarios(readFileSync(join(RAIZ_WEB, ...ruta), 'utf8'));

const tarjeta = TARJETAS.find((t) => t.id === 'descuento-pide-pin');
const permitir = TARJETAS.find((t) => t.id === 'descuentos');

describe('la tarjeta del interruptor', () => {
  it('existe, guarda SU clave y la guarda con su propio comando', () => {
    expect(tarjeta).toMatchObject({
      seccion: 'ventas-y-cobro',
      componente: 'DescuentoSiemprePideElPin',
      guarda: ['descuento_siempre_pide_pin'],
      con: 'configuracion.descuento_siempre_pide_pin',
    });
  });

  it('la ve y la cambia quien hoy puede cambiar «Permitir descuentos», ni más ni menos', () => {
    expect(permitir?.visiblePara).toBe('mando');
    expect(tarjeta?.visiblePara).toBe(permitir?.visiblePara);
  });

  it('la pantalla de Configuración la pinta con el componente de la tarjeta', () => {
    const jsx = leer('heredado', 'pages', 'Configuracion.jsx').replace(/\s+/g, '');
    expect(jsx).toContain("'descuento-pide-pin':()=><DescuentoSiemprePideElPin/>");
    expect(jsx).toMatch(
      /import\{[^}]*DescuentoSiemprePideElPin[^}]*\}from'~\/configuracion\/CajaYDescuentos'/,
    );
  });
});

describe('el interruptor', () => {
  const pantalla = leer('src', 'configuracion', 'CajaYDescuentos.tsx');
  const componente = pantalla.slice(
    pantalla.indexOf('export function DescuentoSiemprePideElPin()'),
    pantalla.indexOf('function TopesDeLosPuestos()'),
  );

  it('lee lo que vale del servidor, no lo adivina: la política viene de /api/venta/tope-de-descuento', () => {
    expect(componente).toMatch(/'\/api\/venta\/tope-de-descuento'/);
    expect(componente).toMatch(/checked=\{lectura\.data\.siempreConPin\}/);
  });

  it('escribe por su comando, con sí/no, y vuelve a leer lo que quedó', () => {
    expect(componente).toMatch(
      /invocarComando\('\/api\/configuracion\/descuento-siempre-pide-pin', \{ siempre \}\)/,
    );
    expect(componente).toMatch(
      /await consultas\.invalidateQueries\(\{ queryKey: CLAVE_DE_LA_POLITICA \}\)/,
    );
    expect(componente).toMatch(/onCheckedChange=\{\(valor\) => \{\s*void cambiar\(valor\);/);
  });

  it('no se puede tocar con un guardado en vuelo, y si falla lo dice', () => {
    expect(componente).toMatch(/if \(guardando\) return;/);
    expect(componente).toMatch(/disabled=\{guardando\}/);
    expect(componente).toMatch(/catch \(error: unknown\) \{\s*setFallo\(/);
  });
});

describe('la ruta', () => {
  it('es el comando que cambia la política, y sólo ése', () => {
    const ruta = leer('app', 'api', 'configuracion', 'descuento-siempre-pide-pin', 'route.ts');
    expect(ruta).toMatch(
      /import \{ fijarDescuentoSiemprePidePin \} from '@morphiqpos\/app\/venta';/,
    );
    expect(ruta).toMatch(/export const POST = manejadorDeComando\(fijarDescuentoSiemprePidePin\);/);
  });
});
