import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2 · H-029 · NINGUNA PANTALLA DESCARTA LA RESPUESTA DE UN COMANDO QUE PUEDE QUITAR EL DESCUENTO.
 *
 * `venta.agregar_linea`, `quitar_linea`, `cambiar_cantidad`, `cafeteria.agregar_bebida`,
 * `ferreteria.agregar_partida`, `restaurante.enviar_pedido`, `agregar_en_caja`, `anular_linea`,
 * `unir_mesas` y `agregar_a_la_union` pueden devolver `descuentoQuitado`.
 *
 * Ya NO hay una lista fija de pantallas (L6A-05): el contrato RECORRE todas las fuentes de
 * `apps/web/src` y `apps/web/heredado` buscando llamadas a esas rutas, y exige que cada respuesta se
 * guarde en una variable y se pase a `avisarSiSeQuitoElDescuento` en esa misma función. Una pantalla
 * nueva que llame a una de ellas sin avisar lo pone en rojo. Se ve la ruta escrita en la llamada o
 * guardada en una constante del mismo archivo (`const RUTA = '/api/…'`); una ruta que viniera de otro
 * archivo no se ve: por eso las rutas se escriben donde se llaman.
 *
 * Sin llamada de pantalla, y por qué:
 *  · Mostrador de abarrotes, cafetería y ferretería: arman la orden en el SERVIDOR sobre un borrador
 *    recién vaciado (`servidor/carrito-de-mostrador.ts`): no hay descuento que quitar.
 *  · `ferreteria.agregar_partida`: ninguna pantalla la llama (la ferretería cobra por mostrador).
 */

/** Las rutas de esos diez comandos (la convención `/api/<dominio>/<verbo>`). */
export const RUTAS_QUE_PUEDEN_QUITAR_EL_DESCUENTO: readonly string[] = [
  '/api/venta/agregar-linea',
  '/api/venta/quitar-linea',
  '/api/venta/cambiar-cantidad',
  '/api/cafeteria/agregar-linea',
  '/api/ferreteria/agregar-partida',
  '/api/restaurante/enviar-pedido',
  '/api/restaurante/agregar-en-caja',
  '/api/restaurante/anular-linea',
  '/api/restaurante/unir-mesas',
  '/api/restaurante/agregar-a-la-union',
];

/** Los archivos de `paquetes/app` que devuelven `descuentoQuitado`: un comando nuevo avisa aquí. */
const ARCHIVOS_DE_COMANDOS_CON_DESCUENTO_QUITADO = [
  'cafeteria/bebida.ts',
  'ferreteria/partida.ts',
  'restaurante/agregar-a-la-union.ts',
  'restaurante/agregar-en-caja.ts',
  'restaurante/anulacion-linea.ts',
  'restaurante/pedido.ts',
  'restaurante/union-comun.ts',
  'restaurante/union-de-mesas.ts',
  'venta/carrito.ts',
  'venta/revaluar-descuento.ts',
];

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** Todas las fuentes (no pruebas) de una carpeta, recursivo. */
function fuentesDe(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && /\.(?:[cm]?[jt]sx?)$/.test(e.name) && !e.name.includes('.test.'))
    .map((e) => join(e.parentPath, e.name))
    .filter((ruta) => !ruta.includes('node_modules'));
}

const escapar = (texto: string): string => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Los índices donde la ruta aparece como ARGUMENTO de una llamada (literal, o por su constante). */
function sitiosDeLlamada(fuente: string): number[] {
  const sitios: number[] = [];
  for (const ruta of RUTAS_QUE_PUEDEN_QUITAR_EL_DESCUENTO) {
    const literal = new RegExp(`(['"\`])${escapar(ruta)}\\1`, 'g');
    for (const hallada of fuente.matchAll(literal)) {
      const antes = fuente.slice(Math.max(0, hallada.index - 80), hallada.index);
      const constante = /(?:const|let)\s+(\w+)\s*(?::\s*string\s*)?=\s*$/.exec(antes);
      if (constante === null) {
        sitios.push(hallada.index);
        continue;
      }
      const uso = new RegExp(`\\(\\s*${escapar(constante[1] ?? '')}\\b`, 'g');
      for (const llamada of fuente.matchAll(uso)) sitios.push(llamada.index + 1);
    }
  }
  return sitios.sort((a, b) => a - b);
}

