import 'server-only';

import { ErrorDominio, plantillaDeOrganizacion } from '@morphiqpos/contracts';
import { leyendoConReintento, obtenerDb, type Transaccion } from '@morphiqpos/data';
import { esRfcValido } from '@morphiqpos/domain/venta';
import { z } from 'zod';

import { leerDocumentoConCandado } from '../configuracion/documento-con-candado.ts';
import {
  CLAVE_DEL_IMPUESTO,
  esquemaDelImpuesto,
  impuestoEn,
} from '../configuracion/impuesto-del-negocio.ts';
import {
  CLAVE_PAPEL_A_TU_GUSTO,
  esquemaPapelATuGusto,
  papelATuGustoEn,
} from '../caja/papel-a-tu-gusto.ts';
import { CLAVE_DE_EXPERIENCIA, EXPERIENCIA } from '../configuracion/experiencia.ts';
import {
  CLAVE_DE_FOLIOS,
  CLAVE_DE_OPERACION_DESDE,
  esquemaDeFolios,
  foliosEn,
} from '../configuracion/folios-del-negocio.ts';
import { BOTONES_DEL_MENU, CLAVE_DE_BOTONES } from '../portal/botones-del-menu.ts';
import { CLAVE_DE_QR_DE_MESAS, QR_DE_MESAS } from '../portal/qr-de-mesas.ts';
import { QUIEN_ENVIA } from '../portal/quien-envia.ts';
import { CLAVE_DEL_TEMA, TEMA_DEL_PORTAL } from '../portal/tema-del-portal.ts';

/**
 * `ConfiguracionNegocio` — la entidad que no es una tabla con columnas.
 *
 * Su frontend la trata como un registro plano de ~33 campos. El backend guarda
 * el nombre del negocio en `organizaciones` y el resto en `configuracion` como
 * un documento JSON con versión. Traducirla campo por columna no aplica, así
 * que vive aquí y no en `mapa.ts`.
 *
 * ── La restricción que corrige D-15 ────────────────────────────────────────
 * Su código hace `ConfiguracionNegocio.list()[0]` y da por hecho que hay una.
 * En la base hay un único registro por organización, impuesto por restricción,
 * así que `list()` devuelve exactamente uno y ese `[0]` siempre acierta.
 *
 * ── La lista blanca que cierra D-14 ────────────────────────────────────────
 * `PortalCliente.jsx` hace un `list()` COMPLETO y lo expone a cualquiera que
 * escanee un código QR: hoy eso entrega `presentacion_password` en texto
 * plano, todos los identificadores de Google, `paquete_modo` y
 * `mostrar_costos_a_caja`. Por el camino público sólo salen los campos de
 * `PUBLICOS`, y esa lista es corta a propósito.
 */

export const CONFIG_POR_OMISION = {
  nombre_negocio: 'MH Astral Systems',
  nombre_sistema: 'MH Astral POS',
  platform_brand: 'MH Astral Systems',
  logo_url: '',
  logo_ticket_url: '',
  logo_pdf_url: '',
  background_logo_url: '',
  background_image_url: '',
  background_fit: 'cover',
  background_opacity: 0.12,
  color_primario: '#1e40af',
  color_secundario: '#0f172a',
  color_acento: '#38bdf8',
  moneda: 'MXN',
  simbolo_moneda: '$',
  usa_mesas: true,
  usa_cocina: true,
  usa_barra: true,
  permitir_venta_sin_stock: false,
  mostrar_costos_a_caja: false,
  mostrar_logo_ticket: true,
  mensaje_ticket: '¡Gracias por tu visita!',
  // DP-15 · El rollo de la impresora térmica: 58 u 80 mm. Sin escribir, 80 (el de siempre).
  ancho_papel_ticket: 80,
  ticket_footer: '',
  pdf_footer: '',
  footer_text: '',
  descargar_pdf_corte_auto: true,
  formato_export_default: 'csv',
  colorear_importes_monetarios: true,
  // La plantilla por omisión de un documento sin fila. `leerConfiguracion`
  // la sobreescribe SIEMPRE con la de `organizaciones`, así que esto sólo se
  // ve si no hay negocio; aun así se pone la más restrictiva y no la más
  // permisiva, por la misma razón que en todos los demás sitios.
  paquete_modo: 'tienda',
  modo_presentacion_activo: false,
  // F-148 · Cómo etiqueta su báscula el negocio. Nula = no se interpreta ninguna etiqueta:
  // leer un importe como si fuera peso cobraría una cosa por otra sin que nada fallara.
  bascula_etiqueta: null,
  // La tasa de la terminal bancaria, en puntos base SIN IVA (360 = 3.6 %). Nula = no se
  // declaró, y la comisión estimada del corte se dice «sin tasa» en vez de inventarse.
  comision_terminal_bp: null,
  // DP-14.2 · «Permitir descuentos». Sin escribir, SÍ: es lo que decidió Miguel para Don Poncho
  // (y lo que hacía todo negocio antes). Se escribe sólo con `configuracion.permitir_descuentos`.
  descuentos_permitidos: true,
} as const;

