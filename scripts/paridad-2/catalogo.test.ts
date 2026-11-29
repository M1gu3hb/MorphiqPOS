import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  comprobarArchivo,
  renderizarCatalogo,
  sustituirNombre,
  type FuncionDeCatalogo,
} from './catalogo.mjs';

/**
 * PAR-2 · EL CATÁLOGO DE FUNCIONES (generador): lo que decide. Con un JSON de juguete, para que la
 * prueba sea determinista y no dependa del catálogo real ni nombre a ningún cliente: la expresión
 * del nombre se pasa a mano, igual que la puerta la recibe de `scripts/lib/fuga-del-cliente.mjs`.
 */
const NOMBRE_DE_PRUEBA = /zorro\s+rojo/giu;

function funcion(
  sobre: Partial<FuncionDeCatalogo> & Pick<FuncionDeCatalogo, 'id'>,
): FuncionDeCatalogo {
  return {
    nombre: `Función ${sobre.id}`,
    etapa: 'DP-99',
    prs: ['#99'],
    clase: 'GENÉRICO',
    giros: ['tienda'],
    que_hace: `Hace ${sobre.id}.`,
    rutas: [`src/${sobre.id}.ts`],
    pruebas: [`src/${sobre.id}.test.ts`],
    migraciones: [],
    paquete_o_interruptor: `Interruptor de ${sobre.id}.`,
    politica: null,
    dinero_permisos_seguridad: false,
    riesgo_multigiro: false,
    ...sobre,
  };
}

const JUGUETE: readonly FuncionDeCatalogo[] = [
  funcion({
    id: 'b-segunda',
    clase: 'GENÉRICO',
    giros: ['tienda', 'cafeteria'],
    etapa: 'DP-7',
    prs: ['#7'],
  }),
  funcion({
    id: 'a-primera',
    nombre: 'Primera con dato propio',
    clase: 'RESTAURANTE',
    giros: ['restaurante'],
    que_hace: 'Hace algo con el zorro rojo de la carta.',
    paquete_o_interruptor: 'Siempre encendido.',
    politica: 'Regla de juguete.',
    rutas: ['src/a/', 'src/a/uno.ts'],
    pruebas: [],
  }),
];

describe('renderizarCatalogo: el orden y las secciones', () => {
  it('ordena las funciones por id, sin importar en qué orden llegan', () => {
    const directo = renderizarCatalogo(JUGUETE).texto;
    const invertido = renderizarCatalogo([...JUGUETE].reverse()).texto;

    expect(invertido).toBe(directo);
    const fichas = directo.slice(directo.indexOf('## Fichas'));
    expect(fichas.indexOf('### Primera con dato propio')).toBeLessThan(
      fichas.indexOf('### Función b-segunda'),
    );
  });

  it('es determinista: dos corridas dan el mismo texto', () => {
    expect(renderizarCatalogo(JUGUETE).texto).toBe(renderizarCatalogo(JUGUETE).texto);
  });

  it('indexa por giro en orden alfabético, con el conteo de cada giro', () => {
    const { texto } = renderizarCatalogo(JUGUETE);

    expect(texto).toContain('## Por giro');
    const cafeteria = texto.indexOf('### cafeteria');
    const restaurante = texto.indexOf('### restaurante');
    const tienda = texto.indexOf('### tienda');
    expect(cafeteria).toBeGreaterThan(-1);
    expect(cafeteria).toBeLessThan(restaurante);
    expect(restaurante).toBeLessThan(tienda);
    expect(texto).toContain('### tienda (1)');
    expect(texto).toContain('### restaurante (1)');
  });

  it('indexa por clase y cuenta cada una', () => {
    const { texto } = renderizarCatalogo(JUGUETE);

    expect(texto).toContain('## Por clase');
    expect(texto).toContain('### GENÉRICO (1)');
    expect(texto).toContain('### RESTAURANTE (1)');
  });
});

describe('renderizarCatalogo: la ficha', () => {
  it('dice cómo se enciende y dónde vive; la política sólo si existe', () => {
    const { texto } = renderizarCatalogo(JUGUETE);

    expect(texto).toContain('Siempre encendido.');
    expect(texto).toContain('Regla de juguete.');
    expect(texto).toContain('src/a/uno.ts');
    // La primera función no tiene pruebas: la ficha lo dice en vez de dejar la línea vacía.
    expect(texto).toContain('pruebas —');
  });

  it('quita las claves de etapa y los números de PR que vienen dentro del texto', () => {
    const { texto } = renderizarCatalogo([
      funcion({
        id: 'con-claves',
        que_hace: 'Lo hizo DP-24 y luego DP-D50, en el #49.',
        politica: 'Ver DP-01001 y DP-18 A2.',
      }),
    ]);

    expect(texto).not.toMatch(/DP-/);
    expect(texto).not.toMatch(/#\d/);
    expect(texto).toContain('«clave de origen»');
    expect(texto).toContain('«PR de origen»');
  });

  it('no escribe la etapa ni los números de PR: son claves del cliente de origen', () => {
    const { texto } = renderizarCatalogo(JUGUETE);

    expect(texto).not.toContain('DP-7');
    expect(texto).not.toContain('DP-99');
    expect(texto).not.toContain('#7');
    expect(texto).not.toContain('etapa');
    expect(texto).not.toContain('prs');
  });
});

describe('sustituirNombre: el nombre del cliente se reemplaza y se cuenta', () => {
  it('cambia la mención por «el restaurante de origen» y cuenta cada una', () => {
    const resultado = sustituirNombre('Hace algo con zorro rojo y otra vez zorro  rojo.', [
      NOMBRE_DE_PRUEBA,
    ]);

    expect(resultado.texto).toBe(
      'Hace algo con «el restaurante de origen» y otra vez «el restaurante de origen».',
    );
    expect(resultado.n).toBe(2);
  });

  it('un texto sin nombre pasa tal cual y cuenta cero', () => {
    const resultado = sustituirNombre('Sin mención alguna.', [NOMBRE_DE_PRUEBA]);

    expect(resultado).toEqual({ texto: 'Sin mención alguna.', n: 0 });
  });

  it('renderizarCatalogo reemplaza el nombre en la ficha y reporta el total', () => {
    const { texto, sustituciones } = renderizarCatalogo(JUGUETE, [NOMBRE_DE_PRUEBA]);

    expect(texto).toContain('«el restaurante de origen» de la carta');
    expect(texto).not.toContain('zorro rojo');
    expect(sustituciones).toBe(1);
  });
});

describe('comprobarArchivo: --verificar sólo pasa si lo escrito es lo calculado', () => {
  let carpeta: string;
  let ruta: string;

  beforeEach(() => {
    carpeta = mkdtempSync(join(tmpdir(), 'catalogo-prueba-'));
    ruta = join(carpeta, 'CATALOGO.md');
  });

  afterEach(() => {
    rmSync(carpeta, { recursive: true, force: true });
  });

  it('falla si el archivo no existe', () => {
    expect(comprobarArchivo(ruta, 'contenido\n')).toBe(false);
  });

  it('pasa si el archivo tiene el mismo texto, aunque tenga CRLF', () => {
    writeFileSync(ruta, 'linea\r\notra\r\n', 'utf8');

    expect(comprobarArchivo(ruta, 'linea\notra\n')).toBe(true);
  });

  it('falla si una sola letra cambió', () => {
    writeFileSync(ruta, 'linea\notra\n', 'utf8');

    expect(comprobarArchivo(ruta, 'linea\notrA\n')).toBe(false);
  });
});
