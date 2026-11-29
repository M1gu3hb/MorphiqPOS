/**
 * QUÉ MIGRACIONES YA TIENE PRODUCCIÓN Y CUÁLES FALTAN, para el ensayo con datos.
 *
 * Se parte por EL CONJUNTO de versiones del registro, no por su máximo. Con un máximo, «lo aplicado es todo lo
 * menor o igual» deja de ser cierto en cuanto el maestro numera aparte (A-66): con la 900 aplicada, una 205 del
 * cliente de origen que llegue después se vería como ya aplicada y el ensayo no la ensayaría. El ejecutor de
 * verdad (`ejecutor.ts`) y `verificar-acople.mjs` ya comparan por conjunto; el ensayo tiene que hacer lo mismo.
 */

/** Las versiones de disco menores o iguales a `frontera`: el conjunto «aplicado» cuando se fuerza una frontera a mano. */
export function versionesHasta(enDisco, frontera) {
  return new Set(enDisco.filter((m) => m.version <= frontera).map((m) => m.version));
}

/** Parte lo que hay en disco en las que producción ya tiene (`base`) y las que no (`pendientes`), en el orden de disco. */
export function particionarMigraciones(enDisco, aplicadas) {
  const base = enDisco.filter((m) => aplicadas.has(m.version));
  const pendientes = enDisco.filter((m) => !aplicadas.has(m.version));
  const enDiscoVersiones = new Set(enDisco.map((m) => m.version));
  const sinArchivo = [...aplicadas].filter((v) => !enDiscoVersiones.has(v)).sort((a, b) => a - b);
  return { base, pendientes, sinArchivo };
}
