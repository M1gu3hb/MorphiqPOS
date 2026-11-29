/** Los tipos de `lectura-segura.mjs`, para que los guiones y sus pruebas no lean `any`. */

export declare const PUERTO_DEL_POOLER_DE_TRANSACCION: '6543';

/** El destino RESULTANTE de una cadena: lo que el driver va a usar, sin credenciales. */
export interface DestinoDeLaBase {
  readonly host: string;
  readonly port: string;
  readonly usuario: string;
  readonly baseDeDatos: string;
  /** `host:puerto/base`, sin credenciales: lo que un guion imprime como «Base». */
  readonly etiqueta: string;
  /** La cadena tal cual (lleva la contraseña): no se enumera, no sale en un `JSON.stringify`. */
  readonly cadena: string;
}

export interface DestinoPermitido extends DestinoDeLaBase {
  readonly origen: 'local' | 'maestro';
}

type Entorno = Readonly<Record<string, string | undefined>>;

export declare function exigirConexionDirecta(
  cadena: string | undefined,
  entorno?: Entorno,
): DestinoDeLaBase;

export interface ClienteQueLee {
  query(texto: string): Promise<unknown>;
}

export declare function leerEnSoloLectura<C extends ClienteQueLee, T>(
  cliente: C,
  leer: (cliente: C) => Promise<T>,
  opciones?: { readonly aislamiento?: 'read committed' | 'repeatable read' },
): Promise<T>;

export declare function nombraAlProyecto(cadena: string, ref: string): boolean;

export declare function exigirBaseQueSePuedeTocar(
  cadena: string | undefined,
  entorno?: Entorno,
): DestinoPermitido;

/** Imprime `Base: host:puerto/base` (sin credenciales) antes de tocar la base. */
export declare function decirLaBase(destino: { readonly etiqueta: string }): void;

/** Imprime `Base: proyecto vinculado del maestro (<ref>)` antes de lanzar la CLI. */
export declare function decirElProyectoVinculado(ref: string): void;

/** El almacén de archivos aprobado (PAR-2.L8C · L8F-1). */
export interface AlmacenPermitido {
  readonly origen: 'local' | 'maestro';
  readonly proyecto: string | undefined;
  /** El endpoint exacto que se usa para conectar. */
  readonly endpoint: string;
  /** `<ref>.supabase.co` o `host:puerto`: lo que un guion imprime. */
  readonly etiqueta: string;
}

export declare function exigirAlmacenPermitido(
  endpoint: string | undefined,
  base: { readonly origen: 'local' | 'maestro'; readonly etiqueta: string },
): AlmacenPermitido;

export declare function decirElAlmacen(almacen: { readonly etiqueta: string }): void;

/** Niega (lanza) si lo de `otro` no es del mismo proyecto que la base aprobada. */
export declare function exigirMismoProyectoQueLaBase(
  nombre: string,
  otro: { readonly origen: 'local' | 'maestro'; readonly etiqueta: string },
  base: { readonly origen: 'local' | 'maestro'; readonly etiqueta: string },
): void;
