import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

/**
 * PAR-2 · L10B · H-033 (H7 del revisor) · el flujo de CI no pide más permisos de los que usa.
 *
 * Sin `permissions:` el `GITHUB_TOKEN` de cada trabajo sale con los permisos por omisión del
 * repositorio (que pueden ser de escritura). Ningún paso del flujo escribe en el repositorio, en
 * las incidencias ni en los paquetes: sólo lee el código y sube artefactos (que no usa el token).
 */
interface Flujo {
  readonly permissions?: Record<string, string>;
  readonly jobs: Record<string, { readonly permissions?: Record<string, string> }>;
}

const flujo = parse(
  readFileSync(
    join(resolve(__dirname, '..', '..'), '.github', 'workflows', 'verificar.yml'),
    'utf8',
  ),
) as Flujo;

describe('permisos del flujo de verificación', () => {
  it('el archivo sigue parseando y trae sus trabajos', () => {
    expect(Object.keys(flujo.jobs).length).toBeGreaterThanOrEqual(9);
  });

  it('declara en la raíz sólo lectura del contenido', () => {
    expect(flujo.permissions).toEqual({ contents: 'read' });
  });

  it('ningún trabajo pide más que eso', () => {
    for (const [nombre, trabajo] of Object.entries(flujo.jobs)) {
      expect(trabajo.permissions, nombre).toBeUndefined();
    }
  });
});
