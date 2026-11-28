import { folioVisible, type ConFolios } from '@morphiqpos/domain/venta';

/** El turno tal como lo sirve el puente (`CorteCaja`): su serie interna y su consecutivo. */
export interface TurnoConFolio {
  readonly serie?: string | null;
  readonly folio: string | null;
}

/**
 * El folio de un turno de cafetería como se lee en el historial. Vacío si aún no tiene.
 * Sin prefijo dice lo de siempre: el número a secas, sin la serie interna.
 */
export function folioDelTurno(turno: TurnoConFolio, config: ConFolios | null): string {
  return folioVisible(turno.serie, turno.folio, config, 'numero');
}
