import { describe, expect, it } from 'vitest';

import { llamadasAPrint, llamadasEnCarta } from './llamadas-de-impresion.ts';

/**
 * PAR-2.L6D · R5 · El contrato del camino único no se esquiva escribiendo la llamada de otra
 * forma. Cada forma que el revisor encontró (y alguna más) tiene que contar como una llamada; los
 * comentarios y las cadenas, no.
 */
describe('llamadasAPrint', () => {
  it.each([
    ['directa', 'window.print();'],
    ['sin ventana', 'print();'],
    ['con la propiedad entre corchetes', "window['print']();"],
    ['con la propiedad entre comillas dobles', 'window["print"]();'],
    ['con la propiedad en una plantilla', 'window[`print`]();'],
    ['con bind', 'window.print.bind(window)();'],
    ['con call', 'window.print.call(window);'],
    ['sin llamarla (la guarda)', 'const imprimir = window.print;'],
    ['de un iframe', 'marco.contentWindow.print();'],
    ['tras una cadena con //', 'const u = "a//b"; window.print();'],
    ['tras un http://', "const u = 'http://x'; window.print();"],
    ['con optional chaining', 'window?.print();'],
  ])('cuenta la llamada %s', (_forma, codigo) => {
    expect(llamadasAPrint(codigo, 'x.js')).toBeGreaterThan(0);
  });

  it.each([
    ['un comentario', '// window.print()\nconst a = 1;'],
    ['un bloque de comentario', '/* window.print() */ const a = 1;'],
    ['una cadena', "const t = 'window.print()';"],
    ['una plantilla', 'const t = `window.print()`;'],
    ['printDocument', "printDocument({ mode: 'thermal' });"],
    ['el nombre en otro identificador', 'const imprimirTodo = () => 1; imprimirTodo();'],
  ])('no cuenta %s', (_forma, codigo) => {
    expect(llamadasAPrint(codigo, 'x.js')).toBe(0);
  });

  it('lee JSX y TSX', () => {
    expect(llamadasAPrint('const A = () => <b onClick={() => window.print()} />;', 'a.jsx')).toBe(
      1,
    );
    expect(
      llamadasAPrint('const A = (): unknown => <b onClick={() => window.print()} />;', 'a.tsx'),
    ).toBe(1);
  });
});

describe('llamadasEnCarta', () => {
  it.each([
    ['con comillas simples', "printDocument({ mode: 'letter', title: 'x' });"],
    ['con comillas dobles', 'printDocument({ mode: "letter", title: "x" });'],
    ['con la clave entre comillas', "printDocument({ 'mode': 'letter' });"],
    ['con plantilla en el título ANTES', "printDocument({ title: `R-${1}`, mode: 'letter' });"],
    [
      'con plantilla con llaves ANTES',
      "printDocument({ title: `R-${{ a: 1 }.a}`, mode: 'letter' });",
    ],
    ['con un objeto anidado antes', "printDocument({ ancho: { a: 1 }, mode: 'letter' });"],
    ['sin mode (el valor por omisión es carta)', "printDocument({ title: 'x' });"],
    ['sin argumentos', 'printDocument();'],
    ['con mode calculado', 'printDocument({ mode: elegido });'],
    ['con ...resto', 'printDocument({ ...opciones });'],
    ['con un objeto que no es literal', 'printDocument(opciones);'],
    [
      'con otro nombre importado',
      "import { printDocument as imprimir } from '@/lib/print'; imprimir({ mode: 'letter' });",
    ],
    ['como método', "api.printDocument({ mode: 'letter' });"],
  ])('cuenta la llamada %s', (_forma, codigo) => {
    expect(llamadasEnCarta(codigo, 'x.jsx')).toBe(1);
  });

  it.each([
    ['térmica', "printDocument({ mode: 'thermal', title: 'x' });"],
    ['térmica con plantilla antes', "printDocument({ title: `T-${1}`, mode: 'thermal' });"],
    ['un comentario', "// printDocument({ mode: 'letter' })\nconst a = 1;"],
    ['una cadena', 'const t = "printDocument({ mode: \'letter\' })";'],
    ['otra función', "otraCosa({ mode: 'letter' });"],
  ])('no cuenta la llamada %s', (_forma, codigo) => {
    expect(llamadasEnCarta(codigo, 'x.jsx')).toBe(0);
  });
});
