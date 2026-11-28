export interface FuncionDeCatalogo {
  readonly id: string;
  readonly nombre: string;
  readonly etapa: string;
  readonly prs: readonly string[];
  readonly clase: string;
  readonly giros: readonly string[];
  readonly que_hace: string;
  readonly rutas: readonly string[];
  readonly pruebas: readonly string[];
  readonly migraciones: readonly string[];
  readonly paquete_o_interruptor: string;
  readonly politica: string | null;
  readonly dinero_permisos_seguridad: boolean;
  readonly riesgo_multigiro: boolean;
}

export interface CatalogoRenderizado {
  readonly texto: string;
  readonly sustituciones: number;
}

export interface ResultadoDeSustitucion {
  readonly texto: string;
  readonly n: number;
}

export const SUSTITUTO: string;
export const NOMBRES_DEL_CLIENTE: readonly RegExp[];
export function sustituirNombre(
  texto: string,
  expresiones?: readonly RegExp[],
): ResultadoDeSustitucion;
export function renderizarCatalogo(
  funciones: readonly FuncionDeCatalogo[],
  expresiones?: readonly RegExp[],
): CatalogoRenderizado;
export function comprobarArchivo(ruta: string, texto: string): boolean;
