import 'server-only';

import { leerEsDePlataforma } from './plataforma.ts';

/**
 * LOS BOTONES DE MANTENIMIENTO EN LA SESIÓN (DP-12.1 · PAR-2 H-009).
 *
 * `es_plataforma` es un RÓTULO que la pantalla usa para enseñar o esconder los botones que borran
 * en masa; la barrera de verdad es `exigirPlataforma`, que el servidor vuelve a exigir dentro de
 * cada comando de mantenimiento, con el ámbito de la sesión y sin leer este campo (R11). Y allí mismo
 * (H-032) se niega una sesión delegada o la de un espejo, aunque el empleo tenga la marca.
 *
 * El mantenimiento no se hace desde un espejo: en una sesión del modo presentación (el contexto
 * espejo del negocio) o delegada (el dueño general trabajando en otro negocio) el rótulo es siempre
 * `false`. Las dos rutas que lo calculan —la que abre la sesión (`/api/auth/entrar`) y la que la
 * describe al recargar (`/api/catalogo/sesion`)— pasan por aquí, para que digan lo mismo.
 */
export interface ContextoDeLaSesion {
  /** La sesión trabaja en el espejo de la presentación. */
  readonly enPresentacion: boolean;
  /** La sesión es de un contexto delegado por el dueño general (otro negocio, u otro modelo). */
  readonly delegada: boolean;
}

/** ¿Este contexto puede siquiera mostrar los botones de mantenimiento? */
export function contextoQueMuestraMantenimiento(contexto: ContextoDeLaSesion): boolean {
  return !contexto.enPresentacion && !contexto.delegada;
}

/**
 * El `es_plataforma` de una sesión. Falla cerrado: en un espejo o en una sesión delegada no se
 * pregunta siquiera a la base. `leer` se inyecta sólo para las pruebas.
 */
export async function esDePlataformaEnLaSesion(
  contexto: ContextoDeLaSesion,
  organizacionId: string,
  empleoId: string,
  leer: (organizacionId: string, empleoId: string) => Promise<boolean> = leerEsDePlataforma,
): Promise<boolean> {
  if (!contextoQueMuestraMantenimiento(contexto)) return false;
  return leer(organizacionId, empleoId);
}
