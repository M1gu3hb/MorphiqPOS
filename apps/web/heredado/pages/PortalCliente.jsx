'use client';
import React, { useMemo, useState, useEffect } from 'react';
import { useParams } from '@/enrutado';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Sparkles, CheckCircle2, AlertTriangle, Receipt, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import AtencionFAB from '@/components/portalqr/AtencionFAB';
import PedirCuentaQR from '@/components/portalqr/PedirCuentaQR';
import AbrirMesaQRDialog from '@/components/portalqr/AbrirMesaQRDialog';
import ProductoQRDialog from '@/components/portalqr/ProductoQRDialog';
import ValoracionEmoji from '@/components/portalqr/ValoracionEmoji';
import { crearSolicitudQR, itemParaComando, leerPortalPublico } from '@/utils/qrPedidoFlow';
import { getTiposSolicitudHabilitados, TIPO_SOLICITUD_VERBO } from '@/utils/qrUtils';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import ThemeToggle from '@/components/common/ThemeToggle';
import { MarcaMorphiq } from '~/marca/MarcaMorphiq';
import { useIsDark } from '@/lib/ThemeContext';
import { nombreVisibleDelNegocio } from '~/marca/nombre-visible';
import { MorfiCargando } from '~/morfi/MorfiCargando';
import { MorfiNoEncontrada } from '~/morfi/MorfiNoEncontrada';
import { PaginaConBotones } from '~/restaurante/menu-qr/PaginaConBotones';
import { atributosDelTema, temaDelPortal } from '~/restaurante/menu-qr/tema-del-portal';
import { sufijoDelNombreDeLaMesa } from '~/restaurante/nombre-de-la-mesa';
import {
  hayBarraDelCarrito,
  ordenarEsVolverALlamar,
  pedidoGuardadoEsperandoAlMesero,
} from '~/portal/atencion-del-comensal';
import { AvisoDeLaMesa } from '~/portal/carrito-compartido/AvisoDeLaMesa';
import { CarritoDeLaMesa } from '~/portal/carrito-compartido/CarritoDeLaMesa';
import {
  aperturaDeLaMesa,
  avisoDelEnvio,
  CUENTA_PEDIDA,
  PEDIDO_GUARDADO,
} from '~/portal/carrito-compartido/carrito-de-la-mesa';
import { useCarritoDeLaMesa } from '~/portal/carrito-compartido/use-carrito-de-la-mesa';
import { SONDEO_DEL_PORTAL_MS } from '~/portal/sondeo-del-portal';
import { MenuDigital } from '~/portal/menu-digital/MenuDigital';
import { MenuALaCarta } from '~/portal/menu-digital/MenuALaCarta';
import { productosSegunLaFoto } from '~/portal/menu-digital/menu-digital';

/**
 * Vista pública del comensal (sin sidebar, sin POS).
 * Ruta: /qr/:token
 */
export default function PortalClienteWithBoundary() {
  return (
    <ErrorBoundary
      fallbackTitle="No se pudo cargar el menú."
      fallbackMessage="Por favor, llama a un mesero para que te ayude."
    >
      <PortalCliente />
    </ErrorBoundary>
  );
}

