/** Los tipos del analizador de la fuga del cliente (`fuga-del-cliente.mjs`), para sus pruebas. */
export interface ReglaDeFuga {
  readonly id: string;
  readonly nombre: string;
  readonly alcance: 'todo' | 'superficie';
  readonly regex: RegExp;
  readonly soloCodigo?: boolean;
  readonly normaliza?: boolean;
  readonly enNombre?: boolean;
}

export interface HistoricoDeFuga {
  readonly ruta?: string;
  readonly prefijo?: string;
  readonly sinCodigo?: boolean;
  readonly reglas: 'todas' | readonly string[];
  readonly porque: string;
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

export const HISTORICOS: readonly HistoricoDeFuga[];
export const REGLAS: readonly ReglaDeFuga[];
export function esDeProduccion(ruta: string): boolean;
export function contarCoincidencias(texto: string, regla: ReglaDeFuga, ruta?: string): number;
export function esSuperficieVigilada(ruta: string): boolean;
export function normalizar(texto: string): string;
export function analizar(
  archivos: readonly ArchivoAnalizado[],
  reglas?: readonly ReglaDeFuga[],
): HallazgoDeFuga[];
export function juzgar(
  hallazgos: readonly HallazgoDeFuga[],
  excepciones: readonly ExcepcionDeFuga[],
): string[];
