import type { Giro } from '@morphiqpos/contracts';
import { DUENO_DE_DEMO } from '@morphiqpos/contracts/negocios/equipo';

import type { AparienciaGuardada } from '../configuracion/apariencia.ts';

/**
 * CÓMO ES UNA DEMOSTRACIÓN RECIÉN NACIDA · lo que el reseteo repone (bloque B.2 de la 2.4).
 *
 * El reseteo borraba ventas, catálogo e inventario y dejaba TODO lo demás como lo había
 * dejado la última prueba: el PIN que `humo-accesos` cambió, la credencial bloqueada por
 * intentos, el IVA que `humo-impuesto` movió, la plantilla que la suite cambió para
 * comparar vocabularios, el estilo que alguien probó en el selector y las terminales que
 * cada corrida de Playwright deja. La siguiente corrida —o la demostración delante de un
 * cliente— empezaba sobre eso.
 *
 * Aquí está escrito, en un solo sitio, a qué se devuelve cada cosa.
 */

/**
 * EL ESTILO DE CADA DEMO, con las perillas que el propio estilo declara en
 * `packages/ui/src/tokens/estilos.ts` (la prueba lo compara, para que no se desfasen).
 *
 *   · ferretería → TALLER · materiales de verdad, 56 px de control para el guante.
 *   · estética → CRISTAL · translúcido y caro.
 *   · tiendita → BLOQUE · feo y legible a propósito: la hora pico.
 *   · restaurante → NOCHE · para operar a oscuras.
 *   · cafetería → MORPHIQ · el base; alguna de las cinco tiene que enseñarlo.
 */
export const APARIENCIA_DE_DEMO: Readonly<Record<Giro, AparienciaGuardada>> = {
  ferreteria: {
    estilo: 'taller',
    densidad: 'guantes',
    redondeo: 'media',
    elevacion: 'doble-bisel',
    movimiento: 'normal',
  },
  estetica: {
    estilo: 'cristal',
    densidad: 'normal',
    redondeo: 'amplia',
    elevacion: 'sombra',
    movimiento: 'expresiva',
  },
  tienda: {
    estilo: 'bloque',
    densidad: 'guantes',
    redondeo: 'nula',
    elevacion: 'linea-dura',
    movimiento: 'sutil',
  },
  // `farmacia` no tiene demo propia (su modelo no está construido): si alguna vez se
  // resetea una, se pinta con el base.
  farmacia: {
    estilo: 'morphiq',
    densidad: 'normal',
    redondeo: 'media',
    elevacion: 'sombra',
    movimiento: 'normal',
  },
  restaurante: {
    estilo: 'noche',
    densidad: 'comoda',
    redondeo: 'media',
    elevacion: 'sombra',
    movimiento: 'sutil',
  },
  cafeteria: {
    estilo: 'morphiq',
    densidad: 'normal',
    redondeo: 'media',
    elevacion: 'sombra',
    movimiento: 'normal',
  },
};

/** El IVA de una demo: el general de México, incluido en el precio. */
export const IMPUESTO_DE_DEMO = { puntosBase: 1600, incluidoEnPrecio: true } as const;

/**
 * CUÁNTAS CAJAS ABRE CADA DEMO A LA VEZ (F-235, 179). Lo que dice el §8.1 de su
 * `02-DINERO-Y-CAJA`: la cafetería parte la fila en dos el fin de semana, con su fondo,
 * su arqueo y su corte cada una; el restaurante, la tienda, la ferretería y el salón
 * tienen un cajón. Una prueba que suba el cupo de otra demo queda deshecha al resetear.
 */
export function cajasSimultaneasDeDemo(giro: Giro): number {
  return giro === 'cafeteria' ? 2 : 1;
}

/**
 * QUIÉN ELIGE LA PROPINA EN LA DEMO DE RESTAURANTE (DP-21 · Bloque 4): también la mesera.
 *
 * Por omisión un negocio nace con comensales y Caja, sin mesero. La demo de restaurante enciende
 * además la casilla del mesero: las suites del día completo recorren a la mesera preguntando la
 * propina al pedir la cuenta, que sigue siendo una configuración válida, y con la casilla apagada
 * ese diálogo no existe. Lo de omisión —la Caja pregunta y el portal elige— lo prueban
 * `propinas/una-sola-verdad` y su e2e, que apaga esta casilla antes de empezar.
 *
 * SÓLO el restaurante la lleva (`propinaDeLaDemo`): ni la cafetería, ni la tienda, ni la
 * ferretería ni la estética tienen mesera que pregunte, y el reseteo no debe cambiarles lo que
 * tienen por omisión.
 */
export const PROPINA_DE_DEMO = { propina_la_elige_mesero: true } as const;

/** Lo de propina que el reseteo escribe en la configuración de la demo de ese giro. */
export function propinaDeLaDemo(giro: Giro): Readonly<Record<string, unknown>> {
  return giro === 'restaurante' ? { ...PROPINA_DE_DEMO } : {};
}

/**
 * Los topes de descuento por rol: los del sistema (`venta/topes-del-sistema.ts`), los mismos que
 * la migración 078 siembra para todo negocio. Se reponen porque un tope que no existe se lee
 * como CERO tras un reseteo.
 */
export { TOPES_DE_DESCUENTO } from '../venta/topes-del-sistema.ts';

/** El PIN del dueño de cada demo, el que pone `db:bootstrap` (ACCESOS-DEMO §2). */
export const PIN_DEL_DUENO_DE_DEMO: string = DUENO_DE_DEMO.pin;
