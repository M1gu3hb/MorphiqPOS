'use client';
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { api, nuevaClave } from '@/api/cliente';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePOSAuth } from '@/lib/POSAuthContext';
import { useConfig } from '@/lib/ConfigContext';
// `generateFolio` se fue con `Venta.create`: el folio lo pone `abrir_mesa`
// dentro de su transacción, y dos pestañas ya no pueden inventar el mismo.
import { formatCurrency } from '@/utils/financialUtils';
import { toast } from 'sonner';
import {
  almacenDelBorrador,
  borrarBorrador,
  claveDelBorrador,
  guardarBorrador,
  leerBorrador,
  limpiarBorradoresDeCuentasCerradas,
} from '~/restaurante/borrador-del-pedido';
import {
  apartarAgotados,
  avisoDeAgotados,
  confirmarEnvio,
  preguntaDeAgotados,
  esRechazoPorAgotado,
} from '~/restaurante/apartar-agotados';
import { anchoDelPapel } from '~/impresion/papel';
import {
  UtensilsCrossed,
  Send,
  Receipt,
  ChefHat,
  Search,
  Users,
  Printer,
  Sparkles,
} from 'lucide-react';
// `ventaTotales` ya no se importa aquí: el subtotal, el costo y el margen los
// devuelve `enviar_pedido` calculados sobre las líneas que acaba de escribir,
// en la misma transacción. Sumar detalles en el navegador era la mitad del
// defecto D-05 y todo el «HOTFIX 6A — rescate de totales en CERO».
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { MESA_STATUS_CONFIG, ZONAS_MESA, insigniaDeEstadoDeMesa } from '@/lib/constants';
import MesaShape from '@/components/mesas/MesaShape';
import MesaGridMobile from '@/components/mesero/MesaGridMobile';
import { nubesPorCuenta } from '~/restaurante/avance-por-estacion';
import MeseroCartFAB from '@/components/mesero/MeseroCartFAB';
import { BotonQueAgrega, useRejillaQueVuelveArriba } from '~/tacto/BotonQueAgrega';
import PreCuentaTicket from '@/components/tickets/PreCuentaTicket';
import { coincideConLaBusqueda } from '~/restaurante/buscar-producto';
import { ordenarMenu } from '@morphiqpos/domain/catalogo';
import { coloresPorCategoria, franjaDeLaCategoria } from '~/restaurante/rejilla/colores';
import { PestanasDeCategoria } from '~/restaurante/rejilla/PestanasDeCategoria';
import PropinaDialog from '@/components/propinas/PropinaDialog';
import { elMeseroEligeLaPropina } from '~/venta/propina-en-la-caja';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import MesaHuerfanaDialog from '@/components/mesero/MesaHuerfanaDialog';
import ProductoFichaExpandible from '@/components/mesero/ProductoFichaExpandible';
import SolicitudesQRCardList from '@/components/mesero/SolicitudesQRCardList';
import AlertasMeseroDialog from '@/components/mesero/AlertasMeseroDialog';
import SeleccionModificadoresDialog from '@/components/mesero/SeleccionModificadoresDialog';
import OpcionesNoLeidasDialog from '@/components/mesero/OpcionesNoLeidasDialog';
import ListosParaRecogerCard from '@/components/mesero/ListosParaRecogerCard';
import AbrirMesaDialog from '@/components/mesero/AbrirMesaDialog';
import CantidadVariableDialog from '@/components/mesero/CantidadVariableDialog';
import { TIPO_VENTA, formatearCantidadVariable } from '@/utils/tipoVentaUtils';
import PrecioProductoMesero, { VariableBadge } from '@/components/mesero/PrecioProductoMesero';
import { ArrowLeftRight, Combine, ScanLine, Volume2 } from 'lucide-react';
import { useCajaAbierta } from '@/lib/useCajaAbierta';
import { useIsDark } from '@/lib/ThemeContext';
import { FLOOR_BG } from '@/lib/darkPalettes';
import { printDocument } from '@/lib/print';
import { tipsEnabled, getPorcentajesSugeridos } from '@/utils/tipsUtils';
import {
  asignacionActiva,
  debeEscucharAudio,
  debeUsarNombreEnVoz,
  filtrarMesasParaUsuario,
  responsableTexto,
  responsableColor,
  resolverMeseroResponsable,
  // `colorParaUsuario` ya no se importa: el color de quien atiende lo DERIVA el
  // puente de `empleos.color` al leer la mesa. Mandarlo desde aquí creaba una
  // tercera copia del mismo dato que envejecía sola.
} from '@/lib/asignacionMesas';
import { ROLES } from '@/lib/constants';
import { claves } from '~/cliente/claves-de-consulta';
import {
  mesasDelPlano,
  zonaDeLaMesa,
  zonaDeSusMesas,
  zonasConMesas,
  zonasDelNegocio,
} from '~/cliente/mesas-del-mapa';
import { ColaDeUnoEnUno } from '~/restaurante/cola-de-uno-en-uno';
import { liberarMesaConPregunta } from '~/restaurante/unir-mesas/liberar-con-pregunta';
import { opcionesParaElComando } from '~/venta/opciones-en-pos';
import {
  porcionesQueNoSeVenden,
  porcionesQueNoSeVendenAviso,
} from '~/restaurante/toma-de-pedido/renglon-para-el-comando';
import { precioConOpciones } from '~/restaurante/toma-de-pedido/precio-de-las-opciones';
import { GlobosDeSolicitud } from '~/restaurante/GlobosDeSolicitud';
import { solicitudesPorMesa } from '~/restaurante/globos-de-solicitud';
import { SelectorDeVista } from '~/restaurante/SelectorDeVista';
import { conSusOpciones, pideOpciones } from '~/restaurante/opciones-de-los-platillos';
import {
  consultaDeLasOpciones,
  useOpcionesDeLosPlatillos,
} from '~/restaurante/use-opciones-de-los-platillos';
import { CancelarDelMesero } from '~/restaurante/CancelarDelMesero';
// DP-25 · Pedir la cuenta con platillos sin entregar: el servidor avisa y aquí se confirma.
import { AvisoDePendientesDeLaCuenta } from '~/restaurante/AvisoDePendientesDeLaCuenta';
import { pendientesDelRechazo } from '~/restaurante/pendientes-de-la-cuenta';
import { UnirMesasEnElMapa } from '~/restaurante/unir-mesas/UnirMesasEnElMapa';
import {
  cajaDeLaUnion,
  nombreConUnidas,
  sinAbsorbidas,
} from '~/restaurante/unir-mesas/plano-de-union';
import { Link, useLocation } from '@/enrutado';
import { usePuesto } from '@/components/configuracion/usePuesto';

import { VistaDeSolicitudes } from '~/restaurante/VistaDeSolicitudes';
// DP-15.1 · Quién ve «Cambiar de mesa» en el panel de la mesa: dirección siempre; el mesero, en sus mesas.
import { puedeMoverLaCuenta } from '~/restaurante/puede-mover-la-cuenta';
// DP-21 · Bloque 10 · «Cambiar de mesa» abre aquí mismo las mesas libres: no saca del mapa.
import { CambiarDeMesaAqui } from '~/restaurante/CambiarDeMesaAqui';
import { avisoDelCambio, puedeUnirODividir } from '~/restaurante/cambiar-de-mesa-aqui';
// DP-25 · Parte 3 · Lo que el mesero ve dentro de la mesa: el estado de cada platillo con sus
// opciones, la leyenda con su «?» y el aviso de la cuenta que otro cerró.
import { LoEnviadoDeLaMesa } from '~/restaurante/LoEnviadoDeLaMesa';
import { LeyendaDeLaMesa } from '~/restaurante/LeyendaDeLaMesa';
import { AvisoDeCuentaCerradaEnElMapa, VigilaLaCuenta } from '~/restaurante/VigilaLaCuenta';
// DP-12.2: el portal en modo mesero (escanear el QR, mantener presionada una mesa, el carrito).
import BarcodeScanner from '@/components/barcode/BarcodeScanner';
import { esPedidoListo } from '~/restaurante/globos-de-solicitud';
import { CarritoDelPortalParaElMesero } from '~/restaurante/portal-mesero/CarritoDelPortalParaElMesero';
import { DialogoDelPortalModoMesero } from '~/restaurante/portal-mesero/DialogoDelPortalModoMesero';
import { ElegirLaMesa } from '~/restaurante/portal-mesero/ElegirLaMesa';
import { MenuDeLaMesa } from '~/restaurante/portal-mesero/MenuDeLaMesa';
import { QrDeLaMesaEnPantalla } from '~/restaurante/portal-mesero/QrDeLaMesaEnPantalla';
import { tokenDelQrEscaneado } from '~/restaurante/portal-mesero/qr-escaneado';
import { usePulsacionLarga } from '~/restaurante/portal-mesero/use-pulsacion-larga';
// DP-21 · Bloque 9 (O4/M2): el mapa se escala al espacio que hay.
import { MapaDeMesas } from '~/tacto/MapaDeMesas';
import { cajasDelMapa } from '~/tacto/escala-del-mapa';
import { useEscanerDelDocumento } from '~/cliente/use-escaner-del-documento';
import {
  almacenDelAparato,
  guardarVista,
  leerVistaGuardada,
} from '~/restaurante/vista-de-solicitudes';
import { frasePorSolicitud, getAlertConfig, speak } from '@/lib/voiceAlert';
import { sonar, sonarAntesDeHablar } from '~/sonidos/gestor';
import { avisarSiSeQuitoElDescuento } from '~/venta/avisar-descuento-quitado';
import { folioVisible } from '@morphiqpos/domain/venta';

// Hook simple para detectar móvil
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768,
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isMobile;
};
// `generarCodigoCaja` se fue: el código de caja lo genera `solicitar_cuenta` en
// el servidor con `crypto.getRandomValues`, y REUSA el anterior si la cuenta ya
// se pidió una vez. Generarlo aquí con `Math.random` daba un código nuevo en
// cada intento y dejaba al cajero buscando un número que ya no existía.

/**
 * Convierte una cantidad a la cadena decimal que aceptan los comandos.
 *
 * `orden_lineas.cantidad` es `numeric(14,4)`: viaja como texto porque un float
 * en JSON ya no es el número que se capturó. Devuelve `null` cuando la cantidad
 * no es positiva, para que la línea no llegue a salir.
 */
const cantidadParaComando = (valor) => {
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return null;
  const texto = numero.toFixed(4);
  return texto.replace(/0+$/, '').replace(/\.$/, '');
};

export default function MeseroWithBoundary() {
  return (
    <ErrorBoundary
      fallbackTitle="Ocurrió un error al mostrar esta mesa."
      fallbackMessage="Volvamos al mapa para que puedas continuar."
    >
      <Mesero />
    </ErrorBoundary>
  );
}

