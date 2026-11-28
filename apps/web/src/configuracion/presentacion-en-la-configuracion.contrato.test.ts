import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { sinComentarios } from './inventario/escanear.ts';
import {
  SECCIONES,
  TARJETAS,
  destinoDeLaUrl,
  laVe,
  seccionAMostrar,
  seccionesVisibles,
  tarjetasDe,
  type QuienMira,
} from './secciones.ts';

/**
 * PAR-2 · H-010 · LA SECCIÓN «PRESENTACIÓN» VUELVE A LA CONFIGURACIÓN.
 *
 * Al traer la Configuración por secciones, la pestaña «Presentación» del maestro (el modo
 * presentación: elegir un modelo de negocio y mostrarlo con sus datos) quedó fuera, y sin ella el
 * modo presentación no se alcanzaba desde ninguna pantalla. Esta prueba ata: que la sección
 * exista, que la pinte `Configuracion.jsx`, que sólo la vea quien la veía (el rol administrador)
 * y que el enlace de antes (`?tab=presentacion`) siga sirviendo para siempre.
 */

const RAIZ = fileURLToPath(new URL('../../../..', import.meta.url));
const pantalla = sinComentarios(
  readFileSync(join(RAIZ, 'apps/web/heredado/pages/Configuracion.jsx'), 'utf8'),
);

const quien = (parte: Partial<QuienMira>): QuienMira => ({
  puesto: 'dueno',
  tieneMesas: true,
  rolAdministrador: true,
  esPlataforma: false,
  paquete: 'tienda',
  ...parte,
});

describe('la sección «Presentación» de la Configuración', () => {
  it('existe, con una sola tarjeta que es PresentacionDelDueno', () => {
    expect(SECCIONES.some((s) => s.id === 'presentacion' && s.nombre === 'Presentación')).toBe(
      true,
    );
    const tarjetas = TARJETAS.filter((t) => t.seccion === 'presentacion');
    expect(tarjetas.map((t) => t.componente)).toEqual(['PresentacionDelDueno']);
    // El modo presentación no guarda en `configuracion.valores`: tiene su propia ruta.
    expect(tarjetas[0]?.guarda).toEqual([]);
  });

  it('Configuracion.jsx la pinta con la configuración del negocio', () => {
    const id = TARJETAS.find((t) => t.componente === 'PresentacionDelDueno')?.id ?? '(sin tarjeta)';
    expect(pantalla).toContain(
      "import { PresentacionDelDueno } from '~/configuracion/PresentacionDelDueno'",
    );
    expect(pantalla).toContain(`'${id}': () => <PresentacionDelDueno cfg={cfg} />`);
  });

  it('sólo la ve el rol administrador, igual que la pestaña de antes', () => {
    const tarjeta = TARJETAS.find((t) => t.componente === 'PresentacionDelDueno');
    expect(tarjeta).toBeDefined();
    if (tarjeta === undefined) return;
    expect(laVe(tarjeta, quien({ rolAdministrador: true }))).toBe(true);
    for (const puesto of ['dueno', 'administrador', 'gerente', 'cajero', 'mesero']) {
      expect(laVe(tarjeta, quien({ puesto, rolAdministrador: false })), puesto).toBe(false);
    }
    // No depende de la plataforma, el paquete ni las mesas.
    expect(
      laVe(tarjeta, quien({ esPlataforma: true, paquete: 'restaurante', tieneMesas: false })),
    ).toBe(true);
  });

  it('quien no la ve no la tiene en la lista, y quien sí la ve la tiene', () => {
    expect(seccionesVisibles(quien({ rolAdministrador: true })).map((s) => s.id)).toContain(
      'presentacion',
    );
    expect(seccionesVisibles(quien({ rolAdministrador: false })).map((s) => s.id)).not.toContain(
      'presentacion',
    );
    expect(tarjetasDe('presentacion', quien({ rolAdministrador: false }))).toEqual([]);
  });
});

describe('el enlace de antes `?tab=presentacion`', () => {
  it('lleva a la sección Presentación', () => {
    expect(destinoDeLaUrl('?tab=presentacion')).toEqual({ seccion: 'presentacion', ancla: null });
    expect(destinoDeLaUrl('?seccion=presentacion').seccion).toBe('presentacion');
  });

  it('a quien no la ve no le abre nada nuevo: cae en lo primero que ve', () => {
    const cajero = quien({ puesto: 'cajero', rolAdministrador: false });
    const visibles = seccionesVisibles(cajero);
    expect(seccionAMostrar(destinoDeLaUrl('?tab=presentacion'), visibles)).toBe(visibles[0]?.id);
  });
});

/**
 * H-022 · LA PANTALLA CALCULA «ES ADMINISTRADOR» DEL ROL REAL.
 *
 * Las pruebas de arriba fabrican un `quien` a mano: no ven si `Configuracion.jsx` lo arma bien.
 * Con `rolAdministrador: true` (o el rol al revés) cualquiera veía la sección y su pestaña con
 * todo en verde. Aquí se ata la línea de la pantalla, sin comentarios.
 */
describe('Configuracion.jsx arma «rolAdministrador» con el rol de la sesión', () => {
  const lineas = pantalla.split(/\r?\n/).map((linea) => linea.trim());

  it("lo calcula con posUser?.rol === 'administrador', tal cual", () => {
    expect(lineas.filter((l) => l.startsWith('rolAdministrador'))).toEqual([
      "rolAdministrador: posUser?.rol === 'administrador',",
    ]);
  });

  it('las secciones visibles salen de ese mismo `quien`', () => {
    expect(lineas).toContain('const visibles = seccionesVisibles(quien);');
  });
});
