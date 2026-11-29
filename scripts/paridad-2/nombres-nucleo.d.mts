export interface ParDeNombres {
  readonly de: string;
  readonly a: string | null;
  readonly nota?: string;
}

export interface NombreSinPar {
  readonly de: string;
  readonly donde: string;
  readonly nota?: string;
}

export interface ExcepcionDeNombres {
  readonly archivo: string;
  readonly porque: string;
}

export interface TablaDeNombres {
  readonly seguros: readonly ParDeNombres[];
  readonly contexto: readonly ParDeNombres[];
  readonly sinPar: readonly NombreSinPar[];
  readonly excepciones: readonly ExcepcionDeNombres[];
}

export interface ReglasDeNombres {
  readonly seguros: readonly { readonly de: string; readonly a: string; readonly patron: RegExp }[];
  readonly buscar: readonly {
    readonly de: string;
    readonly patron: RegExp;
    readonly permitidoEn: string | null;
  }[];
  readonly excepciones: readonly ExcepcionDeNombres[];
}

export interface Hallazgo {
  readonly archivo: string;
  readonly linea: number;
  readonly nombre: string;
  readonly texto: string;
}

export function construirReglas(tabla: TablaDeNombres): ReglasDeNombres;
export function reemplazarSeguros(
  texto: string,
  reglas: ReglasDeNombres,
): { readonly texto: string; readonly cambios: number };
export function buscarNombres(
  texto: string,
  archivo: string,
  reglas: ReglasDeNombres,
): readonly Hallazgo[];
