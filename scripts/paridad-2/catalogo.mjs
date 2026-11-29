#!/usr/bin/env node
/**
 * PAR-2 · EL CATÁLOGO DE FUNCIONES: `docs/CATALOGO-DE-FUNCIONES.md`, generado desde `funciones.json`.
 *
 *   node scripts/paridad-2/catalogo.mjs             escribe docs/CATALOGO-DE-FUNCIONES.md
 *   node scripts/paridad-2/catalogo.mjs --verificar falla si lo escrito ya no coincide con lo calculado
 *
 * El catálogo es del MAESTRO: no lleva la etapa ni los números de PR del cliente de origen, y si un
 * texto nombra al cliente (las mismas expresiones que `verify:fuga`) se cambia por «el restaurante
 * de origen» y se cuenta.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REGLAS } from '../lib/fuga-del-cliente.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = dirname(dirname(AQUI));
const RUTA_FUNCIONES = join(AQUI, 'funciones.json');
const RUTA_SALIDA = join(RAIZ, 'docs', 'CATALOGO-DE-FUNCIONES.md');
const VERIFICAR = process.argv.includes('--verificar');

export const SUSTITUTO = '«el restaurante de origen»';

/** Las expresiones que nombran al cliente: el nombre y su razón social, las mismas de `verify:fuga`. */
export const NOMBRES_DEL_CLIENTE = REGLAS.filter((r) => ['FUGA-01', 'FUGA-02'].includes(r.id)).map(
  (r) => r.regex,
);

/** Las claves de etapa del cliente de origen (DP-24, DP-D50, DP-01001) y sus números de PR (#49). */
const CLAVES_DE_ORIGEN = /\bDP-[A-Za-z]?\d+\b/g;
const NUMEROS_DE_PR = /#\d+\b/g;

function quitarClaves(texto) {
  let n = 0;
  const cambiar = (sustituto) => () => {
    n += 1;
    return sustituto;
  };
  const sinClaves = texto
    .replace(CLAVES_DE_ORIGEN, cambiar('«clave de origen»'))
    .replace(NUMEROS_DE_PR, cambiar('«PR de origen»'));
  return { texto: sinClaves, n };
}

function conGlobal(expresion) {
  const banderas = expresion.flags.includes('g') ? expresion.flags : `${expresion.flags}g`;
  return new RegExp(expresion.source, banderas);
}

/** Cambia cada mención del cliente por el sustituto y cuenta cuántas fueron. */
export function sustituirNombre(texto, expresiones = NOMBRES_DEL_CLIENTE) {
  let n = 0;
  let resultado = texto;
  for (const expresion of expresiones) {
    resultado = resultado.replace(conGlobal(expresion), () => {
      n += 1;
      return SUSTITUTO;
    });
  }
  return { texto: resultado, n };
}

/** Orden por código de caracteres: el mismo en cualquier máquina (no depende de la configuración regional). */
function comparar(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function agrupar(funciones, clave) {
  const grupos = new Map();
  for (const f of funciones) {
    for (const k of clave(f)) {
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(f);
    }
  }
  return [...grupos.keys()].sort(comparar).map((k) => [k, grupos.get(k)]);
}

function lista(valores) {
  return valores.length === 0 ? '—' : valores.map((v) => `\`${v}\``).join(', ');
}

/**
 * Devuelve el texto del catálogo y cuántas menciones del cliente se cambiaron. Pura: no lee ni
 * escribe archivos; las expresiones se pueden pasar (la prueba usa una propia).
 */
export function renderizarCatalogo(funciones, expresiones = NOMBRES_DEL_CLIENTE) {
  let sustituciones = 0;
  const limpiar = (texto) => {
    const nombre = sustituirNombre(texto, expresiones);
    const claves = quitarClaves(nombre.texto);
    sustituciones += nombre.n + claves.n;
    return claves.texto;
  };

  const ordenadas = [...funciones].sort((a, b) => comparar(a.id, b.id));
  const ficha = (f) => {
    const lineas = [
      `### ${limpiar(f.nombre)}`,
      '',
      `- **Id:** \`${f.id}\` · **Clase:** ${f.clase} · **Giros:** ${f.giros.join(', ')}`,
      `- **Qué hace:** ${limpiar(f.que_hace)}`,
      `- **Cómo se enciende:** ${limpiar(f.paquete_o_interruptor)}`,
    ];
    if (f.politica !== null) lineas.push(`- **Política:** ${limpiar(f.politica)}`);
    lineas.push(
      `- **Dónde vive:** rutas ${lista(f.rutas.map(limpiar))} · pruebas ${lista(f.pruebas.map(limpiar))}`,
      '',
    );
    return lineas.join('\n');
  };

  const indice = (titulo, grupos) =>
    grupos
      .map(([nombre, miembros]) => {
        const items = miembros.map((f) => `- ${limpiar(f.nombre)} (\`${f.id}\`)`);
        return [`### ${limpiar(nombre)} (${miembros.length})`, '', ...items, ''].join('\n');
      })
      .join('\n')
      .replace(/^/, `## ${titulo}\n\n`);

  const porGiro = agrupar(ordenadas, (f) => f.giros);
  const porClase = agrupar(ordenadas, (f) => [f.clase]);
  const partes = [
    '# Catálogo de funciones',
    '',
    `> **Generado** por \`node scripts/paridad-2/catalogo.mjs\`. No se edita a mano: se cambia \`scripts/paridad-2/funciones.json\` y se regenera.`,
    '',
    `${ordenadas.length} funciones · ${porGiro.length} giros · ${porClase.length} clases.`,
    '',
    indice('Por giro', porGiro),
    indice('Por clase', porClase),
    '## Fichas',
    '',
    ...ordenadas.map(ficha),
  ];
  return { texto: `${partes.join('\n')}\n`, sustituciones };
}

/** ¿El archivo existe y su texto (sin diferencia de fin de línea) es exactamente el calculado? */
export function comprobarArchivo(ruta, texto) {
  return existsSync(ruta) && readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n') === texto;
}

async function formatear(texto, archivo) {
  const prettier = await import('prettier');
  const opciones = (await prettier.resolveConfig(archivo)) ?? {};
  return prettier.format(texto, { ...opciones, filepath: archivo });
}

async function principal() {
  const { funciones } = JSON.parse(readFileSync(RUTA_FUNCIONES, 'utf8'));
  const { texto, sustituciones } = renderizarCatalogo(funciones);
  const final = await formatear(texto, RUTA_SALIDA);

  if (VERIFICAR) {
    if (!comprobarArchivo(RUTA_SALIDA, final)) {
      console.error('✗ docs/CATALOGO-DE-FUNCIONES.md no coincide con lo calculado.');
      console.error('  Corre: node scripts/paridad-2/catalogo.mjs');
      process.exit(1);
    }
    console.log('✓ Catálogo al día.');
    return;
  }
  mkdirSync(dirname(RUTA_SALIDA), { recursive: true });
  writeFileSync(RUTA_SALIDA, final, 'utf8');
  console.log(
    `✓ Catálogo: ${funciones.length} funciones, ${sustituciones} mención(es) del cliente cambiadas.`,
  );
}

const esPrincipal =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (esPrincipal) await principal();
