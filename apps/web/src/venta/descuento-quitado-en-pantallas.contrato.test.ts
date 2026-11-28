import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2 · H-029 · NINGUNA PANTALLA DESCARTA LA RESPUESTA DE UN COMANDO QUE PUEDE QUITAR EL DESCUENTO.
 *
 * `venta.agregar_linea`, `quitar_linea`, `cambiar_cantidad`, `cafeteria.agregar_bebida`,
 * `ferreteria.agregar_partida`, `restaurante.enviar_pedido`, `agregar_en_caja`, `anular_linea`,
 * `unir_mesas` y `agregar_a_la_union` pueden devolver `descuentoQuitado`. Este contrato recorre
 * CADA llamada a esas rutas en las pantallas y exige que la respuesta se guarde en una variable y
 * se pase a `avisarSiSeQuitoElDescuento` en esa misma función. Sin comentarios; validado mutando
 * el archivo real (quitar la llamada, o descartar la respuesta, lo pone en rojo).
 *
 * Sin llamada de pantalla, y por qué (la lista completa, para que nadie la rehaga):
 *  · Mostrador de abarrotes, cafetería y ferretería: arman la orden en el SERVIDOR sobre un borrador
 *    recién vaciado (`servidor/carrito-de-mostrador.ts`): no hay descuento que quitar.
 *  · `ferreteria.agregar_partida`: ninguna pantalla la llama (la ferretería cobra por mostrador).
 */

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const leer = (...ruta: string[]): string =>
  sinComentarios(readFileSync(join(__dirname, '..', '..', ...ruta), 'utf8'));

interface Pantalla {
  readonly nombre: string;
  readonly archivo: readonly string[];
  /** Lo que identifica la llamada en el código: la ruta, o la constante que la guarda. */
  readonly marca: string;
  readonly llamadas: number;
}

const PANTALLAS: readonly Pantalla[] = [
  {
    nombre: 'mostrador POS: cambiar cantidad',
    archivo: ['heredado', 'pages', 'POS.jsx'],
    marca: "'/api/venta/cambiar-cantidad'",
    llamadas: 2,
  },
  {
    nombre: 'mostrador POS: agregar línea',
    archivo: ['heredado', 'pages', 'POS.jsx'],
    marca: "'/api/venta/agregar-linea'",
    llamadas: 3,
  },
  {
    nombre: 'mostrador POS: quitar línea y limpiar',
    archivo: ['heredado', 'pages', 'POS.jsx'],
    marca: "'/api/venta/quitar-linea'",
    llamadas: 2,
  },
  {
    nombre: 'cafetería: la bebida con opciones',
    archivo: ['src', 'cafeteria', 'OpcionesDeLaBebida.tsx'],
    marca: 'RUTA_AGREGAR,',
    llamadas: 1,
  },
  {
    nombre: 'restaurante, mesero (mesa activa): enviar a cocina',
    archivo: ['src', 'restaurante', 'MesaActiva.tsx'],
    marca: "'/api/restaurante/enviar-pedido'",
    llamadas: 1,
  },
  {
    nombre: 'restaurante, mesero (heredado): enviar a cocina',
    archivo: ['heredado', 'pages', 'Mesero.jsx'],
    marca: "'/api/restaurante/enviar-pedido'",
    llamadas: 1,
  },
  {
    nombre: 'restaurante, caja: agregar a la cuenta que se cobra',
    archivo: ['heredado', 'components', 'caja', 'ParaLlevarDialog.jsx'],
    marca: "'/api/restaurante/agregar-en-caja'",
    llamadas: 1,
  },
  {
    nombre: 'restaurante: quitar un platillo',
    archivo: ['src', 'restaurante', 'AnularLineaDialog.tsx'],
    marca: "'/api/restaurante/anular-linea'",
    llamadas: 1,
  },
  {
    nombre: 'mapa de mesas: agregar mesas a un grupo',
    archivo: ['src', 'restaurante', 'unir-mesas', 'AgregarMesasDialog.tsx'],
    marca: "'/api/restaurante/agregar-a-la-union'",
    llamadas: 1,
  },
  {
    nombre: 'mapa de mesas: unir mesas',
    archivo: ['src', 'restaurante', 'unir-mesas', 'UnirMesasEnElMapa.tsx'],
    marca: "'/api/restaurante/unir-mesas'",
    llamadas: 1,
  },
];

/** Los índices de cada aparición de `marca` como argumento de una llamada. */
function apariciones(fuente: string, marca: string): number[] {
  const indices: number[] = [];
  for (let i = fuente.indexOf(marca); i !== -1; i = fuente.indexOf(marca, i + 1)) indices.push(i);
  return indices;
}

/** La variable donde cae la respuesta: `const x = await …('ruta'` justo antes de la marca. */
function variableDeLaRespuesta(fuente: string, indice: number): string | null {
  const antes = fuente.slice(Math.max(0, indice - 220), indice);
  const hallada = /(?:const|let)\s+(\w+)\s*=\s*await\s+[\w.]+(?:<[^>]*>)?\(\s*(?:\n\s*)?$/.exec(
    antes,
  );
  return hallada?.[1] ?? null;
}

describe('el aviso del descuento quitado: ninguna respuesta se descarta', () => {
  it.each(PANTALLAS)('$nombre', ({ archivo, marca, llamadas }) => {
    const fuente = leer(...archivo);
    const sitios = apariciones(fuente, marca);
    expect(sitios).toHaveLength(llamadas);
    for (const sitio of sitios) {
      const variable = variableDeLaRespuesta(fuente, sitio);
      expect(
        variable,
        `la respuesta de ${marca} (posición ${String(sitio)}) se descarta`,
      ).not.toBeNull();
      // Avisa con LA respuesta de esa llamada, un poco más abajo y antes de la siguiente.
      const resto = fuente.slice(sitio, sitio + 2500);
      expect(resto).toContain(`avisarSiSeQuitoElDescuento(${variable ?? ''})`);
    }
    expect(fuente).toMatch(
      /import \{[^}]*avisarSiSeQuitoElDescuento[^}]*\} from '~\/venta\/avisar-descuento-quitado'/,
    );
  });

  it('el aviso sale de UN solo sitio: sonner, con el aviso que se queda hasta cerrarse', () => {
    const ayudante = leer('src', 'venta', 'avisar-descuento-quitado.ts');
    expect(ayudante).toMatch(/duration:\s*Number\.POSITIVE_INFINITY/);
    expect(ayudante).toMatch(/closeButton:\s*true/);
    expect(ayudante).toContain('avisoDelDescuentoQuitado(');
  });
});