/**
 * Lo ÚNICO que puede ver quien escanea un QR sin haber entrado: lo que el portal del comensal
 * de verdad lee (`negocioPublico`, portal/lista-blanca.ts), que es su único consumidor sin
 * sesión. Nombre del negocio y sus dos logos. Nada más: ni colores, ni moneda, ni el IVA
 * (DP-21), ni interruptores; los del portal se leen y se resuelven en el servidor.
 *
 * Una clave aquí que el portal no lee es una fuga esperando; `lo-publico.test.ts` ata las dos
 * listas. Fuera, explícitamente: `presentacion_password`, cualquier identificador de
 * integración, `mostrar_costos_a_caja` y `paquete_modo`.
 */
export const PUBLICOS = ['nombre_negocio', 'logo_url', 'background_logo_url'] as const;

/** Lo visible, recortado a `PUBLICOS`: esas claves y ninguna otra. */
export function recortarALoPublico(visible: Readonly<Record<string, unknown>>): Registro {
  const recortada: Registro = {};
  for (const campo of PUBLICOS) recortada[campo] = visible[campo];
  return recortada;
}

/**
 * Campos que NO salen nunca por ningún camino, ni siquiera con sesión.
 *
 * `presentacion_password` se compara en el servidor contra un hash (E10-3). Que
 * hoy viaje en texto plano al navegador es el defecto D-19.
 */
const NUNCA_SALEN = new Set([
  'presentacion_password',
  'presentacion_password_hash',
  'presentacion_dueno_empleo',
  'presentacion_destinos',
  // DP-9.4: la versión vigente del teléfono de cada estación de cocina. No es secreta —el token
  // va firmado—, pero es del servidor: ni se lee ni se escribe por el camino genérico.
  'telefonos_de_cocina',
  // DP-12.1: los empleos de plataforma (`mantenimiento/plataforma.ts`). Si el dueño la pudiera
  // escribir aquí, se pondría a sí mismo los botones que borran en masa.
  'plataforma',
]);

/**
 * Campos que NO se escriben por el camino genérico, aunque salgan al leer.
 *
 * `paquete_modo` decide qué funciones existen y qué se cobra. Ya no vive en
 * este documento: se deriva de `organizaciones.paquete`, la misma columna que
 * usa el gate. Su comando exige dueño; el camino genérico nunca la escribe.
 *
 * `presentacion_ultimo_acceso` lo pone el servidor al desbloquear: aceptarlo
 * del cliente permitiría falsificar el registro de quién entró.
 */