/** La variable donde cae la respuesta: `const x = await …('ruta'` justo antes del sitio. */
function variableDeLaRespuesta(fuente: string, indice: number): string | null {
  const antes = fuente.slice(Math.max(0, indice - 220), indice);
  const hallada =
    /(?:const|let)\s+(\w+)\s*=\s*await\s+[\w.]+(?:<[^>]*>)?\(\s*(?:\n\s*)?(?:['"`])?$/.exec(antes);
  return hallada?.[1] ?? null;
}

const IMPORTA_EL_AYUDANTE =
  /import \{[^}]*avisarSiSeQuitoElDescuento[^}]*\} from '~\/venta\/avisar-descuento-quitado'/;

interface Revision {
  readonly llamadas: number;
  readonly fallas: readonly string[];
}

/** Revisa todas las fuentes de las carpetas dadas. Cada falla dice archivo y posición. */
function revisar(carpetas: readonly string[]): Revision {
  let llamadas = 0;
  const fallas: string[] = [];
  for (const carpeta of carpetas) {
    for (const archivo of fuentesDe(carpeta)) {
      const fuente = sinComentarios(readFileSync(archivo, 'utf8'));
      const sitios = sitiosDeLlamada(fuente);
      if (sitios.length === 0) continue;
      llamadas += sitios.length;
      for (const sitio of sitios) {
        const variable = variableDeLaRespuesta(fuente, sitio);
        const donde = `${archivo} (posición ${String(sitio)})`;
        if (variable === null) {
          fallas.push(`${donde}: la respuesta se descarta`);
        } else if (
          !fuente.slice(sitio, sitio + 2500).includes(`avisarSiSeQuitoElDescuento(${variable})`)
        ) {
          fallas.push(`${donde}: la respuesta «${variable}» no llega a avisarSiSeQuitoElDescuento`);
        }
      }
      if (!IMPORTA_EL_AYUDANTE.test(fuente)) fallas.push(`${archivo}: no importa el ayudante`);
    }
  }
  return { llamadas, fallas };
}

const RAIZ_WEB = join(__dirname, '..', '..');
const RAIZ_APP = join(RAIZ_WEB, '..', '..', 'packages', 'app', 'src');

/** El archivo de ataque del revisor: una pantalla nueva que llama y descarta la respuesta. */
const PANTALLA_NUEVA_QUE_DESCARTA = [
  "import { invocarComando } from '~/cliente/api';",
  '',
  'export async function agregarSinAvisar(ordenId: string): Promise<void> {',
  "  await invocarComando('/api/venta/agregar-linea', { ordenId, productoId: 'x', cantidad: '1' });",
  "  await invocarComando('/api/restaurante/anular-linea', { ordenId });",
  '}',
  '',
].join('\n');

const PANTALLA_NUEVA_CON_CONSTANTE = [
  "import { invocarComando } from '~/cliente/api';",
  "const RUTA = '/api/restaurante/unir-mesas';",
  'export async function unir(): Promise<void> {',
  '  await invocarComando(RUTA, {});',
  '}',
  '',
].join('\n');

function conCarpetaDeJuguete(archivos: Readonly<Record<string, string>>): Revision {
  const raiz = mkdtempSync(join(tmpdir(), 'pantallas-de-juguete-'));
  try {
    mkdirSync(join(raiz, 'src', 'zz'), { recursive: true });
    for (const [nombre, texto] of Object.entries(archivos)) {
      writeFileSync(join(raiz, 'src', 'zz', nombre), texto);
    }
    return revisar([raiz]);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

describe('el aviso del descuento quitado: ninguna respuesta se descarta', () => {
  it('recorre todas las fuentes de src y heredado: cada llamada avisa con su respuesta', () => {
    const { llamadas, fallas } = revisar([join(RAIZ_WEB, 'src'), join(RAIZ_WEB, 'heredado')]);
    expect(fallas).toEqual([]);
    // El rastreo ve las once llamadas conocidas (si baja, el rastreo se ha cegado, no que sobren).
    expect(llamadas).toBeGreaterThanOrEqual(11);
  });

  it('una pantalla NUEVA que llama a un comando y descarta la respuesta falla', () => {
    const { fallas } = conCarpetaDeJuguete({ 'PantallaNueva.tsx': PANTALLA_NUEVA_QUE_DESCARTA });
    expect(fallas.filter((f) => f.includes('se descarta'))).toHaveLength(2);
  });

  it('también falla si la ruta está guardada en una constante del archivo', () => {
    const { fallas } = conCarpetaDeJuguete({ 'Constante.tsx': PANTALLA_NUEVA_CON_CONSTANTE });
    expect(fallas.some((f) => f.includes('se descarta'))).toBe(true);
  });

  it('una pantalla nueva que sí avisa pasa', () => {
    const buena = [
      "import { avisarSiSeQuitoElDescuento } from '~/venta/avisar-descuento-quitado';",
      'export async function bien(): Promise<void> {',
      "  const hecho = await invocarComando('/api/venta/agregar-linea', {});",
      '  avisarSiSeQuitoElDescuento(hecho);',
      '}',
      '',
    ].join('\n');
    expect(conCarpetaDeJuguete({ 'Buena.tsx': buena }).fallas).toEqual([]);
  });

  it('un comando nuevo que devuelve descuentoQuitado obliga a poner su ruta en este contrato', () => {
    const conDescuento = readdirSync(RAIZ_APP, { withFileTypes: true, recursive: true })
      .filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.includes('.test.'))
      .map((e) => join(e.parentPath, e.name))
      .filter((ruta) => sinComentarios(readFileSync(ruta, 'utf8')).includes('descuentoQuitado'))
      .map((ruta) => ruta.slice(RAIZ_APP.length + 1).replaceAll('\\', '/'))
      .sort();
    expect(conDescuento).toEqual([...ARCHIVOS_DE_COMANDOS_CON_DESCUENTO_QUITADO].sort());
  });

  it('el aviso sale de UN solo sitio: el almacén de avisos, que lo deja mientras aplica', () => {
    const ayudante = sinComentarios(
      readFileSync(join(RAIZ_WEB, 'src', 'venta', 'avisar-descuento-quitado.ts'), 'utf8'),
    );
    expect(ayudante).not.toMatch(/duration|setTimeout|sonner/);
    expect(ayudante).toContain('avisoDelDescuentoQuitado(');
  });
});
