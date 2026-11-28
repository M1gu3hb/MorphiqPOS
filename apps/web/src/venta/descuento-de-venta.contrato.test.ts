import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * DP-14 ronda 2 (medio 5) · EL DIÁLOGO DEL DESCUENTO, atado al uso.
 *
 * Contratos estáticos sobre el código SIN comentarios y recortado a la función que importa. Cada uno
 * se validó mutando el archivo real (ver la entrega): quitar la guarda, el borrado de la
 * autorización, el tope o el aviso del reemplazo los hace fallar.
 */

function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}
const leer = (...ruta: string[]) =>
  sinComentarios(readFileSync(join(__dirname, '..', ...ruta), 'utf8'));

const descuento = leer('venta', 'DescuentoDeVenta.tsx');
const pin = leer('venta', 'PinDeSupervisor.tsx');
const ajustes = leer('restaurante', 'AjustesDeLaCuenta.tsx');

/** El cuerpo de `async function aplicar` del formulario, hasta el `return (` del componente. */
/** El local que dice «este descuento pide PIN»: su nombre no se defiende, su uso sí. */
const pide =
  /const (\w+) =\s*tope === null \|\|\s*descuentoPideElPin\(/.exec(descuento)?.[1] ??
  'NO_ENCONTRADO';

const aplicar = descuento.slice(
  descuento.indexOf('async function aplicar()'),
  descuento.indexOf('return (\n    <form'),
);

describe('aplicar el descuento', () => {
  it('hay UN solo envío en vuelo: la guarda síncrona se arma antes de esperar y se suelta al final', () => {
    expect(aplicar).toMatch(
      /if \(!listo \|\| enviandoRef\.current\) return;\s*enviandoRef\.current = true;/,
    );
    expect(aplicar.indexOf('enviandoRef.current = true')).toBeLessThan(
      aplicar.indexOf('await onAplicar'),
    );
    expect(aplicar).toMatch(/finally \{\s*enviandoRef\.current = false;/);
  });

  it('si el servidor rechaza la autorización, la borra y dice por qué', () => {
    expect(aplicar).toMatch(
      /catch \(error: unknown\) \{\s*if \(autorizacionInservible\(error\)\) setAutorizacion\(null\);\s*setFalloAlAplicar\(/,
    );
  });

  it('no se aplica si el tope de ese PIN no cubre el descuento, ni con un envío en vuelo', () => {
    expect(descuento).toMatch(
      /const cubre =\s*autorizacion\?\.tope === undefined \|\| elTopeCubre\(centavos, base, autorizacion\.tope\);/,
    );
    // H-006 · El PIN se exige cuando el descuento lo pide; lo que cabe en el tope no lo lleva.
    expect(descuento).toMatch(
      new RegExp(
        `const listo =\\s*valido &&\\s*motivo\\.trim\\(\\)\\.length >= 4 &&\\s*\\(!${pide} \\|\\| \\(autorizacion !== null && cubre\\)\\) &&\\s*!enviando;`,
      ),
    );
    expect(descuento).toMatch(/<Button type="submit" disabled=\{!listo\}/);
  });

  it('el envío del formulario pasa por la misma función guardada', () => {
    expect(descuento).toMatch(
      /onSubmit=\{\(evento\) => \{\s*evento\.preventDefault\(\);\s*void aplicar\(\);/,
    );
  });
});

describe('H-006 · los dos modos del diálogo', () => {
  it('sin cuenta (el mostrador) no lee /api/venta/estado: la guarda va antes de la lectura', () => {
    const efecto = descuento.slice(
      descuento.indexOf('useEffect(() => {'),
      descuento.indexOf("'/api/venta/estado'"),
    );
    expect(efecto).toMatch(/if \(ordenId === undefined\) return undefined;/);
  });

  it('el PIN va atado a la cuenta SÓLO cuando hay cuenta, y siempre por el monto', () => {
    expect(descuento).toMatch(/\{\.\.\.\(ordenId === undefined \? \{\} : \{ ordenId \}\)\}/);
    expect(descuento).toMatch(/para="descuento"\s*montoCentavos=\{centavos\}/);
  });

  it('pide el PIN con «siempre» o cuando pasa del tope de quien cobra; sin saber la política, lo pide', () => {
    expect(pide).not.toBe('NO_ENCONTRADO');
    expect(descuento).toMatch(
      /const \w+ =\s*tope === null \|\|\s*descuentoPideElPin\(\s*\{\s*siempreConPin: tope\.siempreConPin,/,
    );
    expect(descuento).toMatch(/tope: \{ topeCentavos: tope\.topeCentavos, topeBp: tope\.topeBp \}/);
  });

  it('lo que cabe en el tope se aplica SIN firma, aunque se haya tecleado un PIN antes', () => {
    expect(aplicar).toMatch(
      new RegExp(
        `\\.\\.\\.\\(!${pide} \\|\\| autorizacion === null\\s*\\? \\{\\}\\s*: \\{ autorizacion: autorizacion\\.token, autorizo: autorizacion\\.nombre \\}\\)`,
      ),
    );
  });

  it('el aviso dice la política que el servidor dijo, no una que la pantalla adivina', () => {
    expect(descuento).toMatch(/\{tope\.siempreConPin \? \(\s*<Aviso/);
    expect(descuento).toMatch(/readonly siempreConPin: boolean;/);
  });

  it('la cuenta es opcional y quien aplica puede ser síncrono o devolver una promesa', () => {
    expect(descuento).toMatch(/readonly ordenId\?: string;/);
    expect(descuento).toMatch(
      /readonly onAplicar: \(descuento: DescuentoElegido\) => Promise<void> \| void;/,
    );
  });
});

describe('lo que dice el diálogo', () => {
  it('si la cuenta ya tenía descuento: «Reemplaza el descuento de $X»', () => {
    expect(descuento).toMatch(
      /previo === null \? null : \(\s*<Aviso[^>]*>\s*Reemplaza el descuento de <Dinero centavos=\{previo\} \/>/,
    );
  });

  it('lee el descuento previo de la cuenta del servidor', () => {
    expect(descuento).toMatch(/'\/api\/venta\/estado',\s*\{ ordenId \}/);
  });

  it('al autorizar enseña hasta cuánto llega ese PIN', () => {
    expect(descuento).toMatch(/<AutorizacionDelDescuento[\s\S]*?cubre=\{cubre\}/);
    expect(pin).toMatch(
      /respuesta\.topeCentavos === undefined \|\| respuesta\.topeBp === undefined/,
    );
  });
});

describe('el cobro de la cuenta con descuento', () => {
  it('el error del servidor sube al formulario: la cuenta no lo atrapa', () => {
    const cuerpo = ajustes.slice(
      ajustes.indexOf('async function aplicar(elegido'),
      ajustes.indexOf('if (permitidos !== true)'),
    );
    expect(cuerpo).not.toMatch(/catch/);
    expect(ajustes).toMatch(/onAplicar=\{aplicar\}/);
  });
});

/**
 * H-019 (B-1 del revisor) · Los subtítulos del diálogo en tienda, cafetería y ferretería no prometen
 * «hasta tu tope se aplica solo»: con «todo descuento pide PIN» encendido eso era mentira. Quien dice
 * lo que pasa es el aviso del propio diálogo, que lee la política del servidor (`siempreConPin`).
 */
describe('los subtítulos del diálogo no prometen una regla que el negocio puede apagar', () => {
  const pantallas = [
    ['la tienda', leer('abarrotes', 'Cobrar.tsx')],
    ['la cafetería', leer('cafeteria', 'Cobrar.tsx')],
    ['la ferretería', leer('ferreteria', 'Mostrador.tsx')],
  ] as const;

  it.each(pantallas)(
    '%s no afirma que el descuento «se aplica solo» hasta el tope',
    (_n, codigo) => {
      expect(codigo).not.toMatch(/se aplica solo/);
      expect(codigo).toMatch(/Va sobre toda la venta; si hace falta el PIN de un supervisor/);
    },
  );

  it('el aviso que sí dice la regla lee la política del servidor, en sus dos formas', () => {
    expect(descuento).toMatch(/tope\.siempreConPin \? \(\s*<Aviso\s+tono="atencion"/);
    expect(descuento).toMatch(/Todo descuento lo autoriza/);
    expect(descuento).toMatch(/Hasta tu tope se aplica solo/);
  });
});
