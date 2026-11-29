import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * PAR-2 · L9C-1 · EL PORTAL QR NO ENSEÑA LA SALA A QUIEN NO LA TIENE.
 *
 * `restaurante.rotar_qr` y las solicitudes de comensales (`atender_solicitud`, `limpiar_solicitudes`,
 * `vaciar_solicitudes`) sólo contestan a la plantilla restaurante. El portal QR existe en las cinco
 * (menú), así que las pestañas «Mesas QR» y «Solicitudes» salen sólo si el negocio tiene el módulo
 * `mesas`, el mismo concepto que usa la Caja para ofrecer el «Para llevar».
 *
 * Contrato por mutación: se afirma sobre el JSX (sin comentarios) que cada pestaña y su contenido
 * llevan la guarda, y que la pestaña inicial no es una que pueda no existir.
 */
const FUENTE = readFileSync(resolve(__dirname, '../../heredado/pages/PortalQR.jsx'), 'utf8')
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

describe('Portal QR · pestañas de sala', () => {
  it('declara si el negocio tiene sala con el módulo mesas', () => {
    expect(FUENTE).toMatch(/canAccessModule\(\s*'mesas'\s*,\s*paquete_modo\s*\)/);
  });

  for (const pestana of ['mesas', 'solicitudes']) {
    it(`la pestaña ${pestana} y su contenido sólo salen con sala`, () => {
      const gatillo = new RegExp(
        String.raw`\{\s*conSala\s*&&\s*\(?\s*<TabsTrigger\s+value="${pestana}"`,
      );
      const contenido = new RegExp(
        String.raw`\{\s*conSala\s*&&\s*\(?\s*<TabsContent\s+value="${pestana}"`,
      );
      expect(FUENTE).toMatch(gatillo);
      expect(FUENTE).toMatch(contenido);
    });
  }

  it('la pestaña inicial depende de la sala: el menú si no la hay', () => {
    expect(FUENTE).toMatch(/<Tabs\s+defaultValue=\{conSala\s*\?\s*'mesas'\s*:\s*'menu'\}/);
  });
});
