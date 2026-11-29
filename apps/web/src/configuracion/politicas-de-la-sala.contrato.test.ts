import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { TARJETAS, laVe, type QuienMira } from './secciones.ts';

/**
 * PO-25 y PO-01 · LAS DOS POLÍTICAS DE LA SALA EN CONFIGURACIÓN (contrato).
 *
 * Sólo el dueño y el administrador las ven; cada una pinta SU tarjeta, escribe con SU comando y
 * lee del servidor (no de una lista de giros a mano). Se valida mutando el código real.
 */

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), 'utf8');
const sinComentarios = (texto: string) =>
  texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const mira = (puesto: string | null, extra: Partial<QuienMira> = {}): QuienMira => ({
  puesto,
  tieneMesas: true,
  rolAdministrador: puesto === 'administrador',
  esPlataforma: false,
  paquete: 'restaurante',
  ...extra,
});

const tarjeta = (id: string) => {
  const t = TARJETAS.find((x) => x.id === id);
  if (t === undefined) throw new Error(`falta la tarjeta ${id}`);
  return t;
};

const MESERO = 'mesero-mueve-solo-sus-cuentas';
const CAJA = 'cajero-cancela-con-pin';

describe('las tarjetas de las políticas de la sala', () => {
  it('guardan su clave de configuración y la tarjeta existe una sola vez', () => {
    expect(tarjeta(MESERO).guarda).toEqual(['mesero_mueve_solo_sus_cuentas']);
    expect(tarjeta(CAJA).guarda).toEqual(['cajero_cancela_con_pin_de_gerente']);
    expect(TARJETAS.filter((t) => t.id === MESERO || t.id === CAJA)).toHaveLength(2);
  });

  it.each([MESERO, CAJA])('%s: sólo la ven el dueño y el administrador', (id) => {
    const t = tarjeta(id);
    for (const puesto of ['dueno', 'administrador'])
      expect(laVe(t, mira(puesto)), puesto).toBe(true);
    for (const puesto of ['gerente', 'cajero', 'mesero', 'cocina', 'almacen', null]) {
      expect(laVe(t, mira(puesto)), String(puesto)).toBe(false);
    }
  });

  it('la del mesero pide mesas; la de la caja, el restaurante', () => {
    expect(laVe(tarjeta(MESERO), mira('dueno', { tieneMesas: false }))).toBe(false);
    expect(laVe(tarjeta(CAJA), mira('dueno', { paquete: 'tienda' }))).toBe(false);
    expect(laVe(tarjeta(CAJA), mira('dueno', { tieneMesas: false }))).toBe(true);
  });
});

describe('la pantalla pinta, lee y escribe con lo que dice el servidor', () => {
  const pantalla = sinComentarios(leer('heredado/pages/Configuracion.jsx'));
  const componente = sinComentarios(leer('src/configuracion/PoliticasDeLaSala.tsx'));
  const lector = sinComentarios(leer('src/configuracion/politicas-de-la-sala.ts'));

  it('Configuración pinta cada tarjeta con su componente', () => {
    expect(pantalla).toMatch(
      /'mesero-mueve-solo-sus-cuentas':\s*\(\)\s*=>\s*<MeseroMueveSoloSusCuentas\s*\/>/,
    );
    expect(pantalla).toMatch(/'cajero-cancela-con-pin':\s*\(\)\s*=>\s*<CajaCancelaConPin\s*\/>/);
  });

  it('cada política escribe en su ruta con el campo de su comando', () => {
    expect(componente).toMatch(
      /ruta:\s*'\/api\/configuracion\/mesero-mueve-solo-sus-cuentas',\s*campo:\s*'solo'/,
    );
    expect(componente).toMatch(
      /ruta:\s*'\/api\/configuracion\/cajero-cancela-con-pin',\s*campo:\s*'pide'/,
    );
    expect(componente).toMatch(
      /invocarComando\(politica\.ruta,\s*\{\s*\[politica\.campo\]:\s*valor\s*\}\)/,
    );
  });

  it('cada interruptor muestra SU valor, el que dice el servidor', () => {
    expect(componente).toMatch(
      /valor:\s*\(politicas\)\s*=>\s*politicas\.meseroMueveSoloSusCuentas/,
    );
    expect(componente).toMatch(/valor:\s*\(politicas\)\s*=>\s*politicas\.cajeroCancelaConPin/);
    expect(componente).toMatch(/checked=\{politica\.valor\(lectura\.data\)\}/);
  });

  it('el valor sale del servidor y no de una lista de giros escrita a mano', () => {
    expect(lector).toContain("'/api/configuracion/politicas-de-la-sala'");
    expect(componente).not.toMatch(/\b(giro|paquete)\b/);
  });

  it('las rutas existen y llaman a su comando', () => {
    const ruta = (carpeta: string) =>
      sinComentarios(leer(`app/api/configuracion/${carpeta}/route.ts`));
    expect(ruta('mesero-mueve-solo-sus-cuentas')).toContain(
      'manejadorDeComando(fijarMeseroMueveSoloSusCuentas)',
    );
    expect(ruta('cajero-cancela-con-pin')).toContain(
      'manejadorDeComando(fijarCajeroCancelaConPin)',
    );
    expect(ruta('politicas-de-la-sala')).toContain('manejadorDeComando(leerPoliticasDeLaSala)');
  });
});
