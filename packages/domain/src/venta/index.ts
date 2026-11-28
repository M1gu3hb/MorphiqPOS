export {
  calcularTotales,
  impuestoExtraido,
  type LineaValorada,
  type ReglaImpuesto,
  type TotalesOrden,
} from './totales.ts';
export {
  costoDeLaVentaEsDesconocido,
  ESTADOS_DEL_COSTO,
  type EstadoDelCosto,
} from './costo-de-la-venta.ts';
export {
  calcularDivision,
  type DivisionCalculada,
  type LineaDivisible,
  type ParticionCalculada,
  type ParticionPedida,
  type TomaDeLinea,
} from './division.ts';
export { esRfcValido, normalizarRfc } from './rfc.ts';
export {
  DIGITOS_MAXIMOS_DEL_TELEFONO,
  DIGITOS_MINIMOS_DEL_TELEFONO,
  LARGO_MAXIMO_DEL_TELEFONO,
  normalizarTelefonoDelPedido,
  type TelefonoDelPedido,
} from './telefono-del-pedido.ts';
export {
  MOTIVOS_ANULACION,
  elConsumoSePerdio,
  etiquetaDelMotivoDeAnulacion,
  partirLineaParaAnular,
  type LineaAnulable,
  type LineaPartida,
  type MotivoAnulacion,
  type PorcionDeLinea,
} from './anulacion.ts';

export {
  evaluarSalidaACredito,
  repartirPago,
  type AplicacionDePago,
  type DocumentoPorCobrar,
  type Evaluacion,
  type MotivoDeAviso,
  type RepartoDePago,
  type SalidaACredito,
  type Veredicto,
} from './credito.ts';

export {
  evaluarDescuento,
  puedeAutorizar,
  type SolicitudDeDescuento,
  type TopeDePuesto,
  type VeredictoDescuento,
} from './descuento.ts';

export {
  evaluarCanje,
  pasivoDeLealtad,
  sellosDeLaVenta,
  type LineaParaSellos,
  type PasivoDeLealtad,
  type SolicitudDeCanje,
  type VeredictoCanje,
} from './lealtad.ts';

export {
  antiguedadDeSaldos,
  avisosDeVencimiento,
  hayMora,
  TRAMOS,
  type Antiguedad,
  type AvisoDeVencimiento,
  type DocumentoDeCartera,
  type Tramo,
} from './cartera.ts';

export {
  embudo,
  saldoDeSurtido,
  sigueVigente,
  versionSiguiente,
  type Embudo,
  type EstadoCotizacion,
  type LineaCotizada,
  type SaldoDeSurtido,
} from './cotizacion.ts';

export {
  desglosarImpuestos,
  type BloqueDeTasa,
  type DesgloseFiscal,
  type FormaIeps,
  type LineaConImpuesto,
  type TasaIva,
} from './impuesto-mixto.ts';

export {
  margenDelCanal,
  precioParaIgualarMargen,
  precioPorCanal,
  type Canal,
  type PrecioDeLista,
  type PrecioResuelto,
  type ProductoConListas,
} from './lista-precio.ts';

export {
  resolverCombo,
  type ComboResuelto,
  type ComponenteDeCombo,
  type LineaDeCombo,
} from './combo.ts';

export {
  CIFRAS_DE_CORTES,
  CIFRAS_DE_CUENTAS,
  SERIE_DE_CORTES,
  SERIE_DE_CUENTAS,
  coincideConElFolio,
  folioAjeno,
  entenderElFolio,
  folioVisible,
  prefijoDeFolioValido,
  prefijoDeLosFolios,
  type AjusteDeFolios,
  type ComoHoy,
  type ConFolios,
  type FolioEntendido,
  type ResultadoDelPrefijo,
} from './folio-visible.ts';

export {
  AVISO_SIN_FOLIO,
  CAMPOS_DEL_PAPEL,
  IDS_DE_CAMPOS,
  LO_QUE_NUNCA_SE_QUITA,
  NOMBRE_DEL_PAPEL,
  PAPELES_DE_VENTA,
  PAPEL_POR_OMISION,
  avisoAlQuitar,
  camposDelPapel,
  completarPapel,
  papelIgual,
  seEnsena,
  type CampoDelPapel,
  type ElegidoDeUnPapel,
  type IdDeCampo,
  type PapelATuGusto,
  type PapelATuGustoParcial,
  type PapelDeVenta,
} from './campos-del-papel.ts';
export { MARCA_PARA_LLEVAR, esParaLlevar, notaParaLlevar } from './para-llevar-en-la-cuenta.ts';