function PortalCliente() {
  const { token } = useParams();
  // DP-16 · Una señal para abrir la hoja del pedido desde el contador del encabezado.
  const [abrirCarrito, setAbrirCarrito] = useState(0);
  const [enviado, setEnviado] = useState(null); // {tipo, time}
  // Qué aviso descartó el comensal con «OK». Se guarda el id y no un booleano:
  // con un booleano, tocar OK dejaba mudo también el SIGUIENTE aviso.
  const [avisoDescartadoId, setAvisoDescartadoId] = useState(null);
  const [enviandoTipo, setEnviandoTipo] = useState(null);
  // Vista "Pedir cuenta" con precuenta + propina (solo tipo='cuenta')
  const [showPedirCuenta, setShowPedirCuenta] = useState(false);

  // === PEDIDO QR (Prompt 6C) ===
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [showAbrirMesaQR, setShowAbrirMesaQR] = useState(false);
  const [abriendoMesa, setAbriendoMesa] = useState(false);
  const [showValoracion, setShowValoracion] = useState(false);
  const [valoracionVentaId, setValoracionVentaId] = useState(null);

  // Claves de idempotencia por DIÁLOGO (F1-02 §8, trampa T5). Se generan al
  // abrir y se reusan mientras el diálogo siga abierto: un doble toque en
  // «Confirmar» con mala cobertura no abre dos mesas ni manda dos pedidos.
  // DP-13.3: la nota para cocina que el comensal escribió en el carrito antes de abrir la mesa.
  const [notaAlAbrir, setNotaAlAbrir] = useState('');

  // Cliente de queries para refrescar el portal tras cada comando.
  const queryClient = useQueryClient();

  // === LA LECTURA PÚBLICA, ÚNICA — cierre de D-14 ===
  // Aquí había CINCO consultas anónimas por el puente, y una era
  // `ConfiguracionNegocio.list()` COMPLETA: entregaba `presentacion_password`
  // en texto plano y los identificadores de Google a cualquiera que escaneara
  // el código de una mesa. El endpoint público devuelve sólo la lista blanca y
  // resuelve negocio, mesa, menú, secciones y cuenta en una sola petición.
  //
  // El sondeo: si el mesero abre la mesa desde el salón, el teléfono tiene que
  // verla abierta sin refrescar. DP-15: cada 12 s y no 4 (el menú completo viaja
  // en cada lectura; ver `sondeo-del-portal.ts`), y al volver a la pantalla.
  const {
    data: portal,
    isLoading: cargandoPortal,
    isFetched: portalFetched,
    error: errorPortal,
  } = useQuery({
    queryKey: ['portal_publico', token],
    queryFn: () => leerPortalPublico(token),
    enabled: !!token,
    refetchInterval: SONDEO_DEL_PORTAL_MS,
    refetchOnWindowFocus: true,
    staleTime: 2000,
  });

  const config = portal?.negocio || null;
  const mesa = portal?.mesa || null;
  const productos = useMemo(() => portal?.productos || [], [portal]);
  const categorias = useMemo(() => portal?.categorias || [], [portal]);
  const secciones = useMemo(() => portal?.secciones || [], [portal]);
  // DP-9.7: el aspecto que eligió el negocio para su portal (estilo, tipografía, fondo).
  const tema = useMemo(() => temaDelPortal(portal?.tema), [portal]);
  const oscuro = useIsDark();
  // La venta viva de ESTA mesa, resuelta por el token, CON sus líneas dentro.
  // Ya no se consulta una lista de ventas desde el navegador para quedarse con
  // la más reciente, ni se sondea `DetalleVenta` aparte —que era lo que dejaba
  // «Mi consumo» vacío unos segundos con el total ya pintado.
  const ventaActivaMesa = portal?.cuenta || null;
  // El aviso de ESTA mesa, con su estado ya decidido en el servidor. Antes se
  // sondeaba con `SolicitudQR.get` cada 4 s desde el navegador —una lectura sin
  // sesión, que siempre fallaba— y sólo se daba por cerrada si estaba `atendida`
  // o `resuelta`: si el administrador la CANCELABA, el comensal esperaba para
  // siempre. `cerrada` cubre los tres finales.
  const solicitudEnCurso = portal?.solicitud || null;
  const solicitudAtendida = solicitudEnCurso?.estado === 'atendida';

  // Hasta que NO termine el primer fetch no decidimos nada: antes parpadeaba
  // "Portal no disponible" mientras cargaban las cinco consultas.
  const cargando = cargandoPortal || (!!token && !portalFetched);

  // DP-16 · El menú digital es el estilo nuevo del sistema (el servidor ya decide el modo).
  const modoMenu = config?.portal_qr_modo_menu || 'digital';
  // FLUJO PRINCIPAL: el mesero dispara la cuenta y el QR muestra propina en vivo.
  // 'mesero_dispara' (default): el cliente NO ve botón "Pedir cuenta" en el FAB.
  // 'cliente_solicita': el cliente sí puede pedir cuenta desde el QR.
  // 'ambos': cualquiera puede iniciar.
  const cuentaModo = config?.portal_qr_cuenta_modo || 'mesero_dispara';
  const clientePuedeIniciarCuenta = cuentaModo === 'cliente_solicita' || cuentaModo === 'ambos';

  // Lista de tipos visible en el FAB de atención del comensal.
  // BANDERA 3 corregida: aunque el modo sea 'mesero_dispara', mantenemos el
  // botón visible (si está activo en config) — pero al tocarlo NO abrirá la
  // pantalla de propina; solo creará un aviso al mesero. Esto le da al cliente
  // una vía clara de notificar "ya quiero la cuenta" sin saltarse al mesero.
  const tiposHabilitados = useMemo(() => {
    return getTiposSolicitudHabilitados(config) || [];
  }, [config]);

  // El menú llega ya filtrado por el servidor: `activo`,
  // `visible_en_menu_digital` y, cuando el negocio apaga los precios, SIN
  // precio. Y llega en la misma respuesta que la mesa, así que «productos
  // listos» es simplemente «el portal ya cargó»: el flash de «sin productos»
  // que obligaba a mirar `isFetched` de tres queries distintas ya no existe.
  const productosListos = portalFetched;

  const seccionesUtiles = useMemo(
    () =>
      (Array.isArray(secciones) ? secciones : []).sort((a, b) => (a?.orden || 0) - (b?.orden || 0)),
    [secciones],
  );

  // Limpiar estado "enviado" tras 3 seg
  useEffect(() => {
    if (!enviado) return;
    const t = setTimeout(() => setEnviado(null), 3500);
    return () => clearTimeout(t);
  }, [enviado]);

  // Auto-abre PedirCuentaQR UNA SOLA VEZ por venta cuando el mesero disparó la
  // cuenta y delegó la propina al teléfono. Ya no hace falta sondear la venta
  // aparte: viene en la lectura pública, con su `propina_tipo` y su
  // `propina_origen`.
  const [autoOpenedVentaId, setAutoOpenedVentaId] = useState(null);
  useEffect(() => {
    if (!ventaActivaMesa?.id || showPedirCuenta) return;
    if (autoOpenedVentaId === ventaActivaMesa.id) return;
    const esperandoCliente =
      ventaActivaMesa.estado === 'cuenta_solicitada' &&
      (ventaActivaMesa.propina_tipo === 'pendiente_cliente' ||
        ventaActivaMesa.propina_origen === 'pendiente_portal_qr');
    if (!esperandoCliente) return;
    setAutoOpenedVentaId(ventaActivaMesa.id);
    setShowPedirCuenta(true);
  }, [ventaActivaMesa, autoOpenedVentaId, showPedirCuenta]);

  // Tarjeta persistente "Tu cuenta fue solicitada" — visible cuando el mesero
  // disparó la cuenta y el cliente todavía no ha elegido propina (o la cerró).
  // También muestra confirmación cuando el cliente ya eligió.
  const esperandoEleccionCliente =
    !!ventaActivaMesa &&
    ventaActivaMesa.estado === 'cuenta_solicitada' &&
    (ventaActivaMesa.propina_tipo === 'pendiente_cliente' ||
      ventaActivaMesa.propina_origen === 'pendiente_portal_qr');
  const yaEligioCliente =
    !!ventaActivaMesa &&
    ventaActivaMesa.estado === 'cuenta_solicitada' &&
    ventaActivaMesa.propina_origen === 'portal_qr';
  const cuentaDecideEnCaja = yaEligioCliente && ventaActivaMesa?.propina_tipo === 'decidir_en_caja';

  // === Flags para Pedido QR (Prompt 6C) ===
  // Las cuatro condiciones —paquete, asignación de mesas, portal activo y el
  // switch «permitir pedidos»— las resuelve el servidor y llegan como
  // `puede_ordenar`. `paquete_modo` ya no viaja: publicaba el plan comercial
  // contratado a cualquiera que escaneara.
  const pedidosQRActivos = config?.puede_ordenar === true;

  const tieneMeseroAsignado = mesa?.tiene_mesero === true;
  // DP-9.2: el mesero sólo FALTA con la asignación encendida. Sin asignación nadie tiene mesas
  // fijas: el comensal abre, pide y llama igual, y la cuenta es de quien la atiende.
  const faltaMesero = config?.asignacion_mesas_activa === true && !tieneMeseroAsignado;
  // Sólo `cuenta_solicitada` puede verse aquí: una venta pagada o cancelada no
  // es la venta activa de la mesa y el endpoint público ya no la devuelve.
  const cuentaYaSolicitada = ventaActivaMesa?.estado === 'cuenta_solicitada';
  // DP-12.2: abrir la mesa ya no es requisito para armar el pedido (`puede_abrir`/`puede_pedir`
  // siguen en la respuesta para quien los necesite).

  // DP-9.5: UN carrito por mesa, compartido por todos los teléfonos que escanean su QR. Se
  // mira cada 2.5 s —con eso cada teléfono deja su latido—. DP-12.2: también con la mesa
  // cerrada: los comensales arman su pedido y el mesero lo confirma al llegar.
  const carritoMesa = useCarritoDeLaMesa(token || '', pedidosQRActivos);
  const piezasEnElCarrito = carritoMesa.estado?.lineas?.length ?? 0;

  // === HANDLERS PEDIDO QR ===
  const handleClickProducto = (producto) => {
    if (!pedidosQRActivos) return;
    // DP-15 · Lo que se acabó hoy se ve en el menú, pero no se pide: se dice amable.
    if (producto?.agotado === true) {
      toast.info(`${producto.nombre || 'Ese platillo'} se agotó por hoy. Pregúntale a tu mesero qué más hay.`);
      return;
    }
    // El «espera, aún no sé si la mesa está abierta» desaparece: la pantalla no
    // se pinta hasta que la lectura pública responde, y esa respuesta ya trae
    // decidido si se puede abrir o pedir.
    if (cuentaYaSolicitada) {
      toast.info(CUENTA_PEDIDA);
      return;
    }
    // DP-12.2: con la mesa cerrada también se arma el pedido; abrirla (si el negocio deja que la
    // abran los comensales) es parte de enviarlo, y si no, la abre el mesero al confirmar.
    setProductoSeleccionado(producto);
  };

  // DP-9.5: lo elegido va al carrito de la MESA, en el servidor: lo ven todos los teléfonos.
  // Sólo viaja qué y cuánto (con sus opciones en la nota); el precio lo pone el servidor.
  const handleAddToCart = async ({ producto, cantidad, notas, modificadores, _variable }) => {
    if (!producto?.id) return;
    try {
      await carritoMesa.agregar(
        itemParaComando({
          id: producto.id,
          nombre: producto.nombre || '',
          cantidad: Math.max(1, parseInt(cantidad, 10) || 1),
          notas: (notas || '').trim(),
          _modificadores: Array.isArray(modificadores) ? modificadores : [],
          _variable: _variable || null,
        }),
      );
      setProductoSeleccionado(null);
      toast.success(`${producto.nombre || 'Producto'} agregado al pedido de la mesa`);
    } catch (err) {
      toast.error(err?.message || 'No pudimos agregarlo. Intenta de nuevo.');
    }
  };

  const abrirDialogoMesa = ({ notaGeneral } = {}) => {
    setNotaAlAbrir(notaGeneral || '');
    setShowAbrirMesaQR(true);
  };

  // DP-13.3: «Abrir la mesa y enviar» es UN comando. El diálogo captura las personas, el nombre, las
  // alergias y la celebración; viajan con el envío del carrito y el servidor abre la mesa y manda el
  // pedido en la misma transacción. Antes eran dos llamadas, y si la segunda fallaba la mesa se
  // quedaba abierta sin pedido.
  const handleConfirmarAbrirMesa = async (datos) => {
    if (!mesa?.id) return;
    setAbriendoMesa(true);
    try {
      const resultado = await carritoMesa.enviar({
        // El diálogo y, si había dos o más teléfonos, el «¿Ya pidieron todos?» previo son la confirmación.
        confirmado: true,
        notaGeneral: notaAlAbrir,
        apertura: aperturaDeLaMesa(datos),
      });

      // La mesa y la venta se abren en la misma transacción que el envío, así que basta con volver a
      // leer. Si el comando no responde OK, no se pinta nada.
      queryClient.invalidateQueries({ queryKey: ['portal_publico', token] });
      queryClient.invalidateQueries({ queryKey: ['carrito_de_la_mesa', token] });

      setShowAbrirMesaQR(false);
      if (resultado.enviado) {
        toast.success(`¡Pedido enviado a cocina! Mesa ${mesa.numero || ''} abierta.`);
      } else {
        // Otro teléfono lo mandó primero, o ya nada estaba disponible: la mesa no se abrió.
        const aviso = avisoDelEnvio(resultado);
        if (aviso.tono === 'exito') toast.success(aviso.texto);
        else toast.warning(aviso.texto);
      }
    } catch (err) {
      // El mensaje viene traducido por el dominio («Esta mesa acaba de
      // abrirse…», «Esta mesa todavía no tiene mesero asignado…»).
      toast.error(err?.message || 'No pudimos abrir la mesa. Intenta de nuevo.');
    } finally {
      setAbriendoMesa(false);
    }
  };

  // Estados de no-disponibilidad
  if (!token) {
    return <ScreenNoEncontrada titulo="QR inválido" texto="Este enlace no es válido." />;
  }
  // Loader mientras carga config/mesa — evita flash de "Portal no disponible".
  if (cargando) {
    return <ScreenLoading />;
  }
  // El servidor distingue UNA sola cosa: el portal apagado —que no filtra nada,
  // quien escanea ya está sentado en el local— del código que no vale. Mesa
  // inexistente, de otro negocio, dada de baja o con el QR apagado responden lo
  // mismo, y a propósito: distinguirlas dejaría enumerar mesas ajenas probando
  // tokens. Un fallo de red NO se pinta como «mesa no encontrada»: eso es
  // exactamente confundir «no hay datos» con «no pude leer». Y sólo se pinta
  // cuando NO hay nada que enseñar: un sondeo que falla con el menú ya cargado
  // no puede borrarle la carta al comensal de la mano.
  if (errorPortal && !portal) {
    if (errorPortal.codigo === 'QR_PORTAL_CERRADO') {
      return (
        <ScreenError
          titulo="Portal no disponible"
          texto="El menú digital está temporalmente desactivado. Llama a un mesero."
        />
      );
    }
    if (errorPortal.codigo === 'QR_TOKEN_INVALIDO') {
      return (
        <ScreenNoEncontrada
          titulo="Mesa no encontrada"
          texto="Llama a un mesero para que te ayude."
        />
      );
    }
    return (
      <ScreenError
        titulo="No se pudo cargar el menú."
        texto="Por favor, llama a un mesero para que te ayude."
      />
    );
  }
  if (!mesa) {
    return (
      <ScreenNoEncontrada titulo="Mesa no encontrada" texto="Llama a un mesero para que te ayude." />
    );
  }

  const enviarSolicitud = async (tipo) => {
    if (!mesa?.id || !tipo || enviandoTipo) return;

    // Tipo "cuenta":
    // - cliente_solicita | ambos: el cliente abre directo PedirCuentaQR.
    // - mesero_dispara (default): el cliente NO debe saltarse al mesero.
    //   Solo creamos un aviso (SolicitudQR tipo:'cuenta') y le informamos
    //   que la pantalla de propina se activará cuando el mesero confirme.
    if (tipo === 'cuenta') {
      if (clientePuedeIniciarCuenta) {
        setShowPedirCuenta(true);
        return;
      }
      // Modo mesero_dispara: caer al flujo de aviso normal (no abrir propina).
      // Cuando el mesero confirme, la lectura pública traerá la venta con
      // `pendiente_portal_qr` y PedirCuentaQR se abrirá solo.
      // (continúa abajo con el flujo estándar de SolicitudQR)
    }

    // DP-13.4: con un pedido guardado esperando al mesero, «Quiero ordenar» es volver a llamarlo:
    // por el carrito, que le pone al día la nota al MISMO aviso (no crea otro) y contesta con las
    // mismas palabras. Antes contestaba «Ya avisamos al mesero» como un error.
    if (ordenarEsVolverALlamar(tipo, carritoMesa.estado)) {
      setEnviandoTipo(tipo);
      try {
        await carritoMesa.llamar();
        toast.success(PEDIDO_GUARDADO);
      } catch (err) {
        toast.error(err?.message || 'No pudimos llamar a tu mesero. Intenta de nuevo.');
      } finally {
        setEnviandoTipo(null);
      }
      return;
    }

    setEnviandoTipo(tipo);
    try {
      // El anti-duplicado dejó de vivir aquí. Consultar «¿hay una pendiente?» y
      // luego crear son dos momentos, y entre ellos cabe otro teléfono de la
      // misma mesa haciendo lo mismo: dos avisos idénticos en la pantalla del
      // mesero. Ahora lo impide el índice único parcial
      // `solicitudes_qr_una_pendiente` y el comando responde «Ya avisamos al
      // mesero. Llegará en un momento.». El ruteo al mesero asignado también se
      // decide en el servidor: el navegador ya no elige a quién le llega.
      await crearSolicitudQR({ token, tipo });
      setEnviado({ tipo });
      // Mensaje específico si el cliente tocó "Pedir cuenta" en modo mesero_dispara.
      if (tipo === 'cuenta' && !clientePuedeIniciarCuenta) {
        toast.info('Avisamos al mesero. La cuenta se activará cuando el mesero la confirme.');
      }
    } catch (err) {
      toast.error(err?.message || 'No pudimos enviar tu solicitud. Intenta de nuevo.');
    } finally {
      setEnviandoTipo(null);
    }
  };

  const mostrarPrecios = config?.portal_qr_mostrar_precios !== false;
  const mostrarSinImagen = config?.portal_qr_mostrar_sin_imagen !== false;
  const usarDigital = modoMenu === 'digital';
  const usarProductos = modoMenu === 'productos_pos' || modoMenu === 'mixto';
  const usarSecciones = modoMenu === 'menu_subido' || modoMenu === 'mixto';

  // Logo del negocio para marca de agua + header.
  // La lista blanca del portal sólo publica dos de los cuatro logos:
  //   logo_url            → logo principal (sidebar, login, fallback general)
  //   background_logo_url → logo de marca de agua (configurado en IdentidadNegocio)
  // Los de ticket y PDF son de la operación interna y no salen al público, así
  // que el orden de preferencia se queda sin dos escalones que aquí nunca
  // llegaban a usarse.
  const getBrandLogo = (cfg) => cfg?.logo_url || cfg?.background_logo_url || '';
  const brandLogo = getBrandLogo(config);

  // Ocultar imagen rota si la URL deja de existir / falla CORS.
  const onLogoError = (e) => {
    try {
      e.currentTarget.style.display = 'none';
    } catch {}
  };

  return (
    <div
      // `overflow-x-clip` y no `-hidden`: `hidden` vuelve al contenedor un área de desplazamiento y el
      // encabezado y la barra de secciones del menú dejaban de quedarse arriba (DP-16).
      className="relative min-h-screen bg-background text-foreground pb-32 overflow-x-clip"
      {...atributosDelTema(tema)}
      // Los estilos cambian su paleta oscura con `data-modo` en el MISMO elemento.
      {...(tema.estilo === null ? {} : { 'data-modo': oscuro ? 'oscuro' : 'claro' })}
    >
      {/* MARCA DE AGUA — logo del negocio, visible en claro y oscuro.
          Usa la clase `brand-watermark` para que en modo oscuro el filtro
          definido en index.css realce el logo (brightness + grayscale). */}
      {brandLogo && tema.fondo === 'marca' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
        >
          <img
            src={brandLogo}
            alt=""
            onError={onLogoError}
            className="brand-watermark w-[75vw] max-w-[480px] select-none"
            style={{ opacity: 0.08, objectFit: 'contain' }}
            draggable={false}
          />
        </div>
      )}

      {/* Header con logo del negocio + toggle de tema */}
      <header className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          {brandLogo && (
            <img
              src={brandLogo}
              alt={config?.nombre_negocio ? nombreVisibleDelNegocio(config.nombre_negocio) : ''}
              onError={onLogoError}
              className="w-11 h-11 rounded-lg bg-superficie p-1 border shrink-0"
              style={{ objectFit: 'contain' }}
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-heading font-black text-base leading-tight truncate">
              {config?.nombre_negocio ? nombreVisibleDelNegocio(config.nombre_negocio) : 'Menú'}
            </p>
            <p className="text-xs text-muted-foreground">
              Mesa {mesa?.numero}
              {sufijoDelNombreDeLaMesa(mesa)}
            </p>
            {/* DP-10.3: el QR es de una mesa unida a ésta; todo cae en la cuenta de la principal. */}
            {mesa?.unida_a_la_mesa != null && (
              <p className="text-xs font-semibold text-primary">
                Esta mesa está unida a la mesa {mesa.unida_a_la_mesa}
              </p>
            )}
          </div>
          {/* DP-16 · El pedido de la mesa, también arriba: el contador abre la hoja del pedido. */}
          {usarDigital && piezasEnElCarrito > 0 && (
            <button
              type="button"
              onClick={() => setAbrirCarrito((n) => n + 1)}
              aria-label={`Ver el pedido de la mesa: ${piezasEnElCarrito} ${piezasEnElCarrito === 1 ? 'platillo' : 'platillos'}`}
              className="relative grid min-h-11 min-w-11 place-items-center rounded-full border bg-card"
            >
              <ShoppingBag className="size-5" aria-hidden />
              <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground tabular-nums">
                {piezasEnElCarrito}
              </span>
            </button>
          )}
          <ThemeToggle variant="icon" />
        </div>
      </header>

      <main className="relative z-10 max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {pedidosQRActivos && !cuentaYaSolicitada && (
          <AvisoDeLaMesa
            estado={carritoMesa.estado}
            sinConexion={carritoMesa.sinConexion}
            vaciadoPorElMesero={carritoMesa.vaciadoPorElMesero}
            alCerrarElVaciado={carritoMesa.cerrarElAvisoDelVaciado}
          />
        )}
        {/* Bienvenida */}
        {config?.portal_qr_mensaje_bienvenida && (
          <div className="rounded-2xl p-4 border bg-card text-card-foreground shadow-sm flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-advertencia/15 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-advertencia" />
            </div>
            <p className="text-sm">{config.portal_qr_mensaje_bienvenida}</p>
          </div>
        )}

        {/* DP-16 · EL MENÚ DIGITAL: tarjetas en dos columnas, con foto o con su fondo. */}
        {usarDigital && (
          <MenuDigital
            productos={productosSegunLaFoto(productos, mostrarSinImagen)}
            categorias={categorias}
            mostrarPrecios={mostrarPrecios}
            puedePedir={pedidosQRActivos && !cuentaYaSolicitada}
            alTocar={handleClickProducto}
            cargando={!productosListos}
          />
        )}

        {/* DP-16 · «A LA CARTA»: todas las secciones seguidas, con su barra para saltar. */}
        {usarProductos && (
          <MenuALaCarta
            productos={productos}
            cargando={!productosListos}
            categorias={categorias}
            mostrarPrecios={mostrarPrecios}
            mostrarSinImagen={mostrarSinImagen}
            puedePedir={pedidosQRActivos && !cuentaYaSolicitada}
            alTocar={handleClickProducto}
          />
        )}

        {/* MODO MENÚ SUBIDO — el menú que diseñó el negocio, con sus botones encima de cada
            página (DP-9.7; la regla del título de DP-D18 queda superada). */}
        {usarSecciones && seccionesUtiles.length > 0 && (
          <section className="space-y-3">
            {usarProductos && <h2 className="text-sm font-heading font-bold mt-4">Menús</h2>}
            {!usarProductos && seccionesUtiles.length > 1 && (
              <nav aria-label="Páginas del menú" className="flex gap-1.5 overflow-x-auto pb-2">
                {seccionesUtiles.map((s) => (
                  <Pill
                    key={`ir-${s.id}`}
                    active={false}
                    onClick={() =>
                      document
                        .getElementById(`pagina-${s.id}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    {s.nombre}
                  </Pill>
                ))}
              </nav>
            )}
            {/* DP-9.7: cada página con sus botones ENCIMA (en % de la imagen). Sin poder pedir,
                la página es sólo imagen; la lista repetida de abajo ya no va. */}
            {seccionesUtiles.map((s) => (
              <PaginaConBotones
                key={s.id}
                pagina={pedidosQRActivos && !cuentaYaSolicitada ? s : { ...s, botones: [] }}
                productos={productos}
                mostrarPrecios={mostrarPrecios}
                alPedir={handleClickProducto}
              />
            ))}
          </section>
        )}

        {!usarDigital && !usarProductos && !usarSecciones && (
          <p className="text-sm text-muted-foreground text-center py-12">
            Sin menú configurado todavía.
          </p>
        )}

        {/* La firma de la plataforma al pie del menú. El comensal ve el nombre del negocio
            arriba y la marca de Morphiq aquí, nunca un nombre técnico. */}
        <MarcaMorphiq variante="portal" />
      </main>

      {/* Botón flotante de atención (DP-9.2). Siempre: las solicitudes llegan en los dos modos.
          - Asignación activa + mesa SIN mesero asignado: bloqueado (mensaje aviso).
          - Asignación apagada: funciona; el aviso va a todo el salón, y la voz sólo suena en la
            vista «Solicitudes» de Mesas (DP-9.3), no en todas las pantallas.
          `tiene_mesero` es un booleano: quién atiende la mesa no sale al público. */}
      <AtencionFAB
        tiposHabilitados={tiposHabilitados}
        onPedir={enviarSolicitud}
        disabled={!!enviandoTipo}
        bloqueado={faltaMesero}
        mensajeBloqueado="Esta mesa aún no tiene un mesero asignado. Por favor, acércate a un mesero del salón."
        sobreElCarrito={hayBarraDelCarrito({
          pedidosActivos: pedidosQRActivos,
          estado: carritoMesa.estado,
        })}
        pedidoGuardado={pedidoGuardadoEsperandoAlMesero(carritoMesa.estado)}
      />

      {/* Tarjeta persistente: cuando el mesero ya disparó la cuenta.
          Permite reabrir PedirCuentaQR si el cliente cerró la pantalla. */}
      {(esperandoEleccionCliente || yaEligioCliente) && !showPedirCuenta && (
        <div className="fixed bottom-24 inset-x-4 z-40 max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setShowPedirCuenta(true)}
            className={`w-full text-left rounded-2xl px-4 py-3 shadow-xl border-2 flex items-start gap-3 active:scale-[0.99] transition-transform ${
              esperandoEleccionCliente
                ? 'bg-advertencia/10 border-advertencia/30'
                : 'bg-exito/10 border-exito/30'
            }`}
          >
            <Receipt
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                esperandoEleccionCliente ? 'text-advertencia' : 'text-exito'
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="font-heading font-bold text-sm">Tu cuenta fue solicitada</p>
              <p className="text-xs opacity-90 mt-0.5">
                {esperandoEleccionCliente
                  ? 'Toca para elegir propina o ver tu precuenta.'
                  : cuentaDecideEnCaja
                    ? 'Decidiste definir la propina en caja.'
                    : 'Selección enviada a caja.'}
              </p>
            </div>
            <span className="text-xs font-semibold underline shrink-0 self-center">
              {esperandoEleccionCliente ? 'Abrir' : 'Ver'}
            </span>
          </button>
        </div>
      )}

      {/* Confirmación: solicitud atendida por el mesero */}
      <AnimatePresence>
        {solicitudAtendida && avisoDescartadoId !== solicitudEnCurso?.id && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-28 inset-x-4 z-50 max-w-sm mx-auto"
          >
            <div className="rounded-xl bg-info text-info-texto px-4 py-3 shadow-2xl flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 text-sm">
                <p className="font-bold">Tu mesero ya vio la solicitud</p>
                <p className="text-xs opacity-90">Pasará a tu mesa en breve.</p>
              </div>
              <button
                onClick={() => setAvisoDescartadoId(solicitudEnCurso?.id || null)}
                className="text-info-texto/80 hover:text-info-texto text-xs underline"
              >
                OK
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal "Pedir cuenta" con precuenta + propina */}
      <AnimatePresence>
        {showPedirCuenta && mesa && (
          <PedirCuentaQR
            token={token}
            mesa={mesa}
            config={config}
            cuenta={ventaActivaMesa}
            onClose={() => {
              setShowPedirCuenta(false);
              // Tras cerrar (post-confirmación): si la venta tiene venta_id real
              // y el cliente eligió propina desde QR, abrir valoración.
              if (valoracionVentaId) {
                setTimeout(() => setShowValoracion(true), 250);
              }
            }}
            // DP-21: la caja ya eligió la propina; con la cuenta aún abierta, a la calificación.
            onYaRegistrada={(ventaId) => {
              setShowPedirCuenta(false);
              if (ventaId) {
                setValoracionVentaId(ventaId);
                setTimeout(() => setShowValoracion(true), 250);
              }
            }}
            onConfirmed={() => {
              setEnviado({ tipo: 'cuenta' });
              // Capturar el venta_id real (no objeto stale) para la valoración.
              if (ventaActivaMesa?.id) {
                setValoracionVentaId(ventaActivaMesa.id);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* === Pedido QR: modales + carrito + valoración (Prompt 6C) === */}
      <AnimatePresence>
        {showAbrirMesaQR && mesa && (
          <AbrirMesaQRDialog
            mesa={mesa}
            loading={abriendoMesa}
            onClose={() => {
              if (!abriendoMesa) setShowAbrirMesaQR(false);
            }}
            onConfirm={handleConfirmarAbrirMesa}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {productoSeleccionado && (
          <ProductoQRDialog
            producto={productoSeleccionado}
            open={!!productoSeleccionado}
            onClose={() => setProductoSeleccionado(null)}
            onConfirm={handleAddToCart}
            mostrarPrecios={mostrarPrecios}
          />
        )}
      </AnimatePresence>

      {/* DP-13.3: con la cuenta ya pedida el pedido armado se sigue viendo —con su mensaje claro, no
          un error— en vez de desaparecer; el carrito no se pinta si no hay nada armado. */}
      {pedidosQRActivos && (
        <CarritoDeLaMesa
          carrito={carritoMesa}
          alAbrirLaMesa={abrirDialogoMesa}
          abrirConSenal={abrirCarrito}
        />
      )}

      <AnimatePresence>
        {showValoracion && valoracionVentaId && (
          <ValoracionEmoji
            token={token}
            ventaId={valoracionVentaId}
            mesa={mesa}
            yaValorada={ventaActivaMesa?.ya_valorada === true}
            onClose={() => setShowValoracion(false)}
          />
        )}
      </AnimatePresence>

      {/* Toast/banner de confirmación. DP-22 · Lote 8: no mientras la hoja de la valoración está abierta
          (los dos van pegados al borde de abajo y el aviso tapaba el texto de gracias). */}
      <AnimatePresence>
        {enviado && !showValoracion && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-28 inset-x-4 z-50 max-w-sm mx-auto"
          >
            <div className="rounded-xl bg-exito text-exito-texto px-4 py-3 shadow-2xl flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 text-sm">
                <p className="font-bold">Solicitud enviada</p>
                <p className="text-xs opacity-90">
                  Un mesero te atenderá en breve. ({TIPO_SOLICITUD_VERBO[enviado.tipo] || ''})
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Pill({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 min-h-11 px-4 rounded-full text-sm font-semibold transition-all ${active ? 'bg-foreground text-background' : 'bg-card border text-muted-foreground'}`}
    >
      {children}
    </button>
  );
}

function ScreenError({ titulo, texto }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="rounded-2xl bg-card text-card-foreground p-6 max-w-sm text-center shadow-lg border">
        <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-advertencia" />
        <p className="font-heading font-bold text-lg">{titulo}</p>
        <p className="text-sm text-muted-foreground mt-1">{texto}</p>
      </div>
    </div>
  );
}

// DP-11.1: el QR que no lleva a ninguna mesa es la página que no existe del portal: Morfi se
// asoma por el hoyo (o el vacío del sistema, sin mascota). Sin botón: recargar el mismo QR no lo
// arregla, y el texto ya dice qué hacer (llamar a un mesero).
function ScreenNoEncontrada({ titulo, texto }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <MorfiNoEncontrada titulo={titulo} explicacion={texto} />
    </div>
  );
}

// DP-11.1: la carga larga del sistema; nada antes de 600 ms. Antes, un círculo girando.
function ScreenLoading() {
  return <MorfiCargando titulo="Cargando el menú" />;
}
