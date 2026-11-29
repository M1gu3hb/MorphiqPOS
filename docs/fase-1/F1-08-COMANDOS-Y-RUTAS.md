# F1-08 · Los comandos del sistema y cómo se llaman

Generado del CODIGO, no escrito a mano. Cada fila dice el comando, quien puede
ejecutarlo POR SESION, y la ruta HTTP que lo expone.

| Comando | Roles | Ruta HTTP | Entrada |
|---|---|---|---|
| `?` | cajero, mesero, gerente, administrador, dueno | `/api/venta/registrar-impresion` | `entradaTicket` |
| `agenda.agendar_cita` | cajero, mesero, gerente, administrador, dueno | `/api/agenda/cita` | `entradaAgendarCita` |
| `agenda.anotar` | mesero, cajero, gerente, administrador, dueno | `/api/agenda/anotar` | `entradaAnotarCita` |
| `agenda.cancelar_cita` | cajero, gerente, administrador, dueno | `/api/agenda/cancelar` | `entradaCancelarCita` |
| `agenda.cerrar_servicio` | mesero | `/api/agenda/cerrar-servicio` | `entradaCerrarServicio` |
| `agenda.dia` | mesero | `/api/agenda/dia` | `entradaAgendaDelDia` |
| `agenda.huecos` | mesero | `/api/agenda/huecos` | `entradaHuecos` |
| `agenda.iniciar_cita` | mesero | `/api/agenda/iniciar` | `entradaIniciarCita` |
| `agenda.marcar_no_llego` | cajero, gerente, administrador, dueno | `/api/agenda/no-llego` | `entradaMarcarNoLlego` |
| `agenda.ocupacion` | gerente, administrador, dueno | `/api/reportes/ocupacion` | `entradaReporteAgenda` |
| `agenda.por_volver` | cajero, gerente, administrador, dueno | `/api/clientes/por-volver` | `entradaPorVolver` |
| `agenda.proximos_huecos` | mesero | `/api/agenda/proximos-huecos` | `entradaProximosHuecos` |
| `agenda.reporte_huecos` | gerente, administrador, dueno | `/api/reportes/huecos` | `entradaReporteAgenda` |
| `agenda.reprogramar` | cajero, gerente, administrador, dueno | `/api/citas/[id]/reprogramar` | `entradaReprogramar` |
| `agenda.walk_in` | cajero, gerente, administrador, dueno | `/api/citas/walk-in` | `entradaWalkIn` |
| `anticipo.aplicar` | cajero, gerente, administrador, dueno | `/api/anticipos/[id]/aplicar` | `entradaAplicarAnticipo` |
| `anticipo.recibir` | cajero, gerente, administrador, dueno | `/api/anticipos` | `entradaRecibirAnticipo` |
| `cabina.abrir_producto` | mesero, cajero, gerente, administrador, dueno | `/api/productos/[id]/abrir` | `entradaAbrirProducto` |
| `cabina.alcanza` | mesero, cajero, gerente, administrador, dueno | `/api/inventario/cabina/alcanza` | `entradaAlcanzaCabina` |
| `cabina.existencias` | mesero, cajero, gerente, administrador, dueno | `/api/inventario/cabina/existencias` | `entradaExistenciasDelSalon` |
| `cabina.guardar_ficha` | mesero, cajero, gerente, administrador, dueno | `/api/productos/[id]/ficha-de-cabina` | `entradaFichaDeCabina` |
| `cafeteria.abrir_lote_grano` | cajero, cocina, almacen, gerente, administrador, dueno | `/api/cafeteria/lote-grano/abrir` | `entradaAbrirLote` |
| `cafeteria.abrir_presencia` | cajero, mesero, cocina, gerente, administrador, dueno | `/api/turno/presencia/abrir` | `entradaAbrirPresencia` |
| `cafeteria.agregar_bebida` | cajero, mesero, gerente, administrador, dueno | `/api/cafeteria/agregar-linea` | `entradaAgregarBebida` |
| `cafeteria.ajustar_presencia` | gerente, administrador, dueno | `/api/turno/presencia/ajustar` | `entradaAjustarPresencia` |
| `cafeteria.contar_leche` | cocina, almacen, mesero, cajero, gerente, administrador, dueno | `/api/cafeteria/contar-leche` | `entradaContarLeche` |
| `cafeteria.deshacer_entrega` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/deshacer-entrega` | `entradaPedidoDeBarra` |
| `cafeteria.encolar_anticipado` | cajero, mesero, gerente, administrador, dueno | `/api/cafeteria/anticipado/encolar` | `entradaEncolarPedido` |
| `cafeteria.entregar_anticipado` | cajero, mesero, gerente, administrador, dueno | `/api/cafeteria/anticipado/entregar` | `entradaEntregarAnticipado` |
| `cafeteria.entregar_pedido` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/entregar-pedido` | `entradaPedidoDeBarra` |
| `cafeteria.llamar_pedido` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/llamar-pedido` | `entradaLlamarPedido` |
| `cafeteria.marcar_no_recogido` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/no-recogido` | `entradaPedidoDeBarra` |
| `cafeteria.programar_pedido` | cajero, mesero, gerente, administrador, dueno | `/api/portal/pedido-anticipado` | `entradaProgramarPedido` |
| `cafeteria.registrar_calibracion` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/calibracion` | `entradaCalibracion` |
| `cafeteria.registrar_merma_barra` | cajero, cocina, gerente, administrador, dueno | `/api/cafeteria/merma-barra` | `entradaMermaBarra` |
| `cafeteria.repartir_bote` | gerente, administrador, dueno | `/api/propinas/repartir-bote` | `entradaRepartirBote` |
| `caja.abiertas` | cajero, gerente, administrador, dueno | `/api/caja/abiertas` | `entradaCajasAbiertas` |
| `caja.abrir` | cajero, gerente, administrador, dueno | `/api/caja/abrir` | `entradaAbrirCaja` |
| `caja.abrir_cajon` | cajero, gerente, administrador, dueno | `/api/caja/cajon` | `entradaAbrirCajon` |
| `caja.cajas_simultaneas` | cajero, gerente, administrador, dueno | `/api/caja/cajas-simultaneas` | `entradaCajasSimultaneas` |
| `caja.cajon_por_cobro` | cajero, gerente, administrador, dueno | `/api/caja/cajon-por-cobro` | `entradaCajonPorCobro` |
| `caja.cancelaciones_del_corte` | cajero, gerente, administrador, dueno | `/api/caja/cancelaciones-del-corte` | `entradaCancelacionesDelCorte` |
| `caja.cancelaciones_registradas` | cajero, gerente, administrador, dueno | `/api/caja/cancelaciones-registradas` | `entradaCancelacionesRegistradas` |
| `caja.cerrar` | cajero, gerente, administrador, dueno | `/api/caja/cerrar` | `entradaCerrarCaja` |
| `caja.corte_turno` | cajero, gerente, administrador, dueno | `/api/caja/corte-turno` | `entradaCorteTurno` |
| `caja.descuentos_del_corte` | cajero, gerente, administrador, dueno | `/api/caja/descuentos-del-corte` | `entradaDescuentosDelCorte` |
| `caja.documento_corte` | gerente, administrador, dueno | `/api/cortes/[id]/pdf` | `entradaDocumentoDeCorte` |
| `caja.eliminar_corte` | dueno | `/api/caja/eliminar-corte` | `entradaEliminarCorte` |
| `caja.encolar_sincronizacion_corte` | cajero, gerente, administrador, dueno | `/api/caja/encolar-sincronizacion` | `entradaEncolarSincronizacionCorte` |
| `caja.entrada_cambio` | cajero, gerente, administrador, dueno | `/api/caja/entrada-cambio` | `entradaDeCambio` |
| `caja.estado` | cajero, gerente, administrador, dueno | `/api/caja/estado` | `entradaEstadoCaja` |
| `caja.fijar_ajustes_del_corte` | dueno, administrador | `/api/caja/fijar-ajustes-del-corte` | `entradaFijarAjustesDelCorte` |
| `caja.fijar_cajas_simultaneas` | dueno, administrador | `/api/caja/fijar-cajas-simultaneas` | `entradaFijarCajasSimultaneas` |
| `caja.fijar_copias_de_impresion` | dueno, administrador | `/api/caja/fijar-copias-de-impresion` | `entradaFijarCopiasDeImpresion` |
| `caja.fijar_papel_a_tu_gusto` | dueno, administrador | `/api/caja/fijar-papel-a-tu-gusto` | `entradaFijarPapelATuGusto` |
| `caja.fijar_umbral_de_retiro` | dueno, administrador | `/api/caja/fijar-umbral-de-retiro` | `entradaFijarUmbralDeRetiro` |
| `caja.hoja_del_corte` | cajero, gerente, administrador, dueno | `/api/caja/hoja-del-corte` | `entradaHojaDelCorte` |
| `caja.movimiento` | cajero, gerente, administrador, dueno | `/api/caja/movimiento` | `entradaMovimientoConAutorizacion` |
| `caja.nombrar_cajas` | dueno, administrador | `/api/caja/nombrar-cajas` | `entradaNombrarCajas` |
| `caja.nombrar_terminal` | dueno, administrador | `/api/caja/nombrar-terminal` | `entradaNombrarTerminal` |
| `caja.terminales` | dueno, administrador | `/api/caja/terminales` | `entradaTerminales` |
| `caja.traer` | cajero, gerente, administrador, dueno | `/api/caja/traer` | `entradaTraerCaja` |
| `caja.ventas_del_dia` | cajero, gerente, administrador, dueno | `/api/caja/ventas-del-dia` | `entradaVentasDelDia` |
| `catalogo.actualizar_producto` | dueno, administrador, gerente | `/api/catalogo/productos/actualizar` | `entradaActualizarProducto` |
| `catalogo.alta_rapida` | cajero, gerente, administrador, dueno | `/api/catalogo/alta-rapida` | `entradaAltaRapida` |
| `catalogo.aplicar_precio_sugerido` | dueno, administrador, gerente | `/api/precios/aplicar-sugerido` | `entradaPrecioSugerido` |
| `catalogo.archivar_producto` | dueno, administrador, gerente | `/api/catalogo/archivar` | `entradaArchivarProducto` |
| `catalogo.asignar_codigo` | dueno, administrador, gerente | `/api/catalogo/productos/codigo` | `entradaAsignarCodigo` |
| `catalogo.asignar_grupos_de_opciones` | dueno, administrador, gerente | `/api/catalogo/asignar-grupos-de-opciones` | `entradaAsignarGrupos` |
| `catalogo.asignar_ubicacion` | cajero | `/api/catalogo/ubicacion` | `entradaAsignarUbicacion` |
| `catalogo.buscar_material` | cajero, mesero | `/api/buscar/material` | `entradaBuscarMaterial` |
| `catalogo.calibrar_peso` | almacen | `/api/catalogo/calibrar-peso` | `entradaCalibrarPeso` |
| `catalogo.cambiar_precio` | dueno, administrador, gerente | `/api/catalogo/productos/precio` | `entradaCambiarPrecio` |
| `catalogo.crear_modificador` | dueno, administrador, gerente | `/api/catalogo/modificador` | `entradaCrearModificador` |
| `catalogo.crear_presentacion` | gerente, administrador, dueno, almacen | `/api/catalogo/presentacion` | `entradaCrearPresentacion` |
| `catalogo.crear_producto` | dueno, administrador, gerente | `/api/catalogo/crear-producto` | `entradaCrearProducto` |
| `catalogo.declarar_atributo` | gerente, administrador, dueno, almacen | `/api/catalogo/atributo` | `entradaDeclararAtributo` |
| `catalogo.declarar_equivalencia` | cajero | `/api/catalogo/equivalencia` | `entradaDeclararEquivalencia` |
| `catalogo.declarar_equivalencia_dicha` | cajero, gerente, administrador, dueno | `/api/ferreteria/declarar-equivalencia` | `entradaEquivalenciaDicha` |
| `catalogo.declarar_linea` | gerente, administrador, dueno | `/api/catalogo/linea` | `entradaDeclararLinea` |
| `catalogo.etiquetas` | cajero, gerente, administrador, dueno | `/api/catalogo/etiquetas` | `entradaEtiquetas` |
| `catalogo.fiscal_masivo` | gerente, administrador, dueno | `/api/catalogo/fiscal-masivo` | `entradaFiscalMasivo` |
| `catalogo.foto_mostrador` | cajero, gerente, administrador, dueno | `/api/catalogo/foto-mostrador` | `entradaFotoDeMostrador` |
| `catalogo.grupos_de_opciones` | dueno, administrador, gerente | `/api/catalogo/grupos-de-opciones` | `entradaGruposDeOpciones` |
| `catalogo.guardar_categoria` | dueno, administrador, gerente | `/api/catalogo/guardar-categoria` | `entradaGuardarCategoria` |
| `catalogo.guardar_grupo_de_opciones` | dueno, administrador, gerente | `/api/catalogo/guardar-grupo-de-opciones` | `entradaGuardarGrupo` |
| `catalogo.guardar_modificadores` | dueno, administrador, gerente | `/api/catalogo/modificadores` | `entradaGuardarModificadores` |
| `catalogo.marcar_agotado` | dueno, administrador, gerente, cocina | `/api/catalogo/marcar-agotado` | `entradaMarcarAgotado` |
| `catalogo.mostrar_en_menu` | dueno, administrador, gerente | `/api/catalogo/mostrar-en-menu` | `entradaMostrarEnMenu` |
| `catalogo.mover_a_categoria` | dueno, administrador, gerente | `/api/catalogo/mover-a-categoria` | `entradaMoverACategoria` |
| `catalogo.ordenar_categorias` | dueno, administrador, gerente | `/api/catalogo/ordenar-categorias` | `entradaOrdenarCategorias` |
| `catalogo.ordenar_productos` | dueno, administrador, gerente | `/api/catalogo/ordenar-productos` | `entradaOrdenarProductos` |
| `catalogo.unir_categorias` | dueno, administrador, gerente | `/api/catalogo/unir-categorias` | `entradaUnirCategorias` |
| `cliente.alta` | cajero, gerente, administrador, dueno | `/api/clientes` | `entradaAltaCliente` |
| `cliente.editar` | cajero, gerente, administrador, dueno | `/api/clientes/[id]` | `entradaEditarCliente` |
| `comision.asignar_regla` | administrador, dueno | `/api/comision/asignar-regla` | `entradaAsignarRegla` |
| `comision.cargar_saldo` | gerente, administrador, dueno | `/api/comision/cargar-saldo` | `entradaCargarSaldo` |
| `comision.depositar` | cajero, gerente, administrador, dueno | `/api/comision/depositar` | `entradaDepositarComision` |
| `comision.guardar_regla` | administrador, dueno | `/api/comision/regla` | `entradaGuardarRegla` |
| `comision.liquidar_profesional` | dueno, administrador | `/api/comision/liquidar` | `entradaLiquidar` |
| `comision.registrar` | cajero, gerente, administrador, dueno | `/api/comision/registrar` | `entradaRegistrarComision` |
| `comision.vista_previa_liquidacion` | dueno, administrador | `/api/liquidaciones/vista-previa` | `entradaVistaPrevia` |
| `compras.alta_material` | almacen, gerente, administrador, dueno | `/api/entradas/alta-material` | `entradaAltaDeMaterial` |
| `compras.guardar_plantilla` | (ROLES) | `/api/compras/plantilla` | `entradaGuardarPlantillaCompra` |
| `compras.importar_nota` | almacen, gerente, administrador, dueno | `/api/compras/importar-nota` | `entradaImportarNota` |
| `compras.recibir_entrada` | almacen, gerente, administrador, dueno | `/api/entradas/recibir` | `entradaRecibirEntrada` |
| `compras.recibir_nota` | cajero, almacen, gerente, administrador, dueno | `/api/compras/recibir-nota` | `entradaRecibirNota` |
| `compras.registrar` | (ROLES) | `/api/compras/registrar` | `entradaRegistrarCompra` |
| `compras.sugerir_pedido` | almacen, gerente, administrador, dueno | `/api/compras/sugerencia/[proveedorId]` | `entradaSugerirPedido` |
| `compras.usar_plantilla` | (ROLES) | `/api/compras/plantilla/usar` | `entradaUsarPlantillaCompra` |
| `configuracion.cambiar_paquete` | dueno | `/api/configuracion/paquete` | `entradaCambiarPaquete` |
| `configuracion.desbloquear_presentacion` | dueno, administrador | `(sin ruta HTTP)` | `entradaDesbloquear` |
| `configuracion.descuento_siempre_pide_pin` | dueno, administrador | `/api/configuracion/descuento-siempre-pide-pin` | `entradaFijarDescuentoSiemprePidePin` |
| `configuracion.fijar_apariencia` | dueno | `/api/configuracion/apariencia` | `entradaFijarApariencia` |
| `configuracion.fijar_candado_de_mando` | dueno, administrador | `/api/configuracion/fijar-candado-de-mando` | `entradaFijarCandadoDeMando` |
| `configuracion.fijar_contrasena_presentacion` | dueno | `/api/configuracion/presentacion-contrasena` | `entradaFijarContrasena` |
| `configuracion.fijar_folios` | dueno | `/api/configuracion/fijar-folios` | `entradaFijarFolios` |
| `configuracion.fijar_impuesto` | dueno, administrador | `/api/configuracion/fijar-impuesto` | `entradaFijarImpuesto` |
| `configuracion.fijar_modulo` | administrador, dueno | `/api/configuracion/modulo` | `entradaFijarModulo` |
| `configuracion.fijar_quien_elige_la_propina` | dueno, administrador | `/api/configuracion/quien-elige-la-propina` | `entradaFijarQuienEligeLaPropina` |
| `configuracion.fijar_termino` | administrador, dueno | `/api/configuracion/vocabulario` | `entradaFijarTermino` |
| `configuracion.guardar` | dueno, administrador | `/api/catalogo/configuracion` | `entradaGuardarConfiguracion` |
| `configuracion.permitir_descuentos` | dueno, administrador | `/api/configuracion/permitir-descuentos` | `entradaPermitirDescuentos` |
| `configuracion.resetear_demo` | dueno, administrador | `/api/catalogo/demostracion/resetear` | `entradaResetearDemo` |
| `configuracion.restablecer_modulo` | administrador, dueno | `/api/configuracion/modulo-restablecer` | `entradaRestablecerModulo` |
| `configuracion.restablecer_termino` | administrador, dueno | `/api/configuracion/vocabulario-restablecer` | `entradaRestablecerTermino` |
| `cotizacion.cerrar` | gerente, administrador, dueno | `/api/cotizacion/cerrar` | `entradaCerrarCotizacion` |
| `cotizacion.convertir` | cajero, gerente, administrador, dueno | `/api/cotizacion/[id]/convertir` | `entradaConvertirCotizacion` |
| `cotizacion.convertir_en_nota` | cajero, gerente, administrador, dueno | `/api/cotizacion/convertir` | `entradaConvertirEnNota` |
| `cotizacion.crear` | cajero, gerente, administrador, dueno | `/api/cotizacion` | `entradaCrearCotizacion` |
| `cotizacion.registrar_aprobacion` | cajero, gerente, administrador, dueno | `/api/cotizacion/aprobar` | `entradaRegistrarAprobacion` |
| `cotizacion.registrar_envio` | cajero, gerente, administrador, dueno | `/api/cotizacion/enviar` | `entradaRegistrarEnvio` |
| `cotizacion.registrar_surtido` | cajero, gerente, administrador, dueno | `/api/cotizacion/surtir` | `entradaRegistrarSurtido` |
| `cotizacion.versionar` | cajero, gerente, administrador, dueno | `/api/cotizacion/versionar` | `entradaVersionarCotizacion` |
| `credito.alta_autorizado` | gerente, administrador, dueno | `/api/credito/autorizado` | `entradaAltaAutorizado` |
| `credito.autorizaciones` | gerente | `(sin ruta HTTP)` | `entradaAutorizacionesDe` |
| `credito.autorizar` | administrador, dueno | `/api/credito/autorizar` | `entradaAutorizarCredito` |
| `credito.baja_autorizado` | gerente, administrador, dueno | `/api/credito/autorizado-baja` | `entradaBajaAutorizado` |
| `credito.cartera` | gerente, administrador, dueno | `(sin ruta HTTP)` | `entradaCartera` |
| `credito.cerrar_obra` | gerente, administrador, dueno | `/api/credito/obra-cerrar` | `entradaCerrarObra` |
| `credito.confirmar_transferencia` | gerente, administrador, dueno | `/api/credito/confirmar-transferencia` | `entradaConfirmarTransferencia` |
| `credito.crear_obra` | cajero | `/api/credito/obra` | `entradaCrearObra` |
| `credito.emitir_documento` | cajero, gerente, administrador, dueno | `/api/fiado/limite` | `entradaEmitirDocumento` |
| `credito.estado_de_cuenta` | cajero, gerente, administrador, dueno | `/api/credito/estado-cuenta` | `entradaEstadoDeCuenta` |
| `credito.evaluar_salida` | cajero, gerente, administrador, dueno | `/api/credito/evaluar` | `entradaEvaluarSalida` |
| `credito.fijar_limite` | administrador, dueno | `/api/credito/limite-credito` | `entradaFijarLimite` |
| `credito.fijar_muro` | gerente, administrador, dueno | `/api/credito/limite` | `entradaMuro` |
| `credito.registrar_pago` | cajero, gerente, administrador, dueno | `/api/credito/pago` | `entradaRegistrarPago` |
| `credito.registrar_remision` | cajero, gerente, administrador, dueno | `/api/credito/remision` | `entradaRegistrarRemision` |
| `credito.transferencias_pendientes` | cajero, gerente, administrador, dueno | `/api/credito/transferencias-pendientes` | `entradaPendientes` |
| `cuenta.fijar_propina` | cajero, gerente, administrador, dueno | `/api/venta/fijar-propina` | `entradaFijarPropina` |
| `envase.mover_deposito` | cajero, gerente, administrador, dueno | `/api/envase/deposito` | `entradaDepositoEnvase` |
| `expediente.abrir` | mesero | `/api/clientes/[id]/expediente` | `entradaAbrirExpediente` |
| `expediente.capturar_formula` | dueno, administrador, gerente, cajero, mesero | `/api/expediente/capturar-formula` | `entradaCapturarFormula` |
| `expediente.foto` | mesero | `/api/cita-servicios/[id]/foto` | `entradaFotoDeServicio` |
| `expediente.fotos` | mesero, cajero, gerente, administrador, dueno | `/api/expediente/fotos` | `entradaFotosDeClienta` |
| `expediente.ultima_formula` | mesero | `/api/clientes/[id]/ultima-formula` | `entradaUltimaFormula` |
| `ferreteria.agregar_partida` | cajero, mesero, gerente, administrador, dueno | `/api/ferreteria/agregar-partida` | `entradaAgregarPartida` |
| `ferreteria.cortar_y_agregar` | dueno, administrador, gerente, cajero, almacen, mesero | `/api/ferreteria/cortar` | `entradaCortarYAgregar` |
| `ferreteria.crear_nota_mostrador` | dueno, administrador, gerente, cajero, mesero | `/api/venta/mandar-a-caja` | `entradaCrearNotaMostrador` |
| `fiado.registrar_abono` | cajero, gerente, administrador, dueno | `/api/fiado/abono` | `entradaAbonoFiado` |
| `gastos.cajon_para_pagar` | dueno, administrador, gerente | `/api/gastos/cajon-para-pagar` | `entradaCajonParaPagar` |
| `gastos.guardar_plantilla` | dueno, administrador, gerente | `/api/gastos/plantilla` | `entradaGuardarPlantillaGasto` |
| `gastos.pagos_de_la_caja` | dueno, administrador, gerente | `/api/gastos/pagos-de-la-caja` | `entradaPagosDeLaCaja` |
| `gastos.registrar` | dueno, administrador, gerente | `/api/gastos/registrar` | `entradaRegistrarGasto` |
| `identidad.establecer_pin` | dueno, administrador | `/api/identidad/pin` | `entradaEstablecerPin` |
| `identidad.guardar_empleado` | dueno, administrador | `/api/identidad/empleados` | `entradaGuardarEmpleado` |
| `identidad.pines_visibles` | dueno | `/api/identidad/pines-visibles` | `entradaPinesVisibles` |
| `identidad.ver_pin` | dueno | `/api/identidad/ver-pin` | `entradaVerElPin` |
| `inventario.abrir_conteo` | almacen, gerente, administrador, dueno | `/api/inventario/conteo/abrir` | `entradaAbrirConteo` |
| `inventario.abrir_pieza` | cajero, gerente, administrador, dueno | `/api/inventario/pieza-abierta` | `entradaAbrirPieza` |
| `inventario.actualizar_costo` | dueno, administrador, gerente, almacen | `/api/inventario/insumos/costo` | `entradaActualizarCostoInsumo` |
| `inventario.ajustar` | dueno, administrador, gerente, almacen | `/api/inventario/ajustar` | `entradaAjustarStock` |
| `inventario.ajustar_conteo` | cajero | `/api/inventario/ajustar-conteo` | `entradaAjustarConteo` |
| `inventario.asignar_zona` | almacen, gerente, administrador, dueno | `/api/inventario/asignar-zona` | `entradaAsignarZona` |
| `inventario.capturar_conteo` | cajero | `/api/inventario/conteo/capturar` | `entradaCapturarConteo` |
| `inventario.cerrar_conteo` | almacen, gerente, administrador, dueno | `/api/inventario/conteo/cerrar` | `entradaCerrarConteo` |
| `inventario.consumir_caducidad` | cajero, gerente, administrador, dueno | `/api/inventario/caducidad/consumir` | `entradaConsumirCaducidad` |
| `inventario.consumo_interno` | gerente, administrador, dueno | `/api/inventario/consumo-interno` | `entradaConsumoInterno` |
| `inventario.conteo_por_peso` | almacen, cajero | `/api/inventario/conteo/peso` | `entradaConteoPorPeso` |
| `inventario.cortar_material` | cajero, almacen, gerente, administrador, dueno | `/api/inventario/cortar` | `entradaCortarMaterial` |
| `inventario.crear_almacen` | dueno, administrador, gerente, almacen | `/api/inventario/almacenes/crear` | `entradaCrearAlmacen` |
| `inventario.crear_insumo` | dueno, administrador, gerente, almacen | `/api/inventario/insumos/crear` | `entradaCrearInsumo` |
| `inventario.eliminar_receta` | dueno, administrador, gerente | `/api/inventario/recetas/eliminar` | `entradaEliminarReceta` |
| `inventario.enviar_traspaso` | gerente, administrador, dueno, almacen | `/api/inventario/traspaso` | `entradaEnviarTraspaso` |
| `inventario.garantias_pendientes` | gerente, administrador, dueno | `/api/inventario/garantias-pendientes` | `entradaGarantiasPendientes` |
| `inventario.guardar_receta` | dueno, administrador, gerente, almacen | `/api/inventario/recetas` | `entradaGuardarReceta` |
| `inventario.guardar_zona` | almacen, gerente, administrador, dueno | `/api/inventario/guardar-zona` | `entradaGuardarZona` |
| `inventario.inicial` | dueno, administrador, gerente, almacen | `/api/inventario/inicial` | `entradaInventarioInicial` |
| `inventario.insumos_bajos` | dueno, administrador, gerente, almacen | `/api/inventario/insumos-bajos` | `entradaInsumosBajos` |
| `inventario.kardex` | gerente, administrador, dueno, almacen | `/api/inventario/kardex` | `entradaKardex` |
| `inventario.marcar_retazo` | cajero, gerente, administrador, dueno | `/api/inventario/pieza-abierta/retazo` | `entradaMarcarRetazo` |
| `inventario.motivos_de_merma` | cajero, gerente, administrador, dueno, almacen | `/api/inventario/motivos` | `entradaMotivosDeMerma` |
| `inventario.piezas_abiertas` | cajero, gerente, administrador, dueno | `/api/inventario/piezas-abiertas` | `entradaPiezasDeProducto` |
| `inventario.proximas_a_caducar` | cajero, gerente, administrador, dueno | `(sin ruta HTTP)` | `entradaProximasACaducar` |
| `inventario.recibir_garantia` | cajero, gerente, administrador, dueno | `/api/inventario/garantia` | `entradaRecibirGarantia` |
| `inventario.recibir_traspaso` | gerente, administrador, dueno, almacen | `/api/inventario/traspaso-recibir` | `entradaRecibirTraspaso` |
| `inventario.registrar_caducidad` | cajero, gerente, administrador, dueno | `/api/inventario/caducidad` | `entradaRegistrarCaducidad` |
| `inventario.registrar_merma` | gerente, administrador, dueno, almacen | `/api/inventario/merma` | `entradaRegistrarMerma` |
| `inventario.resolver_garantia` | gerente, administrador, dueno | `/api/inventario/garantia/resolver` | `entradaResolverGarantia` |
| `inventario.valuar` | gerente, administrador, dueno | `/api/inventario/valuacion` | `entradaValuar` |
| `lealtad.ajustar` | gerente, administrador, dueno | `/api/lealtad/ajustar` | `entradaAjustarSellos` |
| `lealtad.canjear` | cajero, mesero, gerente, administrador, dueno | `/api/lealtad/canjear` | `entradaCanjear` |
| `lealtad.otorgar` | cajero, mesero, gerente, administrador, dueno | `/api/lealtad/identificar` | `entradaOtorgarSellos` |
| `lealtad.pasivo` | gerente, administrador, dueno | `(sin ruta HTTP)` | `entradaPasivo` |
| `lealtad.programa` | cajero, gerente, administrador, dueno | `/api/lealtad/programa` | `entradaPrograma` |
| `liquidaciones.comprobante` | gerente, administrador, dueno | `/api/liquidaciones/[id]/comprobante` | `entradaComprobante` |
| `liquidaciones.pendientes` | gerente | `/api/liquidaciones/pendientes` | `entradaPendientesPorProfesional` |
| `lista_espera_citas.agendar` | cajero, gerente, administrador, dueno | `/api/lista-espera/[id]/agendar` | `entradaAgendarDesdeEspera` |
| `lista_espera_citas.anotar` | cajero, gerente, administrador, dueno | `/api/lista-espera` | `entradaAnotarEnEspera` |
| `lista_espera_citas.avisar` | cajero, gerente, administrador, dueno | `/api/lista-espera/[id]/avisar` | `entradaAvisarDeHueco` |
| `lista_espera_citas.cancelar` | cajero, gerente, administrador, dueno | `/api/lista-espera/[id]/cancelar` | `entradaCancelarEspera` |
| `lista_espera_citas.lista` | cajero, gerente, administrador, dueno | `/api/lista-espera/viva` | `entradaListaDeEspera` |
| `lista_trabajo.capturar` | cajero, gerente, administrador, dueno | `/api/venta/lista-trabajo` | `entradaCapturarLista` |
| `lista_trabajo.cerrar` | cajero, gerente, administrador, dueno | `/api/venta/lista-trabajo/cerrar` | `entradaCerrarLista` |
| `lista_trabajo.renglones` | cajero, gerente, administrador, dueno | `/api/venta/lista-trabajo/renglones` | `entradaRenglonesDeLista` |
| `lista_trabajo.surtir` | cajero, gerente, administrador, dueno | `/api/venta/lista-trabajo/surtir` | `entradaSurtirLista` |
| `mantenimiento.activar_operacion` | dueno | `(sin ruta HTTP)` | `entradaVacia` |
| `mantenimiento.marcar_plataforma` | dueno | `(sin ruta HTTP)` | `z` |
| `mantenimiento.purgar_seccion` | dueno | `/api/mantenimiento/purgar-seccion` | `entradaSeccion` |
| `mantenimiento.purgar_ventas` | dueno | `/api/mantenimiento/purgar-ventas` | `entradaPurgarVentas` |
| `mantenimiento.quitar_bloqueo_de_operacion` | dueno | `(sin ruta HTTP)` | `entradaQuitarBloqueo` |
| `mantenimiento.quitar_plataforma` | dueno | `(sin ruta HTTP)` | `entradaQuitarPlataforma` |
| `mantenimiento.reiniciar_folios` | dueno | `(sin ruta HTTP)` | `entradaReiniciarFolios` |
| `mantenimiento.reiniciar_pruebas` | dueno | `/api/mantenimiento/reiniciar-pruebas` | `entradaConfirmada` |
| `mantenimiento.reiniciar_todo` | dueno | `/api/mantenimiento/reiniciar-todo` | `entradaConfirmada` |
| `mantenimiento.renombrar_aparatos` | dueno | `(sin ruta HTTP)` | `entradaRenombrarAparatos` |
| `mantenimiento.vaciar_mesas` | dueno, administrador | `/api/mantenimiento/vaciar-mesas` | `entradaVacia` |
| `nota_mostrador.apartar` | cajero, gerente, administrador, dueno | `/api/venta/nota-mostrador` | `entradaApartarNota` |
| `nota_mostrador.cancelar` | cajero, gerente, administrador, dueno | `/api/venta/nota-mostrador/cancelar` | `entradaCancelarNota` |
| `nota_mostrador.entregar` | cajero, gerente, administrador, dueno | `/api/venta/nota-mostrador/entregar` | `entradaEntregarNota` |
| `pasivos.del_dia` | gerente, administrador, dueno | `/api/pasivos/del-dia` | `entradaPasivosDelDia` |
| `por_pagar.pagar` | gerente, administrador, dueno | `/api/por-pagar/pagar` | `entradaPagarAProveedor` |
| `por_pagar.registrar` | gerente, administrador, dueno | `/api/por-pagar` | `entradaRegistrarPorPagar` |
| `por_pagar.resumen` | gerente, administrador, dueno | `/api/por-pagar/resumen` | `entradaLoQueDebo` |
| `portal.abrir_mesa` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/mesa` | `entradaAbrirMesa` |
| `portal.carrito_agregar` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/carrito/agregar` | `entradaAgregarAlCarrito` |
| `portal.carrito_enviar` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/carrito/enviar` | `entradaEnviarElCarrito` |
| `portal.carrito_llamar_mesero` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/carrito/llamar` | `entradaDelTelefono` |
| `portal.carrito_quitar` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/carrito/quitar` | `entradaQuitarDelCarrito` |
| `portal.crear_solicitud` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/solicitud` | `entradaCrearSolicitud` |
| `portal.enviar_pedido` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/pedido` | `entradaEnviarPedido` |
| `portal.pedir_cuenta` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/cuenta` | `entradaPedirCuenta` |
| `portal.valorar` | PUBLICO (sin sesion) | `/api/publico/qr/[token]/valoracion` | `entradaValorar` |
| `profesionales.comisiones` | mesero | `/api/profesionales/[id]/comisiones` | `entradaComisionesDe` |
| `profesionales.lista` | mesero | `/api/profesionales` | `entradaListaProfesionales` |
| `profesionales.mi_dia` | mesero | `/api/profesionales/[id]/mi-dia` | `entradaMiDia` |
| `propina.entregar_directa` | gerente, administrador, dueno | `/api/propinas/entregar` | `entradaEntregarPropina` |
| `propina.recibir_directa` | cajero, gerente, administrador, dueno | `/api/propinas/recibir-directa` | `entradaRecibirPropina` |
| `propinas.anotar_pasivo` | cajero, gerente, administrador, dueno | `/api/propinas/pasivo` | `entradaAnotarPropinaPorEntregar` |
| `propinas.del_rango` | dueno, administrador, gerente | `/api/propinas/del-rango` | `entradaPropinasDelRango` |
| `propinas.entregar` | cajero, gerente, administrador, dueno | `/api/propinas/entregar` | `entradaEntregarPropina` |
| `propinas.guardar_esquema` | dueno, administrador | `/api/propinas/esquema` | `entradaGuardarEsquema` |
| `propinas.liquidar` | dueno, administrador, gerente, cajero | `/api/propinas/liquidar` | `entradaLiquidarPropinas` |
| `propinas.pendientes` | dueno, administrador, gerente, cajero | `/api/propinas/pendientes` | `entradaPropinasPendientes` |
| `puente.escribir` | dueno, administrador, gerente | `/api/datos/escribir` | `entradaEscribir` |
| `registros.lo_mas_vendido` | dueno, administrador, gerente | `/api/registros/lo-mas-vendido` | `entradaLoMasVendido` |
| `registros.resumen` | dueno, administrador, gerente | `/api/registros/resumen` | `entradaResumenDelPeriodo` |
| `renta.cobrar` | cajero, gerente, administrador, dueno | `/api/rentas/[id]/cobrar` | `entradaCobrarRenta` |
| `renta.devolver` | cajero, gerente, administrador, dueno | `/api/renta/devolver` | `entradaDevolverRenta` |
| `renta.sacar` | cajero, gerente, administrador, dueno | `/api/renta` | `entradaSacarRenta` |
| `reportes.auditoria_reciente` | dueno, administrador | `/api/reportes/auditoria-reciente` | `entradaAuditoriaReciente` |
| `reportes.tablero_cafeteria` | dueno, administrador, gerente | `/api/reportes/tablero-cafeteria` | `entradaTableroDeCafeteria` |
| `reportes.tablero_estetica` | dueno, administrador, gerente | `/api/reportes/tablero-estetica` | `entradaTableroDeEstetica` |
| `reportes.tablero_ferreteria` | dueno, administrador, gerente | `/api/reportes/tablero-ferreteria` | `entradaTableroDeFerreteria` |
| `reportes.tablero_tienda` | dueno, administrador, gerente | `/api/reportes/tablero-tienda` | `entradaTableroDeTienda` |
| `restaurante.abrir_mesa` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/abrir-mesa` | `entradaAbrirMesa` |
| `restaurante.agregar_a_la_union` | (ROLES) | `/api/restaurante/agregar-a-la-union` | `entradaAgregarALaUnion` |
| `restaurante.agregar_en_caja` | cajero, gerente, administrador, dueno | `/api/restaurante/agregar-en-caja` | `entradaAgregarEnCaja` |
| `restaurante.anular_linea` | cajero, gerente, administrador, dueno | `/api/restaurante/anular-linea` | `entradaAnularLinea` |
| `restaurante.armar_para_llevar` | cajero, gerente, administrador, dueno | `/api/restaurante/armar-para-llevar` | `entradaArmarParaLlevar` |
| `restaurante.asignar_mesero` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/asignar-mesero` | `entradaAsignarMesero` |
| `restaurante.atender_solicitud` | mesero, gerente, administrador, dueno | `/api/restaurante/atender-solicitud` | `entradaAtenderSolicitud` |
| `restaurante.avisos_de_listo` | mesero | `/api/restaurante/avisos-de-listo` | `entradaAvisosDeListo` |
| `restaurante.cambiar_mesa` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/cambiar-mesa` | `entradaCambiarMesa` |
| `restaurante.cancelar_orden` | cajero, gerente, administrador, dueno | `/api/restaurante/cancelar-orden` | `entradaCancelarOrden` |
| `restaurante.carrito_cambiar` | mesero, gerente, administrador, dueno | `/api/restaurante/carrito-cambiar` | `entradaCambiarEnElCarrito` |
| `restaurante.carrito_enviar` | mesero, gerente, administrador, dueno | `/api/restaurante/carrito-enviar` | `entradaEnviarElCarritoDeLaMesa` |
| `restaurante.carrito_quitar` | mesero, gerente, administrador, dueno | `/api/restaurante/carrito-quitar` | `entradaQuitarDelCarritoDeLaMesa` |
| `restaurante.carrito_vaciar` | mesero, gerente, administrador, dueno | `/api/restaurante/carrito-vaciar` | `entradaVaciarElCarrito` |
| `restaurante.conectar_telefono_de_cocina` | cocina, gerente, administrador, dueno | `/api/restaurante/conectar-telefono-de-cocina` | `entradaConectarTelefono` |
| `restaurante.crear_estacion` | dueno, administrador, gerente | `/api/restaurante/crear-estacion` | `entradaCrearEstacion` |
| `restaurante.descartar_para_llevar` | cajero, gerente, administrador, dueno | `/api/restaurante/descartar-para-llevar` | `entradaDescartarParaLlevar` |
| `restaurante.descontar_cuenta` | cajero, gerente, administrador, dueno | `/api/restaurante/descontar-cuenta` | `entradaDescontarCuenta` |
| `restaurante.dividir_cuenta` | cajero, gerente, administrador, dueno | `/api/restaurante/dividir-cuenta` | `entradaDividirCuenta` |
| `restaurante.entregar_para_llevar` | cajero, gerente, administrador, dueno | `/api/restaurante/entregar-para-llevar` | `entradaEntregarParaLlevar` |
| `restaurante.entregar_pedidos` | (ROLES_DE_COCINA) | `/api/restaurante/entregar-pedidos` | `entradaEntregarPedidos` |
| `restaurante.enviar_pedido` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/enviar-pedido` | `entradaEnviarPedido` |
| `restaurante.fijar_zona_activa` | dueno, administrador, gerente | `/api/restaurante/fijar-zona-activa` | `entradaFijarZonaActiva` |
| `restaurante.imprimir_precuenta` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/imprimir-precuenta` | `entradaImprimirPrecuenta` |
| `restaurante.liberar_mesa` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/liberar-mesa` | `entradaLiberarMesa` |
| `restaurante.limpiar_solicitudes` | mesero, gerente, administrador, dueno | `/api/restaurante/limpiar-solicitudes` | `entradaLimpiarSolicitudes` |
| `restaurante.marcar_estacion_general` | dueno, administrador, gerente | `/api/restaurante/marcar-estacion-general` | `entradaMarcarEstacionGeneral` |
| `restaurante.marchar_tiempo` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/marchar-tiempo` | `entradaMarcharTiempo` |
| `restaurante.mover_espera` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/espera/mover` | `entradaMoverEspera` |
| `restaurante.mover_platillos` | (ROLES_DE_COCINA) | `/api/restaurante/mover-platillos` | `entradaMoverPlatillos` |
| `restaurante.para_llevar_del_dia` | cajero, gerente, administrador, dueno | `/api/restaurante/para-llevar-del-dia` | `entradaParaLlevarDelDia` |
| `restaurante.registrar_espera` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/espera/registrar` | `entradaRegistrarEspera` |
| `restaurante.relevar_responsable` | gerente, administrador, dueno, cajero | `/api/restaurante/relevar` | `entradaRelevarResponsable` |
| `restaurante.repartir_mesas` | dueno, administrador, gerente | `/api/restaurante/repartir-mesas` | `entradaRepartirMesas` |
| `restaurante.rotacion_de_mesas` | gerente, administrador, dueno | `/api/restaurante/rotacion` | `entradaRotacion` |
| `restaurante.rotar_qr` | dueno, administrador, gerente | `/api/restaurante/rotar-qr` | `entradaRotarQr` |
| `restaurante.sentar_espera` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/espera/sentar` | `entradaSentarEspera` |
| `restaurante.separar_mesas` | (ROLES) | `/api/restaurante/separar-mesas` | `entradaSepararMesas` |
| `restaurante.solicitar_cuenta` | mesero, cajero, gerente, administrador, dueno | `/api/restaurante/solicitar-cuenta` | `entradaSolicitarCuenta` |
| `restaurante.tiempos_de_preparacion` | cocina, gerente, administrador, dueno | `/api/restaurante/tiempos` | `entradaTiempos` |
| `restaurante.transicionar_pedido` | (ROLES_DE_COCINA) | `/api/restaurante/transicionar-pedido` | `entradaTransicionarPedido` |
| `restaurante.unir_mesas` | (ROLES) | `/api/restaurante/unir-mesas` | `entradaUnirMesas` |
| `restaurante.vaciar_solicitudes` | dueno, administrador | `/api/restaurante/vaciar-solicitudes` | `entradaVaciarSolicitudes` |
| `servicios.asignaciones` | mesero, cajero | `/api/servicios/asignaciones` | `entradaAsignaciones` |
| `servicios.guardar` | gerente, administrador, dueno | `/api/servicios/guardar` | `entradaGuardarServicio` |
| `tablero.serie` | dueno, administrador, gerente | `/api/tablero/serie` | `entradaSerieDelTablero` |
| `venta.agregar_linea` | cajero, mesero, gerente, administrador, dueno | `/api/venta/agregar-linea` | `entradaAgregarLinea` |
| `venta.aplicar_descuento` | cajero, mesero, gerente, administrador, dueno | `/api/venta/cobrar-mostrador` | `entradaAplicarDescuento` |
| `venta.buscar` | cajero, mesero, gerente, administrador, dueno | `/api/venta/buscar` | `entradaBuscarCatalogo` |
| `venta.cambiar_cantidad` | cajero, mesero, gerente, administrador, dueno | `/api/venta/cambiar-cantidad` | `entradaCambiarCantidad` |
| `venta.cancelar_apartada` | cajero, mesero, gerente, administrador, dueno | `/api/venta/cancelar-apartada` | `entradaCancelarApartada` |
| `venta.cobrar` | cajero, gerente, administrador, dueno | `/api/venta/cobrar` | `entradaCobrarOrdenConPropina` |
| `venta.cobrar_cita` | cajero, gerente, administrador, dueno | `/api/citas/[id]/cobrar` | `entradaCobrarCita` |
| `venta.cotizar_cita` | cajero, gerente, administrador, dueno | `/api/venta/cotizar-cita` | `entradaCotizarCita` |
| `venta.crear_orden` | cajero, mesero, gerente, administrador, dueno | `/api/venta/crear-orden` | `entradaCrearOrden` |
| `venta.descuento_autorizado` | cajero, gerente, administrador, dueno | `/api/venta/descuento-autorizado` | `entradaDescuentoAutorizado` |
| `venta.devolver` | cajero, cocina, gerente, administrador, dueno | `/api/venta/devolver` | `entradaDevolverPedido` |
| `venta.devolver_venta` | gerente, administrador, dueno | `/api/venta/devolver-venta` | `entradaDevolverVenta` |
| `venta.en_espera` | cajero, mesero, gerente, administrador, dueno | `/api/venta/en-espera` | `entradaSuspendidas` |
| `venta.estado` | cajero, mesero, gerente, administrador, dueno | `/api/venta/estado` | `entradaEstadoVenta` |
| `venta.mas_vendidos` | cajero, gerente, administrador, dueno | `/api/venta/mas-vendidos` | `entradaMasVendidos` |
| `venta.para_devolver` | gerente, administrador, dueno | `/api/venta/para-devolver` | `entradaVentaParaDevolver` |
| `venta.quitar_linea` | cajero, mesero, gerente, administrador, dueno | `/api/venta/quitar-linea` | `entradaQuitarLinea` |
| `venta.registrar_redondeo` | cajero, gerente, administrador, dueno | `/api/venta/redondeo` | `entradaRegistrarRedondeo` |
| `venta.registrar_servicio` | cajero, almacen, gerente, administrador, dueno | `/api/servicio/trabajo` | `entradaRegistrarServicio` |
| `venta.retomar` | cajero, mesero, gerente, administrador, dueno | `/api/venta/retomar` | `entradaRetomar` |
| `venta.suspender` | cajero, mesero, gerente, administrador, dueno | `/api/venta/suspender` | `entradaSuspender` |
| `venta.ticket` | cajero, mesero, gerente, administrador, dueno | `/api/venta/ticket` | `entradaTicket` |
| `venta.tope_de_descuento` | cajero, mesero, gerente, administrador, dueno | `/api/venta/tope-de-descuento` | `entradaTopeDeDescuento` |
| `venta.topes_de_los_puestos` | dueno, administrador | `/api/venta/topes-de-los-puestos` | `entradaTopesDeLosPuestos` |
| `venta.totalizar` | cajero, mesero, gerente, administrador, dueno | `/api/venta/preparar-mostrador` | `entradaTotalizar` |
| `venta.vaciar_orden` | cajero, mesero, gerente, administrador, dueno | `(sin ruta HTTP)` | `entradaVaciarOrden` |

## Los esquemas de entrada, literales

NINGUNO acepta un importe, un total, un precio ni un rol: `definirComando` lo
rechaza al cargar el modulo. Lo que no este aqui, no se manda.

### `entradaAbonoFiado`

```ts
export const entradaAbonoFiado = z.object({
  clienteId: z.uuid(),
  montoCentavos: IMPORTE,
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia']),
  nota: z.string().trim().min(1).max(200).optional(),
}
```

### `entradaAbrirCajon`

```ts
export const entradaAbrirCajon = z.object({
  sesionCajaId: z.uuid(),
  motivo: z.enum(['dar_cambio', 'guardar_billete', 'conteo', 'otro']),
  nota: z.string().trim().max(200).optional(),
  autorizacion: z.string().min(20).max(2_000).optional(),
}
```

### `entradaAbrirConteo`

```ts
export const entradaAbrirConteo = z.object({
  almacenId: z.uuid().optional(),
  alcance: z.enum(['zona', 'completo']),
  zonaId: z.uuid().optional(),
}
```

### `entradaAbrirExpediente`

```ts
export const entradaAbrirExpediente = z.object({
  clienteId: z.uuid(),
  alergias: z.string().trim().max(500).optional(),
  antecedentes: z.string().trim().max(1000).optional(),
  comoLlego: z.string().trim().max(200).optional(),
  queBusca: z.string().trim().max(500).optional(),
  tipoCabello: z.string().trim().max(60).nullable().optional(),
  porcentajeCanas: z.number().int().min(0).max(100).nullable().optional(),
  ultimoAlisadoEn: z.iso.date().nullable().optional(),
  frecuenciaDias: z.number().int().min(1).max(730).nullable().optional(),
}
```

### `entradaAbrirLote`

```ts
export const entradaAbrirLote = z.object({
  insumoId: z.uuid(),
  fechaTueste: z.string().regex(FECHA, 'La fecha de tueste va como AAAA-MM-DD.'),
  gramosRecibidos: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/, 'Los gramos van con hasta cuatro decimales.'),
  compraLineaId: z.uuid().optional(),
}
```

### `entradaAbrirMesa`

```ts
export const entradaAbrirMesa = z.object({
  personas: z.number().int().min(1).max(MAXIMO_PERSONAS),
  clienteNombre: z.string().trim().max(MAXIMO_NOMBRE).default(''),
  notas: notaCorta,
  notasAlergias: notaCorta,
  celebracionEspecial: z.boolean().default(false),
  tipoCelebracion: z.string().trim().max(MAXIMO_NOMBRE).default(''),
}
```

### `entradaAbrirPieza`

```ts
export const entradaAbrirPieza = z.object({
  productoId: z.uuid(),
  almacenId: z.uuid().optional(),
  medidaBase: z.string().regex(/^\d{1,18}$/, 'La medida va en unidad base, entera.'),
  folio: z.string().trim().min(1).max(20),
  ubicacionId: z.uuid().nullable().default(null),
}
```

### `entradaAbrirPresencia`

```ts
export const entradaAbrirPresencia = z.object({
  quienEntraId: z.uuid(),
}
```

### `entradaAbrirProducto`

```ts
export const entradaAbrirProducto = z.object({
  productoId: z.uuid(),
  almacenVentaId: z.uuid().optional(),
  almacenCabinaId: z.uuid().optional(),
  piezas: z.number().int().min(1).max(50).default(1),
}
```

### `entradaActualizarCostoInsumo`

```ts
export const entradaActualizarCostoInsumo = z.object({
  insumoId: z.uuid(),
  costoUnitario: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
}
```

### `entradaActualizarProducto`

```ts
export const entradaActualizarProducto = z.object({
  productoId: id,
  nombre: texto,
  descripcion: z.string().trim().max(500).nullable(),
  imagenUrl: urlHttp.nullable(),
  categoriaId: id.nullable(),
  marca: z.string().trim().min(1).max(100).nullable(),
  visibleEnPos: z.boolean(),
  permiteVentaSinStock: z.boolean(),
  stockMinimo: cantidad,
}
```

### `entradaAgendaDelDia`

```ts
export const entradaAgendaDelDia = z.object({
  fecha: z.iso.date(),
  profesionalId: z.uuid().nullable().default(null),
}
```

### `entradaAgendarCita`

```ts
export const entradaAgendarCita = z.object({
  clienteId: z.uuid().optional(),
  origen: z
    .enum(['mostrador', 'telefono', 'whatsapp', 'en_linea', 'walk_in', 'recurrente'])
    .default('mostrador'),
  inicio: z.iso.datetime(),
  servicios: z
    .array(z.object({ servicioId: z.uuid(), profesionalId: z.uuid() }))
    .min(1)
    .max(8),
  notas: z.string().trim().max(500).optional(),
}
```

### `entradaAgendarDesdeEspera`

```ts
export const entradaAgendarDesdeEspera = z.object({
  esperaId: z.uuid(),
  citaId: z.uuid(),
}
```

### `entradaAgregarALaUnion`

```ts
export const entradaAgregarALaUnion = z.object({
  unionId: z.uuid(),
  mesaIds: z.array(z.uuid()).min(1).max(MAXIMO_TECNICO),
  posiciones: z
    .array(POSICION)
    .max(MAXIMO_TECNICO * 2)
    .optional(),
}
```

### `entradaAgregarBebida`

```ts
export const entradaAgregarBebida = z.object({
  productoId: z.uuid(),
  cantidad: z
    .string()
    .regex(/^\d{1,4}(?:\.\d{1,3})?$/)
    .default('1'),
  opciones: z.array(z.uuid()).max(20).default([]),
  alergias: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  nota: z.string().trim().max(200).default(''),
}
```

### `entradaAgregarEnCaja`

```ts
export const entradaAgregarEnCaja = z.object({
  ordenId: z.uuid(),
  lineas: entradaEnviarPedido.shape.lineas,
  paraLlevar: z.boolean().default(false),
}
```

### `entradaAgregarLinea`

```ts
export const entradaAgregarLinea = z.object({
  ordenId: z.uuid(),
  productoId: z.uuid(),
  cantidad: cantidadDecimal,
  unidad: z.string().min(1).max(10).optional(),
  presentacionId: z.uuid().optional(),
  opciones: entradaOpciones.optional(),
}
```

### `entradaAgregarPartida`

```ts
export const entradaAgregarPartida = z.object({
  piezaId: z.uuid(),
  cantidad: z
    .string()
    .regex(/^\d{1,10}(\.\d{1,4})?$/, 'La cantidad va con hasta cuatro decimales.'),
  unidad: z.string().trim().min(1).max(10).optional(),
  presentacionId: z.uuid().optional(),
}
```

### `entradaAjustarConteo`

```ts
export const entradaAjustarConteo = z.object({
  zona: z.string().trim().min(1).max(80),
  movimientos: z
    .array(
      z.object({
        insumoId: z.uuid(),
        contado: z.string().regex(CANTIDAD, 'Lo contado va con hasta cuatro decimales.'),
        motivo: z.string().trim().min(3).max(60).optional(),
      }),
    )
    .min(1)
    .max(400),
  motivo: z.string().trim().min(3).max(60).default('ajuste_conteo'),
  nota: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaAjustarPresencia`

```ts
export const entradaAjustarPresencia = z.object({
  presenciaId: z.uuid(),
  entroEn: z.iso.datetime().optional(),
  salioEn: z.iso.datetime().optional(),
  motivo: z.string().trim().min(3).max(200),
}
```

### `entradaAjustarSellos`

```ts
export const entradaAjustarSellos = z.object({
  clienteId: z.uuid(),
  sellos: z
    .number()
    .int()
    .min(-100)
    .max(100)
    .refine((n) => n !== 0, 'Un ajuste de cero no ajusta.'),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaAjustarStock`

```ts
export const entradaAjustarStock = z.object({
  almacenId: id,
  insumoId: id,
  cantidad: cantidadConSigno,
  motivo: z.string().trim().min(3).max(60).default('ajuste_conteo'),
  nota: z.string().trim().max(300).nullable().default(null),
  tipo: z.enum(['ajuste', 'merma']).default('ajuste'),
}
```

### `entradaAlcanzaCabina`

```ts
export const entradaAlcanzaCabina = z.object({
  almacenCabinaId: z.uuid().optional(),
  consumoEsperado: z
    .array(
      z.object({
        insumoId: z.uuid(),
        cantidadBase: z.string().regex(/^\d{1,10}(\.\d{1,4})?$/, 'Cantidad con 4 decimales.'),
      }),
    )
    .max(200)
    .optional(),
  servicioId: z.uuid().optional(),
}
```

### `entradaAltaAutorizado`

```ts
export const entradaAltaAutorizado = z.object({
  clienteId: z.uuid(),
  obraId: z.uuid().optional(),
  nombre: z.string().trim().min(2).max(120),
  telefono: z.string().trim().max(30).optional(),
  identificacion: z.string().trim().max(120).optional(),
  topePorSalidaCentavos: z.number().int().min(1).max(100_000_000).optional(),
}
```

### `entradaAltaCliente`

```ts
export const entradaAltaCliente = z.object({
  nombre: z.string().trim().min(2).max(120),
  telefono: z.string().trim().max(30).nullable().default(null),
  correo: z.email().nullable().default(null),
  comoSeLlama: z.string().trim().max(60).nullable().default(null),
  direccion: z.string().trim().max(200).nullable().default(null),
  notas: z.string().trim().max(500).nullable().default(null),
  rfc: z.string().trim().toUpperCase().max(13).nullable().default(null),
  regimenFiscal: z.string().trim().max(10).nullable().default(null),
  codigoPostal: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'El código postal son cinco dígitos.')
    .nullable()
    .default(null),
}
```

### `entradaAltaDeMaterial`

```ts
export const entradaAltaDeMaterial = z.object({
  codigoProveedor: z.string().trim().min(1).max(60),
  descripcion: z.string().trim().min(2).max(120),
  costo: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(/^\d{1,10}(?:\.\d{1,2})?$/, 'Pesos y centavos.'),
    ])
    .default(''),
}
```

### `entradaAltaRapida`

```ts
export const entradaAltaRapida = z.object({
  codigo: z
    .union([z.literal(''), z.string().trim().min(4).max(40)])
    .nullable()
    .default(null)
    .transform((valor) => (valor === '' ? null : valor)),
  nombre: z.string().trim().min(2).max(120),
  precio: importe,
  costo: importeOpcional,
  categoriaId: z.uuid().nullable().default(null),
  stockInicial: cantidadOpcional,
  stockMinimo: cantidadOpcional,
}
```

### `entradaAnotarCita`

```ts
export const entradaAnotarCita = z.object({
  citaId: z.uuid(),
  notas: z.string().trim().max(1_000),
}
```

### `entradaAnotarEnEspera`

```ts
export const entradaAnotarEnEspera = z.object({
  clienteId: z.uuid(),
  servicioId: z.uuid().nullable().default(null),
  profesionalId: z.uuid().nullable().default(null),
  desde: z.iso.datetime(),
  hasta: z.iso.datetime(),
  flexibleDeDia: z.boolean().default(false),
  prioridad: z.number().int().min(0).max(100).default(0),
  nota: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaAnotarPropinaPorEntregar`

```ts
export const entradaAnotarPropinaPorEntregar = z.object({
  empleoBeneficiarioId: z.uuid(),
  montoCentavos: IMPORTE,
  ordenId: z.uuid().optional(),
  metodo: z.enum(['tarjeta', 'transferencia']),
}
```

### `entradaAnularLinea`

```ts
export const entradaAnularLinea = z.object({
  ordenId: z.uuid(),
  lineaId: z.uuid(),
  cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.').optional(),
  motivo: z.enum(MOTIVOS_ANULACION),
  nota: z.string().trim().min(1).max(200).optional(),
  autorizacion: z.string().min(20).max(2000).optional(),
}
```

### `entradaApartarNota`

```ts
export const entradaApartarNota = z.object({
  notaId: z.uuid(),
  apartaHasta: z.iso.datetime(),
  nota: z.string().trim().max(200).optional(),
}
```

### `entradaAplicarAnticipo`

```ts
export const entradaAplicarAnticipo = z.object({
  anticipoId: z.uuid(),
  ordenId: z.uuid(),
}
```

### `entradaAplicarDescuento`

```ts
export const entradaAplicarDescuento = z.object({
  ordenId: z.uuid(),
  descuentoCentavos: z.number().int().min(1).max(100_000_000),
  motivo: z.string().trim().min(4).max(200),
  autorizacion: z.string().min(20).max(2_000).optional(),
}
```

### `entradaArchivarProducto`

```ts
export const entradaArchivarProducto = z.object({ productoId: id }
```

### `entradaArmarParaLlevar`

```ts
export const entradaArmarParaLlevar = z.object({
  nombrePedido: z.string().trim().max(60).optional(),
  telefonoPedido: z
    .string()
    .max(40)
    .optional()
    .superRefine((crudo, ctx) => {
      const r = normalizarTelefonoDelPedido(crudo);
      if (!r.ok) ctx.addIssue({ code: 'custom', message: r.motivo });
    }),
  lineas: entradaEnviarPedido.shape.lineas,
}
```

### `entradaAsignaciones`

```ts
export const entradaAsignaciones = z.object({ servicioId: z.uuid().nullable().default(null) }
```

### `entradaAsignarCodigo`

```ts
export const entradaAsignarCodigo = z.object({
  productoId: id,
  codigoBarras: z.string().trim().min(6).max(80).nullable(),
  sku: z.string().trim().min(1).max(80).nullable(),
}
```

### `entradaAsignarGrupos`

```ts
export const entradaAsignarGrupos = z.object({
  productoId: z.uuid(),
  grupoIds: z.array(z.uuid()).max(20),
}
```

### `entradaAsignarMesero`

```ts
export const entradaAsignarMesero = z.object({
  mesaId: z.uuid(),
}
```

### `entradaAsignarRegla`

```ts
export const entradaAsignarRegla = z.object({
  profesionalId: z.uuid(),
  reglaId: z.uuid().nullable(),
}
```

### `entradaAsignarUbicacion`

```ts
export const entradaAsignarUbicacion = z.object({
  productoId: z.uuid(),
  almacenId: z.uuid(),
  codigo: z.string().trim().min(1).max(30),
  descripcion: z.string().trim().max(120).nullable().default(null),
  zonaId: z.uuid().nullable().default(null),
  ordenRecorrido: z.number().int().min(0).max(99_999).default(0),
}
```

### `entradaAsignarZona`

```ts
export const entradaAsignarZona = z.object({
  zonaId: z.uuid().nullable(),
  insumoIds: z.array(z.uuid()).min(1).max(500),
}
```

### `entradaAtenderSolicitud`

```ts
export const entradaAtenderSolicitud = z.object({
  solicitudId: z.uuid(),
  estado: z.enum(['atendida', 'resuelta', 'cancelada']),
}
```

### `entradaAutorizacionesDe`

```ts
export const entradaAutorizacionesDe = z.object({
  clienteId: z.uuid().nullable().default(null),
  dias: z.number().int().min(1).max(365).default(60),
}
```

### `entradaAutorizarCredito`

```ts
export const entradaAutorizarCredito = z.object({
  clienteId: z.uuid(),
  solicitaEmpleoId: z.uuid(),
  importeCentavos: z.number().int().min(1).max(100_000_000),
  ordenId: z.uuid().nullable().default(null),
  motivo: z.string().trim().min(MINIMO_DE_MOTIVO).max(300),
  vigenciaHoras: z.number().int().min(1).max(72).default(8),
}
```

### `entradaAvisarDeHueco`

```ts
export const entradaAvisarDeHueco = z.object({
  esperaId: z.uuid(),
}
```

### `entradaAvisosDeListo`

```ts
export const entradaAvisosDeListo = z.object({}
```

### `entradaBajaAutorizado`

```ts
export const entradaBajaAutorizado = z.object({
  autorizadoId: z.uuid(),
}
```

### `entradaBuscarCatalogo`

```ts
export const entradaBuscarCatalogo = z.object({
  busqueda: z.string().max(60).optional(),
  limite: z.number().int().min(1).max(100).default(40),
}
```

### `entradaBuscarMaterial`

```ts
export const entradaBuscarMaterial = z.object({
  atributos: z
    .array(
      z.object({
        clave: z.string().trim().min(1).max(40),
        valor: z.string().trim().min(1).max(60),
        tipo: z.enum(['medida', 'lista']),
      }),
    )
    .min(1)
    .max(6),
  toleranciaMicras: z.number().int().min(0).max(5_000).default(300),
  limite: z.number().int().min(1).max(50).default(20),
}
```

### `entradaCajasAbiertas`

```ts
export const entradaCajasAbiertas = z.object({
  todas: z.boolean().default(false),
}
```

### `entradaCajasSimultaneas`

```ts
export const entradaCajasSimultaneas = z.object({}
```

### `entradaCajonPorCobro`

```ts
export const entradaCajonPorCobro = z.object({
  ordenId: z.uuid(),
  referencia: z.string().trim().min(1).max(40).optional(),
}
```

### `entradaCalibracion`

```ts
export const entradaCalibracion = z.object({
  shots: z.number().int().min(1).max(20),
  productoId: z.uuid().optional(),
}
```

### `entradaCalibrarPeso`

```ts
export const entradaCalibrarPeso = z.object({
  productoId: z.uuid(),
  pesoMuestraMg: z.number().int().min(1).max(100_000_000),
  piezasMuestra: z.number().int().min(MINIMO_DE_MUESTRA).max(10_000),
  toleranciaPct: z.number().min(0).max(50).default(8),
}
```

### `entradaCambiarCantidad`

```ts
export const entradaCambiarCantidad = z.object({
  ordenId: z.uuid(),
  lineaId: z.uuid(),
  cantidad: cantidadDecimal,
}
```

### `entradaCambiarEnElCarrito`

```ts
const entradaCambiarEnElCarrito = z.object({
  mesaId: mesa,
  lineaId: z.uuid(),
  cantidad: cantidadPedida,
}
```

### `entradaCambiarMesa`

```ts
export const entradaCambiarMesa = z.object({
  ordenId: z.uuid(),
  mesaDestinoId: z.uuid(),
  mesaOrigenId: z.uuid().optional(),
}
```

### `entradaCambiarPaquete`

```ts
const entradaCambiarPaquete = z.object({
  paquete: z.enum([...PAQUETES_TODOS, ...PAQUETES_HEREDADOS]),
}
```

### `entradaCancelacionesDelCorte`

```ts
export const entradaCancelacionesDelCorte = z.object({ sesionCajaId: z.uuid() }
```

### `entradaCancelacionesRegistradas`

```ts
export const entradaCancelacionesRegistradas = z.object({
  dias: z.number().int().min(1).max(366).default(DIAS_POR_OMISION),
}
```

### `entradaCancelarApartada`

```ts
export const entradaCancelarApartada = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, 'El código de una venta en espera son tres dígitos.'),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaCancelarCita`

```ts
export const entradaCancelarCita = z.object({
  citaId: z.uuid(),
  motivo: z.string().trim().min(3).max(200),
}
```

### `entradaCancelarEspera`

```ts
export const entradaCancelarEspera = z.object({ esperaId: z.uuid() }
```

### `entradaCancelarNota`

```ts
export const entradaCancelarNota = z.object({
  notaId: z.uuid(),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaCancelarOrden`

```ts
export const entradaCancelarOrden = z.object({
  ordenId: z.uuid(),
  motivo: z.string().trim().min(3).max(300),
  autorizacion: z.string().min(20).max(2000).optional(),
  sinComprobarLaCocina: z.literal(true).optional(),
  grupo: z.enum(['separar', 'mantener']).optional(),
}
```

### `entradaCanjear`

```ts
export const entradaCanjear = z.object({
  clienteId: z.uuid(),
  productoId: z.uuid(),
  ordenId: z.uuid().optional(),
}
```

### `entradaCapturarConteo`

```ts
export const entradaCapturarConteo = z.object({
  tomaId: z.uuid(),
  insumoId: z.uuid(),
  capturas: z
    .array(
      z.object({
        presentacionId: z.uuid().nullable(),
        cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.'),
      }),
    )
    .min(1)
    .max(40),
}
```

### `entradaCapturarFormula`

```ts
export const entradaCapturarFormula = z.object({
  citaId: z.uuid(),
  mezclado: z.number().min(0).max(100_000).default(0),
  usado: z.number().min(0).max(100_000).default(0),
  componentes: z.array(componente).max(20).default([]),
  minutos: z.number().int().min(0).max(600).default(0),
  resultado: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaCapturarLista`

```ts
export const entradaCapturarLista = z.object({
  titulo: z.string().trim().min(3).max(120),
  clienteId: z.uuid().nullable().default(null),
  obraId: z.uuid().nullable().default(null),
  nombreLibre: z.string().trim().max(120).nullable().default(null),
  telefonoLibre: z.string().trim().max(30).nullable().default(null),
  renglones: z
    .array(
      z.object({
        textoPedido: z.string().trim().min(1).max(200),
        productoId: z.uuid().nullable().default(null),
        cantidad: z
          .string()
          .regex(CANTIDAD, 'Cantidad con cuatro decimales.')
          .nullable()
          .default(null),
        unidad: z.string().trim().max(20).nullable().default(null),
      }),
    )
    .min(1)
    .max(200),
}
```

### `entradaCargarSaldo`

```ts
export const entradaCargarSaldo = z.object({
  proveedorServicio: z.string().trim().min(2).max(60),
  depositadoCentavos: z.number().int().min(1).max(100_000_000),
  recibidoCentavos: z.number().int().min(1).max(100_000_000).optional(),
}
```

### `entradaCartera`

```ts
export const entradaCartera = z.object({
  diasDeAviso: z.number().int().min(0).max(30).default(3),
}
```

### `entradaCerrarCaja`

```ts
export const entradaCerrarCaja = z.object({
  efectivoContadoCentavos: centavosNoNegativos,
  boteContadoCentavos: centavosNoNegativos.optional(),
  fondoDejadoCentavos: centavosNoNegativos.optional(),
  denominaciones: z
    .array(
      z.object({
        denominacionCentavos: z.number().int().positive().max(100_000_00),
        piezas: z.number().int().min(0).max(100_000),
      }),
    )
    .max(20)
    .optional(),
  sueltosCentavos: centavosNoNegativos.optional(),
  notas: z.string().max(500).optional(),
}
```

### `entradaCerrarConteo`

```ts
export const entradaCerrarConteo = z.object({
  tomaId: z.uuid(),
  motivo: z.string().trim().min(3).max(60).default('ajuste_conteo'),
  nota: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaCerrarCotizacion`

```ts
export const entradaCerrarCotizacion = z.object({
  cotizacionId: z.uuid(),
  resultado: z.enum(['perdida', 'vencida']),
  motivo: z.string().trim().max(200).optional(),
  competidor: z.string().trim().max(120).nullable().default(null),
}
```

### `entradaCerrarLista`

```ts
export const entradaCerrarLista = z.object({
  listaId: z.uuid(),
  resultado: z.enum(['surtida', 'cancelada']),
  motivo: z.string().trim().max(200).optional(),
}
```

### `entradaCerrarObra`

```ts
export const entradaCerrarObra = z.object({
  obraId: z.uuid(),
}
```

### `entradaCerrarServicio`

```ts
export const entradaCerrarServicio = z.object({
  citaServicioId: z.uuid(),
  almacenId: z.uuid().optional(),
  consumos: z
    .array(
      z.object({
        productoId: z.uuid(),
        cantidadBase: z.string().regex(/^\d{1,10}(\.\d{1,4})?$/, 'Cantidad con cuatro decimales.'),
      }),
    )
    .max(20)
    .default([]),
  formula: z.record(z.string().max(40), z.string().max(200)).default({}),
}
```

### `entradaCobrarCita`

```ts
export const entradaCobrarCita = z.object({
  citaId: z.uuid(),
  pagos: z
    .array(
      z.object({
        metodo: z.enum(['efectivo', 'tarjeta', 'transferencia']),
        montoCentavos: IMPORTE,
        aCuentaDe: z.uuid().optional(),
        porConfirmar: z.boolean().optional(),
      }),
    )
    .max(4),
  descuentoBp: DESCUENTO_BP.optional(),
  propinas: z
    .array(
      z.object({
        profesionalId: z.uuid(),
        montoCentavos: z.number().int().min(1).max(MAXIMO_PROPINA_CENTAVOS),
        camino: z.enum(CAMINOS_DE_PROPINA),
      }),
    )
    .max(4)
    .optional(),
}
```

### `entradaCobrarRenta`

```ts
export const entradaCobrarRenta = z.object({
  rentaId: z.uuid(),
  periodoDesde: z.iso.date(),
  periodoHasta: z.iso.date(),
  metodo: z.enum(['efectivo', 'transferencia', 'tarjeta', 'descuento_liquidacion']),
  sesionCajaId: z.uuid().nullable().default(null),
}
```

### `entradaComisionesDe`

```ts
export const entradaComisionesDe = z.object({
  profesionalId: z.uuid(),
  desde: z.iso.date(),
  hasta: z.iso.date(),
}
```

### `entradaComprobante`

```ts
export const entradaComprobante = z.object({ liquidacionId: z.uuid() }
```

### `entradaConectarTelefono`

```ts
export const entradaConectarTelefono = z.object({ estacionId: z.uuid() }
```

### `entradaConfirmada`

```ts
const entradaConfirmada = z.object({ confirmacionNombreNegocio: confirmacion }
```

### `entradaConfirmarTransferencia`

```ts
export const entradaConfirmarTransferencia = z.object({
  pagoId: z.uuid(),
  referenciaBancaria: z.string().trim().max(60).nullable().default(null),
}
```

### `entradaConsumirCaducidad`

```ts
export const entradaConsumirCaducidad = z.object({
  caducidadId: z.uuid(),
  cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.'),
  motivo: z.enum(['venta', 'merma']),
}
```

### `entradaConsumoInterno`

```ts
export const entradaConsumoInterno = z.object({
  tipo: z.enum(TIPOS_DE_CONSUMO),
  productoId: z.uuid(),
  cantidad: z.string().regex(/^\d+(\.\d{1,4})?$/, 'La cantidad va con hasta cuatro decimales.'),
  motivo: z.string().trim().min(3).max(200),
  ordenId: z.uuid().optional(),
}
```

### `entradaContarLeche`

```ts
export const entradaContarLeche = z.object({
  almacenId: z.uuid(),
  conteos: z
    .array(
      z.object({
        insumoId: z.uuid(),
        cartonesCerrados: z.number().int().min(0).max(200),
        cuartosDelAbierto: z.union([
          z.literal(0),
          z.literal(1),
          z.literal(2),
          z.literal(3),
          z.literal(4),
        ]),
        mlPorCarton: z.number().int().min(100).max(20_000).default(1_000),
      }),
    )
    .min(1)
    .max(20),
}
```

### `entradaConteoPorPeso`

```ts
export const entradaConteoPorPeso = z.object({
  tomaId: z.uuid(),
  productoId: z.uuid(),
  pesoTotalMg: z.number().int().min(0).max(10_000_000_000),
  taraMg: z.number().int().min(0).max(1_000_000_000).default(0),
}
```

### `entradaConvertirCotizacion`

```ts
export const entradaConvertirCotizacion = z.object({
  cotizacionId: z.uuid(),
  ordenId: z.uuid(),
}
```

### `entradaConvertirEnNota`

```ts
export const entradaConvertirEnNota = z.object({
  cotizacionId: z.uuid(),
}
```

### `entradaCortarMaterial`

```ts
export const entradaCortarMaterial = z.object({
  ordenLineaId: z.uuid(),
  productoId: z.uuid(),
  almacenId: z.uuid(),
  medidaSolicitadaBase: z.number().int().min(1).max(1_000_000_000),
  mermaBase: z.number().int().min(0).max(10_000_000),
  piezaAbiertaId: z.uuid().optional(),
  medidaPiezaNuevaBase: z.number().int().min(1).max(1_000_000_000).optional(),
  folioResultante: z.string().trim().min(1).max(20).optional(),
}
```

### `entradaCortarYAgregar`

```ts
export const entradaCortarYAgregar = z.object({
  materialId: z.uuid(),
  piezaId: z.uuid(),
  medida,
  desperdicio: medida.default(0),
  destinoSobrante: z.enum(DESTINOS).default('abierto'),
  clienteId: z.uuid().nullable().default(null),
}
```

### `entradaCorteTurno`

```ts
export const entradaCorteTurno = z.object({
  efectivoContadoCentavos: z.number().int().min(0).max(1_000_000_000),
  notas: z.string().trim().max(500).nullable().default(null),
}
```

### `entradaCotizarCita`

```ts
export const entradaCotizarCita = z.object({
  citaId: z.uuid(),
  descuentoBp: DESCUENTO_BP.optional(),
}
```

### `entradaCrearAlmacen`

```ts
export const entradaCrearAlmacen = z.object({ nombre: z.string().trim().min(2).max(120) }
```

### `entradaCrearCotizacion`

```ts
export const entradaCrearCotizacion = z.object({
  folio: z.string().trim().min(1).max(30).optional(),
  venceEl: z.iso.date().optional(),
  vigenciaDias: z.number().int().min(1).max(180).optional(),
  clienteId: z.uuid().nullable().default(null),
  obraId: z.uuid().nullable().default(null),
  nombreLibre: z.string().trim().max(120).nullable().default(null),
  correoLibre: z.email().nullable().default(null),
  telefonoLibre: z.string().trim().max(30).nullable().default(null),
  descuentoCentavos: z.number().int().min(0).max(100_000_000).default(0),
  lineas: z.array(lineaDeEntrada).min(1).max(200),
}
```

### `entradaCrearEstacion`

```ts
export const entradaCrearEstacion = z.object({
  nombre: z.string().trim().min(2).max(80),
  descripcion: z.string().trim().max(300).default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#64748b'),
  orden: z.number().int().min(0).max(999).default(0),
  esGeneral: z.boolean().default(false),
}
```

### `entradaCrearInsumo`

```ts
export const entradaCrearInsumo = z.object({
  nombre: z.string().trim().min(2).max(160),
  unidad,
  costoUnitario: importe,
  stockMinimo: z.string().regex(/^\d{1,10}(?:\.\d{1,4})?$/),
}
```

### `entradaCrearModificador`

```ts
export const entradaCrearModificador = z.object({
  productoId: id,
  nombre: texto,
  obligatorio: z.boolean(),
  tipo: z.enum(['unica', 'multiple']),
  opciones: z
    .array(z.object({ nombre: texto, precioExtra: importe }))
    .min(1)
    .max(30),
}
```

### `entradaCrearNotaMostrador`

```ts
export const entradaCrearNotaMostrador = z.object({
  clienteId: z.uuid().nullable().default(null),
  obraId: z.uuid().optional(),
  nombreLibre: z.string().trim().min(2).max(120).optional(),
  telefono: z.string().trim().max(30).optional(),
  partidas: z.array(partida).min(1).max(120),
  descuento: z
    .object({
      centavos: z.number().int().min(1).max(100_000_000),
      motivo: z.string().trim().min(4).max(200),
      autorizacion: z.string().min(20).max(2_000).optional(),
    })
    .optional(),
}
```

### `entradaCrearObra`

```ts
export const entradaCrearObra = z.object({
  clienteId: z.uuid(),
  nombre: z.string().trim().min(2).max(80),
  direccion: z.string().trim().max(200).optional(),
  limiteCentavos: z.number().int().min(0).max(100_000_000).optional(),
}
```

### `entradaCrearOrden`

```ts
export const entradaCrearOrden = z.object({}
```

### `entradaCrearPresentacion`

```ts
export const entradaCrearPresentacion = z.object({
  productoId: z.uuid(),
  nombre: z.string().trim().min(1).max(40),
  factor: z.string().regex(CANTIDAD, 'El factor va con hasta cuatro decimales.'),
  codigoBarras: z.string().trim().min(4).max(64).optional(),
  sku: z.string().trim().min(1).max(40).optional(),
  precioVentaCentavos: z.number().int().min(0).max(100_000_000).optional(),
  esVentaDefault: z.boolean().default(false),
  esCompraDefault: z.boolean().default(false),
}
```

### `entradaCrearSolicitud`

```ts
export const entradaCrearSolicitud = z.object({
  tipo: z.enum(['ordenar', 'cuenta', 'ayuda']),
  dispositivo: z.string().max(64).optional(),
}
```

### `entradaDeCambio`

```ts
export const entradaDeCambio = z.object({
  monedasCentavos: z.number().int().min(0).max(100_000_000).default(0),
  chicosCentavos: z.number().int().min(0).max(100_000_000).default(0),
  origen: z.enum(['banco', 'caja_chica', 'dueno', 'otra_caja']),
  motivo: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaDeclararAtributo`

```ts
export const entradaDeclararAtributo = z.object({
  productoId: z.uuid(),
  clave: z.string().trim().min(1).max(40),
  valor: z.string().trim().min(1).max(60),
  tipo: z.enum(['medida', 'lista']),
}
```

### `entradaDeclararEquivalencia`

```ts
export const entradaDeclararEquivalencia = z.object({
  productoId: z.uuid(),
  equivalenteId: z.uuid(),
  tipo: z.enum(['sustituto', 'complemento']),
  nota: z.string().trim().max(200).nullable().default(null),
  bidireccional: z.boolean().nullable().default(null),
}
```

### `entradaDeclararLinea`

```ts
export const entradaDeclararLinea = z.object({
  nombre: z.string().trim().min(1).max(80),
  padreId: z.uuid().nullable().default(null),
  esquemaAtributos: z
    .array(
      z.object({
        clave: z
          .string()
          .trim()
          .regex(/^[a-z][a-z0-9_]{0,30}$/, 'La clave va en minúsculas, sin espacios ni acentos.'),
        etiqueta: z.string().trim().min(1).max(40),
        tipo: z.enum(['medida', 'lista', 'texto']),
        opciones: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
      }),
    )
    .max(12)
    .default([]),
  orden: z.number().int().min(0).max(9_999).default(0),
}
```

### `entradaDelTelefono`

```ts
export const entradaDelTelefono = z.object({ dispositivo: DISPOSITIVO }
```

### `entradaDepositarComision`

```ts
export const entradaDepositarComision = z.object({
  proveedorServicio: z.string().trim().min(2).max(60),
  montoCentavos: z.number().int().min(1).max(1_000_000_000),
  medio: z.enum(['efectivo', 'transferencia', 'deposito_bancario', 'recoleccion']),
  referencia: z.string().trim().max(60).nullable().default(null),
}
```

### `entradaDepositoEnvase`

```ts
export const entradaDepositoEnvase = z.object({
  montoCentavos: IMPORTE,
  cantidad: z.number().int().min(1).max(500),
  productoId: z.uuid().optional(),
  devolucion: z.boolean().default(false),
}
```

### `entradaDesbloquear`

```ts
const entradaDesbloquear = z.object({
  contrasena: z.string().min(1).max(200),
}
```

### `entradaDescartarParaLlevar`

```ts
export const entradaDescartarParaLlevar = z.object({ ordenId: z.uuid() }
```

### `entradaDescontarCuenta`

```ts
export const entradaDescontarCuenta = z.object({
  ordenId: z.uuid(),
  descuentoCentavos: z.number().int().min(1).max(100_000_000),
  motivo: z.string().trim().min(4).max(200),
  autorizacion: z.string().min(20).max(2_000).optional(),
}
```

### `entradaDescuentoAutorizado`

```ts
export const entradaDescuentoAutorizado = z.object({ ordenId: z.uuid() }
```

### `entradaDescuentosDelCorte`

```ts
export const entradaDescuentosDelCorte = z.object({ sesionCajaId: z.uuid() }
```

### `entradaDevolverPedido`

```ts
export const entradaDevolverPedido = z.object({ pedidoId: z.uuid() }
```

### `entradaDevolverRenta`

```ts
export const entradaDevolverRenta = z.object({
  rentaId: z.uuid(),
  estado: z.enum(['devuelta', 'perdida', 'dañada']),
  retenerDelDepositoCentavos: z.number().int().min(0).max(100_000_000).default(0),
  danos: z.string().trim().max(300).nullable().default(null),
}
```

### `entradaDevolverVenta`

```ts
export const entradaDevolverVenta = z.object({
  ordenId: z.uuid(),
  lineas: z
    .array(z.object({ ordenLineaId: z.uuid(), cantidad: cantidadDecimal }))
    .min(1)
    .max(120)
    .refine(
      (lineas) => new Set(lineas.map((l) => l.ordenLineaId)).size === lineas.length,
      'Cada línea de la venta va una sola vez.',
    ),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia', 'fiado', 'credito']),
  motivo: z.string().trim().min(4).max(200),
  regresaAlInventario: z.boolean().default(true),
}
```

### `entradaDividirCuenta`

```ts
export const entradaDividirCuenta = z.object({
  ordenId: z.uuid(),
  particiones: z.array(particion).min(2).max(12),
}
```

### `entradaDocumentoDeCorte`

```ts
export const entradaDocumentoDeCorte = z.object({ corteId: z.uuid() }
```

### `entradaEditarCliente`

```ts
export const entradaEditarCliente = z.object({
  clienteId: z.uuid(),
  nombre: z.string().trim().min(2).max(120).optional(),
  telefono: z.string().trim().max(30).nullable().optional(),
  correo: z.email().nullable().optional(),
  comoSeLlama: z.string().trim().max(60).nullable().optional(),
  direccion: z.string().trim().max(200).nullable().optional(),
  notas: z.string().trim().max(500).nullable().optional(),
  notasCobranza: z.string().trim().max(500).nullable().optional(),
  diaPago: z.number().int().min(1).max(28).nullable().optional(),
  diaPagoSemana: z.number().int().min(0).max(6).nullable().optional(),
}
```

### `entradaEliminarCorte`

```ts
export const entradaEliminarCorte = z.object({ corteId: z.uuid() }
```

### `entradaEliminarReceta`

```ts
export const entradaEliminarReceta = z.object({ productoId: z.uuid() }
```

### `entradaEmitirDocumento`

```ts
export const entradaEmitirDocumento = z.object({
  clienteId: z.uuid(),
  origenTipo: z.enum(['venta', 'remision', 'nota_mostrador', 'ajuste']),
  origenId: z.uuid().optional(),
  importeCentavos: z.number().int().min(1).max(1_000_000_000),
}
```

### `entradaEncolarPedido`

```ts
export const entradaEncolarPedido = z.object({ pedidoId: z.uuid() }
```

### `entradaEncolarSincronizacionCorte`

```ts
export const entradaEncolarSincronizacionCorte = z.object({ corteId: z.uuid() }
```

### `entradaEntregarAnticipado`

```ts
export const entradaEntregarAnticipado = z.object({ pedidoId: z.uuid() }
```

### `entradaEntregarNota`

```ts
export const entradaEntregarNota = z.object({
  notaId: z.uuid(),
}
```

### `entradaEntregarParaLlevar`

```ts
export const entradaEntregarParaLlevar = z.object({ ordenId: z.uuid() }
```

### `entradaEntregarPedidos`

```ts
export const entradaEntregarPedidos = z.object({
  ordenId: z.uuid(),
  comandaIds: z.array(z.uuid()).min(1).max(30).optional(),
}
```

### `entradaEntregarPropina`

```ts
export const entradaEntregarPropina = z.object({
  empleoBeneficiarioId: z.uuid(),
  montoCentavos: IMPORTE,
  nota: z.string().trim().max(200).optional(),
}
```

### `entradaEnviarElCarritoDeLaMesa`

```ts
const entradaEnviarElCarritoDeLaMesa = z.object({
  mesaId: mesa,
  notaGeneral: z.string().trim().max(300).default(''),
  reabrirCuenta: z.boolean().default(false),
  autorizacion: z.string().min(20).max(2000).optional(),
}
```

### `entradaEnviarPedido`

```ts
export const entradaEnviarPedido = z.object({
  items: z.array(itemDelCarrito).min(1).max(MAXIMO_LINEAS),
  notaGeneral: notaCorta,
}
```

### `entradaEnviarTraspaso`

```ts
export const entradaEnviarTraspaso = z.object({
  almacenOrigen: z.uuid(),
  almacenDestino: z.uuid(),
  motivo: z.string().trim().min(3).max(200).optional(),
  lineas: z
    .array(
      z.object({
        insumoId: z.uuid(),
        cantidad: CANTIDAD,
        unidad: z.string().trim().min(1).max(20),
      }),
    )
    .min(1)
    .max(200),
}
```

### `entradaEquivalenciaDicha`

```ts
export const entradaEquivalenciaDicha = z.object({
  piezaId: z.uuid(),
  texto: z.string().trim().min(2).max(120),
  tipo: z.enum(['sustituto', 'complemento']).default('sustituto'),
  nota: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaEscribir`

```ts
const entradaEscribir = z.object({
  entidad: z.string().min(1).max(60),
  operacion: z.enum(['create', 'update', 'delete']),
  id: z.string().min(1).max(64).optional(),
  datos: z.record(z.string(), z.unknown()).optional(),
}
```

### `entradaEstablecerPin`

```ts
export const entradaEstablecerPin = z.object({
  empleado: z.uuid(),
  pin: z.string().regex(FORMA_PIN, 'El PIN son de 4 a 8 dígitos.'),
}
```

### `entradaEstadoCaja`

```ts
export const entradaEstadoCaja = z.object({
  efectivoContadoCentavos: z.number().int().nonnegative().max(1_000_000_000).optional(),
}
```

### `entradaEstadoDeCuenta`

```ts
export const entradaEstadoDeCuenta = z.object({ clienteId: z.uuid() }
```

### `entradaEstadoVenta`

```ts
export const entradaEstadoVenta = z.object({
  ordenId: z.uuid().optional(),
}
```

### `entradaEtiquetas`

```ts
export const entradaEtiquetas = z.object({
  productoIds: z.array(z.uuid()).min(1).max(200),
  formato: z.enum(['anaquel', 'gaveta']).default('anaquel'),
  copias: z.number().int().min(1).max(50).default(1),
}
```

### `entradaEvaluarSalida`

```ts
export const entradaEvaluarSalida = z.object({
  clienteId: z.uuid(),
  importeCentavos: z.number().int().min(1).max(100_000_000),
  obraId: z.uuid().optional(),
  autorizadoId: z.uuid().optional(),
}
```

### `entradaExistenciasDelSalon`

```ts
export const entradaExistenciasDelSalon = z.object({}
```

### `entradaFijarApariencia`

```ts
export const entradaFijarApariencia = z.object({
  estilo: z.enum(ESTILOS_DISPONIBLES),
  densidad: z.enum(DENSIDADES),
  redondeo: z.enum(REDONDEOS),
  elevacion: z.enum(ELEVACIONES),
  movimiento: z.enum(MOVIMIENTOS),
}
```

### `entradaFijarCajasSimultaneas`

```ts
export const entradaFijarCajasSimultaneas = z.object({
  cajas: z.number().int().min(1).max(MAXIMO_DE_CAJAS),
}
```

### `entradaFijarContrasena`

```ts
const entradaFijarContrasena = z.object({
  contrasena: z.string().min(4).max(200),
}
```

### `entradaFijarDescuentoSiemprePidePin`

```ts
export const entradaFijarDescuentoSiemprePidePin = z.object({ siempre: z.boolean() }
```

### `entradaFijarLimite`

```ts
export const entradaFijarLimite = z.object({
  clienteId: z.uuid(),
  limiteCentavos: z.number().int().min(0).max(1_000_000_000),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaFijarModulo`

```ts
export const entradaFijarModulo = z.object({
  modulo: z.enum(MODULOS),
  activo: z.boolean(),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaFijarTermino`

```ts
export const entradaFijarTermino = z.object({
  entidad: z.enum(ENTIDADES),
  singular: z.string().trim().min(1).max(40),
  plural: z.string().trim().min(1).max(40),
  genero: z.enum(GENEROS),
}
```

### `entradaFijarUmbralDeRetiro`

```ts
export const entradaFijarUmbralDeRetiro = z.object({
  umbralCentavos: z.number().int().min(1).max(TOPE_DEL_UMBRAL_CENTAVOS).nullable(),
}
```

### `entradaFijarZonaActiva`

```ts
export const entradaFijarZonaActiva = z.object({
  zonaId: z.uuid(),
  activa: z.boolean(),
}
```

### `entradaFiscalMasivo`

```ts
export const entradaFiscalMasivo = z.object({
  categoriaId: z.uuid().nullable().default(null),
  productoIds: z.array(z.uuid()).max(500).default([]),
  tasaIvaBp: z
    .union([z.literal(0), z.literal(800), z.literal(1600)])
    .nullable()
    .default(null),
  regimenIeps: z
    .enum(['exento', 'bebida_saborizada', 'alimento_alta_densidad', 'cerveza', 'tabaco'])
    .nullable()
    .default(null),
  aplicar: z.boolean().default(false),
}
```

### `entradaFotoDeMostrador`

```ts
export const entradaFotoDeMostrador = z.object({
  productoId: z.uuid(),
  url: z.url().max(500),
  ubicacionId: z.uuid().nullable().default(null),
  nota: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaFotoDeServicio`

```ts
export const entradaFotoDeServicio = z.object({
  citaServicioId: z.uuid(),
  momento: z.enum(['antes', 'despues']),
  url: z.url().max(500),
}
```

### `entradaFotosDeClienta`

```ts
export const entradaFotosDeClienta = z.object({ clienteId: z.uuid() }
```

### `entradaGarantiasPendientes`

```ts
export const entradaGarantiasPendientes = z.object({
  proveedorId: z.uuid().nullable().default(null),
}
```

### `entradaGruposDeOpciones`

```ts
export const entradaGruposDeOpciones = z.object({}
```

### `entradaGuardarCategoria`

```ts
export const entradaGuardarCategoria = z.object({
  categoriaId: z.uuid(),
  nombre: nombreDeCategoria.optional(),
  color: colorDeCategoria.optional(),
}
```

### `entradaGuardarConfiguracion`

```ts
export const entradaGuardarConfiguracion = z.object({
  version: z.number().int().min(0),
  nombreNegocio: z.string().trim().min(2).max(160),
  telefono: z.string().trim().min(7).max(40).nullable(),
  direccion: z.string().trim().min(5).max(300).nullable(),
  logoUrl: urlONull,
  colorPrimario: color,
  colorAcento: color,
  estilo: z.string().max(40).optional(),
  impuestoPuntosBase: z.number().int().min(0).max(3500),
  impuestoIncluidoEnPrecio: z.boolean(),
}
```

### `entradaGuardarEmpleado`

```ts
export const entradaGuardarEmpleado = z.object({
  empleado: z.uuid().optional(),
  nombre: z.string().trim().min(2).max(120),
  puesto: z.string().trim().min(2).max(20),
  telefono: z.string().trim().max(40).nullable().default(null),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .default(null),
  estacionPreparacionId: z.uuid().nullable().default(null),
  veTodasLasEstaciones: z.boolean().default(false),
  activo: z.boolean().default(true),
  pin: z.string().regex(FORMA_PIN, 'El PIN son de 4 a 8 dígitos.').optional(),
}
```

### `entradaGuardarEsquema`

```ts
export const entradaGuardarEsquema = z.object({
  nombre: z.string().trim().min(1).max(80),
  vigenteDesde: z.string().regex(FECHA, 'La vigencia va como AAAA-MM-DD.'),
  puntos: z
    .array(
      z.object({
        puesto: z.enum(PUESTOS_DE_PROPINA),
        puntosCentesimas: z.number().int().min(0).max(999_999),
      }),
    )
    .min(1)
    .max(PUESTOS_DE_PROPINA.length),
}
```

### `entradaGuardarModificadores`

```ts
export const entradaGuardarModificadores = z.object({
  productoId: z.uuid(),
  grupos: z.array(grupo).max(20),
}
```

### `entradaGuardarPlantillaCompra`

```ts
export const entradaGuardarPlantillaCompra = z.object({
  plantillaId: z.uuid().optional(),
  nombre: z.string().trim().min(2).max(120),
  proveedorNombre: z.string().trim().max(160).optional(),
  notas: nota.optional(),
  activa: z.boolean().optional(),
  lineas: z.array(lineaDePlantillaCompra).min(1).max(MAXIMO_LINEAS_DE_COMPRA),
}
```

### `entradaGuardarPlantillaGasto`

```ts
export const entradaGuardarPlantillaGasto = z.object({
  plantillaId: z.uuid().optional(),
  nombre: z.string().trim().min(2).max(120),
  categoria: categoriaGasto,
  montoSugerido: importePositivo,
  metodoPago,
  periodicidad: z.enum(['mensual', 'semanal', 'quincenal', 'anual', 'unico']),
  diaPagoSugerido: z.number().int().min(1).max(31).optional(),
  notas: nota.optional(),
  activa: z.boolean().optional(),
}
```

### `entradaGuardarReceta`

```ts
export const entradaGuardarReceta = z.object({
  productoId: z.uuid(),
  ingredientes: z.array(ingrediente).max(50),
}
```

### `entradaGuardarZona`

```ts
export const entradaGuardarZona = z.object({
  zonaId: z.uuid().optional(),
  nombre: z.string().trim().min(2).max(60),
  diasEntreConteos: z.number().int().min(1).max(365),
  orden: z.number().int().min(0).max(999).optional(),
  activa: z.boolean().optional(),
}
```

### `entradaHojaDelCorte`

```ts
export const entradaHojaDelCorte = z.object({ sesionCajaId: z.uuid() }
```

### `entradaHuecos`

```ts
export const entradaHuecos = z.object({
  desde: z.iso.date(),
  hasta: z.iso.date(),
  minutos: z.number().int().min(5).max(600),
  profesionalId: z.uuid().nullable().default(null),
}
```

### `entradaImportarNota`

```ts
export const entradaImportarNota = z.object({
  proveedorId: z.uuid(),
  folioProveedor: z.string().trim().min(1).max(40),
  renglones: z
    .array(
      z.object({
        claveProveedor: z.string().trim().max(60).nullable().default(null),
        codigoBarras: z.string().trim().max(40).nullable().default(null),
        descripcion: z.string().trim().min(1).max(200),
        cantidad: z.string().regex(/^\d{1,10}(\.\d{1,4})?$/, 'Cantidad con 4 decimales.'),
        costoUnitarioCentavos: z.number().int().min(0).max(100_000_000),
      }),
    )
    .min(1)
    .max(400),
}
```

### `entradaImprimirPrecuenta`

```ts
export const entradaImprimirPrecuenta = z.object({
  ordenId: z.uuid(),
  anchoMm: z.union([z.literal(58), z.literal(80)]).default(80),
}
```

### `entradaIniciarCita`

```ts
export const entradaIniciarCita = z.object({ citaId: z.uuid() }
```

### `entradaInventarioInicial`

```ts
export const entradaInventarioInicial = z.object({
  almacenId: id,
  insumoId: id,
  cantidad: cantidadPositiva,
}
```

### `entradaKardex`

```ts
export const entradaKardex = z.object({
  insumoId: z.uuid(),
  almacenId: z.uuid().optional(),
  desde: z.iso.datetime().optional(),
  hasta: z.iso.datetime().optional(),
  limite: z.number().int().min(1).max(TOPE_MAXIMO).default(100),
  recientes: z.boolean().optional(),
}
```

### `entradaLiberarMesa`

```ts
export const entradaLiberarMesa = z.object({
  mesaId: z.uuid(),
  grupo: z.enum(['separar', 'mantener']).optional(),
}
```

### `entradaLimpiarSolicitudes`

```ts
export const entradaLimpiarSolicitudes = z.object({
  automatica: z.boolean().default(false),
}
```

### `entradaLiquidar`

```ts
export const entradaLiquidar = z.object({
  profesionalId: z.uuid(),
  periodoDesde: z.iso.date(),
  periodoHasta: z.iso.date(),
  cobradoPorEllaCentavos: z.number().int().min(0).max(100_000_000).default(0),
  anticiposCentavos: z.number().int().min(0).max(100_000_000).default(0),
  propinaCentavos: z.number().int().min(0).max(100_000_000).optional(),
  rentaCentavos: z.number().int().min(0).max(100_000_000).default(0),
}
```

### `entradaLiquidarPropinas`

```ts
export const entradaLiquidarPropinas = z.object({
  rangoTipo: z.enum(RANGOS_DE_LIQUIDACION),
  desde: z.string().min(4).max(40),
  hasta: z.string().min(4).max(40),
  meseroId: identificador.nullish(),
  ordenIds: z.array(identificador).min(1).max(500).optional(),
  notas: z.string().trim().max(500).optional(),
  entregarDeLaCaja: z.boolean().optional(),
  sesionCajaId: identificador.optional(),
  autorizacion: z.string().min(20).max(2_000).optional(),
  esquemaId: identificador.optional(),
  beneficiarios: z
    .array(
      z.object({
        empleoId: identificador,
        puesto: z.enum(['mesero', 'garrotero', 'barra', 'cocina', 'lavaloza', 'caja']),
      }),
    )
    .min(1)
    .max(60)
    .optional(),
}
```

### `entradaListaDeEspera`

```ts
export const entradaListaDeEspera = z.object({}
```

### `entradaListaProfesionales`

```ts
export const entradaListaProfesionales = z.object({
  incluirInactivos: z.boolean().default(false),
}
```

### `entradaLlamarPedido`

```ts
export const entradaLlamarPedido = z.object({
  pedidoId: z.uuid(),
  medio: z.enum(MEDIOS_DE_LLAMADO),
}
```

### `entradaLoQueDebo`

```ts
export const entradaLoQueDebo = z.object({
  proveedorId: z.uuid().nullable().default(null),
}
```

### `entradaMarcarEstacionGeneral`

```ts
export const entradaMarcarEstacionGeneral = z.object({ estacionId: z.uuid() }
```

### `entradaMarcarNoLlego`

```ts
export const entradaMarcarNoLlego = z.object({
  citaId: z.uuid(),
  retieneAnticipo: z.boolean().default(true),
}
```

### `entradaMarcarRetazo`

```ts
export const entradaMarcarRetazo = z.object({
  piezaId: z.uuid(),
  precioRemateCentavos: z.number().int().min(0).max(100_000_000),
}
```

### `entradaMarcharTiempo`

```ts
export const entradaMarcharTiempo = z.object({
  ordenId: z.uuid(),
  tiempoServicio: z.number().int().min(1).max(6),
}
```

### `entradaMasVendidos`

```ts
export const entradaMasVendidos = z.object({
  dias: z.number().int().min(1).max(90).default(30),
  cuantos: z.number().int().min(1).max(12).default(8),
}
```

### `entradaMermaBarra`

```ts
export const entradaMermaBarra = z.object({
  motivo: z.enum(MOTIVOS_DE_BARRA),
  insumoId: z.uuid(),
  cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.'),
  nota: z.string().trim().min(1).max(200).optional(),
}
```

### `entradaMiDia`

```ts
export const entradaMiDia = z.object({
  profesionalId: z.uuid(),
  fecha: z.iso.date().nullable().default(null),
}
```

### `entradaMotivosDeMerma`

```ts
export const entradaMotivosDeMerma = z.object({}
```

### `entradaMoverACategoria`

```ts
export const entradaMoverACategoria = z.object({
  productoIds: z.array(z.uuid()).min(1).max(200),
  categoriaId: z.uuid(),
}
```

### `entradaMoverEspera`

```ts
export const entradaMoverEspera = z.object({
  esperaId: z.uuid(),
  estado: z.enum(['avisado', 'abandono']),
}
```

### `entradaMuro`

```ts
export const entradaMuro = z.object({
  clienteId: z.uuid(),
  bloquear: z.boolean(),
  motivo: z.string().trim().min(4).max(200),
}
```

### `entradaNombrarTerminal`

```ts
export const entradaNombrarTerminal = z.object({
  terminal: z.uuid(),
  nombre: z.string().trim().min(1).max(40),
}
```

### `entradaOrdenarCategorias`

```ts
export const entradaOrdenarCategorias = z.object({
  categoriaIds: ids(200),
  antes: z.array(z.uuid()).max(200).optional(),
}
```

### `entradaOrdenarProductos`

```ts
export const entradaOrdenarProductos = z.object({
  categoriaId: z.uuid(),
  productoIds: ids(500),
  antes: z.array(z.uuid()).max(500).optional(),
}
```

### `entradaOtorgarSellos`

```ts
export const entradaOtorgarSellos = z.object({
  clienteId: z.uuid(),
  ordenId: z.uuid(),
}
```

### `entradaPagarAProveedor`

```ts
export const entradaPagarAProveedor = z.object({
  proveedorId: z.uuid(),
  montoCentavos: z.number().int().min(1).max(1_000_000_000),
  metodo: z.enum(['efectivo', 'transferencia', 'cheque', 'tarjeta']),
  referencia: z.string().trim().max(60).nullable().default(null),
  sesionCajaId: z.uuid().nullable().default(null),
}
```

### `entradaParaLlevarDelDia`

```ts
export const entradaParaLlevarDelDia = z.object({}
```

### `entradaPasivo`

```ts
export const entradaPasivo = z.object({}
```

### `entradaPasivosDelDia`

```ts
export const entradaPasivosDelDia = z.object({
  desde: z.iso.datetime().optional(),
}
```

### `entradaPedidoDeBarra`

```ts
export const entradaPedidoDeBarra = z.object({ pedidoId: z.uuid() }
```

### `entradaPendientes`

```ts
export const entradaPendientes = z.object({
  horas: z.number().int().min(1).max(720).default(72),
}
```

### `entradaPendientesPorProfesional`

```ts
export const entradaPendientesPorProfesional = z.object({
  desde: z.iso.date(),
  hasta: z.iso.date(),
}
```

### `entradaPermitirDescuentos`

```ts
export const entradaPermitirDescuentos = z.object({ permitir: z.boolean() }
```

### `entradaPiezasDeProducto`

```ts
export const entradaPiezasDeProducto = z.object({
  productoId: z.uuid(),
  necesitaBase: z
    .string()
    .regex(/^\d{1,18}$/)
    .nullable()
    .default(null),
}
```

### `entradaPinesVisibles`

```ts
export const entradaPinesVisibles = z.object({}
```

### `entradaPorVolver`

```ts
export const entradaPorVolver = z.object({
  holguraDias: z.number().int().min(0).max(120).default(7),
  limite: z.number().int().min(1).max(500).default(100),
}
```

### `entradaPrecioSugerido`

```ts
export const entradaPrecioSugerido = z.object({
  materialId: z.uuid(),
  precioCentavos: z.number().int().min(1).max(100_000_000),
}
```

### `entradaPrograma`

```ts
export const entradaPrograma = z.object({
  diasInactivo: z.number().int().min(7).max(120).default(21),
}
```

### `entradaProgramarPedido`

```ts
export const entradaProgramarPedido = z.object({
  ordenId: z.uuid(),
  nombre: z.string().trim().min(1).max(40),
  telefono: z.string().trim().min(7).max(20).optional(),
  horaPrometida: z.iso.datetime(),
}
```

### `entradaPropinasDelRango`

```ts
export const entradaPropinasDelRango = z.object({
  desde: z.string().min(4).max(40),
  hasta: z.string().min(4).max(40),
  estado: z.enum(ESTADOS_DE_PROPINA).default('todas'),
  meseroId: identificador.nullish(),
  limite: z.number().int().min(1).max(MAXIMO_DE_VENTAS_LISTADAS).default(MAXIMO_DE_VENTAS_LISTADAS),
}
```

### `entradaPropinasPendientes`

```ts
export const entradaPropinasPendientes = z.object({
  desde: z.string().min(4).max(40),
  hasta: z.string().min(4).max(40),
  meseroId: identificador.nullish(),
  limite: z.number().int().min(1).max(200).default(50),
}
```

### `entradaProximasACaducar`

```ts
export const entradaProximasACaducar = z.object({
  almacenId: z.uuid().nullable().default(null),
  dias: z.number().int().min(0).max(365).default(7),
}
```

### `entradaProximosHuecos`

```ts
export const entradaProximosHuecos = z.object({
  minutos: z.number().int().min(5).max(600),
  profesionalId: z.uuid().nullable().default(null),
  cuantos: z.number().int().min(1).max(20).default(6),
  dias: z.number().int().min(1).max(60).default(14),
}
```

### `entradaPurgarVentas`

```ts
const entradaPurgarVentas = z.object({
  confirmacionNombreNegocio: confirmacion,
  revertirInventario: z.boolean().default(false),
}
```

### `entradaQuitarBloqueo`

```ts
export const entradaQuitarBloqueo = z.object({
  confirmacionNombreNegocio: z.string().trim().min(1).max(200),
}
```

### `entradaQuitarDelCarritoDeLaMesa`

```ts
const entradaQuitarDelCarritoDeLaMesa = z.object({ mesaId: mesa, lineaId: z.uuid() }
```

### `entradaQuitarLinea`

```ts
export const entradaQuitarLinea = z.object({
  ordenId: z.uuid(),
  lineaId: z.uuid(),
}
```

### `entradaRecibirAnticipo`

```ts
export const entradaRecibirAnticipo = z.object({
  citaId: z.uuid(),
  montoCentavos: z.number().int().min(1).max(100_000_000),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia']),
}
```

### `entradaRecibirEntrada`

```ts
export const entradaRecibirEntrada = z.object({
  proveedorId: z.uuid(),
  folio: z.string().trim().max(40).nullable().default(null),
  aCredito: z.boolean().default(false),
  dias: z.number().int().min(1).max(180).nullable().default(null),
  camino: z.enum(CAMINOS_DE_ENTRADA),
  lineas: z.array(lineaDeCompra).max(400).default([]),
  fotoDeLaNota: z.url().max(500).nullable().default(null),
}
```

### `entradaRecibirGarantia`

```ts
export const entradaRecibirGarantia = z.object({
  proveedorId: z.uuid(),
  productoId: z.uuid(),
  piezas: z.number().int().min(1).max(1_000),
  falla: z.string().trim().min(3).max(300),
  ordenId: z.uuid().nullable().default(null),
  clienteId: z.uuid().nullable().default(null),
  repuestaAlCliente: z.boolean().default(true),
  almacenId: z.uuid(),
}
```

### `entradaRecibirNota`

```ts
export const entradaRecibirNota = z.object({
  ...entradaRegistrarCompra.shape,
  almacenId: z.uuid().optional(),
  canjes: z
    .array(
      z.object({
        insumoId: z.uuid(),
        cantidad: z.string().regex(/^\d{1,10}(?:\.\d{1,4})?$/, 'Usa hasta cuatro decimales.'),
        motivo: z.string().trim().min(2).max(40).default('caducado'),
      }),
    )
    .max(100)
    .optional(),
}
```

### `entradaRecibirPropina`

```ts
export const entradaRecibirPropina = z.object({
  profesionalId: z.uuid(),
  ordenId: z.uuid().nullable().default(null),
  citaServicioId: z.uuid().nullable().default(null),
  montoCentavos: z.number().int().min(1).max(100_000_000),
  medio: z.enum(['efectivo', 'tarjeta', 'transferencia']),
}
```

### `entradaRecibirTraspaso`

```ts
export const entradaRecibirTraspaso = z.object({
  traspasoId: z.uuid(),
  recibido: z
    .array(z.object({ insumoId: z.uuid(), cantidad: CANTIDAD, unidad: z.string().trim().min(1) }))
    .min(1)
    .max(200),
  motivoDiferencia: z.string().trim().min(3).max(200).optional(),
}
```

### `entradaRegistrarAprobacion`

```ts
export const entradaRegistrarAprobacion = z.object({
  cotizacionId: z.uuid(),
  nota: z.string().trim().max(200).optional(),
}
```

### `entradaRegistrarCaducidad`

```ts
export const entradaRegistrarCaducidad = z.object({
  almacenId: z.uuid(),
  productoId: z.uuid(),
  caducaEl: z.iso.date(),
  cantidad: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.'),
  compraId: z.uuid().nullable().default(null),
}
```

### `entradaRegistrarComision`

```ts
export const entradaRegistrarComision = z.object({
  tipo: z.enum(['recarga', 'pago_servicio', 'paqueteria', 'retiro_efectivo']),
  proveedorServicio: z.string().trim().min(2).max(60),
  referencia: z.string().trim().min(3).max(60),
  montoRecibidoCentavos: IMPORTE,
  comisionNegocioCentavos: z.number().int().min(0).max(10_000_000),
}
```

### `entradaRegistrarCompra`

```ts
export const entradaRegistrarCompra = z.object({
  ...cabeceraDeCompra,
  plantillaCompraId: z.uuid().optional(),
  lineas: z.array(lineaDeCompra).min(1).max(MAXIMO_LINEAS_DE_COMPRA),
}
```

### `entradaRegistrarEnvio`

```ts
export const entradaRegistrarEnvio = z.object({
  cotizacionId: z.uuid(),
  medio: z.enum(['correo', 'whatsapp', 'impresa', 'mostrador']),
  nota: z.string().trim().max(200).optional(),
}
```

### `entradaRegistrarEspera`

```ts
export const entradaRegistrarEspera = z.object({
  nombre: texto(120),
  telefono: z
    .string()
    .trim()
    .regex(/^[\d+\-()\s]{7,20}$/, 'Ese teléfono no tiene forma de teléfono.')
    .optional(),
  personas: z.number().int().min(1).max(40),
  notas: texto(200).optional(),
}
```

### `entradaRegistrarGasto`

```ts
export const entradaRegistrarGasto = z.object({
  fecha: z.iso.date().optional(),
  categoria: categoriaGasto,
  descripcion: z.string().trim().min(2).max(200),
  monto: importePositivo,
  metodoPago,
  esRecurrente: z.boolean().optional(),
  plantillaGastoId: z.uuid().optional(),
  notas: nota.optional(),
}
```

### `entradaRegistrarMerma`

```ts
export const entradaRegistrarMerma = z.object({
  almacenId: z.uuid(),
  insumoId: z.uuid(),
  estrategia: z.enum(['insumo', 'presentacion', 'retazo']),
  cantidad: z.string().regex(/^\d{1,10}(?:\.\d{1,4})?$/, 'Usa hasta cuatro decimales.'),
  unidad: z.string().trim().min(1).max(20),
  factorABase: z
    .string()
    .regex(/^\d{1,10}(?:\.\d{1,4})?$/)
    .default('1'),
  motivoClave: z.string().trim().min(2).max(40),
  nota: z.string().trim().max(200).optional(),
  minimoUtilBase: z
    .string()
    .regex(/^\d{1,10}(?:\.\d{1,4})?$/)
    .optional(),
}
```

### `entradaRegistrarPago`

```ts
export const entradaRegistrarPago = z.object({
  clienteId: z.uuid(),
  montoCentavos: z.number().int().min(1).max(1_000_000_000),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia', 'cheque']),
  referencia: z.string().trim().max(60).optional(),
}
```

### `entradaRegistrarPorPagar`

```ts
export const entradaRegistrarPorPagar = z.object({
  proveedorId: z.uuid(),
  folioProveedor: z.string().trim().min(1).max(40),
  compraId: z.uuid().nullable().default(null),
  importeCentavos: z.number().int().min(1).max(1_000_000_000),
  venceEn: z.iso.datetime(),
}
```

### `entradaRegistrarRedondeo`

```ts
export const entradaRegistrarRedondeo = z.object({
  ordenId: z.uuid(),
  tipo: z.enum(['a_favor', 'en_contra', 'especie']),
  importeCentavos: z.number().int().min(1).max(100),
  productoEspecieId: z.uuid().optional(),
}
```

### `entradaRegistrarRemision`

```ts
export const entradaRegistrarRemision = z.object({
  ordenId: z.uuid(),
  clienteId: z.uuid(),
  importeCentavos: z.number().int().min(1).max(100_000_000),
  obraId: z.uuid().optional(),
  autorizadoId: z.uuid().optional(),
  nombreFirmante: z.string().trim().min(2).max(120),
  firmaUrl: z.string().trim().max(500).optional(),
}
```

### `entradaRegistrarServicio`

```ts
export const entradaRegistrarServicio = z.object({
  ordenLineaId: z.uuid(),
  almacenId: z.uuid(),
  tipo: z.enum(['copia_llave', 'entonado', 'corte_vidrio', 'corte_madera', 'cuerda_tubo', 'otro']),
  manoObraCentavos: z.number().int().min(0).max(10_000_000),
  parametros: z.record(z.string().max(40), z.string().max(200)).default({}),
  consumos: z
    .array(
      z.object({
        productoId: z.uuid(),
        cantidadBase: z.string().regex(CANTIDAD, 'La cantidad va con hasta cuatro decimales.'),
      }),
    )
    .max(20)
    .default([]),
}
```

### `entradaRegistrarSurtido`

```ts
export const entradaRegistrarSurtido = z.object({
  cotizacionId: z.uuid(),
  entregas: z
    .array(
      z.object({
        lineaId: z.uuid(),
        cantidad: z.string().regex(CANTIDAD, 'Cantidad con cuatro decimales.'),
      }),
    )
    .min(1)
    .max(200),
}
```

### `entradaReiniciarFolios`

```ts
export const entradaReiniciarFolios = z.object({
  confirmacionNombreNegocio: z.string().trim().min(1).max(200),
}
```

### `entradaRelevarResponsable`

```ts
export const entradaRelevarResponsable = z.object({
  empleadoSaleId: z.uuid(),
  empleadoEntraId: z.uuid(),
  ordenId: z.uuid().optional(),
}
```

### `entradaRenglonesDeLista`

```ts
export const entradaRenglonesDeLista = z.object({ listaId: z.uuid() }
```

### `entradaRenombrarAparatos`

```ts
export const entradaRenombrarAparatos = z.object({
  confirmacionNombreNegocio: z.string().trim().min(1).max(200),
}
```

### `entradaRepartirBote`

```ts
export const entradaRepartirBote = z.object({ sesionCajaId: z.uuid() }
```

### `entradaRepartirMesas`

```ts
export const entradaRepartirMesas = z.object({
  mesero: z.uuid().nullable(),
  mesaIds: z.array(z.uuid()).min(1).max(TOPE_DE_MESAS),
}
```

### `entradaReporteAgenda`

```ts
export const entradaReporteAgenda = z.object({
  desde: z.iso.date(),
  hasta: z.iso.date(),
}
```

### `entradaReprogramar`

```ts
export const entradaReprogramar = z.object({
  citaId: z.uuid(),
  inicio: z.iso.datetime(),
  motivo: z.string().trim().max(200).nullable().default(null),
}
```

### `entradaResetearDemo`

```ts
export const entradaResetearDemo = z.object({
  confirmacion: z.literal('RESETEAR'),
  espejo: z.literal(true).optional(),
}
```

### `entradaResolverGarantia`

```ts
export const entradaResolverGarantia = z.object({
  garantiaId: z.uuid(),
  estado: z.enum(['enviada', 'repuesta', 'rechazada', 'abonada']),
  folioProveedor: z.string().trim().max(40).nullable().default(null),
  resolucion: z.string().trim().max(300).nullable().default(null),
}
```

### `entradaRestablecerModulo`

```ts
export const entradaRestablecerModulo = z.object({ modulo: z.enum(MODULOS) }
```

### `entradaRestablecerTermino`

```ts
export const entradaRestablecerTermino = z.object({ entidad: z.enum(ENTIDADES) }
```

### `entradaRetomar`

```ts
export const entradaRetomar = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, 'El código de una venta en espera son tres dígitos.'),
}
```

### `entradaRotacion`

```ts
export const entradaRotacion = z.object({
  dias: z.number().int().min(1).max(90).default(7),
}
```

### `entradaRotarQr`

```ts
export const entradaRotarQr = z.object({
  mesaId: z.uuid(),
}
```

### `entradaSacarRenta`

```ts
export const entradaSacarRenta = z.object({
  productoId: z.uuid(),
  piezas: z.number().int().min(1).max(50),
  clienteId: z.uuid().nullable().default(null),
  nombreLibre: z.string().trim().max(120).nullable().default(null),
  telefonoLibre: z.string().trim().max(30).nullable().default(null),
  tarifaCentavos: z.number().int().min(0).max(100_000_000),
  unidadTarifa: z.enum(['hora', 'dia', 'semana']),
  depositoCentavos: z.number().int().min(0).max(100_000_000).default(0),
  compromisoRetorno: z.iso.datetime(),
}
```

### `entradaSeccion`

```ts
const entradaSeccion = z.object({
  seccion: z.enum(SECCIONES),
  confirmacionNombreNegocio: confirmacion,
}
```

### `entradaSentarEspera`

```ts
export const entradaSentarEspera = z.object({
  esperaId: z.uuid(),
  mesaId: z.uuid(),
}
```

### `entradaSepararMesas`

```ts
export const entradaSepararMesas = z.object({
  unionId: z.uuid(),
}
```

### `entradaSolicitarCuenta`

```ts
export const entradaSolicitarCuenta = z.object({
  ordenId: z.uuid(),
  aunConPendientes: z.boolean().optional(),
  propinaPuntosBase: z.number().int().min(0).max(10_000).optional(),
  propinaTipo: z
    .enum([
      'sin_propina',
      'porcentaje',
      'monto_manual',
      'pendiente',
      'pendiente_cliente',
      'decidir_en_caja',
    ])
    .optional(),
}
```

### `entradaSugerirPedido`

```ts
export const entradaSugerirPedido = z.object({
  proveedorId: z.uuid(),
  almacenId: z.uuid().optional(),
  diasDeVenta: z.number().int().min(1).max(90).default(14),
}
```

### `entradaSurtirLista`

```ts
export const entradaSurtirLista = z.object({
  listaId: z.uuid(),
  renglones: z
    .array(
      z.object({
        renglonId: z.uuid(),
        productoId: z.uuid().nullable().default(null),
        cantidad: z.string().regex(CANTIDAD, 'Cantidad con cuatro decimales.').nullable(),
        cantidadPedida: z
          .string()
          .regex(CANTIDAD, 'Cantidad con cuatro decimales.')
          .nullable()
          .default(null),
        sinExistencia: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(200),
}
```

### `entradaSuspender`

```ts
export const entradaSuspender = z.object({
  ordenId: z.uuid(),
  nota: z.string().trim().max(60).nullable().default(null),
}
```

### `entradaSuspendidas`

```ts
export const entradaSuspendidas = z.object({}
```

### `entradaTableroDeCafeteria`

```ts
export const entradaTableroDeCafeteria = z.object({}
```

### `entradaTableroDeEstetica`

```ts
export const entradaTableroDeEstetica = z.object({}
```

### `entradaTableroDeFerreteria`

```ts
export const entradaTableroDeFerreteria = z.object({}
```

### `entradaTableroDeTienda`

```ts
export const entradaTableroDeTienda = z.object({}
```

### `entradaTerminales`

```ts
export const entradaTerminales = z.object({}
```

### `entradaTicket`

```ts
export const entradaTicket = z.object({
  ordenId: z.uuid(),
}
```

### `entradaTiempos`

```ts
export const entradaTiempos = z.object({
  dias: z.number().int().min(1).max(90).default(7),
}
```

### `entradaTopeDeDescuento`

```ts
export const entradaTopeDeDescuento = z.object({}
```

### `entradaTopesDeLosPuestos`

```ts
export const entradaTopesDeLosPuestos = z.object({}
```

### `entradaTotalizar`

```ts
export const entradaTotalizar = z.object({ ordenId: z.uuid() }
```

### `entradaTraerCaja`

```ts
export const entradaTraerCaja = z.object({ sesionCajaId: z.uuid() }
```

### `entradaTransicionarPedido`

```ts
export const entradaTransicionarPedido = z.object({
  comandaId: z.uuid(),
  comandaItemId: z.uuid().optional(),
  estado: z.enum(['en_preparacion', 'listo', 'entregado', 'cancelado']),
}
```

### `entradaUltimaFormula`

```ts
export const entradaUltimaFormula = z.object({
  clienteId: z.uuid(),
  servicioId: z.uuid().nullable().default(null),
}
```

### `entradaUnirCategorias`

```ts
export const entradaUnirCategorias = z.object({
  categoriaQueSobraId: z.uuid(),
  categoriaQueRecibeId: z.uuid(),
}
```

### `entradaUnirMesas`

```ts
export const entradaUnirMesas = z.object({
  mesaPrincipalId: z.uuid(),
  mesaIds: z.array(z.uuid()).min(1).max(MAXIMO_TECNICO),
  posiciones: z
    .array(z.object({ mesaId: z.uuid(), x: COORDENADA, y: COORDENADA }).strict())
    .max(MAXIMO_TECNICO + 1)
    .optional(),
}
```

### `entradaUsarPlantillaCompra`

```ts
export const entradaUsarPlantillaCompra = z.object({
  ...cabeceraDeCompra,
  plantillaId: z.uuid(),
}
```

### `entradaVacia`

```ts
const entradaVacia = z.object({}
```

### `entradaVaciarElCarrito`

```ts
const entradaVaciarElCarrito = z.object({ mesaId: mesa }
```

### `entradaVaciarOrden`

```ts
export const entradaVaciarOrden = z.object({
  ordenId: z.uuid(),
}
```

### `entradaVaciarSolicitudes`

```ts
export const entradaVaciarSolicitudes = z.object({}
```

### `entradaValorar`

```ts
export const entradaValorar = z.object({
  score: z.number().int().min(1).max(5),
  comentario: z.string().trim().max(MAXIMO_COMENTARIO).default(''),
}
```

### `entradaValuar`

```ts
export const entradaValuar = z.object({
  almacenId: z.uuid().optional(),
  metodo: z.enum(['promedio', 'peps']).default('promedio'),
  umbralDias: z.number().int().min(30).max(1095).default(180),
}
```

### `entradaVentasDelDia`

```ts
export const entradaVentasDelDia = z.object({ sesionCajaId: z.uuid() }
```

### `entradaVerElPin`

```ts
export const entradaVerElPin = z.object({
  empleado: z.uuid(),
  autorizacion: z.string().min(20).max(2_000),
}
```

### `entradaVersionarCotizacion`

```ts
export const entradaVersionarCotizacion = z.object({
  cotizacionId: z.uuid(),
  venceEl: z.iso.date(),
  descuentoCentavos: z.number().int().min(0).max(100_000_000).default(0),
  lineas: z.array(lineaDeEntrada).min(1).max(200),
}
```

### `entradaVistaPrevia`

```ts
export const entradaVistaPrevia = z.object({
  profesionalId: z.uuid(),
  periodoDesde: z.iso.date(),
  periodoHasta: z.iso.date(),
}
```

### `entradaWalkIn`

```ts
export const entradaWalkIn = z.object({
  clienteId: z.uuid().optional(),
  servicios: z
    .array(z.object({ servicioId: z.uuid(), profesionalId: z.uuid() }))
    .min(1)
    .max(8),
  notas: z.string().trim().max(500).optional(),
}
```