function Mesero() {
  const { posUser } = usePOSAuth();
  const miPuesto = usePuesto();
  const { config } = useConfig();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const isDark = useIsDark();
  const floor = isDark ? FLOOR_BG.dark : FLOOR_BG.light;
  const { hayCaja: cajaAbiertaActiva, refetch: refetchCaja } = useCajaAbierta();

  const [zonaActiva, setZonaActiva] = useState('Interior');
  const [mesaActiva, setMesaActiva] = useState(null);
  const [ventaActiva, setVentaActiva] = useState(null);
  const [detallesVenta, setDetallesVenta] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  // DP-23 · La rejilla de platillos vuelve arriba al cambiar de categoría o de búsqueda.
  const rejillaRef = useRejillaQueVuelveArriba(`${categoriaFiltro}|${busquedaProducto}`);
  const [loading, setLoading] = useState(false);
  const [notaMesa, setNotaMesa] = useState('');
  // DP-15 · El pedido a medias se guarda en este aparato mientras se arma (`borrador-del-pedido`).
  useEffect(() => {
    if (!posUser?.id || !mesaActiva?.id || !mesaActiva?.venta_activa_id) return;
    guardarBorrador(
      almacenDelBorrador(),
      claveDelBorrador(posUser.id, mesaActiva.id),
      { ordenId: mesaActiva.venta_activa_id, carrito, nota: notaMesa },
      Date.now(),
    );
  }, [carrito, notaMesa, mesaActiva?.id, mesaActiva?.venta_activa_id, posUser?.id]);

  // Open table modal (6A: ahora con alergias + celebración)
  const [showAbrirMesa, setShowAbrirMesa] = useState(false);
  const [mesaParaAbrir, setMesaParaAbrir] = useState(null);
  const [abriendoMesa, setAbriendoMesa] = useState(false);

  // Pre-cuenta print
  const [showPreCuenta, setShowPreCuenta] = useState(false);
  const [preCuentaData, setPreCuentaData] = useState(null);

  // Propina (RP — antes de pedir cuenta)
  const [showPropinaMesero, setShowPropinaMesero] = useState(false);
  // DP-25 · { propinaData, pendientes } cuando la mesa tiene platillos sin entregar.
  const [avisoDePendientes, setAvisoDePendientes] = useState(null);
  // DP-21 · Bloque 10: el panel de «Cambiar de mesa», abierto sobre el de la mesa.
  const [cambiandoDeMesa, setCambiandoDeMesa] = useState(false);

  // Reparación de mesa huérfana (estado != libre pero sin venta_activa_id)
  const [mesaHuerfana, setMesaHuerfana] = useState(null);
  const [liberandoHuerfana, setLiberandoHuerfana] = useState(false);

  // DP-9.3: Mesas o Solicitudes. La vista la recuerda ESTE aparato: así uno se queda de estación.
  const [vista, setVista] = useState(() => leerVistaGuardada(almacenDelAparato()));
  const cambiarVista = (nueva) => {
    setVista(nueva);
    guardarVista(almacenDelAparato(), nueva);
  };
  // Configuración personal de alertas/voz del mesero
  const [showAlertasMesero, setShowAlertasMesero] = useState(false);
  // Modal de selección de modificadores al agregar producto
  const [productoParaPersonalizar, setProductoParaPersonalizar] = useState(null);
  // Cada turno de la cola abre un diálogo nuevo (`key`): si el siguiente es el MISMO platillo, sin
  // esto salía con las opciones y la nota del anterior.
  const [turnoDePersonalizar, setTurnoDePersonalizar] = useState(0);
  // DP-14.1-4: la lectura de opciones de un platillo que las pide ({ producto, estado }).
  const [lecturaDeOpciones, setLecturaDeOpciones] = useState(null);
  // DP-14.1-4 · Cerrar el diálogo de «no se leyeron» cancela los toques que esperaban. DP-14
  // ronda 2: el número cambia SÓLO al cerrar, no con cada toque (antes el segundo toque rápido
  // cancelaba al primero y el platillo se perdía).
  const toqueDeOpcionesRef = useRef(0);
  // Dos toques rápidos en platillos con opciones: el segundo espera su turno, no pisa al primero.
  const colaDePersonalizarRef = useRef(new ColaDeUnoEnUno());
  // 6B / 1.D — Modal de cantidad/porción para productos variables
  const [productoVariable, setProductoVariable] = useState(null);
  const { data: solicitudesPendRaw = [], isFetched: solicitudesLeidas } = useQuery({
    queryKey: ['solicitudes_qr_mesero_count'],
    queryFn: () => api.entidades.SolicitudQR.filter({ estado: 'pendiente' }),
    initialData: [],
    refetchInterval: 6000,
    enabled: config?.portal_qr_activo === true,
  });
  // Cuenta filtrada según asignación
  const solicitudesActivas = useMemo(() => {
    const arr = Array.isArray(solicitudesPendRaw) ? solicitudesPendRaw : [];
    if (!posUser) return arr;
    if (posUser.rol === ROLES.ADMIN) return arr;
    if (posUser.rol !== ROLES.WAITER) return [];
    if (!asignacionActiva(config)) return arr;
    return arr.filter((s) => !s?.mesero_destino_id || s.mesero_destino_id === posUser.id);
  }, [solicitudesPendRaw, posUser, config]);

  // DP-9.2: los globos de solicitud sobre cada mesa, en los dos modos (con y sin asignación).
  // Son las mismas solicitudes que cuenta el botón, agrupadas por mesa. Atender una desde su
  // globo relee las solicitudes y las mesas (el mesero que la atiende puede quedarse con ella).
  const solicitudesDeCadaMesa = useMemo(
    () => solicitudesPorMesa(solicitudesActivas),
    [solicitudesActivas],
  );
  // DP-12.2: el portal de una mesa en modo mesero (por el QR escaneado o por el aviso «Pedido
  // listo para confirmar»), el globo de la mesa mantenida presionada y su QR en la pantalla.
  // DP-13.2: la cámara es del documento; si se entró sin recargar, abrir recarga una vez.
  const { abierto: escaneandoQr, abrir: abrirElEscaner, cerrar: cerrarElEscaner } =
    useEscanerDelDocumento();
  const [portalDeMesa, setPortalDeMesa] = useState(null);
  const [menuDeMesa, setMenuDeMesa] = useState(null);
  const [qrEnPantalla, setQrEnPantalla] = useState(null);
  const cerrarMenuDeMesa = useCallback(() => setMenuDeMesa(null), []);
  const releerTrasAtender = (solicitud) => {
    if (solicitud && esPedidoListo(solicitud) && solicitud.mesa_id) {
      setPortalDeMesa({ mesaId: solicitud.mesa_id });
    }
    queryClient.invalidateQueries({ queryKey: ['solicitudes_qr_mesero_count'] });
    queryClient.invalidateQueries({ queryKey: ['solicitudes_qr_mesero'] });
    queryClient.invalidateQueries({ queryKey: ['solicitudes_qr_admin'] });
    queryClient.invalidateQueries({ queryKey: claves.mesas.activas() });
  };
  const globosDe = (mesa, lugar) => {
    const deLaMesa = solicitudesDeCadaMesa.get(mesa.id);
    if (!deLaMesa || deLaMesa.length === 0) return null;
    return (
      <GlobosDeSolicitud
        solicitudes={deLaMesa}
        mesaNumero={mesa.numero}
        alAtender={releerTrasAtender}
        lugar={lugar}
      />
    );
  };

  // DP-9.3: la voz de las solicitudes suena SÓLO en la vista «Solicitudes» (antes la soltaba el
  // vigilante global en cualquier pantalla). Cada aparato la configura en Alertas: sonido, voz o
  // las dos; `speak` respeta el modo. El nombre del mesero sólo va en las suyas.
  const anunciarSolicitudes = (nuevas) => {
    // DP-21 · Bloque 14: «Silenciar notificaciones del administrador» manda también aquí: el
    // administrador no oye el aviso ni la voz de las solicitudes (sigue viendo las insignias).
    if (!debeEscucharAudio(posUser, config)) return;
    const alertas = getAlertConfig();
    // DP-12.6: el aviso (Signal) es del gestor de sonido y la voz empieza cuando termina.
    const sonido =
      alertas.modo === 'sonido' || alertas.modo === 'sonido_voz'
        ? sonarAntesDeHablar('solicitud')
        : Promise.resolve();
    nuevas.forEach((s, i) => {
      const propia = Boolean(s.mesero_destino_id) && s.mesero_destino_id === posUser?.id;
      const nombre =
        propia && alertas.decir_nombre && debeUsarNombreEnVoz(config, s) ? posUser?.nombre || '' : '';
      sonido.then(() =>
        setTimeout(() => speak(frasePorSolicitud(s.tipo, s.mesa_numero, nombre)), 280 + i * 1400),
      );
    });
  };
  const portalActivo = config?.portal_qr_activo === true;
  // DP-12.2: mantener presionada una mesa (o clic derecho) abre su globo: «Ver mesa» y «Ver QR».
  const pulsacionLarga = usePulsacionLarga((mesaId, x, y) => {
    const mesa = mesasZona.find((m) => m.id === mesaId);
    if (mesa) setMenuDeMesa({ id: mesa.id, numero: mesa.numero, x, y });
  });
  const enSolicitudes = portalActivo && vista === 'solicitudes';

  // Refs para evitar doble cierre y cerrar el sheet hijo antes que el Dialog
  const cartFabRef = useRef(null);
  const isClosingRef = useRef(false);

  // Claves de idempotencia (F1-02 §8, trampa T5). Una por diálogo abierto y
  // reusada mientras siga abierto: el segundo toque en «Abrir mesa», «Enviar a
  // Cocina» o «Solicitar cuenta» describe el MISMO hecho, y con la misma clave
  // el servidor devuelve el primer resultado en vez de crear una segunda cuenta,
  // duplicar las líneas del pedido o emitir otro código de caja. Se limpian al
  // terminar bien para que el siguiente envío de la misma mesa sea uno nuevo.
  const claveAbrirRef = useRef(null);
  const claveEnvioRef = useRef(null);
  const claveCuentaRef = useRef(null);

  // Sin initialData:[] (evita "no hay mesas" antes del primer fetch).
  const { data: mesasRaw, isPending: mesasLoading } = useQuery({
    // Sólo las activas, con su clave propia (ver Cocina): el dato previo que conserva
    // `placeholderData` es siempre el de ESTA consulta, nunca la lista con las de baja.
    queryKey: claves.mesas.activas(),
    queryFn: () => api.entidades.Mesa.filter({ activo: true }),
    refetchInterval: 5000,
    placeholderData: (prev) => prev,
    staleTime: 3000,
  });
  const mesasRawSafe = Array.isArray(mesasRaw) ? mesasRaw : [];
  // DP-24 · 4.4: las nubecitas por estación del mapa («Cantina ✓», «Cocina 2 de 4»). Salen del mismo
  // cálculo que los contadores de la tarjeta de la mesa y de las comandas vivas, por cuenta.
  const { data: comandasDelMapa } = useQuery({
    queryKey: ['pedidos_del_mapa'],
    queryFn: () =>
      api.entidades.PedidoPreparacion.filter(
        { estado: ['nuevo', 'en_preparacion', 'listo'] },
        '-created_date',
        300,
      ),
    refetchInterval: 5000,
    placeholderData: (prev) => prev,
    staleTime: 3000,
  });
  const nubes = useMemo(
    () => nubesPorCuenta(Array.isArray(comandasDelMapa) ? comandasDelMapa : []),
    [comandasDelMapa],
  );
  const nubesDe = (mesa) => nubes[mesa?.venta_activa_id] ?? [];
  // DP-25 · Parte 3 · 3.1: las comandas de la cuenta abierta (misma lectura que la tarjeta de
  // «Listo para recoger»: una sola consulta) dicen en qué va cada platillo enviado.
  const ventaIdDeLaMesa = ventaActiva?.id || mesaActiva?.venta_activa_id || null;
  const { data: comandasDeLaMesa } = useQuery({
    queryKey: ['pedidos_listos_mesero', ventaIdDeLaMesa || 'none'],
    queryFn: async () => {
      if (!ventaIdDeLaMesa) return [];
      const arr = await api.entidades.PedidoPreparacion.filter({ venta_id: ventaIdDeLaMesa });
      return Array.isArray(arr) ? arr : [];
    },
    enabled: !!ventaIdDeLaMesa,
    refetchInterval: 1500,
    staleTime: 1500,
    placeholderData: (prev) => prev,
  });
  const comandasDeLaCuenta = Array.isArray(comandasDeLaMesa) ? comandasDeLaMesa : [];
  // DP-25 · 3.3: los colores de la mesa de la leyenda, los mismos del mapa.
  const coloresDeMesa = useMemo(
    () =>
      Object.entries(MESA_STATUS_CONFIG)
        .filter(([k]) => !['pagada', 'cancelada'].includes(k))
        .map(([k, v]) => ({ clave: k, etiqueta: v.label, relleno: v.fill, borde: v.stroke })),
    [],
  );
  // DP-25 · 3.5: lo que le pasó a la cuenta que otro cerró; se queda en el mapa hasta que se quita.
  const [avisoDeCuenta, setAvisoDeCuenta] = useState(null);
  // DP-15.1 · Los pedidos a medias de cuentas que ya se cobraron o cerraron (en caja, otro aparato)
  // se barren de este aparato: no se ofrecen ni estorban. Sin mesas leídas no se barre nada.
  useEffect(() => {
    if (!Array.isArray(mesasRaw) || mesasRaw.length === 0) return;
    const vivas = new Set(mesasRaw.map((m) => m?.venta_activa_id).filter(Boolean));
    limpiarBorradoresDeCuentasCerradas(almacenDelBorrador(), vivas, Date.now());
  }, [mesasRaw]);
  const cargandoMesas = mesasLoading && !mesasRaw;

  // Filtro por asignación: admin ve todas, mesero ve sus asignadas si está activo.
  const mesas = useMemo(
    () => filtrarMesasParaUsuario(mesasRawSafe, posUser, config),
    [mesasRawSafe, posUser, config],
  );
  const asignActiva = asignacionActiva(config);
  const sinMesasAsignadas =
    asignActiva && posUser?.rol === ROLES.WAITER && mesas.length === 0 && mesasRawSafe.length > 0;

  // Helper que MesaShape/MesaGridMobile usan para pintar la banda de color.
  const getResponsable = useCallback(
    (mesa) => {
      const nombre = responsableTexto(mesa, config);
      const color = responsableColor(mesa, config);
      if (!nombre && !color) return null;
      return { nombre, color };
    },
    [config],
  );

  // HOTFIX 6A.3: removemos initialData:[] para distinguir "todavía cargando"
  // de "ya cargó y está vacío". En móvil con red lenta, mostrar "Sin productos"
  // antes del primer fetch era el bug visible.
  const {
    data: productos,
    isFetched: productosFetched,
    isLoading: productosLoading,
  } = useQuery({
    queryKey: ['productos_pos'],
    queryFn: () => api.entidades.ProductoTerminado.filter({ activo: true, visible_en_pos: true }),
    placeholderData: (prev) => prev,
    staleTime: 5000,
    // DP-15 · Lo que la cocina marca «agotado del día» se ve aquí en menos de medio minuto (y el
    // servidor lo niega de todos modos al enviar).
    refetchInterval: 30_000,
  });
  // QA1-4 (DP-13.5): el puente no trae las opciones del platillo; sin ellas el diálogo de
  // opciones no se abría y la quesadilla salía a cocina sin su relleno obligatorio.
  const { opciones: opcionesDeLosPlatillos, listas: opcionesListas } =
    useOpcionesDeLosPlatillos();
  const productosArr = useMemo(
    () => conSusOpciones(Array.isArray(productos) ? productos : [], opcionesDeLosPlatillos),
    [productos, opcionesDeLosPlatillos],
  );
  const cargandoProductos = !productosFetched && productosLoading;

  const { data: categorias = [] } = useQuery({
    queryKey: ['categorias'],
    // FIX: filtrar activo:true para que categorías eliminadas no sigan
    // apareciendo como pills en el listado de productos del mesero.
    queryFn: () => api.entidades.CategoriaProducto.filter({ activo: true }, 'orden'),
    initialData: [],
  });

  // F3: la lista de estaciones ya no se descarga aquí. El ruteo producto →
  // categoría → estación lo resuelve `enviar_pedido` con `resolverEstacion`
  // dentro de su transacción, y con la estación general como respaldo
  // obligatorio. Cuando ese ruteo vivía en el navegador, una lectura fallida
  // mandaba el pedido entero a la cocina genérica en vez de a la barra.

  // DP-24 · EL orden del menú (categoría, lugar en ella, nombre): el mismo del portal y de la Caja.
  const coloresDeCategoria = useMemo(() => coloresPorCategoria(categorias), [categorias]);
  const productosFiltrados = useMemo(() => {
    let list = ordenarMenu(productosArr, categorias);
    if (categoriaFiltro !== 'todas') list = list.filter((p) => p?.categoria_id === categoriaFiltro);
    // DP-D178 · Con acentos o sin ellos, encuentra igual («limon» encuentra «Limón»).
    if (busquedaProducto) list = list.filter((p) => coincideConLaBusqueda(p?.nombre, busquedaProducto));
    return list;
  }, [productosArr, categorias, categoriaFiltro, busquedaProducto]);

  const totalCarrito = useMemo(
    () => carrito.reduce((s, i) => s + i.precio_venta * i.cantidad, 0),
    [carrito],
  );
  const totalActual = useMemo(
    () => detallesVenta.reduce((s, d) => s + (d.subtotal || 0), 0),
    [detallesVenta],
  );

  // El plano de la zona y sus pestañas cuentan sólo mesas en servicio (21-10).
  const mesasDeLaZona = mesasDelPlano(mesas || [], zonaActiva);
  // DP-9.6: las mesas absorbidas en una unión no se pintan; la principal dice con cuáles va.
  const mesasZona = useMemo(
    () =>
      sinAbsorbidas(mesasDeLaZona).map((m) => {
        const unidas = nombreConUnidas(m, mesasDeLaZona);
        return unidas ? { ...m, nombre: m.nombre ? `${m.nombre} · ${unidas}` : unidas } : m;
      }),
    [mesasDeLaZona],
  );
  // DP-9.6: «Unir mesas» en el mapa. Desde la mesa activa se llega con `?unir=<mesa>`.
  const { search } = useLocation();
  const unirDesde = new URLSearchParams(search).get('unir');
  const [uniendo, setUniendo] = useState(false);
  // DP-12.3: se entró a «Unir mesas» para separar una unión (el globo de la mesa, la mesa libre).
  const [separarAlEntrar, setSepararAlEntrar] = useState(null);
  // La mesa desde la que se llegó con `?unir=`: la dirección se limpia al entrar, el ancla no.
  const [anclaDeUnir, setAnclaDeUnir] = useState(null);
  const anclaUbicada = useRef(null);
  useEffect(() => {
    // `mesas` es una lista vacía hasta que llega la primera lectura: antes de eso no se decide
    // que la mesa ya no existe.
    if (!unirDesde || anclaUbicada.current === unirDesde || cargandoMesas) return;
    anclaUbicada.current = unirDesde;
    // La zona de la mesa desde la que se llegó, para que esté en el plano. Una sola vez: luego
    // el mesero puede cambiar de zona.
    const ancla = mesas.find((m) => m.id === unirDesde);
    // DP-12.3: si la mesa ya no se puede unir (ya no existe, quedó dentro de otra unión), se dice
    // y el ancla vieja sale de la dirección: no vuelve a abrir el modo unir con ella.
    if (!ancla || ancla.unida_a_mesa_id) {
      toast.info('Esa mesa ya no se puede unir desde aquí: elige las mesas en el mapa.');
      window.history.replaceState(null, '', window.location.pathname);
      return;
    }
    setZonaActiva(zonaDeLaMesa(ancla));
    setAnclaDeUnir(ancla.id);
    setUniendo(true);
    window.history.replaceState(null, '', window.location.pathname);
  }, [unirDesde, mesas, cargandoMesas]);
  const puedeUnir = posUser?.rol === ROLES.WAITER || posUser?.rol === ROLES.ADMIN;
  // Las zonas del NEGOCIO, no sólo la lista fija: una mesa en «Salón» se ve (DP-5).
  const zonasConCount = zonasConMesas(
    mesas || [],
    zonasDelNegocio([], mesas || [], ZONAS_MESA),
  ).map(({ zona, cuantas }) => ({
    zona,
    count: cuantas,
  }));

  // La zona vigente sale de las zonas que esta persona SÍ tiene (cierre del 21-10): con la
  // asignación encendida, una mesera con sus mesas sólo en «Barra» abría en «Interior» —sin
  // pestañas, porque hay una sola zona— y leía que no había mesas, sin forma de llegar a la suya.
  const primeraZonaConMesas = zonasConCount[0]?.zona;
  const zonaSinMesas = !zonasConCount.some((z) => z.zona === zonaActiva);
  useEffect(() => {
    if (primeraZonaConMesas && zonaSinMesas) setZonaActiva(primeraZonaConMesas);
  }, [primeraZonaConMesas, zonaSinMesas]);

  // DP-14 ronda 2 · Con la asignación encendida la mesera ve también las mesas sin mesero: entra,
  // UNA vez, a la zona de las SUYAS (las demás quedan en sus pestañas). Si llegó a unir desde una
  // mesa, manda la zona de esa mesa.
  const zonaPropia =
    asignActiva && posUser?.rol === ROLES.WAITER
      ? zonaDeSusMesas(mesas, zonasConCount, posUser.id)
      : null;
  const zonaPropiaElegida = useRef(false);
  useEffect(() => {
    if (zonaPropiaElegida.current || zonaPropia === null || unirDesde) return;
    zonaPropiaElegida.current = true;
    setZonaActiva(zonaPropia);
  }, [zonaPropia, unirDesde]);

  // — Click on mesa
  const onMesaClick = async (mesa) => {
    if (!mesa || !mesa.id) {
      toast.error('Mesa inválida');
      return;
    }
    try {
      // Bloqueo defensivo: si la asignación está activa y la mesa no es mía y no soy admin,
      // no debería poder abrirla. (En la práctica ya no la verá, pero protegemos por si llega.)
      if (
        asignActiva &&
        posUser?.rol === ROLES.WAITER &&
        mesa.mesero_asignado_id &&
        mesa.mesero_asignado_id !== posUser.id
      ) {
        toast.error(`Esta mesa está asignada a ${mesa.mesero_asignado_nombre || 'otro mesero'}.`);
        return;
      }
      if (mesa.estado === 'libre') {
        claveAbrirRef.current = nuevaClave();
        setMesaParaAbrir(mesa);
        setShowAbrirMesa(true);
        return;
      }
      if (mesa.estado === 'limpieza') {
        if (!confirm('¿Marcar mesa como limpia y disponible?')) return;
        // `liberar_mesa` deja la mesa igual que estos diez campos sueltos, pero
        // en una transacción: `Mesa.estado` y `Mesa.venta_activa_id` ya no se
        // escriben desde el navegador, que es lo que permitía «mesa libre con
        // venta viva». Y si falla, falla — antes el `.catch(() => {})` de
        // Caja.jsx:462 dejaba la mesa ocupada apuntando a una venta cancelada.
        // DP-9.6: si es la principal de mesas unidas, pregunta «¿Separar o dejarlas unidas?».
        const liberada = await liberarMesaConPregunta(
          mesa.id,
          (entrada) => api.comandos.ejecutar('/api/restaurante/liberar-mesa', entrada),
          (mesas || []).some((m) => m.unida_a_mesa_id === mesa.id),
        );
        if (!liberada) return;
        queryClient.invalidateQueries({ queryKey: ['mesas'] });
        toast.success(`Mesa ${mesa.numero} lista`);
        return;
      }
      // Mesa huérfana: estado != libre pero sin venta_activa_id ⇒ ofrecer reparación
      if (!mesa.venta_activa_id) {
        setMesaHuerfana(mesa);
        return;
      }
      // Open existing sale
      setLoading(true);
      // DP-15 · Si el mesero ya llevaba algo en esta cuenta (y el teléfono recargó), se recupera.
      const borrador = posUser?.id
        ? leerBorrador(
            almacenDelBorrador(),
            claveDelBorrador(posUser.id, mesa.id),
            mesa.venta_activa_id,
            Date.now(),
          )
        : null;
      setCarrito(borrador ? [...borrador.carrito] : []);
      if (borrador) {
        setNotaMesa(borrador.nota);
        toast.info('Recuperamos lo que llevabas en esta mesa');
      }
      setBusquedaProducto('');
      setCategoriaFiltro('todas');
      setMesaActiva(mesa);
      if (mesa.venta_activa_id) {
        // Sin `.catch(() => null)` ni `.catch(() => [])`: el puente ya
        // distingue «no hay cuenta» de «no pude leerla», y esos dos rellenos
        // volvían a confundirlo — la mesa ocupada se abría como si no tuviera
        // cuenta y el mesero creía que no se había pedido nada (F1-06 §4.3).
        const venta = await api.entidades.Venta.get(mesa.venta_activa_id);
        const detalles = await api.entidades.DetalleVenta.filter({ venta_id: venta.id });
        setVentaActiva(venta);
        setDetallesVenta(Array.isArray(detalles) ? detalles : []);
      } else {
        setVentaActiva(null);
        setDetallesVenta([]);
      }
    } catch (err) {
      console.error('[Mesero] onMesaClick error:', err);
      toast.error(err?.message || 'No se pudo abrir la mesa');
      setVentaActiva(null);
      setDetallesVenta([]);
    } finally {
      setLoading(false);
    }
  };

  const confirmarAbrirMesa = async (formData) => {
    if (!mesaParaAbrir?.id) {
      toast.error('Mesa inválida');
      setShowAbrirMesa(false);
      return;
    }
    if (abriendoMesa) return;
    setAbriendoMesa(true);
    try {
      const personas = parseInt(formData?.personas) || 1;
      const cliente = (formData?.cliente_nombre || '').trim();
      const alergias = (formData?.notas_alergias || '').trim();
      const celebracion = formData?.celebracion_especial === true;
      const tipoCele = (formData?.tipo_celebracion || '').trim();
      // D-16, la mesa huérfana: la venta se creaba y el `Mesa.update` que la
      // ataba iba detrás con un `.catch(() => {})`. Si fallaba quedaba una
      // cuenta abierta que ninguna mesa referenciaba y un toast que decía
      // «Mesa N abierta». `abrir_mesa` escribe orden y mesa en UNA transacción:
      // o las dos, o ninguna. El folio, el mesero que atiende y el estado los
      // pone el servidor — de ahí que ya no se manden.
      if (claveAbrirRef.current === null) claveAbrirRef.current = nuevaClave();
      const r = await api.comandos.ejecutar(
        '/api/restaurante/abrir-mesa',
        {
          mesaId: mesaParaAbrir.id,
          personas,
          clienteNombre: cliente,
          notas: formData?.notas || '',
          notasAlergias: alergias,
          celebracionEspecial: celebracion,
          tipoCelebracion: celebracion ? tipoCele : '',
        },
        claveAbrirRef.current,
      );
      // La cuenta se relee por el puente para pintarla tal como quedó en la
      // base (folio incluido) en vez de fabricarla en memoria.
      const venta = await api.entidades.Venta.get(r.ordenId);
      claveAbrirRef.current = null;
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
      setShowAbrirMesa(false);
      // Open the sale dialog directly
      setMesaActiva({
        ...mesaParaAbrir,
        estado: r.estadoMesa,
        venta_activa_id: r.ordenId,
        personas_actuales: personas,
        cliente_temporal: cliente,
        notas_alergias: alergias,
        celebracion_especial: celebracion,
        tipo_celebracion: celebracion ? tipoCele : '',
      });
      setVentaActiva(venta);
      setDetallesVenta([]);
      setMesaParaAbrir(null);
      toast.success(`Mesa ${r.mesaNumero} abierta`);
    } catch (err) {
      console.error('[Mesero] confirmarAbrirMesa error:', err);
      // El dominio ya traduce: «esa mesa ya está abierta» dice más que
      // «No se pudo abrir la mesa».
      toast.error(err?.message || 'No se pudo abrir la mesa. Intenta de nuevo.');
      setShowAbrirMesa(false);
    } finally {
      setAbriendoMesa(false);
    }
  };

  // Cierre seguro: solo limpia estados locales, no toca BD ni la mesa.
  // 1. Cierra el bottom sheet hijo PRIMERO (evita que AnimatePresence intente desmontar
  //    un nodo después de que Radix ya removió el portal padre → causa removeChild).
  // 2. Espera 2 frames a que terminen las animaciones de salida.
  // 3. Limpia el estado local.
  // Usa isClosingRef para evitar doble ejecución (X custom + onOpenChange + ESC).
  const cerrarDialog = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    try {
      // Cerrar primero el sheet del carrito si está abierto
      if (cartFabRef.current?.isOpen?.()) {
        cartFabRef.current.close();
      }
    } catch (e) {
      console.error('[Mesero] cerrar sheet hijo:', e);
    }
    // Esperar a que terminen animaciones de salida del sheet antes de
    // desmontar el Dialog padre. 2 rAF ≈ ~32ms es suficiente para Framer.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          setMesaActiva(null);
          setVentaActiva(null);
          setDetallesVenta([]);
          setCarrito([]);
          setNotaMesa('');
          setLoading(false);
        } catch (err) {
          console.error('[Mesero] cerrarDialog error:', err);
        } finally {
          // Reset del flag tras un pequeño margen para permitir reapertura
          setTimeout(() => {
            isClosingRef.current = false;
          }, 100);
        }
      });
    });
  }, []);

  // Detecta si el producto tiene modificadores activos con opciones activas.
  // Si los tiene, abrimos modal de personalización; si no, agregamos directo.
  const productoTieneModificadores = (producto) => {
    const arr = Array.isArray(producto?.modificadores) ? producto.modificadores : [];
    return arr.some(
      (g) =>
        g?.activo !== false &&
        String(g?.nombre || '').trim() &&
        (Array.isArray(g.opciones) ? g.opciones : []).some(
          (o) => o?.activo !== false && String(o?.nombre || '').trim(),
        ),
    );
  };

  // El platillo con opciones que se está personalizando es uno a la vez: el que llega mientras
  // tanto se encola y se abre al confirmar o cerrar el anterior.
  const abrirPersonalizacion = (producto) => {
    if (colaDePersonalizarRef.current.llegar(producto)) {
      setTurnoDePersonalizar((n) => n + 1);
      setProductoParaPersonalizar(producto);
    }
  };
  const cerrarPersonalizacion = () => {
    setTurnoDePersonalizar((n) => n + 1);
    setProductoParaPersonalizar(colaDePersonalizarRef.current.terminar());
  };

  const agregarAlCarrito = async (productoTocado) => {
    // DP-15 · El agotado del día no entra al pedido: se dice, y el mesero ofrece otra cosa.
    if (productoTocado?.agotado_hoy === true) {
      toast.error(`${productoTocado.nombre} se agotó por hoy`);
      return;
    }
    // QA1-4 (DP-13.5): antes de agregar hay que saber si el platillo pide opciones. Si todavía no
    // llegaron (la tableta recién abrió la mesa), se esperan: el toque no se pierde.
    // DP-14.1-4: lo que NO pide opciones (lo dice la lectura guardada o la pista del producto) se
    // agrega al instante, aunque la lectura falle o tarde. Lo que sí las pide, o no se sabe, espera
    // la lectura con su tiempo límite; si falla, el diálogo ofrece «Reintentar» y no bloquea lo demás.
    let producto = productoTocado;
    // DP-14.1 · La pista del puente (`tiene_opciones`) es de ahora; la lectura de opciones que ya
    // se tiene puede ser la guardada de antes. Si el platillo dice que tiene grupos y la lectura no
    // se los conoce, se relee en vivo antes de agregarlo sin su opción.
    const sinSusGrupos =
      productoTocado?.tiene_opciones === true && !productoTieneModificadores(productoTocado);
    const esperaLaLectura = opcionesListas
      ? sinSusGrupos
      : pideOpciones(productoTocado, undefined) !== 'no';
    if (esperaLaLectura) {
      const toque = toqueDeOpcionesRef.current;
      const aviso = setTimeout(
        () => setLecturaDeOpciones({ producto: productoTocado, estado: 'leyendo' }),
        600,
      );
      try {
        const opciones = opcionesListas
          ? await queryClient.fetchQuery(consultaDeLasOpciones())
          : await queryClient.ensureQueryData(consultaDeLasOpciones());
        // Cerró el diálogo mientras se leía: el toque ya no vale.
        if (toque !== toqueDeOpcionesRef.current) return;
        producto = conSusOpciones([productoTocado], opciones)[0];
        setLecturaDeOpciones(null);
      } catch (error) {
        console.error('[Mesero] opciones de los platillos:', error);
        if (toque === toqueDeOpcionesRef.current) {
          setLecturaDeOpciones({ producto: productoTocado, estado: 'fallo' });
        }
        return;
      } finally {
        clearTimeout(aviso);
      }
    }
    // 6B / 1.D — Si es producto variable, abrir modal de cantidad/porción.
    // El flujo de modificadores y precio_fijo queda intacto.
    if (
      producto?.tipo_venta === TIPO_VENTA.VARIABLE_MEDIDA ||
      producto?.tipo_venta === TIPO_VENTA.PORCION_CONTENEDOR
    ) {
      setProductoVariable(producto);
      return;
    }
    if (productoTieneModificadores(producto)) {
      // Abrir modal — la confirmación se procesa en confirmarPersonalizacion
      abrirPersonalizacion(producto);
      return;
    }
    sonar('agregar');
    setCarrito((prev) => {
      const existe = prev.find((i) => i.id === producto.id);
      if (existe)
        return prev.map((i) => (i.id === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i));
      return [
        ...prev,
        {
          ...producto,
          cantidad: 1,
          notas: '',
          _notaUsuario: '',
          _exclusiones: [],
          _modificadores: [],
        },
      ];
    });
  };

  // 6B / 1.D — Confirma el modal de cantidad/porción y agrega línea nueva al carrito.
  // Cada línea variable es independiente (no agrupa) porque cada cantidad puede diferir.
  // El item lleva flag `_variable` con todos los snapshots; `precio_venta` y `cantidad`
  // se setean para que totalCarrito, ProductoFichaExpandible y enviarPedido funcionen
  // sin tocar su lógica (precio_venta * cantidad = precio_total_linea con cantidad=1).
  const confirmarCantidadVariable = (snapshot) => {
    const producto = productoVariable;
    if (!producto || !snapshot) {
      setProductoVariable(null);
      return;
    }
    const precioLinea = Number(snapshot?.precio_total_linea) || 0;
    // DP-16 · La barbacoa por peso con opciones (las tortillas) pasa al diálogo de opciones con su
    // peso ya puesto: el renglón suma la opción una vez.
    if (productoTieneModificadores(producto)) {
      setProductoVariable(null);
      abrirPersonalizacion({ ...producto, _variablePendiente: snapshot });
      return;
    }
    sonar('agregar');
    setCarrito((prev) => [
      ...prev,
      {
        ...producto,
        // En carrito: cantidad lógica = 1 (la cantidad real está en _variable)
        cantidad: 1,
        // precio_venta efectivo = precio total ya calculado (incluye cantidad real)
        precio_venta: precioLinea,
        notas: '',
        _notaUsuario: '',
        _exclusiones: [],
        _modificadores: [],
        _variable: snapshot, // bandera con todos los snapshots para enviarPedido
      },
    ]);
    setProductoVariable(null);
  };

  // Confirma el modal de personalización: agrega línea NUEVA al carrito
  // (no agrupa con líneas iguales sin modificadores, porque cada combinación
  // de opciones puede ser distinta — más simple y correcto).
  const confirmarPersonalizacion = ({ modificadores, notas }) => {
    const producto = productoParaPersonalizar;
    if (!producto) return;
    // Texto plano para mostrar en carrito/cocina (sin JSON crudo).
    const textoMod = (Array.isArray(modificadores) ? modificadores : [])
      .filter((m) => m && Array.isArray(m.opciones) && m.opciones.length > 0)
      .map(
        (m) =>
          `${m.grupo_nombre}: ${m.opciones
            .map((o) => o.nombre)
            .filter(Boolean)
            .join(', ')}`,
      )
      .join(' · ');
    const notasFinales = [textoMod, (notas || '').trim()].filter(Boolean).join(' · ');
    // DP-16 · El carrito enseña el precio con las opciones (el servidor lo vuelve a calcular).
    const { _variablePendiente: variable, ...sinPendiente } = producto;
    const base = variable ? Number(variable.precio_total_linea) || 0 : Number(producto.precio_venta) || 0;
    sonar('agregar');
    setCarrito((prev) => [
      ...prev,
      {
        ...sinPendiente,
        cantidad: 1,
        precio_venta: precioConOpciones(base, modificadores),
        notas: notasFinales,
        _notaUsuario: (notas || '').trim(),
        _exclusiones: [],
        _modificadores: Array.isArray(modificadores) ? modificadores : [],
        ...(variable ? { _variable: variable } : {}),
      },
    ]);
    cerrarPersonalizacion();
  };

  // Actualiza la nota final que viajará a cocina para un item del carrito.
  const actualizarNotasItem = (id, nuevasNotas) => {
    setCarrito((prev) =>
      prev.map((i) =>
        i?.id === id
          ? { ...i, notas: nuevasNotas || '', _notaUsuario: nuevasNotas || i._notaUsuario || '' }
          : i,
      ),
    );
  };
  const actualizarExclusionesItem = (id, exclusiones) => {
    setCarrito((prev) =>
      prev.map((i) =>
        i?.id === id ? { ...i, _exclusiones: Array.isArray(exclusiones) ? exclusiones : [] } : i,
      ),
    );
  };

  const cambiarCantidad = (id, delta) => {
    // DP-11.3: fuera del actualizador (StrictMode lo corre dos veces).
    const linea = carrito.find((i) => i.id === id);
    sonar(linea && linea.cantidad + delta > 0 ? 'cantidad' : 'quitar');
    setCarrito((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, cantidad: i.cantidad + delta } : i))
        .filter((i) => i.cantidad > 0),
    );
  };

  const enviarPedido = () => enviarRenglones(carrito, false);

  /**
   * DP-15.1 · Si el servidor rechaza el envío porque un platillo se agotó, se relee el menú, se
   * apartan los renglones agotados con su aviso y se envía el resto UNA vez. Devuelve los renglones
   * que quedan, o `null` si no se pudo saber qué se agotó (entonces se muestra el error del servidor).
   */
  const apartarLoAgotado = async (renglones) => {
    let menu;
    try {
      menu = await queryClient.fetchQuery({
        queryKey: ['productos_pos'],
        queryFn: () =>
          api.entidades.ProductoTerminado.filter({ activo: true, visible_en_pos: true }),
        staleTime: 0,
      });
    } catch {
      return null;
    }
    const { quedan, apartados } = apartarAgotados(renglones, Array.isArray(menu) ? menu : []);
    if (apartados.length === 0) return null;
    setCarrito([...quedan]);
    // DP-16 · Un toque de confirmación antes de mandar el resto: es otro pedido que el que se armó.
    const enviar = await confirmarEnvio(toast, preguntaDeAgotados(apartados));
    if (!enviar) {
      toast.warning(avisoDeAgotados(apartados));
      return [];
    }
    return quedan;
  };

  const enviarRenglones = async (renglones, yaReintentado) => {
    if (!Array.isArray(renglones) || renglones.length === 0) {
      toast.error('El carrito está vacío');
      return;
    }
    const mesaRef = mesaActiva;
    const ventaRef = ventaActiva;
    if (!mesaRef?.id) {
      toast.error('No hay mesa activa');
      return;
    }
    if (!ventaRef?.id) {
      toast.error('No hay venta activa para esta mesa');
      return;
    }

    setLoading(true);
    try {
      // D-05, los «detalles shadow»: cada `DetalleVenta.create` iba con su
      // propio catch y, cuando uno fallaba, la línea que NO se pudo crear se
      // conservaba en memoria y se sumaba al total. La cuenta enseñaba
      // productos que no existían en la base y el toast decía «tardaron en
      // guardarse» — no tardaron: fallaron.
      //
      // `enviar_pedido` escribe líneas, comandas e items en UNA transacción: o
      // entran todas o no entra ninguna, así que no hay estado intermedio que
      // rescatar. Con ello se van también el `PedidoPreparacion.create` por
      // estación (lo agrupa el servidor), el `Venta.update` de totales (los
      // calcula sobre las líneas que acaba de escribir) y el `Mesa.update` a
      // `pedido_enviado` con `.catch(() => {})` que hacía mentir al mapa.
      //
      // NINGÚN precio viaja: el catálogo lo pone dentro de la transacción.
      const lineas = [];
      for (const item of renglones) {
        const variableSnap = item?._variable || null;
        // Para un producto variable la cantidad REAL es la del snapshot (peso o
        // porciones), no el 1 lógico con el que el carrito lo agrupa. Mandar 1
        // haría que el servidor cobrara una unidad en vez de los 350 g.
        const cantidadCruda =
          variableSnap?.tipo_venta === TIPO_VENTA.VARIABLE_MEDIDA
            ? variableSnap.cantidad_variable
            : variableSnap?.tipo_venta === TIPO_VENTA.PORCION_CONTENEDOR
              ? variableSnap.cantidad_porciones
              : item.cantidad;
        // DP-18 · A8 · Un renglón por porción con decimales (de un borrador viejo) se nombra y se
        // quita; si no, el servidor rechazaba la ronda entera y el mesero no podía mandarla.
        if (porcionesQueNoSeVenden(item)) {
          toast.error(porcionesQueNoSeVendenAviso(item));
          return;
        }
        const cantidad = cantidadParaComando(cantidadCruda);
        if (cantidad === null) {
          toast.error(`La cantidad de ${item?.nombre || 'un producto'} no es válida.`);
          return;
        }
        const linea = {
          productoId: item.id,
          cantidad,
          // `notas` ya trae los modificadores en texto plano (los arma
          // `confirmarPersonalizacion`), que es lo que cocina lee.
          notas: item.notas || '',
        };
        // DP-14.6-3 · La elección viaja también ESTRUCTURADA: el servidor la valida (una opción
        // obligatoria sin elegir no entra) y la guarda sin tener que leerla de la nota.
        const opciones = opcionesParaElComando({ modificadores: item._modificadores });
        if (opciones.length > 0) linea.opciones = opciones;
        if (
          variableSnap?.tipo_venta === TIPO_VENTA.VARIABLE_MEDIDA &&
          variableSnap.unidad_variable
        ) {
          linea.unidad = variableSnap.unidad_variable;
        }
        lineas.push(linea);
      }

      if (claveEnvioRef.current === null) claveEnvioRef.current = nuevaClave();
      const enviado1 = await api.comandos.ejecutar(
        '/api/restaurante/enviar-pedido',
        { ordenId: ventaRef.id, lineas, notas: notaMesa || '' },
        claveEnvioRef.current,
      );
      avisarSiSeQuitoElDescuento(enviado1);
      // Clave consumida: el siguiente tiempo que mande esta misma mesa es otro
      // hecho y necesita su propia clave.
      claveEnvioRef.current = null;

      // Releemos cuenta y líneas por el puente. El total viene ya calculado por
      // el servidor y convertido a pesos por el mapa, así que la pantalla no
      // vuelve a sumar dinero.
      const [ventaFresca, detallesFrescos] = await Promise.all([
        api.entidades.Venta.get(ventaRef.id),
        api.entidades.DetalleVenta.filter({ venta_id: ventaRef.id }),
      ]);

      // F3.1 + BLOQUE 0: invalidar+refetch para que el pedido aparezca en vivo
      // en Cocina y en el watcher de "listos" del propio Mesero, sin polling.
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
      queryClient.invalidateQueries({ queryKey: ['pedidos_cocina'] });
      queryClient.refetchQueries({ queryKey: ['pedidos_cocina'], type: 'active' }).catch(() => {});
      toast.success('¡Pedido enviado a cocina!');
      sonar('enviarACocina');
      if (posUser?.id && mesaActiva?.id) {
        borrarBorrador(almacenDelBorrador(), claveDelBorrador(posUser.id, mesaActiva.id));
      }
      setCarrito([]);
      setNotaMesa('');
      setVentaActiva(ventaFresca);
      setDetallesVenta(Array.isArray(detallesFrescos) ? detallesFrescos : []);
    } catch (err) {
      console.error('[Mesero] enviarPedido error:', err);
      if (!yaReintentado && esRechazoPorAgotado(err)) {
        const quedan = await apartarLoAgotado(renglones);
        if (quedan !== null) {
          // Es OTRO pedido (menos renglones): su propia clave, no la del que se rechazó.
          claveEnvioRef.current = null;
          if (quedan.length > 0) return await enviarRenglones(quedan, true);
          return;
        }
      }
      // El mensaje llega traducido por el dominio («no hay inventario
      // suficiente», «esa cuenta ya se cerró»). Se muestra tal cual.
      toast.error(err?.message || 'No se pudo enviar el pedido. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // F3.2: callback tras entregar desde ListosParaRecogerCard.
  // El card llama al comando de entrega. Aquí solo reflejamos el estado que el
  // SERVIDOR dice que tiene ahora la mesa: `null` significa que no la tocó
  // (queda otra estación cocinando, o la cuenta ya está pedida), y en ese caso
  // no la pisamos con 'ocupada' como hacía la versión anterior.
  const handleAfterEntregar = useCallback((res) => {
    if (res?.mesaCambiada && res?.estadoMesa) {
      setMesaActiva((prev) => (prev ? { ...prev, estado: res.estadoMesa } : prev));
    }
  }, []);

  // pedirCuenta: PRIMERO mostramos modal de propina, después se confirma en finalizarCuenta.
  //
  // El «FIX BUG PC» que revalidaba el consumo contra la BD desaparece: la
  // validación vive dentro de `solicitar_cuenta`, que cotiza las líneas
  // persistidas antes de marcar nada. El estado local ya no decide si la mesa
  // consumió, y por eso tampoco puede equivocarse cuando va desincronizado.
  const pedirCuenta = async () => {
    const mesaRef = mesaActiva;
    const ventaRef = ventaActiva;

    if (!mesaRef?.id) {
      toast.error('No hay mesa activa');
      return;
    }
    if (!ventaRef?.id) {
      toast.error('No hay consumo activo para solicitar cuenta');
      return;
    }

    // FIX BUG: si la caja se acaba de abrir desde Caja mientras el mesero
    // sigue dentro del dialog, el snapshot local puede estar viejo (hasta 8s).
    // Forzamos un refetch puntual y revalidamos contra el resultado fresco.
    let cajaOk = cajaAbiertaActiva;
    if (!cajaOk && typeof refetchCaja === 'function') {
      try {
        const r = await refetchCaja();
        const cortesFresh = Array.isArray(r?.data) ? r.data : [];
        cajaOk = cortesFresh.some(
          (c) => c?.estado === 'abierto' && (c?.tipo_corte === 'cierre_diario' || !c?.tipo_corte),
        );
      } catch (e) {
        console.warn('[Mesero] refetchCaja:', e);
      }
    }
    if (!cajaOk) {
      toast.error('No se puede solicitar cuenta porque la caja está cerrada. Abre caja primero.');
      return;
    }

    // Anti-doble solicitud: si ya está en cuenta_solicitada (estado en mesa o venta),
    // no permitir generar otra. Releemos la venta fresca de BD para no fiarnos de caché.
    if (mesaRef.estado === 'cuenta_solicitada' || ventaRef.estado === 'cuenta_solicitada') {
      toast.info('La cuenta ya fue solicitada para esta mesa.');
      return;
    }
    // Las tres redes que había aquí se van con el comando:
    //
    //  1. La relectura de la venta con .catch(() => null) (anti-doble
    //     solicitud): solicitar_cuenta REUSA el código de caja anterior si la
    //     cuenta ya se pidió, así que un segundo toque no genera un código
    //     nuevo que deje al cajero buscando un número que ya no existe.
    //  2. La validación de consumo contra DetalleVenta + PedidoPreparacion con
    //     .catch(() => []): el comando lanza ORDEN_VACIA cuando la mesa no ha
    //     consumido nada. Cuando esa lectura fallaba, el [] decía «esta mesa
    //     aún no tiene productos enviados a cocina» con la mesa llena.
    //  3. El «HOTFIX 6A — Rescate de totales en CERO»: existía porque el total
    //     se calculaba releyendo los detalles y la relectura podía fallar.
    //     solicitar_cuenta congela los totales que cotizar calcula DENTRO de la
    //     misma transacción en la que marca la cuenta solicitada, así que ya no
    //     hay una cuenta en cero que rescatar ni un Venta.update que lo intente.

    // Una clave por intento de pedir la cuenta, compartida por los tres caminos
    // (sin propinas, delegada al QR y modal de propina): dos toques seguidos son
    // el mismo hecho y no deben emitir dos códigos de caja.
    claveCuentaRef.current = nuevaClave();

    // Si propinas están desactivadas, saltar el modal y solicitar cuenta directo.
    if (!tipsEnabled(config)) {
      finalizarPedirCuenta({
        propina_monto: 0,
        propina_porcentaje: 0,
        propina_tipo: 'sin_propina',
        propina_origen: 'mesero',
      });
      return;
    }

    // === FLUJO QR-DISPARADO (mesero_dispara | ambos) ===
    // Si la propina QR está activa Y el modo de cuenta delega al cliente,
    // el mesero NO elige propina aquí. Marcamos la venta como "esperando
    // selección del comensal" y el QR del cliente abrirá automáticamente
    // la pantalla de propina por polling.
    const modoCuenta = config?.portal_qr_cuenta_modo || 'mesero_dispara';
    const propinaQRActiva =
      config?.portal_qr_activo === true && config?.portal_qr_permitir_propina_cliente !== false;
    const delegaAlCliente =
      propinaQRActiva && (modoCuenta === 'mesero_dispara' || modoCuenta === 'ambos');

    if (delegaAlCliente) {
      finalizarPedirCuenta({
        propina_monto: 0,
        propina_porcentaje: 0,
        propina_tipo: 'pendiente_cliente',
        propina_origen: 'pendiente_portal_qr',
      });
      return;
    }

    // DP-21 (M12): sin la casilla «Mesero» de Configuración → Propinas, «Pedir cuenta» nunca
    // enseña el diálogo de propina: la cuenta se pide y la propina queda pendiente para quien sí
    // la elige (los comensales o la Caja). El servidor tampoco la aceptaría.
    if (!elMeseroEligeLaPropina(config)) {
      finalizarPedirCuenta({
        propina_monto: 0,
        propina_porcentaje: 0,
        propina_tipo: 'pendiente',
        propina_origen: 'mesero',
      });
      return;
    }
    // Flujo clásico: abrir modal de propina del mesero.
    setShowPropinaMesero(true);
  };

  // Finaliza el flujo de solicitar cuenta tras elegir propina (o "decidir en caja").
  const finalizarPedirCuenta = async (propinaData, aunConPendientes = false) => {
    const mesaRef = mesaActiva;
    const ventaRef = ventaActiva;

    setLoading(true);
    setShowPropinaMesero(false);
    try {
      // El `Venta.update` con el código y los totales y el `Mesa.update` con
      // `.catch(() => {})` detrás eran dos escrituras sueltas: la venta pasaba a
      // `cuenta_solicitada` y la mesa no, y Caja y el mapa discrepaban.
      // `solicitar_cuenta` mueve las dos en una transacción.
      //
      // La propina viaja en PUNTOS BASE enteros: 10 % es 1000. `0.1` no existe
      // exacto en punto flotante y los puntos base sí. Y el importe NO se manda:
      // el comando lo calcula sobre el total que acaba de cotizar.
      // Con la confirmación el cuerpo cambia: es otro intento, con su propia clave.
      if (claveCuentaRef.current === null || aunConPendientes) claveCuentaRef.current = nuevaClave();
      const r = await api.comandos.ejecutar(
        '/api/restaurante/solicitar-cuenta',
        {
          ordenId: ventaRef.id,
          propinaPuntosBase: Math.round((Number(propinaData?.propina_porcentaje) || 0) * 100),
          propinaTipo: propinaData?.propina_tipo || 'sin_propina',
          ...(aunConPendientes ? { aunConPendientes: true } : {}),
        },
        claveCuentaRef.current,
      );
      claveCuentaRef.current = null;

      // La cuenta y sus líneas se releen por el puente para que la precuenta
      // imprima lo que quedó en la base —totales incluidos— y no lo que este
      // navegador creía tener. Antes el ticket se armaba con `{...ventaRef,
      // ...payloadVenta}`, es decir, con números de memoria.
      const [ventaFresca, detallesFrescos] = await Promise.all([
        api.entidades.Venta.get(r.ordenId),
        api.entidades.DetalleVenta.filter({ venta_id: r.ordenId }),
      ]);

      // BLOQUE 0: que Caja vea la cuenta solicitada en ≤2s.
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
      queryClient.invalidateQueries({ queryKey: ['ventas_pendientes_caja'] });
      queryClient
        .refetchQueries({ queryKey: ['ventas_pendientes_caja'], type: 'active' })
        .catch(() => {});

      const ventaActualizada = {
        ...ventaFresca,
        // `propina_monto` no es columna de `ordenes` —la propina vive en `pagos`
        // y se registra al cobrar—, así que el importe que enseña la precuenta
        // es el que devuelve el comando, en centavos.
        propina_monto: Number(r.propinaSugeridaCentavos) / 100,
      };
      const codigo = r.codigoCaja;
      setPreCuentaData({
        venta: ventaActualizada,
        detalles: Array.isArray(detallesFrescos) ? detallesFrescos : [],
        mesa: mesaRef,
        codigo,
      });
      cerrarDialog();
      setTimeout(() => setShowPreCuenta(true), 200);

      // Mensaje contextual: si delegamos al QR, el mesero debe saber que espera al cliente.
      if (propinaData?.propina_tipo === 'pendiente_cliente') {
        toast.success(
          `Cuenta solicitada · Cód: ${codigo}. Esperando propina desde el QR del comensal.`,
        );
      } else {
        toast.success(`Cuenta solicitada. Código: ${codigo}`);
      }
    } catch (err) {
      // DP-25: a la mesa le faltan platillos por entregar. No es un fallo: se avisa en grande y
      // quien pide la cuenta decide si la pide de todos modos o regresa.
      const pendientes = pendientesDelRechazo(err?.datos);
      if (pendientes) {
        claveCuentaRef.current = null;
        setAvisoDePendientes({ propinaData, pendientes });
        return;
      }
      console.error('[Mesero] finalizarPedirCuenta error:', err);
      // «Esa mesa todavía no ha consumido nada», «esa cuenta ya se cerró en
      // caja»: el dominio ya lo dice en español y mejor que un genérico.
      toast.error(err?.message || 'No se pudo solicitar la cuenta. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // DP-15 (QA, J-H4): la hoja se cuenta en el servidor ANTES de imprimirse. De ese rastro dependen
  // el PIN para quitar o cancelar con la precuenta impresa (DP-13.2) y la marca de copia; una
  // impresión que no deja rastro es justo la que permite cobrar la hoja vieja.
  const imprimirPreCuenta = async () => {
    if (!preCuentaData?.venta?.id) return;
    try {
      await api.comandos.ejecutar('/api/restaurante/imprimir-precuenta', {
        ordenId: preCuentaData.venta.id,
        anchoMm: anchoDelPapel(config?.ancho_papel_ticket),
      });
    } catch (err) {
      toast.error(err?.message || 'No se pudo registrar la precuenta. Intenta de nuevo.');
      return;
    }
    sonar('ticket');
    printDocument({ mode: 'thermal', title: `PreCuenta-${folioVisible(preCuentaData?.venta?.serie, preCuentaData?.venta?.folio, config, 'numero')}` });
  };

  // Liberar una mesa huérfana (sin venta_activa_id). NO borra ventas reales.
  const liberarMesaHuerfana = async () => {
    const mesaRef = mesaHuerfana;
    if (!mesaRef?.id) {
      setMesaHuerfana(null);
      return;
    }
    setLiberandoHuerfana(true);
    try {
      // Mismo comando que la mesa en limpieza. Y trae una garantía que estos
      // diez campos sueltos no daban: si la mesa SÍ tuviera una cuenta con
      // consumo, `liberar_mesa` se niega con MESA_NO_LIBERABLE en vez de
      // borrarla de la vista. La reparación deja de poder tapar una venta sin
      // cobrar.
      const liberada = await liberarMesaConPregunta(mesaRef.id, (entrada) =>
        api.comandos.ejecutar('/api/restaurante/liberar-mesa', entrada),
      );
      if (!liberada) return;
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
      toast.success(`Mesa ${mesaRef.numero} liberada`);
      setMesaHuerfana(null);
    } catch (err) {
      console.error('[Mesero] liberarMesaHuerfana error:', err);
      toast.error(err?.message || 'No se pudo liberar la mesa. Intenta de nuevo.');
    } finally {
      setLiberandoHuerfana(false);
    }
  };

  // DP-15.1 · Quién ve «Cambiar de mesa»: dirección siempre; el mesero, en SUS mesas. DP-22 · La misma
  // regla para el panel de la tableta y para la hoja del teléfono (`MeseroCartFAB`).
  const puedeCambiarDeMesaAqui = Boolean(
    ventaActiva &&
      mesaActiva?.id &&
      puedeMoverLaCuenta({
        puesto: miPuesto,
        yoId: posUser?.id,
        atiendeId: resolverMeseroResponsable(mesaActiva, config)?.id,
        unida:
          Boolean(mesaActiva.unida_a_mesa_id) ||
          (mesas || []).some((m) => m.unida_a_mesa_id === mesaActiva.id),
      }),
  );

  // DP-22 · Hallazgo 35: con la cuenta ya pedida, el camino a la pantalla Precuenta (que reimprime y
  // marca la hoja) para que el mesero no dependa del menú. `null` mientras la cuenta no se pide.
  const hrefDeLaPrecuenta =
    ventaActiva?.id && mesaActiva?.estado === 'cuenta_solicitada'
      ? `/restaurante/precuenta?cuenta=${encodeURIComponent(ventaActiva.id)}`
      : null;

  return (
    <div className="space-y-4">
      {/* Header — flex-wrap para que en móvil no se desborde la fila de botones
          (Solicitudes / Alertas / Audio). En desktop queda en una línea. */}
      <div className="flex items-start sm:items-center gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, hsl(4,72%,46%) 0%, hsl(4,72%,34%) 100%)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            <UtensilsCrossed className="w-5 h-5 text-primario-texto" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-heading font-bold leading-tight">Mesero</h1>
            <p className="text-xs text-muted-foreground truncate">
              Toca una mesa para abrir o gestionar
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {/* Configuración personal de voz/alertas — solo para meseros */}
          {posUser?.rol === ROLES.WAITER && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowAlertasMesero(true)}
              className="gap-1.5 shrink-0"
              title="Configurar mi voz y alertas"
            >
              <Volume2 className="w-4 h-4" />
              <span>Alertas</span>
            </Button>
          )}
        </div>
      </div>

      {/* DP-9.3: arriba de las zonas, Mesas o Solicitudes. «Solicitudes» es la pantalla entera. */}
      {portalActivo && (
        <SelectorDeVista
          vista={enSolicitudes ? 'solicitudes' : 'mesas'}
          pendientes={solicitudesActivas.length}
          alCambiar={cambiarVista}
        />
      )}

      {enSolicitudes ? (
        <VistaDeSolicitudes
          solicitudes={solicitudesActivas}
          cargando={!solicitudesLeidas}
          alAtender={releerTrasAtender}
          alAnunciar={anunciarSolicitudes}
        />
      ) : (
        <>
      {avisoDeCuenta && (
        <AvisoDeCuentaCerradaEnElMapa aviso={avisoDeCuenta} alQuitar={() => setAvisoDeCuenta(null)} />
      )}
      {/* Zone tabs */}
      {zonasConCount.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {zonasConCount.map(({ zona, count }) => (
            <button
              key={zona}
              onClick={() => setZonaActiva(zona)}
              className={`shrink-0 px-3 py-1.5 any-pointer-coarse:min-h-(--altura-tactil) rounded-lg text-xs font-semibold transition-all ${zonaActiva === zona ? 'bg-primary text-primario-texto shadow-md' : 'bg-superficie border text-muted-foreground'}`}
            >
              {zona} <span className="opacity-90">({count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Aviso si mesero sin mesas asignadas */}
      {sinMesasAsignadas && (
        <div className="px-4 py-3 rounded-xl bg-advertencia/10 border-2 border-advertencia/30 text-sm text-advertencia flex items-start gap-2">
          <UtensilsCrossed className="w-5 h-5 shrink-0 mt-0.5 text-advertencia" />
          <div className="flex-1">
            <p className="font-bold">No tienes mesas asignadas</p>
            <p className="text-xs opacity-90">Pide al dueño o al gerente que te asigne mesas.</p>
          </div>
        </div>
      )}

      {/* MAP — Desktop usa posiciones libres; mobile usa grid.
          Fondo "madera" dark-aware (FLOOR_BG). */}
      {!uniendo && (puedeUnir || portalActivo) && (
        <div className="flex flex-wrap justify-end gap-2">
          {portalActivo && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={abrirElEscaner}
            >
              <ScanLine className="w-4 h-4" /> Escanear QR
            </Button>
          )}
          {puedeUnir && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={mesasLoading}
              onClick={() => setUniendo(true)}
            >
              <Combine className="w-4 h-4" /> Unir mesas
            </Button>
          )}
        </div>
      )}

      {/* DP-12.2: el portal de la mesa en modo mesero, el globo de la mesa y su QR. */}
      <BarcodeScanner
        open={escaneandoQr}
        title="Escanear el QR de la mesa"
        // DP-14.6: un código que no es de una mesa no cierra el escáner (en modo continuo sólo se
        // cierra cuando es una mesa; el mismo código no se repite por 1.5 s).
        continuous
        etiquetaDelRespaldo="Elegir la mesa"
        respaldo={
          <ElegirLaMesa
            mesas={mesas}
            alElegir={(mesaId) => {
              cerrarElEscaner();
              setPortalDeMesa({ mesaId });
            }}
          />
        }
        onClose={() => cerrarElEscaner()}
        onDetected={(codigo) => {
          const qr = tokenDelQrEscaneado(String(codigo || ''));
          if (qr === null) {
            toast.error('Ese código no es el QR de una mesa.', { id: 'codigo-que-no-es-mesa' });
            return;
          }
          cerrarElEscaner();
          setPortalDeMesa({ qr });
        }}
      />
      <DialogoDelPortalModoMesero buscada={portalDeMesa} alCerrar={() => setPortalDeMesa(null)} />
      {cambiandoDeMesa && ventaActiva?.id && mesaActiva?.id && (
        <CambiarDeMesaAqui
          mesa={{
            id: mesaActiva.id,
            numero: Number(mesaActiva.numero),
            zona: mesaActiva.zona ?? null,
          }}
          ordenId={ventaActiva.id}
          alCerrar={() => setCambiandoDeMesa(false)}
          alPasar={(destino) => {
            // La cuenta ya está en la otra mesa: se avisa, se cierra el panel de la que quedó
            // libre y el mapa se relee. No se sale de /mesero.
            setCambiandoDeMesa(false);
            toast.success(avisoDelCambio(destino.numero));
            cerrarDialog();
            queryClient.invalidateQueries({ queryKey: ['mesas'] });
          }}
        />
      )}
      <MenuDeLaMesa
        mesa={menuDeMesa}
        alCerrar={cerrarMenuDeMesa}
        alVerMesa={(mesaId) => {
          const mesa = mesasZona.find((m) => m.id === mesaId);
          if (mesa) onMesaClick(mesa);
        }}
        alVerQr={(mesa) => setQrEnPantalla({ id: mesa.id, numero: mesa.numero })}
        alVerPedido={portalActivo ? (mesaId) => setPortalDeMesa({ mesaId }) : undefined}
        alSeparar={
          menuDeMesa && mesasDeLaZona.some((m) => m.unida_a_mesa_id === menuDeMesa.id)
            ? (mesaId) => {
                setSepararAlEntrar(mesaId);
                setUniendo(true);
              }
            : undefined
        }
      />
      <QrDeLaMesaEnPantalla mesa={qrEnPantalla} alCerrar={() => setQrEnPantalla(null)} />

      {uniendo ? (
        <UnirMesasEnElMapa
          mesas={mesasDeLaZona}
          anclaInicial={separarAlEntrar ?? anclaDeUnir}
          separarAlEntrar={separarAlEntrar !== null}
          alReleer={() => queryClient.invalidateQueries({ queryKey: ['mesas'] })}
          // DP-12.3: en «Unir mesas» las mesas NO cambian: la misma `MesaShape` del mapa.
          pintarMesa={(mesa, caja) => {
            const resp = getResponsable(mesa);
            return (
              <MesaShape
                mesa={mesa}
                inline
                caja={caja}
                responsableColor={resp?.color || null}
                responsableNombre={resp?.nombre || ''}
              />
            );
          }}
          alTerminar={(unidas) => {
            setUniendo(false);
            setAnclaDeUnir(null);
            setSepararAlEntrar(null);
            if (unidas) queryClient.invalidateQueries({ queryKey: ['mesas'] });
          }}
        />
      ) : isMobile ? (
        <div
          {...pulsacionLarga}
          className="rounded-2xl border-2 p-3"
          style={{
            background: floor.bg,
            borderColor: floor.border,
            boxShadow: isDark
              ? 'inset 0 2px 6px rgba(0,0,0,0.5)'
              : 'inset 0 2px 6px rgba(0,0,0,0.1)',
          }}
        >
          <MesaGridMobile
            mesas={mesasZona}
            onMesaClick={onMesaClick}
            getResponsable={getResponsable}
            loading={cargandoMesas}
            globosDe={(mesa) => globosDe(mesa, 'en-linea')}
            nubesDe={nubesDe}
          />
        </div>
      ) : (
        // DP-21 · Bloque 9 (O4/M2): el dibujo entero de la zona se escala al ancho y al alto que hay (con
        // la barra abierta o cerrada), sin mover las posiciones guardadas; si ni a 56 px por mesa cabe,
        // se desplaza con el dedo. Era un alto fijo de 600 con `overflow-hidden`: las mesas de la
        // orilla se cortaban.
        <MapaDeMesas
          agarre={pulsacionLarga}
          cajas={cajasDelMapa(mesasZona, (id) => {
            const unida = cajaDeLaUnion(
              mesasZona.find((m) => m.id === id),
              mesasDeLaZona,
            );
            return unida ? { x: unida.x, y: unida.y, ancho: unida.ancho, alto: unida.alto } : null;
          })}
          fondo={{
            color: floor.bg,
            patron: floor.dotPattern,
            borde: floor.border,
            sombra: isDark
              ? 'inset 0 4px 14px rgba(0,0,0,0.6), inset 0 -2px 6px rgba(255,255,255,0.05)'
              : 'inset 0 4px 10px rgba(0,0,0,0.15), inset 0 -2px 6px rgba(255,255,255,0.5)',
          }}
          superposicion={
            <>
              {mesasZona.length === 0 && !sinMesasAsignadas && !cargandoMesas && (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/60">
                  <div className="text-center">
                    <UtensilsCrossed className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No hay mesas en {zonaActiva}.</p>
                    <p className="text-xs">Configúralas en Configuración → Salón → Mapa de mesas.</p>
                  </div>
                </div>
              )}
              {cargandoMesas && (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/70">
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-2xl bg-muted/60 mx-auto mb-2 flex items-center justify-center">
                      <UtensilsCrossed className="w-5 h-5 animate-pulse" />
                    </div>
                    <p className="text-sm">Cargando mapa de mesas…</p>
                  </div>
                </div>
              )}
            </>
          }
        >
          {mesasZona.map((mesa) => {
            const resp = getResponsable(mesa);
            // DP-12.3: una unión se pinta fundida (cápsula, rectángulo o cuadrado) con su número.
            const caja = cajaDeLaUnion(mesa, mesasDeLaZona);
            return (
              <MesaShape
                key={mesa.id}
                mesa={caja ? { ...mesa, posicion_x: caja.x, posicion_y: caja.y } : mesa}
                caja={caja}
                onClick={() => onMesaClick(mesa)}
                responsableColor={resp?.color || null}
                responsableNombre={resp?.nombre || ''}
                // Pegada al borde de arriba, el lienzo recortaría la pila: va debajo.
                globos={globosDe(mesa, (mesa.posicion_y ?? 100) < 80 ? 'abajo' : 'arriba')}
                nubes={nubesDe(mesa)}
              />
            );
          })}
        </MapaDeMesas>
      )}

      {/* Cards persistentes de solicitudes QR debajo del mapa */}
      <SolicitudesQRCardList />

      {/* Legend — chips dark-aware (fondo card sólido) */}
      <div className="flex flex-wrap gap-2 text-[10px]">
        {Object.entries(MESA_STATUS_CONFIG)
          .filter(([k]) => !['pagada', 'cancelada'].includes(k))
          .map(([k, v]) => (
            <div
              key={k}
              className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-card border text-card-foreground"
            >
              <div
                className="w-3 h-3 rounded-full border"
                style={{ background: v.fill, borderColor: v.stroke }}
              />
              <span className="text-muted-foreground">{v.label}</span>
            </div>
          ))}
      </div>

        </>
      )}

      {/* === ABRIR MESA DIALOG (6A) === */}
      <AbrirMesaDialog
        open={showAbrirMesa}
        onOpenChange={(v) => {
          if (!v && !abriendoMesa) {
            setShowAbrirMesa(false);
            setMesaParaAbrir(null);
          }
        }}
        mesa={mesaParaAbrir}
        loading={abriendoMesa}
        onConfirm={confirmarAbrirMesa}
      />

      {/* === MESA DIALOG === */}
      <Dialog
        open={!!mesaActiva}
        onOpenChange={(open) => {
          // Solo procesar cierres y solo si no estamos ya cerrando
          if (!open && !isClosingRef.current) cerrarDialog();
        }}
      >
        <DialogContent
          // Botón X nativo de Radix agrandado para móvil con clases Tailwind ":[&>button.absolute]:..."
          // Esto modifica el botón nativo SIN reemplazarlo (evita conflictos de DOM con el portal).
          // onOpenAutoFocus: evita que Radix enfoque automáticamente el primer input
          // (el buscador "Buscar producto"), lo que abría el teclado en móvil/tablet
          // al abrir una mesa. Ahora el teclado solo aparece si el usuario toca el input.
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="sm:max-w-3xl w-screen h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:rounded-lg rounded-none flex flex-col p-0 gap-0 max-w-full
            [&>button.absolute]:w-11 [&>button.absolute]:h-11 [&>button.absolute]:rounded-full [&>button.absolute]:bg-muted [&>button.absolute]:opacity-100 [&>button.absolute]:flex [&>button.absolute]:items-center [&>button.absolute]:justify-center [&>button.absolute]:top-3 [&>button.absolute]:right-3 [&>button.absolute>svg]:w-5 [&>button.absolute>svg]:h-5"
        >
          <DialogHeader className="px-4 pt-4 pb-3 border-b shrink-0">
            {/* `max-lg:pl-28`: en el teléfono y la tableta el botón «Menú» flota arriba a la izquierda,
                por encima de este panel; sin el hueco tapaba el número de la mesa. */}
            <DialogTitle className="font-heading flex items-center gap-2 flex-wrap pr-14 max-lg:pl-28">
              <UtensilsCrossed className="w-5 h-5 text-primary" />
              Mesa {mesaActiva?.numero}
              <span
                className="text-xs font-normal px-2 py-0.5 rounded-full"
                style={insigniaDeEstadoDeMesa(MESA_STATUS_CONFIG[mesaActiva?.estado])}
              >
                {MESA_STATUS_CONFIG[mesaActiva?.estado]?.label}
              </span>
              {ventaActiva?.personas > 0 && (
                <span className="text-xs font-normal text-muted-foreground flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {ventaActiva.personas}
                </span>
              )}
              {ventaActiva?.cliente_nombre && (
                <span className="text-xs font-normal text-muted-foreground">
                  · {ventaActiva.cliente_nombre}
                </span>
              )}
              {/* 6A: badge celebración — discreto, nunca tapa el bloque de listos */}
              {(mesaActiva?.celebracion_especial === true ||
                ventaActiva?.celebracion_especial === true) && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-acento/10 text-acento border-acento/30 inline-flex items-center gap-1"
                  title={
                    mesaActiva?.tipo_celebracion || ventaActiva?.tipo_celebracion || 'Celebración'
                  }
                >
                  🎉{' '}
                  {mesaActiva?.tipo_celebracion || ventaActiva?.tipo_celebracion || 'Celebración'}
                </span>
              )}
              {/* 6A: badge alergia — texto compacto, sin banner gigante */}
              {(mesaActiva?.notas_alergias || ventaActiva?.notas_alergias) && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-advertencia/10 text-advertencia border-advertencia/30 inline-flex items-center gap-1"
                  title={mesaActiva?.notas_alergias || ventaActiva?.notas_alergias}
                >
                  ⚠ Alergia
                </span>
              )}
            </DialogTitle>
            {/* 6A: línea pequeña con el detalle de alergia bajo el título.
                NO se renderiza encima del bloque "Listo para recoger". */}
            {(mesaActiva?.notas_alergias || ventaActiva?.notas_alergias) && (
              <p className="text-[11px] text-advertencia mt-1 leading-snug">
                <span className="font-semibold">Alergia / indicaciones:</span>{' '}
                {mesaActiva?.notas_alergias || ventaActiva?.notas_alergias}
              </p>
            )}
          </DialogHeader>

          {/* DP-25 · 3.5: si otra persona cancela o cobra esta cuenta, el mesero se entera y vuelve al mapa. */}
          <VigilaLaCuenta
            ventaId={mesaActiva?.venta_activa_id || null}
            numeroMesa={mesaActiva?.numero ?? ''}
            alCerrarse={(aviso) => {
              if (isClosingRef.current) return;
              setAvisoDeCuenta(aviso);
              toast.message(aviso.mensaje);
              cerrarDialog();
              queryClient.invalidateQueries({ queryKey: ['mesas'] });
            }}
          />
          {/* DP-25 · 3.3: qué significa cada estado y cada color, con su «?». */}
          <LeyendaDeLaMesa coloresDeMesa={coloresDeMesa} />
          {/* F3.2: Card "Listo para recoger" — se auto-muestra solo cuando
              hay pedidos en estado 'listo' para la venta activa. Maneja
              estaciones (Postres, Alimentos, Barra...) y la entrega solo
              afecta pedidos listos, NUNCA los en preparación o nuevos.
              Mantiene compat con flujos sin estaciones (muestra "Cocina"). */}
          {/* F3.3: fallback robusto — si ventaActiva aún no se hidrata pero la
              mesa ya tiene venta_activa_id, usamos ese id para que la card
              aparezca igual sin esperar a que termine de cargar la venta. */}
          {(ventaActiva?.id || mesaActiva?.venta_activa_id) && (
            <ListosParaRecogerCard
              mesa={mesaActiva}
              ventaId={ventaActiva?.id || mesaActiva?.venta_activa_id}
              onAfterEntregar={handleAfterEntregar}
            />
          )}
          {/* DP-12.2: lo que armaron los teléfonos de esta mesa, para confirmarlo desde aquí. */}
          {portalActivo && mesaActiva?.id && (
            <div className="px-4 pt-2 shrink-0">
              <CarritoDelPortalParaElMesero buscada={{ mesaId: mesaActiva.id }} compacto />
            </div>
          )}

          {/* DP-12.4: quitar un platillo y cancelar la cuenta, con motivo, desde la mesa. */}
          <CancelarDelMesero
            ventaId={ventaActiva?.id || mesaActiva?.venta_activa_id || null}
            mesaId={mesaActiva?.id ?? null}
            detalles={detallesVenta}
            alActualizar={(cuenta) => {
              setVentaActiva(cuenta.venta);
              setDetallesVenta(cuenta.detalles);
              queryClient.invalidateQueries({ queryKey: ['pedidos_cocina'] });
            }}
            alCancelarLaCuenta={() => {
              queryClient.invalidateQueries({ queryKey: ['mesas'] });
              queryClient.invalidateQueries({ queryKey: ['pedidos_cocina'] });
              cerrarDialog();
            }}
          />

          <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
            <div className="flex-1 flex flex-col overflow-hidden md:border-r">
              <div className="px-4 py-3 space-y-2 border-b bg-muted/30 shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={busquedaProducto}
                    onChange={(e) => setBusquedaProducto(e.target.value)}
                    placeholder="Buscar producto..."
                    className="pl-9 h-9"
                  />
                </div>
                <PestanasDeCategoria
                  categorias={categorias}
                  elegida={categoriaFiltro}
                  alElegir={setCategoriaFiltro}
                  tamanoDeTexto="text-xs"
                />
              </div>
              <div
                ref={rejillaRef}
                data-rejilla-de-platillos=""
                className="flex-1 overflow-y-auto p-3 pb-32 md:pb-3 grid grid-cols-2 gap-2 content-start"
              >
                {/* HOTFIX 6A.3: loading explícito antes de mostrar "Sin productos".
                    Antes en móvil con red lenta salía "Sin productos" falso. */}
                {cargandoProductos ? (
                  <div className="col-span-2 flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
                    <div className="w-6 h-6 border-2 border-border border-t-primary rounded-full animate-spin" />
                    <p className="text-xs">Cargando productos…</p>
                  </div>
                ) : (
                  <>
                    {productosFiltrados.map((p) => {
                      const tieneOpc = productoTieneModificadores(p);
                      const colorize = config?.colorear_importes_monetarios !== false;
                      const agotado = p?.agotado_hoy === true;
                      const franja = franjaDeLaCategoria(coloresDeCategoria, p?.categoria_id);
                      return (
                        <BotonQueAgrega
                          key={p.id}
                          alAgregar={() => agregarAlCarrito(p)}
                          aria-disabled={agotado}
                          data-categoria-color={franja['data-categoria-color']}
                          className={`p-3 rounded-xl border bg-superficie text-left hover:bg-muted/30 active:bg-muted/60 transition-all relative ${franja.className} ${agotado ? 'opacity-50' : ''}`}
                          style={{
                            boxShadow:
                              '0 1px 0 rgba(255,255,255,0.9) inset, 0 2px 4px rgba(0,0,0,0.06)',
                          }}
                        >
                          <p className="font-semibold text-sm leading-tight">{p?.nombre}</p>
                          <PrecioProductoMesero producto={p} colorize={colorize} />
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            <ChefHat className="w-3 h-3 text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground capitalize">
                              {p?.area_preparacion || 'cocina'}
                            </span>
                            <VariableBadge producto={p} />
                            {tieneOpc && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-primary/5 text-primary">
                                Opciones
                              </span>
                            )}
                            {agotado && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-peligro/15 text-peligro">
                                Agotado hoy
                              </span>
                            )}
                          </div>
                        </BotonQueAgrega>
                      );
                    })}
                    {productosFiltrados.length === 0 && productosArr.length > 0 && (
                      <p className="col-span-2 text-center text-sm text-muted-foreground py-8">
                        Sin resultados para tu búsqueda
                      </p>
                    )}
                    {productosArr.length === 0 && productosFetched && (
                      <p className="col-span-2 text-center text-sm text-muted-foreground py-8">
                        Sin productos disponibles
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:flex w-full md:w-72 flex-col shrink-0">
              {(detallesVenta || []).length > 0 && (
                <div className="px-4 py-3 border-b bg-muted/20">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">PEDIDO ACTUAL</p>
                  <div className="max-h-56 overflow-y-auto">
                    <LoEnviadoDeLaMesa
                      renglones={detallesVenta || []}
                      comandas={comandasDeLaCuenta}
                    />
                  </div>
                  <p className="text-xs font-bold border-t pt-1 mt-1 text-right">
                    Total: {formatCurrency(totalActual || 0)}
                  </p>
                </div>
              )}

              <div className="flex-1 overflow-y-auto px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground mb-2">
                  {(detallesVenta || []).length > 0 ? 'AGREGAR AL PEDIDO' : 'NUEVO PEDIDO'}
                </p>
                {(carrito || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    Selecciona productos
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(carrito || []).map((item, idx) => (
                      <ProductoFichaExpandible
                        key={item?.id || `cart-d-${idx}`}
                        item={item}
                        onCambiarCantidad={cambiarCantidad}
                        onUpdateNotas={actualizarNotasItem}
                        onUpdateExclusiones={actualizarExclusionesItem}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="px-4 py-3 border-t space-y-2 shrink-0">
                {carrito.length > 0 && (
                  <>
                    <Input
                      value={notaMesa}
                      onChange={(e) => setNotaMesa(e.target.value)}
                      placeholder="Nota para cocina..."
                      className="text-xs h-8"
                    />
                    <div className="flex justify-between text-sm font-bold">
                      <span>Nuevo</span>
                      <span
                        className={
                          config?.colorear_importes_monetarios !== false
                            ? 'text-primary'
                            : 'text-foreground'
                        }
                      >
                        {formatCurrency(totalCarrito)}
                      </span>
                    </div>
                    <Button
                      onClick={enviarPedido}
                      disabled={loading}
                      className="w-full"
                      style={{
                        background:
                          'linear-gradient(135deg, hsl(4,72%,46%) 0%, hsl(4,72%,36%) 100%)',
                      }}
                    >
                      <Send className="w-4 h-4 mr-1" />
                      {loading ? 'Enviando...' : 'Enviar a Cocina'}
                    </Button>
                  </>
                )}
                {ventaActiva &&
                  carrito.length === 0 &&
                  mesaActiva?.estado !== 'cuenta_solicitada' && (
                    <Button
                      onClick={pedirCuenta}
                      disabled={loading}
                      variant="outline"
                      className="w-full"
                    >
                      <Receipt className="w-4 h-4 mr-1" />
                      Solicitar cuenta
                    </Button>
                  )}
                {/* DP-22 · Hallazgo 35: la cuenta ya está pedida y la hoja se cerró; otra hoja, a un toque. */}
                {hrefDeLaPrecuenta !== null && (
                  <Button asChild variant="outline" className="w-full">
                    <Link to={hrefDeLaPrecuenta}>
                      <Printer className="w-4 h-4 mr-1" />
                      Imprimir otra hoja de la precuenta
                    </Link>
                  </Button>
                )}
                {/* DP-15 · Cambiar de mesa, unir o dividir vivían sólo tecleando la dirección.
                    DP-15.1 · Y el mesero, que es quien dice «nos pasamos a la terraza», lo tiene en SUS mesas. */}
                {puedeCambiarDeMesaAqui && (
                    // DP-21 · Bloque 10 (M24): «Cambiar de mesa» abre AQUÍ las mesas libres; ya no
                    // saca del mapa. Unir y dividir siguen en «Mesa activa», con un enlace que dice
                    // lo que hace y que sólo ve quien ahí puede hacerlo (la dirección).
                    <>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setCambiandoDeMesa(true)}
                      >
                        <ArrowLeftRight className="w-4 h-4 mr-1" />
                        Cambiar de mesa
                      </Button>
                      {puedeUnirODividir(miPuesto) && (
                        // A15: un solo control. El `Button` con `asChild` se vuelve el enlace.
                        <Button asChild variant="link" className="w-full">
                          <Link to={`/restaurante/mesa-activa?mesa=${mesaActiva.id}`}>
                            Unir o dividir la cuenta
                          </Link>
                        </Button>
                      )}
                    </>
                  )}
              </div>
            </div>
          </div>

          {/* Carrito flotante móvil — solo dentro del dialog de mesa */}
          <MeseroCartFAB
            ref={cartFabRef}
            carrito={carrito}
            totalCarrito={totalCarrito}
            totalActual={totalActual}
            detallesVenta={detallesVenta}
            comandasDeLaCuenta={comandasDeLaCuenta}
            notaMesa={notaMesa}
            setNotaMesa={setNotaMesa}
            cambiarCantidad={cambiarCantidad}
            enviarPedido={enviarPedido}
            pedirCuenta={pedirCuenta}
            loading={loading}
            estadoMesa={mesaActiva?.estado}
            ventaActiva={ventaActiva}
            formatCurrency={formatCurrency}
            config={config}
            onUpdateNotas={actualizarNotasItem}
            onUpdateExclusiones={actualizarExclusionesItem}
            puedeCambiarDeMesa={puedeCambiarDeMesaAqui}
            alCambiarDeMesa={() => setCambiandoDeMesa(true)}
            hrefDeLaPrecuenta={hrefDeLaPrecuenta}
          />
        </DialogContent>
      </Dialog>

      {/* === ALERTAS PERSONALES DEL MESERO === */}
      <AlertasMeseroDialog open={showAlertasMesero} onClose={() => setShowAlertasMesero(false)} />

      {/* DP-14.1-4 — la lectura de opciones falló o venció: reintentar, sin bloquear lo demás */}
      <OpcionesNoLeidasDialog
        lectura={lecturaDeOpciones}
        onCerrar={() => {
          toqueDeOpcionesRef.current += 1;
          setLecturaDeOpciones(null);
        }}
        onReintentar={() => {
          const producto = lecturaDeOpciones?.producto;
          setLecturaDeOpciones({ producto, estado: 'leyendo' });
          void agregarAlCarrito(producto);
        }}
      />

      {/* === MODAL DE PERSONALIZACIÓN / MODIFICADORES === */}
      <SeleccionModificadoresDialog
        key={turnoDePersonalizar}
        producto={productoParaPersonalizar}
        precioBase={productoParaPersonalizar?._variablePendiente?.precio_total_linea}
        open={!!productoParaPersonalizar}
        onClose={cerrarPersonalizacion}
        onConfirm={confirmarPersonalizacion}
      />

      {/* 6B / 1.D — MODAL CANTIDAD / PORCIÓN para productos variables */}
      <CantidadVariableDialog
        open={!!productoVariable}
        producto={productoVariable}
        onClose={() => setProductoVariable(null)}
        onConfirm={confirmarCantidadVariable}
      />

      {/* === MESA HUÉRFANA — REPARACIÓN === */}
      <MesaHuerfanaDialog
        mesa={mesaHuerfana}
        open={!!mesaHuerfana}
        loading={liberandoHuerfana}
        onCancel={() => {
          if (!liberandoHuerfana) setMesaHuerfana(null);
        }}
        onConfirm={liberarMesaHuerfana}
      />

      {/* === MODAL DE PROPINA (antes de solicitar cuenta) === */}
      <PropinaDialog
        open={showPropinaMesero}
        onOpenChange={setShowPropinaMesero}
        subtotal={Number(ventaActiva?.total) || totalActual || 0}
        loading={loading}
        allowPendiente
        origen="mesero"
        porcentajesSugeridos={getPorcentajesSugeridos(config)}
        onConfirm={finalizarPedirCuenta}
      />

      {avisoDePendientes && (
        <AvisoDePendientesDeLaCuenta
          pendientes={avisoDePendientes.pendientes}
          pidiendo={loading}
          alRegresar={() => setAvisoDePendientes(null)}
          alPedirDeTodosModos={() => {
            const { propinaData } = avisoDePendientes;
            setAvisoDePendientes(null);
            finalizarPedirCuenta(propinaData, true);
          }}
        />
      )}

      {/* === PRE-CUENTA TICKET DIALOG === */}
      <Dialog open={showPreCuenta} onOpenChange={setShowPreCuenta}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Pre-cuenta lista</DialogTitle>
          </DialogHeader>
          <div className="bg-muted/30 rounded-lg p-3 max-h-[60vh] overflow-y-auto">
            {preCuentaData && (
              <PreCuentaTicket
                venta={preCuentaData.venta}
                detalles={preCuentaData.detalles}
                mesa={preCuentaData.mesa}
                config={config}
                codigo={preCuentaData.codigo}
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPreCuenta(false)}>
              Cerrar
            </Button>
            <Button onClick={imprimirPreCuenta}>
              <Printer className="w-4 h-4 mr-1" />
              Imprimir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