const SOLO_POR_COMANDO = new Set([
  'paquete_modo',
  'presentacion_ultimo_acceso',
  // DP-14.2 · Lo cambian sólo el dueño o el administrador, con su comando y su auditoría.
  'descuentos_permitidos',
  // H-006 · La política de descuento del negocio: el mismo dueño o administrador, su propio comando.
  'descuento_siempre_pide_pin',
  // A-64 · Si el almacén paga las compras con el efectivo del cajón: el mismo dueño o administrador.
  'almacen_paga_del_cajon',
  // A-64 (enmienda) · Lo mismo para el cajero: el mismo dueño o administrador, su propio comando.
  'cajero_paga_del_cajon',
  // PO-25 · Si el mesero mueve sólo sus cuentas: el mismo dueño o administrador, su propio comando.
  'mesero_mueve_solo_sus_cuentas',
  // PO-01 · Si la caja cancela siempre con el PIN de un gerente: el mismo dueño o administrador.
  'cajero_cancela_con_pin_de_gerente',
  // DP-16 · Pedir PIN de gerente en retiros mayores a $X: sólo dueño o administrador.
  'retiro_pin_arriba_de_centavos',
  // DP-20 · Copias del ticket, la precuenta y el corte: sólo dueño o administrador.
  'copias_de_impresion',
  // DP-21 · Bloque 20 · Si el cajero ve costos en su corte y la comisión de la terminal: sólo dueño o
  // administrador (`caja.fijar_ajustes_del_corte`), no un gerente por el camino genérico.
  'mostrar_costos_a_caja',
  'comision_terminal_bp',
  // DP-21 · Bloque 12 · Qué renglones salen en la precuenta y en el ticket: sólo dueño o administrador
  // (`caja.fijar_papel_a_tu_gusto`).
  CLAVE_PAPEL_A_TU_GUSTO,
  // DP-21 · El IVA cambia el total de toda cuenta posterior: `configuracion.fijar_impuesto`.
  CLAVE_DEL_IMPUESTO,
  // DP-21 · Bloque 6 · El prefijo y el primer folio: `configuracion.fijar_folios` (sólo el dueño).
  CLAVE_DE_FOLIOS,
  // DP-21 · Bloque 6 · Desde cuándo opera de verdad el negocio (H1): la escriben los comandos de
  // `mantenimiento/operacion-real.ts`; ninguna pantalla la manda.
  CLAVE_DE_OPERACION_DESDE,
  // DP-21 · A los cuántos minutos sin uso se cierra la pantalla del mando: sólo dueño o
  // administrador (`configuracion.fijar_candado_de_mando`).
  'candado_de_mando_min',
  // DP-21 · Quién puede elegir la propina (el mesero y la Caja): sólo dueño o administrador
  // (`configuracion.fijar_quien_elige_la_propina`). La de los comensales ya era del portal.
  'propina_la_elige_mesero',
  'propina_la_elige_caja',
  // DP-21 · El nombre de cada lugar de caja («Caja principal»): `caja.nombrar_cajas`.
  'nombres_de_cajas',
]);

/**
 * Claves RETIRADAS (DP-21): ni se leen ni se escriben.
 *
 * `iva_porcentaje` era el campo «IVA / Impuesto (%)» de la pantalla. Nadie lo leía: el servidor
 * cobra con `impuesto`. Si quedó guardado en el documento de algún negocio, no sale al leer; y
 * si llega en el parche de una pantalla que se quedó abierta de antes, se IGNORA en vez de
 * rechazar todo el guardado (esa pantalla lo manda junto con el teléfono o el mensaje del
 * ticket, que sí deben guardarse).
 */
const RETIRADAS = new Set(['iva_porcentaje']);

const MAX_BYTES_CONFIGURACION = 64 * 1024;

/** Campos que las pantallas existentes administran en este documento. */
const CLAVES_EDITABLES = new Set([
  'descuentos_permitidos',
  'descuento_siempre_pide_pin',
  'almacen_paga_del_cajon',
  'cajero_paga_del_cajon',
  'mesero_mueve_solo_sus_cuentas',
  'cajero_cancela_con_pin_de_gerente',
  'retiro_pin_arriba_de_centavos',
  'copias_de_impresion',
  CLAVE_PAPEL_A_TU_GUSTO,
  CLAVE_DEL_IMPUESTO,
  CLAVE_DE_FOLIOS,
  CLAVE_DE_OPERACION_DESDE,
  'candado_de_mando_min',
  'propina_la_elige_mesero',
  'propina_la_elige_caja',
  'nombres_de_cajas',
  'nombre_negocio',
  'nombre_sistema',
  'platform_brand',
  'logo_url',
  'logo_ticket_url',
  'logo_pdf_url',
  'background_logo_url',
  'background_image_url',
  'background_fit',
  'background_opacity',
  'color_primario',
  'color_secundario',
  'color_acento',
  'moneda',
  'simbolo_moneda',
  'usa_mesas',
  'usa_cocina',
  'usa_barra',
  'permitir_venta_sin_stock',
  'mostrar_costos_a_caja',
  'mostrar_logo_ticket',
  'mensaje_ticket',
  'ancho_papel_ticket',
  'ticket_footer',
  'pdf_footer',
  'footer_text',
  'descargar_pdf_corte_auto',
  'formato_export_default',
  'colorear_importes_monetarios',
  'modo_presentacion_activo',
  'direccion',
  'telefono',
  'correo',
  // DP-21 · Bloque 20 · El RFC que el corte imprime («RFC: …»): 12 o 13 caracteres, en mayúsculas.
  'rfc',
  'propinas_activas',
  'propina_porcentajes_sugeridos',
  'asignacion_mesas_activa',
  'silenciar_notificaciones_admin',
  'estaciones_preparacion_activas',
  'unidades_medida_lista',
  'portal_qr_activo',
  'portal_qr_modo_menu',
  'portal_qr_mostrar_precios',
  'portal_qr_mostrar_sin_imagen',
  'portal_qr_permitir_ordenar',
  'portal_qr_permitir_cuenta',
  'portal_qr_permitir_ayuda',
  'portal_qr_mostrar_precuenta',
  'portal_qr_permitir_propina_cliente',
  'portal_qr_permitir_pedidos_cliente',
  'portal_qr_cuenta_modo',
  'portal_qr_mensaje_bienvenida',
  // DP-12.2: quién manda a cocina y si los comensales abren su mesa, validados al guardar.
  'portal_qr_envia_a_cocina',
  'portal_qr_comensales_abren_mesa',
  // DP-9.7: los botones sobre las páginas del menú y el aspecto del portal, validados al guardar.
  'portal_qr_botones',
  'portal_qr_tema',
  // DP-9.8: el diseño de los QR de las mesas (general y por mesa).
  'qr_de_mesas',
  // DP-11: la experiencia del negocio («Mascota Morfi»), validada al guardar.
  'experiencia',
  'presentacion_ultimo_acceso',
  'bascula_etiqueta',
  'comision_terminal_bp',
  // DP-16 · Desde cuántos minutos esperando la pantalla de cocina pinta ámbar y rojo.
  'cocina_alerta_ambar_min',
  'cocina_alerta_roja_min',
]);

