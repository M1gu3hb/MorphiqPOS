/** El código sin comentarios (los de bloque se vuelven espacios; los de línea, líneas vacías). */
export function sinComentarios(texto: string): string;

export interface VeredictoDeConexiones {
  /** El archivo abre una conexión (o llama a algo que la abre dentro de su guarda). */
  readonly abre: boolean;
  /** Si abre una conexión: la guarda se llama antes y con la misma cadena. */
  readonly ok: boolean;
  /** Por qué no, si `ok` es falso. */
  readonly razon: string;
}

/** Analiza el código de UN archivo: ¿abre una conexión y la guarda de la base la precede? */
export function analizarConexiones(fuente: string): VeredictoDeConexiones;
