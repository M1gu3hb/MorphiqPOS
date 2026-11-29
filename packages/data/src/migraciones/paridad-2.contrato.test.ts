import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { leerMigraciones } from './lectura.ts';

/**
 * PAR-2 · LAS MIGRACIONES QUE ENTRARON DE POS DON PONCHO SON LAS SUYAS, BYTE POR BYTE.
 *
 * El maestro y el restaurante de producción comparten el esquema: mismo número, mismo contenido, mismo hash en el
 * ledger (`_migraciones`). Eso es lo que deja mudar un negocio de una base a otra y comparar dos
 * bases con `verify:esquema`. Una migración «casi igual» con el mismo número rompería las dos
 * cosas sin avisar: aquí se fija el hash de cada una, que es el que guardó la base del restaurante de producción.
 *
 * Los hashes son los de `lectura.ts` sobre el repositorio del restaurante de producción `a6c2649` (los de la 186 y la 187 son
 * los que la PAR-1 dejó escritos en el documento de paridad de la PAR-1 (`docs/paridad/`)).
 *
 * ── La 188 no entra, y el número se queda vacío ──────────────────────────────────────────────
 * En el restaurante de producción la 188 apaga los tres negocios de demostración de la 042 cuando la base no tiene
 * más negocios que ésos. En una base nueva del maestro —la de la CI, la de quien desarrolla, la de
 * un cliente recién extraído— esa condición SE CUMPLE: apagaría los demos, que en el maestro son
 * el producto. No se trae una 188 «neutra» con otro contenido: el mismo número con otro hash es
 * peor que un hueco (el ejecutor acepta huecos; el restaurante de producción mismo salta la 198-200, 202 y 203).
 * Decisión A-61.
 *
 * Criterio de A-66: las migraciones del restaurante de producción son las de antes de la 900 y se fijan aquí por hash;
 * las propias del maestro son la 900 en adelante y se anotan en `PROPIAS_DEL_MAESTRO`.
 */

const CARPETA = fileURLToPath(new URL('./sql/', import.meta.url));

/**
 * ── Las propias del maestro: del 900 en adelante (decisión A-66) ─────────────────────────────
 * El restaurante de producción sigue numerando desde la 205. Las migraciones que sólo existen en el maestro se
 * numeran desde la 900, para que un mismo número nunca tenga dos contenidos. Cada una se anota aquí con su hash;
 * una migración sin anotar (una 901 que nadie declaró) pone esta prueba en rojo.
 */
const PROPIAS_DEL_MAESTRO: readonly (readonly [version: number, nombre: string, hash: string])[] = [
  [900, 'cerrar_funciones_de_paridad', '9f21728dfc5e5e1c'],
];

/** Desde aquí empiezan las propias del maestro. */
const PRIMERA_PROPIA_DEL_MAESTRO = 900;

const DE_LA_PARIDAD: readonly (readonly [version: number, nombre: string, hash: string])[] = [
  [186, 'pedido_compartido', '87b4fddc36c87efa'],
  [187, 'unir_mesas_desde_el_mapa', '280af1ec0f6a38af'],
  [189, 'agotado_del_dia', 'e5f05c6206d71a8a'],
  [190, 'search_path_lealtad', 'ff2966e7c8735d27'],
  [191, 'numero_para_llevar', '1d089686fecb2aec'],
  [192, 'opciones_con_precio_y_menu', 'ae22afe7726cbffe'],
  [193, 'lugar_de_caja', '7ccb5341a7117b9b'],
  [194, 'telefono_del_pedido_para_llevar', 'fa7a7c85fa2f215e'],
  [195, 'costo_exacto_del_insumo', 'e624a2abbd746cca'],
  [196, 'orden_de_los_productos', '95b28562afe3033b'],
  [197, 'entrega_de_propina_desde_la_caja', 'b941e43e6400096b'],
  [201, 'mesa_de_origen_del_renglon', '94eb7b005cb8c22e'],
  [204, 'copia_cifrada_del_pin', '9b1c2aab9367d3e1'],
];

/** Los números que el restaurante de producción usó y el maestro deja vacíos a propósito, o que nadie usó. */
const HUECOS_A_PROPOSITO = [188, 198, 199, 200, 202, 203];

describe('PAR-2 · las migraciones compartidas con el restaurante de producción', () => {
  const migraciones = leerMigraciones(CARPETA);
  const porVersion = new Map(migraciones.map((m) => [m.version, m]));

  it.each(DE_LA_PARIDAD)(
    'la %i (%s) es la del restaurante de producción, byte por byte',
    (version, nombre, hash) => {
      const migracion = porVersion.get(version);
      expect(migracion?.nombre).toBe(nombre);
      expect(migracion?.hash).toBe(hash);
    },
  );

  it('la 188 del restaurante de producción no existe en el maestro: apagaría los demos de una base nueva', () => {
    expect(porVersion.has(188)).toBe(false);
  });

  it.each(PROPIAS_DEL_MAESTRO)(
    'la %i (%s) es propia del maestro y su hash es el anotado',
    (version, nombre, hash) => {
      expect(version).toBeGreaterThanOrEqual(PRIMERA_PROPIA_DEL_MAESTRO);
      const migracion = porVersion.get(version);
      expect(migracion?.nombre).toBe(nombre);
      expect(migracion?.hash).toBe(hash);
    },
  );

  it('de la 186 en adelante no hay más migraciones que las de las dos listas, ni un número de los huecos', () => {
    const delRestaurante = migraciones
      .filter((m) => m.version >= 186 && m.version < PRIMERA_PROPIA_DEL_MAESTRO)
      .map((m) => m.version);
    expect(delRestaurante).toEqual(DE_LA_PARIDAD.map(([version]) => version));
    const delMaestro = migraciones
      .filter((m) => m.version >= PRIMERA_PROPIA_DEL_MAESTRO)
      .map((m) => m.version);
    expect(delMaestro).toEqual(PROPIAS_DEL_MAESTRO.map(([version]) => version));
    for (const hueco of HUECOS_A_PROPOSITO)
      expect(porVersion.has(hueco), String(hueco)).toBe(false);
  });
});
