/** Los tipos de la lectura de comandos y rutas de `verify:acople` (`comandos-conectados.mjs`). */
export const DECLARACION_DE_COMANDO: string;
export function quitarComentarios(texto: string): string;
export function quitarComentariosYCadenas(texto: string): string;
export function nombresImportadosYUsados(texto: string): Set<string>;
export function leerComandosYRutas(raiz: string): {
  comandos: Map<string, string>;
  importados: Set<string>;
};