/**
 * F-148 · La báscula de etiquetas, validada AL GUARDAR (C.10 de la 2.4): un layout que no
 * cabe en los trece dígitos del EAN leería el dígito de control como parte del importe.
 * Todos los prefijos del mismo largo, para que el artículo empiece siempre en el mismo sitio.
 */
const BASCULA = z
  .object({
    prefijos: z
      .array(z.string().regex(/^2\d?$/))
      .min(1)
      .max(10),
    digitosArticulo: z.number().int().min(1).max(10),
    digitosValor: z.number().int().min(1).max(10),
    contenido: z.enum(['peso', 'importe']),
    decimales: z.number().int().min(0).max(4),
    verificadorInterno: z.boolean(),
  })
  .strict()
  .refine((l) => new Set(l.prefijos.map((p) => p.length)).size === 1, {
    message: 'Todos los prefijos de la báscula van del mismo largo.',
  })
  .refine(
    (l) =>
      (l.prefijos[0]?.length ?? 0) +
        l.digitosArticulo +
        (l.verificadorInterno ? 1 : 0) +
        l.digitosValor ===
      12,
    {
      message:
        'El prefijo, el artículo y el valor tienen que sumar doce dígitos más el de control.',
    },
  );

/**
 * La tasa de la terminal: entero de 0 a 1000 puntos base (0 a 10 %). El mercado va del 2 al
 * 4 %; un 36 tecleado donde iba 3.6 cobraría una comisión diez veces mayor en cada corte.
 */
/** Los porcentajes de propina que se sugieren: hasta 6 (la tarjeta lo promete; aquí se cumple). */
export const MAXIMO_DE_PORCENTAJES_DE_PROPINA = 6;
function exigirPorcentajesDePropina(valor: unknown): void {
  if (valor === null) return;
  const partes =
    typeof valor === 'string'
      ? valor
          .split(',')
          .map((p) => p.trim())
          .filter((p) => p !== '')
      : null;
  if (partes === null || partes.length > MAXIMO_DE_PORCENTAJES_DE_PROPINA) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      `Los porcentajes de propina son hasta ${String(MAXIMO_DE_PORCENTAJES_DE_PROPINA)}, separados por coma.`,
    );
  }
}

/** El RFC: vacío (o `null`) lo quita; si hay, 12 o 13 caracteres en mayúsculas (`@morphiqpos/domain/venta`). */
function exigirRfc(valor: unknown): void {
  if (valor === null || valor === '') return;
  if (typeof valor !== 'string' || !esRfcValido(valor)) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      'El RFC lleva 12 caracteres (persona moral) o 13 (persona física), en mayúsculas y sin espacios.',
    );
  }
}

