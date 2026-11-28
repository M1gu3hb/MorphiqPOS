/**
 * PAR-2 · L6A-06..09 · EL AVISO DE «EL DESCUENTO SE QUITÓ»: su estado y cuándo deja de aplicar.
 *
 * Es un almacén mínimo (sin React) que lee `AvisoDeDescuentoQuitado.tsx`. El aviso:
 *  · se queda mientras aplica: ningún tiempo lo cierra;
 *  · se anuncia como ALERTA (`role="alert"`, `aria-live="assertive"`): el cobro depende de él;
 *  · se quita solo cuando ya no aplica: al cobrar o vaciar la venta, al cambiar de cuenta o de mesa,
 *    cuando se vuelve a aplicar un descuento (`alTerminarUnComando`, que llama `invocarComando`
 *    cuando un comando TERMINA bien), y al cambiar de usuario o cerrar sesión (el componente).
 */

/** La región viva: siempre montada y con `aria-live`, para que Radix no la esconda con un modal. */
export const REGION_DE_AVISOS = {
  role: 'alert',
  'aria-live': 'assertive',
  'aria-atomic': true,
} as const;

export const ETIQUETA_DE_LA_REGION_DE_AVISOS = 'Avisos';
export const ETIQUETA_DE_CERRAR_EL_AVISO = 'Cerrar aviso';

/** Los comandos tras los que el aviso ya no aplica: la cuenta se cobró, se vació o se descontó de nuevo. */
export const RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO: readonly string[] = [
  '/api/venta/cobrar',
  '/api/venta/cobrar-mostrador',
  '/api/venta/cobrar-cita',
  '/api/venta/crear-orden',
  '/api/venta/suspender',
  '/api/venta/suspender-mostrador',
  '/api/venta/en-espera',
  '/api/venta/retomar',
  '/api/venta/devolver-venta',
  '/api/venta/descuento-autorizado',
  '/api/restaurante/descontar-cuenta',
  '/api/restaurante/carrito-vaciar',
  '/api/restaurante/cancelar-orden',
  '/api/restaurante/liberar-mesa',
  '/api/restaurante/abrir-mesa',
  '/api/restaurante/cambiar-mesa',
  '/api/restaurante/separar-mesas',
];

interface Cuenta {
  readonly ordenId: string | null;
  readonly mesaId: string | null;
}

export interface Aviso {
  readonly texto: string;
  /** La cuenta sobre la que se dio el aviso (la de la última llamada que terminó). */
  readonly cuenta: Cuenta;
}

const SIN_CUENTA: Cuenta = { ordenId: null, mesaId: null };

let actual: Aviso | null = null;
let ultimaCuenta: Cuenta = SIN_CUENTA;
const oyentes = new Set<() => void>();

function avisarALosOyentes(): void {
  for (const oyente of oyentes) oyente();
}

export const leerAviso = (): Aviso | null => actual;

export function suscribirAlAviso(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** Pone el aviso (reemplaza el que hubiera: no se apilan). */
export function publicarAviso(texto: string): void {
  actual = { texto, cuenta: ultimaCuenta };
  avisarALosOyentes();
}

/** Lo quita. Idempotente. */
export function soltarAviso(): void {
  if (actual === null) return;
  actual = null;
  avisarALosOyentes();
}

function cuentaDe(entrada: unknown): Cuenta {
  if (typeof entrada !== 'object' || entrada === null) return SIN_CUENTA;
  const { ordenId, mesaId } = entrada as { readonly ordenId?: unknown; readonly mesaId?: unknown };
  return {
    ordenId: typeof ordenId === 'string' ? ordenId : null,
    mesaId: typeof mesaId === 'string' ? mesaId : null,
  };
}

const cambio = (antes: string | null, ahora: string | null): boolean =>
  antes !== null && ahora !== null && antes !== ahora;

/**
 * Lo llama `invocarComando` cuando un comando termina bien, ANTES de devolver la respuesta a la
 * pantalla (que es quien publica el aviso nuevo, si lo hay). Quita el aviso si el comando cierra o
 * rehace la cuenta, o si es de otra cuenta u otra mesa.
 */
export function alTerminarUnComando(ruta: string, entrada: unknown): void {
  const cuenta = cuentaDe(entrada);
  if (actual !== null) {
    const otraCuenta =
      cambio(actual.cuenta.ordenId, cuenta.ordenId) || cambio(actual.cuenta.mesaId, cuenta.mesaId);
    if (RUTAS_QUE_DEJAN_SIN_EFECTO_EL_AVISO.includes(ruta) || otraCuenta) soltarAviso();
  }
  if (cuenta.ordenId !== null || cuenta.mesaId !== null) ultimaCuenta = cuenta;
}
