/**
 * Un instante que parte el tiempo de una prueba en dos: lo que ya pasó queda ESTRICTAMENTE
 * antes, y lo que venga, estrictamente después.
 *
 * ── Por qué no basta `new Date()` ─────────────────────────────────────────
 * Los comandos fechan con el reloj de la aplicación (`ahora()`, en milisegundos) y los cortes
 * cuentan su ventana abierta por abajo —`> desde and <= hasta`—, para que dos cortes seguidos no
 * cuenten dos veces el mismo hecho. Una prueba que toma `desde = new Date()` y enseguida corre
 * el comando puede caer en el MISMO milisegundo: el hecho queda fechado igual que `desde` y el
 * corte, con razón, lo deja fuera. En una máquina lenta no pasa; en la CI pasó (PAR-2, H-056).
 *
 * ── Y no es un `sleep` ────────────────────────────────────────────────────
 * `13-PRUEBAS §2` prohíbe esperar a ciegas. Aquí no se espera un tiempo: se OBSERVA el reloj
 * hasta que avanza, antes y después de tomar el instante; el intervalo sólo espacia las miradas.
 */
const INTERVALO_MS = 1;

/** Vuelve cuando el reloj ya pasó de `marca`. */
async function hastaQueElRelojPase(marca: number): Promise<void> {
  while (Date.now() <= marca) {
    await new Promise((listo) => setTimeout(listo, INTERVALO_MS));
  }
}

/** El `desde` de una ventana de reporte en una prueba: nada de lo anterior ni de lo que sigue lo toca. */
export async function instanteQueSepara(): Promise<Date> {
  await hastaQueElRelojPase(Date.now());
  const instante = new Date();
  await hastaQueElRelojPase(instante.getTime());
  return instante;
}