function exigirTasaDeTerminal(valor: unknown): void {
  if (valor === null) return;
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0 || valor > 1000) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      'La tasa de la terminal va en puntos base, de 0 a 1000 (3.6 % son 360).',
    );
  }
}

/** Una clave con esquema (DP-9.7): `null` la vacía; lo demás se guarda sólo si tiene forma. */
function exigirForma(esquema: z.ZodType, valor: unknown, porOmision: string): void {
  if (valor === null) return;
  const leido = esquema.safeParse(valor);
  if (!leido.success) {
    throw new ErrorDominio('PUENTE_CAMPO_INVALIDO', leido.error.issues[0]?.message ?? porOmision);
  }
}

function exigirBascula(valor: unknown): void {
  if (valor === null) return;
  const leido = BASCULA.safeParse(valor);
  if (!leido.success) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      leido.error.issues[0]?.message ?? 'La báscula no tiene forma de etiqueta EAN-13.',
    );
  }
}

/**
 * DP-16 · Las alertas de espera de la cocina: enteros de 1 a 240 minutos, y el rojo después del
 * ámbar. Un ámbar mayor que el rojo pintaría la alerta al revés; se rechaza al guardar (la
 * pantalla, además, nunca lo usaría: vuelve a los de siempre).
 */
function exigirAlertasDeCocina(parche: Readonly<Record<string, unknown>>): void {
  const minutos = z.number().int().min(1).max(240);
  const dicen = {
    cocina_alerta_ambar_min: 'Los minutos del ámbar van de 1 a 240.',
    cocina_alerta_roja_min: 'Los minutos del rojo van de 1 a 240.',
  } as const;
  for (const [clave, mensaje] of Object.entries(dicen)) {
    if (clave in parche) exigirForma(minutos, parche[clave], mensaje);
  }
  const ambar = parche['cocina_alerta_ambar_min'];
  const rojo = parche['cocina_alerta_roja_min'];
  if (typeof ambar === 'number' && typeof rojo === 'number' && rojo <= ambar) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      'El rojo tiene que quedar después del ámbar (más minutos).',
    );
  }
}

type Registro = Record<string, unknown>;

function esObjeto(v: unknown): v is Registro {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function serializarConfiguracion(valores: Registro): string {
  let serializada: string;
  try {
    serializada = JSON.stringify(valores);
  } catch {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      'La configuración contiene un valor que no se puede guardar.',
    );
  }
  if (new TextEncoder().encode(serializada).byteLength > MAX_BYTES_CONFIGURACION) {
    throw new ErrorDominio(
      'PUENTE_CAMPO_INVALIDO',
      'La configuración supera el límite total de 64 KiB.',
    );
  }
  return serializada;
}

/**
 * Lee la configuración con la forma que espera su frontend.
 *
 * `publica` recorta a `PUBLICOS`; es lo que usa el endpoint del portal QR.
 */
