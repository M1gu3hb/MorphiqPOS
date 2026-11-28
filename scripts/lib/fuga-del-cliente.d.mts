/** Los tipos del analizador de la fuga del cliente (`fuga-del-cliente.mjs`), para sus pruebas. */
export interface ReglaDeFuga {
  readonly id: string;
  readonly nombre: string;
  readonly alcance: 'todo' | 'produccion';
  readonly regex: RegExp;
  readonly soloCodigo?: boolean;
}

export interface ArchivoAnalizado {
  readonly ruta: string;
  readonly texto: string;
}

export interface HallazgoDeFuga {
  readonly ruta: string;
  readonly regla: string;
  readonly cuenta: number;
  readonly ejemplo: string;
}

export interface ExcepcionDeFuga {
  readonly archivo: string;
  readonly regla: string;
  readonly maximo: number;
  readonly porque: string;
}

export const EXENTOS_DE_RAIZ: readonly RegExp[];
export const REGLAS: readonly ReglaDeFuga[];
export function esDeProduccion(ruta: string): boolean;
export function esLineaDeComentario(linea: string): boolean;
export function contarLineas(texto: string, regex: RegExp, soloCodigo?: boolean): number;
export function analizar(
  archivos: readonly ArchivoAnalizado[],
  reglas?: readonly ReglaDeFuga[],
): HallazgoDeFuga[];
export function juzgar(
  hallazgos: readonly HallazgoDeFuga[],
  excepciones: readonly ExcepcionDeFuga[],
): string[];
