/** Los tipos de `particion-de-migraciones.mjs`, para que sus pruebas no lean `any`. */
export interface MigracionConVersion {
  readonly version: number;
}

export interface Particion<T extends MigracionConVersion> {
  /** Las que producción ya tiene: se aplican antes de cargar el respaldo. */
  readonly base: readonly T[];
  /** Las que producción todavía no tiene: son las que se ensayan. */
  readonly pendientes: readonly T[];
  /** Versiones registradas en producción que ya no están en disco (el ensayo no puede reproducirlas). */
  readonly sinArchivo: readonly number[];
}

export function versionesHasta(
  enDisco: readonly MigracionConVersion[],
  frontera: number,
): Set<number>;

export function particionarMigraciones<T extends MigracionConVersion>(
  enDisco: readonly T[],
  aplicadas: ReadonlySet<number>,
): Particion<T>;