export async function leerConfiguracion(
  organizacionId: string,
  opciones: { readonly publica?: boolean } = {},
): Promise<Registro> {
  // Con el reintento de lectura: es la que `ConfigContext` pide en CADA carga de
  // pantalla, y es una de las que dejaba el `ECONNRESET` del pooler en el
  // registro. Sólo para leer; ninguna escritura lo lleva.
  const fila = await leyendoConReintento(() =>
    obtenerDb()
      .selectFrom('organizaciones as o')
      .leftJoin('configuracion as c', 'c.organizacion_id', 'o.id')
      .select([
        'o.nombre as nombreNegocio',
        'o.paquete as paquete',
        'o.giro as giro',
        'c.id as configId',
        'c.valores',
        'c.updated_at',
      ])
      .where('o.id', '=', organizacionId)
      .executeTakeFirst(),
  );

  if (fila === undefined) {
    throw new ErrorDominio('PUENTE_NO_ENCONTRADO', 'La organización no existe.');
  }

  const guardados = esObjeto(fila.valores) ? fila.valores : {};
  const completa: Registro = {
    ...CONFIG_POR_OMISION,
    ...guardados,
    // La misma columna que consulta `comando()` es también la que se presenta
    // como paquete. Un valor histórico del JSON nunca la puede contradecir.
    //
    // Y sale NORMALIZADA, igual que en `configuracion/configuracion.ts`. En
    // crudo, esta lectura es la mitad de un defecto: el frontend heredado
    // decide el menú y el dashboard con este campo, y mientras la columna
    // guarde un nombre de D-01 —`tienda`, `cafeteria`, `restaurante`— un valor
    // sin traducir le llega a `getCurrentPackage` como algo que no reconoce.
    // Así, los dos lados entienden los mismos TRES nombres y ninguno tiene que
    // adivinar el giro, que es lo único que el navegador no puede saber.
    paquete_modo: plantillaDeOrganizacion(fila.giro, fila.paquete),
    // El nombre vive en `organizaciones`, no en el documento: es el mismo que
    // usa la facturación y no puede divergir.
    nombre_negocio: fila.nombreNegocio,
    // DP-21 · El IVA sale ya completo (tasa y si va incluido), con lo de un negocio nuevo donde
    // no haya nada guardado: la pantalla enseña lo MISMO con lo que el servidor cobra.
    [CLAVE_DEL_IMPUESTO]: impuestoEn(guardados),
    // DP-21 · Bloque 6 · El prefijo y el primer folio, completos: sin escribir, un negocio lee su
    // folio como siempre (sin prefijo, desde 1).
    [CLAVE_DE_FOLIOS]: foliosEn(guardados),
    // DP-21 · Bloque 12 · Los renglones del papel, completos: sin escribir, sale todo (el de siempre).
    [CLAVE_PAPEL_A_TU_GUSTO]: papelATuGustoEn(guardados),
    // Su `Configuracion.jsx` depende de `updated_date` para volver a hidratar
    // los formularios; sin él los interruptores se quedan con el valor viejo.
    id: fila.configId ?? organizacionId,
    updated_date: (fila.updated_at ?? new Date()).toISOString(),
  };

  // Se construye una copia SIN los prohibidos en vez de borrarlos: un `delete`
  // sobre una clave calculada deja la puerta a que mañana alguien pase una
  // clave que no existe y no pase nada, en silencio.
  const visible: Registro = {};
  for (const [clave, valor] of Object.entries(completa)) {
    if (RETIRADAS.has(clave)) continue;
    if (!NUNCA_SALEN.has(clave)) visible[clave] = valor;
  }

  if (opciones.publica !== true) return visible;

  return recortarALoPublico(visible);
}

/**
 * Guarda una parte de la configuración.
 *
 * Mezcla parcial sobre el documento, como su `update(id, patch)`. El nombre del
 * negocio se escribe en `organizaciones`, no en el JSON.
 */
