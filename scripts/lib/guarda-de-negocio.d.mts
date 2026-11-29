/** Los tipos de la guarda única de los guiones que escriben en una base (`guarda-de-negocio.mjs`). */
export declare const CLASES_DE_NEGOCIO: readonly string[];

export declare class ErrorDeGuarda extends Error {
  readonly codigo: string;
  constructor(codigo: string, mensaje: string);
}

export interface BanderasDeGuion {
  org: string | null;
  aplicar: boolean;
  ensayo: boolean;
  confirmo: string[];
  negocioId: string | null;
  persona: string | null;
  perfil: string | null;
  negocioEnArranque: string | null;
  repetidas: string[];
  entorno: string | null;
  ayuda: boolean;
  prohibidas: string[];
}

export interface NegocioDeGuarda {
  readonly id: string;
  readonly slug: string;
  readonly nombre?: string;
  readonly giro?: string;
}

export interface DefinicionDeGuion {
  readonly nombre: string;
  readonly clases: readonly string[];
  readonly destruyeDinero?: boolean;
  readonly exigeNegocioId?: boolean;
  readonly exigeNegocioIdEnReal?: boolean;
  readonly uso?: string;
}

export type VeredictoDeGuarda =
  | { ok: true; aplicar: boolean }
  | { ok: false; codigo: string; mensaje: string };

export declare function leerBanderas(argv: readonly string[]): BanderasDeGuion;
export declare function clasificarNegocio(
  negocio: NegocioDeGuarda,
  listas: {
    readonly DEMOS: readonly NegocioDeGuarda[];
    readonly NEGOCIOS_REALES: readonly NegocioDeGuarda[];
    readonly NEGOCIOS_EN_ARRANQUE?: readonly NegocioDeGuarda[];
  },
  declaracion?: { readonly declarado?: string | null; readonly baseLocal?: boolean },
): { clase: 'demo' | 'real' | 'nuevo' | 'desconocido'; incoherencia: string | null };
export declare function textoDeUso(guion: DefinicionDeGuion): string;
export declare function evaluarGuarda(entrada: {
  guion: DefinicionDeGuion;
  banderas: BanderasDeGuion;
  negocio: NegocioDeGuarda | null;
  clase: string;
  incoherencia: string | null;
  opera: boolean;
}): VeredictoDeGuarda;
export declare function describirNegocio(entrada: {
  negocio: NegocioDeGuarda & { nombre: string; giro: string };
  clase: string;
  conteos: { ventas: number; cajas: number; personas: number };
  base: string;
  aplicar: boolean;
  guion: DefinicionDeGuion;
}): string[];
export declare function correrGuion(
  guion: DefinicionDeGuion,
  trabajo: (contexto: { clase: string }) => Promise<void>,
  opciones?: { argv?: readonly string[]; guardaDeBase?: () => unknown },
): Promise<void>;
export declare function operaYa(
  exigirQueNoOpere: () => Promise<void>,
  claseDeDominio: new (...args: never[]) => Error,
): Promise<boolean>;
export declare function actuarComo(
  db: unknown,
  negocio: NegocioDeGuarda,
  persona: string | null | undefined,
): Promise<{
  organizacionId: string;
  sucursalId: string;
  terminalId: null;
  identidadId: string;
  empleoId: string;
  rol: 'dueno';
}>;
export declare function actuarComoPlataforma(
  db: unknown,
  negocio: NegocioDeGuarda,
  persona: string | null | undefined,
): ReturnType<typeof actuarComo>;
