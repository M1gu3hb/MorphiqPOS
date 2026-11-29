/**
 * PAR-2 · Las reglas por ruta: qué es del cliente, qué se regenera, qué es del restaurante.
 *
 * Las usan `mapa.mjs` (para clasificar) e `importar.mjs` (para dejar fuera lo que no entra).
 * Una regla por ruta es burda a propósito: se lee de un vistazo y no depende de nadie. Lo que
 * la regla clasifique mal se corrige en `excepciones.json`, con su porqué, no a mano en el MAPA.
 */

/** Los cuatro puntos de la historia que la PAR-2 compara. */
export const PUNTOS = {
  /** Donde POS Don Poncho nació del maestro (su `cf12dcd` importa este árbol). */
  origen: '5f4534c',
  /** Hasta donde la PAR-1 ya trajo Don Poncho al maestro. Es la base de la fusión. */
  par1: '6ade1d9',
  /** El maestro al empezar la PAR-2. */
  maestro: '0dabd47',
  /** POS Don Poncho al empezar la PAR-2 (DP-25). */
  cliente: 'a6c2649',
};

/**
 * Lo que es del cliente o de su repositorio: NO entra al maestro. Gana la primera que empareja.
 * `clase` es siempre DEL CLIENTE; `por` dice por qué, y sale en el MAPA.
 */
export const NO_ENTRA = [
  { patron: /(^|\/)[^/]*don-?poncho[^/]*/i, por: 'lleva el nombre del cliente' },
  { patron: /^apps\/web\/public\/menu-qr\//, por: 'su menú en imágenes' },
  { patron: /^docs\/cliente\//, por: 'sus datos y su carta' },
  {
    patron:
      /^scripts\/(agregar-jugo-mixto-produccion|ordenar-menu-produccion|cargar-menu|preparar-negocio|generar-menu-qr|acomodar-mesas)\b/,
    por: 'guion atado a su organización',
  },
  {
    patron: /^(scripts\/lib\/jugo-mixto|pruebas\/e2e\/jugo-mixto)/,
    por: 'depende de un guion de datos de la producción del cliente de origen; salió en PAR-2.L7.5',
  },
  { patron: /^\.claude\//, por: 'configuración local de quien desarrolla' },
  {
    patron: /^(DECISIONES|CONTEXTO|CONTEXTO_MAESTRO|ORIGEN|README|REGLAS|TEAM)\.md$/,
    por: 'documento de raíz: cada repositorio lleva el suyo',
  },
  {
    patron: /^docs\/(?!fase-1\/|fase-2\/)/,
    por: 'documento de Don Poncho: se cita, no se copia',
  },
];

/** Lo que una herramienta del maestro vuelve a generar: no se copia, se regenera y se verifica. */
export const SE_REGENERA = [
  { patron: /-snapshots\/.*\.png$/, por: 'retrato de la galería: lo regenera la CI del maestro' },
  { patron: /^docs\/fase-[12]\//, por: 'documento generado (comandos, rutas, matriz de permisos)' },
  { patron: /^pnpm-lock\.yaml$/, por: 'lo regenera pnpm en el maestro' },
];

/**
 * Lo propio del giro restaurante. Lo demás que entra es GENÉRICO (núcleo, impresión, tacto, caja,
 * propinas, tablero, sesión): sirve a cualquier giro.
 */
export const ES_RESTAURANTE =
  /(restaurante|cocina|comanda|mesa|mesero|salon|(^|[/-])sala([/.-]|$)|portal|para-llevar|menu-qr|menu-digital|platillo|kds|lista-de-espera)/i;

/** Los nombres que cambian al traducir una prueba de Don Poncho al maestro (PAR-1, §1). */
export const TRADUCCIONES = [
  ['prueba-restaurante', 'demo-acople-restaurante'],
  ['/api/pruebas/resetear', '/api/catalogo/demostracion/resetear'],
  ['equipo-de-prueba', 'equipo-demo'],
  ['NEGOCIOS_DE_PRUEBA', 'DEMOS'],
  ['sembrar-pruebas', 'sembrar-demos'],
  ['negocio-de-prueba', 'demostracion'],
];

/** La zona de una ruta: la carpeta que le dice a un lote de quién es el archivo. */
export function zonaDe(ruta) {
  const p = ruta.split('/');
  if (p[0] === 'apps' && p[1] === 'web') {
    if (p[2] === 'src' || p[2] === 'app')
      return p.length > 4 ? p.slice(0, 4).join('/') : p.slice(0, 3).join('/');
    return p.slice(0, 3).join('/');
  }
  if (p[0] === 'packages') return p.length > 4 ? p.slice(0, 4).join('/') : p.slice(0, 2).join('/');
  if (['pruebas', 'scripts', 'docs', 'qa'].includes(p[0]))
    return p.length > 2 ? `${p[0]}/${p[1]}` : p[0];
  return p.length > 1 ? p[0] : '(raíz)';
}

/** La regla que saca una ruta del maestro, o `null` si puede entrar. */
export function reglaQueLaDejaFuera(ruta) {
  return NO_ENTRA.find((regla) => regla.patron.test(ruta)) ?? null;
}

/** La regla que dice que una ruta se regenera, o `null`. */
export function reglaQueLaRegenera(ruta) {
  return SE_REGENERA.find((regla) => regla.patron.test(ruta)) ?? null;
}

/** GENÉRICO o RESTAURANTE, para lo que sí entra. */
export function contenidoDe(ruta) {
  return ES_RESTAURANTE.test(ruta) ? 'RESTAURANTE' : 'GENÉRICO';
}