export async function guardarConfiguracionParcial(
  tx: Transaccion,
  organizacionId: string,
  parcheRecibido: Readonly<Record<string, unknown>>,
  opciones: { readonly desdeComando?: boolean } = {},
): Promise<Registro> {
  // Las claves retiradas no entran al documento, vengan de donde vengan (ver `RETIRADAS`).
  const parche: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(parcheRecibido)) {
    if (!RETIRADAS.has(clave)) parche[clave] = valor;
  }
  for (const prohibido of NUNCA_SALEN) {
    if (prohibido in parche) {
      throw new ErrorDominio(
        'PUENTE_CAMPO_INVALIDO',
        `«${prohibido}» no se guarda por aquí: se compara en el servidor contra un hash.`,
      );
    }
  }
  if (opciones.desdeComando !== true) {
    for (const acotado of SOLO_POR_COMANDO) {
      if (acotado in parche) {
        throw new ErrorDominio(
          'PUENTE_CAMPO_INVALIDO',
          `«${acotado}» tiene su propio comando y exige un rol más estricto.`,
        );
      }
    }
  }
  for (const clave of Object.keys(parche)) {
    if (clave === 'id' || clave === 'updated_date') continue;
    if (!CLAVES_EDITABLES.has(clave)) {
      throw new ErrorDominio(
        'PUENTE_CAMPO_INVALIDO',
        `«${clave}» no es un campo editable de la configuración.`,
      );
    }
  }
  serializarConfiguracion({ ...parche });
  if ('bascula_etiqueta' in parche) exigirBascula(parche['bascula_etiqueta']);
  if (CLAVE_DE_BOTONES in parche) {
    exigirForma(
      BOTONES_DEL_MENU,
      parche[CLAVE_DE_BOTONES],
      'Los botones del menú no tienen forma.',
    );
  }
  if (CLAVE_DEL_TEMA in parche) {
    exigirForma(TEMA_DEL_PORTAL, parche[CLAVE_DEL_TEMA], 'El aspecto del portal no tiene forma.');
  }
  if (CLAVE_DE_QR_DE_MESAS in parche) {
    exigirForma(
      QR_DE_MESAS,
      parche[CLAVE_DE_QR_DE_MESAS],
      'El diseño de los QR de las mesas no tiene forma.',
    );
  }
  if (CLAVE_DE_EXPERIENCIA in parche) {
    exigirForma(
      EXPERIENCIA,
      parche[CLAVE_DE_EXPERIENCIA],
      'La experiencia del negocio no tiene forma.',
    );
  }
  if ('comision_terminal_bp' in parche) exigirTasaDeTerminal(parche['comision_terminal_bp']);
  if ('rfc' in parche) exigirRfc(parche['rfc']);
  if ('propina_porcentajes_sugeridos' in parche) {
    exigirPorcentajesDePropina(parche['propina_porcentajes_sugeridos']);
  }
  if ('ancho_papel_ticket' in parche) {
    exigirForma(
      z.union([z.literal(58), z.literal(80)]),
      parche['ancho_papel_ticket'],
      'El papel del ticket es de 58 o de 80 mm.',
    );
  }
  exigirAlertasDeCocina(parche);
  if ('portal_qr_envia_a_cocina' in parche) {
    exigirForma(
      z.enum(QUIEN_ENVIA),
      parche['portal_qr_envia_a_cocina'],
      'Quién manda a cocina: el mesero o también los comensales.',
    );
  }
  if ('descuentos_permitidos' in parche) {
    exigirForma(z.boolean(), parche['descuentos_permitidos'], '«Permitir descuentos» es sí o no.');
  }
  if ('descuento_siempre_pide_pin' in parche) {
    exigirForma(
      z.boolean(),
      parche['descuento_siempre_pide_pin'],
      '«Todo descuento pide el PIN» es sí o no.',
    );
  }
  if ('almacen_paga_del_cajon' in parche) {
    exigirForma(
      z.boolean(),
      parche['almacen_paga_del_cajon'],
      '«El almacén paga del cajón» es sí o no.',
    );
  }
  if ('cajero_paga_del_cajon' in parche) {
    exigirForma(
      z.boolean(),
      parche['cajero_paga_del_cajon'],
      '«El cajero paga del cajón» es sí o no.',
    );
  }
  if ('mesero_mueve_solo_sus_cuentas' in parche) {
    exigirForma(
      z.boolean(),
      parche['mesero_mueve_solo_sus_cuentas'],
      '«El mesero mueve sólo sus cuentas» es sí o no.',
    );
  }
  if ('cajero_cancela_con_pin_de_gerente' in parche) {
    exigirForma(
      z.boolean(),
      parche['cajero_cancela_con_pin_de_gerente'],
      '«La caja cancela con el PIN de un gerente» es sí o no.',
    );
  }
  if ('retiro_pin_arriba_de_centavos' in parche) {
    exigirForma(
      z.number().int().min(1).max(1_000_000_000).nullable(),
      parche['retiro_pin_arriba_de_centavos'],
      'El monto del retiro con PIN es un importe en pesos, o vacío.',
    );
  }
  if ('copias_de_impresion' in parche) {
    const copias = z.number().int().min(1).max(3);
    exigirForma(
      z.object({ ticket: copias, precuenta: copias, corte: copias }),
      parche['copias_de_impresion'],
      'Las copias de impresión van de 1 a 3.',
    );
  }
  for (const casilla of ['propina_la_elige_mesero', 'propina_la_elige_caja'] as const) {
    if (casilla in parche) {
      exigirForma(z.boolean(), parche[casilla], 'Quién puede elegir la propina es sí o no.');
    }
  }
  if ('nombres_de_cajas' in parche) {
    exigirForma(
      z.array(z.string().max(40).nullable()).max(4),
      parche['nombres_de_cajas'],
      'Los nombres de las cajas son hasta cuatro, de 40 letras como mucho.',
    );
  }
  if ('candado_de_mando_min' in parche) {
    exigirForma(
      z.number().int().min(5).max(30),
      parche['candado_de_mando_min'],
      'El candado de los puestos de mando va de 5 a 30 minutos.',
    );
  }
  if (CLAVE_PAPEL_A_TU_GUSTO in parche) {
    exigirForma(
      esquemaPapelATuGusto,
      parche[CLAVE_PAPEL_A_TU_GUSTO],
      'El papel lleva los dos (precuenta y ticket) con todos sus renglones en sí o no.',
    );
  }
  if (CLAVE_DEL_IMPUESTO in parche) {
    exigirForma(
      esquemaDelImpuesto,
      parche[CLAVE_DEL_IMPUESTO],
      'El IVA es sin IVA, 8 % o 16 %, y dice si va incluido en el precio.',
    );
  }
  if (CLAVE_DE_FOLIOS in parche) {
    exigirForma(
      esquemaDeFolios,
      parche[CLAVE_DE_FOLIOS],
      'Los folios llevan un prefijo de 2 a 4 letras (o ninguno) y el primer folio de las cuentas y de los cortes.',
    );
  }
  if (CLAVE_DE_OPERACION_DESDE in parche) {
    exigirForma(
      z.iso.datetime({ offset: true }),
      parche[CLAVE_DE_OPERACION_DESDE],
      'La fecha desde la que opera el negocio va en ISO 8601 con zona, o vacía.',
    );
  }
  if ('portal_qr_comensales_abren_mesa' in parche) {
    exigirForma(
      z.boolean(),
      parche['portal_qr_comensales_abren_mesa'],
      '«Los comensales pueden abrir su mesa» es sí o no.',
    );
  }

  const nombreNuevo = parche['nombre_negocio'];
  let nombreNormalizado: string | null = null;
  if (nombreNuevo !== undefined) {
    if (typeof nombreNuevo !== 'string') {
      throw new ErrorDominio('PUENTE_CAMPO_INVALIDO', 'El nombre del negocio debe ser texto.');
    }
    const nombre = nombreNuevo.trim();
    if (nombre.length === 0 || nombre.length > 160) {
      throw new ErrorDominio(
        'PUENTE_CAMPO_INVALIDO',
        'El nombre del negocio debe tener entre 1 y 160 caracteres.',
      );
    }
    nombreNormalizado = nombre;
  }

  // Con candado (`for update`): este guardado lee el documento y lo escribe ENTERO. Sin el
  // cerrojo, una escritura del servidor entre las dos (DP-9.4: conectar el teléfono de una
  // estación sube su versión; DP-12.1: la marca de plataforma) se perdería y el código revocado
  // volvería a valer.
  const actual = await leerDocumentoConCandado(tx, organizacionId);

  // `id` y `updated_date` los pone el servidor: si llegan en el parche, se
  // ignoran en vez de guardarse como campos del documento.
  const resto: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(parche)) {
    if (clave === 'nombre_negocio' || clave === 'id' || clave === 'updated_date') continue;
    resto[clave] = valor;
  }

  if (nombreNormalizado !== null) {
    await tx
      .updateTable('organizaciones')
      .set({ nombre: nombreNormalizado, updated_at: new Date() })
      .where('id', '=', organizacionId)
      .execute();
  }

  const anteriores = esObjeto(actual?.valores) ? actual.valores : {};
  // La experiencia (DP-11) se guarda interruptor por interruptor: lo que llega se MEZCLA con lo
  // guardado. Si reemplazara, una pestaña que cargó hace días borraría al guardar «Mascota Morfi»
  // el «Pedir PIN al despertar» que otro aparato encendió después.
  const experienciaNueva = resto[CLAVE_DE_EXPERIENCIA];
  if (esObjeto(experienciaNueva)) {
    const previa = anteriores[CLAVE_DE_EXPERIENCIA];
    resto[CLAVE_DE_EXPERIENCIA] = { ...(esObjeto(previa) ? previa : {}), ...experienciaNueva };
  }
  const valores: Record<string, unknown> = { ...anteriores, ...resto };
  // Lo retirado que hubiera quedado guardado de antes se va con el primer guardado.
  for (const retirada of RETIRADAS) Reflect.deleteProperty(valores, retirada);
  const valoresSerializados = serializarConfiguracion(valores);

  if (actual === undefined) {
    await tx
      .insertInto('configuracion')
      .values({ organizacion_id: organizacionId, valores: valoresSerializados, version: 1 })
      .execute();
  } else {
    await tx
      .updateTable('configuracion')
      .set({
        valores: valoresSerializados,
        version: actual.version + 1,
        updated_at: new Date(),
      })
      .where('id', '=', actual.id)
      .execute();
  }

  return leerConfiguracion(organizacionId);
}
