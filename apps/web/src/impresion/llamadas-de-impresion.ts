import ts from 'typescript';

/**
 * LAS LLAMADAS DE IMPRESIÓN, LEÍDAS DEL ÁRBOL DEL CÓDIGO (PAR-2.L6D · R5).
 *
 * El contrato del camino único (`camino-unico.contrato.test.ts`) buscaba `window.print()` y
 * `printDocument({ … mode: 'letter' })` con expresiones regulares sobre el texto. Se esquivaban con
 * `window['print']()`, `window.print.bind(window)()`, una cadena con `//` antes (el «comentario»
 * que se borraba se comía la llamada) o una plantilla `${…}` en el título (su `}` cortaba la
 * búsqueda). Aquí se lee el ÁRBOL: los comentarios y las cadenas no son código, y una llamada es
 * una llamada se escriba como se escriba.
 */

function leer(codigo: string, archivo: string): ts.SourceFile {
  const conJsx = /\.(jsx|tsx)$/.test(archivo);
  const conTipos = /\.tsx?$/.test(archivo);
  const tipo = conJsx
    ? conTipos
      ? ts.ScriptKind.TSX
      : ts.ScriptKind.JSX
    : conTipos
      ? ts.ScriptKind.TS
      : ts.ScriptKind.JS;
  return ts.createSourceFile(archivo, codigo, ts.ScriptTarget.Latest, true, tipo);
}

/** El texto de una cadena literal (con comillas o plantilla sin `${}`), o `null`. */
function textoLiteral(nodo: ts.Node | undefined): string | null {
  if (nodo !== undefined && ts.isStringLiteralLike(nodo)) return nodo.text;
  return null;
}

/** ¿Este nodo nombra `print`: `x.print`, `x['print']` o `x[\`print\`]`? */
function nombraPrint(nodo: ts.Node): boolean {
  if (ts.isPropertyAccessExpression(nodo)) return nodo.name.text === 'print';
  if (ts.isElementAccessExpression(nodo)) {
    return textoLiteral(nodo.argumentExpression) === 'print';
  }
  return false;
}

/**
 * Las veces que el código IMPRIME la página del navegador: `print()`, `window.print()`,
 * `window['print']()`, `window.print.bind(w)()`, `w.print.call(w)`, `const p = window.print`…
 * Cualquier referencia a la propiedad `print` de algo, o la llamada a un `print` suelto.
 */
export function llamadasAPrint(codigo: string, archivo: string): number {
  let veces = 0;
  const visitar = (nodo: ts.Node): void => {
    const esPrintSuelto =
      ts.isCallExpression(nodo) &&
      ts.isIdentifier(nodo.expression) &&
      nodo.expression.text === 'print';
    if (nombraPrint(nodo) || esPrintSuelto) veces += 1;
    ts.forEachChild(nodo, visitar);
  };
  visitar(leer(codigo, archivo));
  return veces;
}

/** Los nombres con que el archivo trae `printDocument` (`import { printDocument as p }`). */
function nombresDeImpresion(fuente: ts.SourceFile): Set<string> {
  const nombres = new Set<string>(['printDocument']);
  fuente.forEachChild((nodo) => {
    if (!ts.isImportDeclaration(nodo)) return;
    const enlaces = nodo.importClause?.namedBindings;
    if (enlaces === undefined || !ts.isNamedImports(enlaces)) return;
    for (const especificador of enlaces.elements) {
      if ((especificador.propertyName ?? especificador.name).text === 'printDocument') {
        nombres.add(especificador.name.text);
      }
    }
  });
  return nombres;
}

/** El nombre de una propiedad de un objeto literal, sea `mode`, `'mode'` o `"mode"`. */
function nombreDePropiedad(nombre: ts.PropertyName): string | null {
  if (ts.isIdentifier(nombre) || ts.isStringLiteralLike(nombre)) return nombre.text;
  return null;
}

/**
 * ¿Esta llamada a `printDocument` sale en HOJA CARTA? Lo es si su `mode` es la cadena `letter`
 * (con la comilla que sea) y TAMBIÉN si no se puede saber —sin `mode` (el valor por omisión es
 * carta), con un `mode` calculado, con `...resto` o sin objeto literal—: una hoja que no se sabe
 * que no es carta se declara como carta, con su razón.
 */
function esEnCarta(llamada: ts.CallExpression): boolean {
  const primero = llamada.arguments[0];
  if (primero === undefined || !ts.isObjectLiteralExpression(primero)) return true;
  for (const propiedad of primero.properties) {
    if (ts.isSpreadAssignment(propiedad)) return true;
    if (!ts.isPropertyAssignment(propiedad)) continue;
    if (nombreDePropiedad(propiedad.name) !== 'mode') continue;
    const modo = textoLiteral(propiedad.initializer);
    return modo === null || modo === 'letter';
  }
  return true;
}

/** Las llamadas a `printDocument` que salen (o pueden salir) en hoja carta. */
export function llamadasEnCarta(codigo: string, archivo: string): number {
  const fuente = leer(codigo, archivo);
  const nombres = nombresDeImpresion(fuente);
  let veces = 0;
  const visitar = (nodo: ts.Node): void => {
    if (ts.isCallExpression(nodo)) {
      const destino = nodo.expression;
      const nombre = ts.isIdentifier(destino)
        ? destino.text
        : ts.isPropertyAccessExpression(destino)
          ? destino.name.text
          : null;
      if (nombre !== null && nombres.has(nombre) && esEnCarta(nodo)) veces += 1;
    }
    ts.forEachChild(nodo, visitar);
  };
  visitar(fuente);
  return veces;
}
