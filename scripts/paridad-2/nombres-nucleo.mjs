/**
 * PAR-2 · LOTE 1 · EL NÚCLEO DEL CODEMOD DE NOMBRES (puro: no toca archivos ni git).
 *
 * Reemplaza —y busca— los nombres que POS Don Poncho cambió de «demo» a «prueba» (DP-2). Va por
 * PALABRA COMPLETA: un nombre no empareja si lo rodea una letra, un dígito, un guion bajo o un
 * guion. Así `prueba-restaurante` no parte `prueba-restaurante-dos`, `resetearNegocioDePrueba`
 * no se mete dentro de `miresetearNegocioDePruebaX` y la palabra «prueba» a secas no se toca.
 */

const SIN_ESCAPAR = /[.*+?^${}()|[\]\\]/gu;

function patronDe(nombre) {
  const literal = nombre.replace(SIN_ESCAPAR, '\\$&');
  return new RegExp(`(?<![\\w-])${literal}(?![\\w-])`, 'gu');
}

/**
 * Las reglas listas para usar. Los seguros van del nombre MÁS LARGO al más corto: así
 * `entradaResetearNegocioDePrueba` no queda a medias por `resetearNegocioDePrueba`, y
 * `/api/pruebas/resetear` no se parte por una ruta más corta.
 */
export function construirReglas(tabla) {
  const porLargo = (a, b) => b.de.length - a.de.length;
  const seguros = [...tabla.seguros]
    .sort(porLargo)
    .map((par) => ({ de: par.de, a: par.a, patron: patronDe(par.de) }));
  const buscar = [
    ...tabla.seguros.map((par) => ({ de: par.de, permitidoEn: null })),
    ...tabla.contexto.map((par) => ({ de: par.de, permitidoEn: null })),
    ...tabla.sinPar.map((par) => ({ de: par.de, permitidoEn: par.donde })),
  ]
    .sort(porLargo)
    .map((regla) => ({ ...regla, patron: patronDe(regla.de) }));
  return { seguros, buscar, excepciones: tabla.excepciones };
}

/** Aplica los reemplazos seguros a un texto. Devuelve el texto nuevo y cuántos cambios hizo. */
export function reemplazarSeguros(texto, reglas) {
  let resultado = texto;
  let cambios = 0;
  for (const regla of reglas.seguros) {
    resultado = resultado.replace(regla.patron, () => {
      cambios += 1;
      return regla.a;
    });
  }
  return { texto: resultado, cambios };
}

/**
 * Los nombres de DP que quedan en un texto, uno por aparición, con su línea.
 * No reporta nada del archivo si está en la lista de excepciones, ni un nombre «sin par»
 * permitido dentro de su carpeta.
 */
export function buscarNombres(texto, archivo, reglas) {
  if (reglas.excepciones.some((excepcion) => excepcion.archivo === archivo)) return [];
  const hallazgos = [];
  const lineas = texto.split('\n');
  lineas.forEach((linea, indice) => {
    const cubiertos = [];
    for (const regla of reglas.buscar) {
      if (regla.permitidoEn !== null && archivo.startsWith(regla.permitidoEn)) continue;
      regla.patron.lastIndex = 0;
      for (const hallazgo of linea.matchAll(regla.patron)) {
        const inicio = hallazgo.index;
        const fin = inicio + hallazgo[0].length;
        // Un nombre más largo ya cubrió este trozo (p. ej. `negocio-de-prueba` dentro de una ruta).
        if (cubiertos.some(([a, b]) => inicio >= a && fin <= b)) continue;
        cubiertos.push([inicio, fin]);
        hallazgos.push({ archivo, linea: indice + 1, nombre: regla.de, texto: linea.trim() });
      }
    }
  });
  return hallazgos.sort((a, b) => a.linea - b.linea || 0);
}
