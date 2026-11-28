'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X, Download, Loader2, HardDriveDownload, FolderOpen } from 'lucide-react';
import { api } from '@/api/cliente';
import { detallesDeVentas } from '@/lib/detallesDeVentas';
import { useConfig } from '@/lib/ConfigContext';
import { usePOSAuth } from '@/lib/POSAuthContext';
import { hasPermission } from '@/lib/permissions';
import { canAccessModule } from '@/lib/packageConfig';
import { getStockStatus } from '@/utils/inventoryUtils';
import { printDocument } from '@/lib/print';
import { downloadNodeAsPDF, generatePDFBlobFromNode, safeFileName } from '@/lib/pdfDownload';
import { toast } from 'sonner';
import { format } from 'date-fns';
import CorteTicket from '@/components/tickets/CorteTicket';
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
import { MARCA_DE_PLATAFORMA } from '~/marca/nombre-visible';
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
import { NOMBRE_DEL_NEGOCIO } from '~/marca/nombre-visible';
=======
import { NOMBRE_DEL_NEGOCIO } from '~/marca/nombre-visible';
import { cancelacionesDeLaCaja } from '~/corte/cancelaciones-leidas';
import { leerCancelacionesSinTrabar } from '~/corte-heredado/cancelaciones-sin-trabar';
import { leerDescuentosDelCorte } from '~/corte-heredado/descuentos-del-corte';
import { leerVentasDelDia } from '~/corte-heredado/ventas-del-dia';
import { leerExtrasDelCorte } from '~/corte-heredado/extras-del-corte';
import { folioVisible } from '@morphiqpos/domain/venta';
import { entregarElPdfDelCorte } from '~/corte/carpeta/entregar-el-pdf';
import { fechaParaElArchivo, folioParaElArchivo } from '~/corte/carpeta/nombre-del-pdf';
import { AYUDA_DE_LA_CARPETA, useCarpetaDeCortes } from '~/corte/carpeta/use-carpeta-de-cortes';
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba

// `guardarAlCargar` (DP-D153): el «Guardar en la carpeta» de la fila de Registros abre el visor y, ya
// cargado el corte, lo guarda solo y lo cierra; si falla, el visor se queda abierto con el botón.
export default function CorteViewerDialog({ corte, open, onClose, guardarAlCargar = false }) {
  const { config, paquete_modo } = useConfig();
  // El corte enseña costo y utilidad si el negocio los lleva, y el desglose de
  // propinas por mesero si hay sala. Las dos cosas son módulos, no nombres de
  // paquete: con el renombre de D-01 ningún negocio se llama `esencial` ni
  // `restaurante_pro`, y comparar contra esos nombres imprimía el corte
  // equivocado para todos.
  const { posUser } = usePOSAuth();
  const veCostos = hasPermission(posUser?.rol, 'ver_costos');
  // Sin el módulo o sin el permiso de ver costos, la hoja va sin ellos (la cajera abre aquí sus cortes).
  const sinCostos = !canAccessModule('costos_basicos', paquete_modo) || !veCostos;
  const haySala = canAccessModule('mesero', paquete_modo);
  const ticketRef = useRef(null);
  const [data, setData] = useState({
    ventas: [],
    detalles: [],
    gastos: [],
    ingredientes: [],
    cancelaciones: [],
    cancelacionesNoLeidas: false,
    alertas: [],
    extras: null,
  });
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const { archivos, abrirCarpeta } = useCarpetaDeCortes();
  const [guardando, setGuardando] = useState(false);
  // Sólo con el corte LEÍDO entero se puede guardar: un PDF en ceros no es el corte.
  const [cargadoBien, setCargadoBien] = useState(false);
  const yaGuardoSolo = useRef(false);

  useEffect(() => {
    if (!open || !corte) return;
    let cancelled = false;
    setCargadoBien(false);
    yaGuardoSolo.current = false;
    (async () => {
      setLoading(true);
      // La caja se llama `fecha_apertura` en el puente (`CorteCaja`), no `fecha_inicio`: con el
      // nombre equivocado el inicio era 0 y el corte se quedaba con TODAS las ventas de la
      // historia —666 lecturas al abrir uno, totales que cambiaban cada vez— (21-10-2026).
      const aperturaDelCorte = corte.fecha_apertura || null;
      const inicio = aperturaDelCorte ? new Date(aperturaDelCorte).getTime() : 0;
      const cierre = corte.fecha_cierre ? new Date(corte.fecha_cierre).getTime() : Date.now();
      const corteId = corte.id;

      try {
        // Las cinco lecturas iban con `.catch(() => [])` (F1-06 §4.8). Ninguna es
        // de adorno: sin ventas el corte sale en ceros, sin gastos la utilidad
        // neta sale inflada, sin descuentos el costo sale en cero y el margen al
        // 100 %. Un corte a medias no es un corte: se enseña el error y se deja
        // el diálogo vacío, que es lo que hace que alguien reintente.
        const [allVentas, allGastos, allDescuentos, allIngredientes, allRecetas, cancelacionesLeidas, descuentosLeidos, ventasDelDia, extras] =
          await Promise.all([
            api.entidades.Venta.list('-fecha_cierre', 2000),
            api.entidades.GastoOperativo.list('-created_date', 500),
            // Lo de costos e inventario sólo lo lee quien lo puede ver (restaurante, 20-10-2026):
            // para la cajera, que es quien cierra, esas tres lecturas eran 403, el `Promise.all`
            // caía y el corte del día se quedaba SIN PDF. Ahora su hoja sale sin costos —el
            // ticket ya sabe hacerlo (`sinCostos`)— en vez de no salir.
            veCostos ? api.entidades.DescuentoInventarioVenta.list('-created_date', 3000) : [],
            veCostos ? api.entidades.Ingrediente.list() : [],
            veCostos ? api.entidades.RecetaEscandallo.list('-created_date', 2000) : [],
            // DP-12.4 · Las cancelaciones salen del SERVIDOR, las mismas del corte de Cierre diario:
            // con quién canceló (no quien cobraba), el motivo, el importe y, aparte, lo que ya
            // estaba preparado. Antes se armaban aquí desde las ventas y un platillo anulado no
            // aparecía. DP-13.4: si SÓLO ellas fallan no se cae el corte: se pinta igual y su
            // sección dice «No se pudieron leer las cancelaciones» (nunca una lista vacía que
            // parezca «sin cancelaciones»), y el error se registra.
            leerCancelacionesSinTrabar(() => cancelacionesDeLaCaja(corteId)),
            // DP-14.2 · Cada descuento con quién lo autorizó y por qué. Como las cancelaciones: si
            // sólo esto falla, el PDF sale igual y su sección lo dice.
            leerDescuentosDelCorte(corteId),
            // DP-15 (QA, J-H6) · En el Cierre del día, las ventas de todas las cajas; `null` si no.
            leerVentasDelDia(corteId),
            // DP-16 (QA-J, H3) · Opciones vendidas y retiros con PIN, de la hoja del servidor: lo
            // mismo que el documento al cerrar. Si sólo esto falla, el corte sale y lo dice.
            leerExtrasDelCorte(corteId),
          ]);

        const matchVenta = (v) => {
          // La venta que dice su caja es de ESA caja y de ninguna otra: la ventana de tiempo
          // es sólo para las viejas sin caja, y sin apertura no hay ventana.
          if (v.corte_caja_id) return Boolean(corteId) && v.corte_caja_id === corteId;
          if (!aperturaDelCorte) return false;
          const t = v.fecha_cierre ? new Date(v.fecha_cierre).getTime() : 0;
          if (t >= inicio && t <= cierre) return true;
          const dayCorte = String(aperturaDelCorte).slice(0, 10);
          const dayVenta = (v.fecha_apertura || v.fecha_cierre || '').slice(0, 10);
          return dayCorte === dayVenta;
        };

        const ventasCorte = allVentas.filter((v) => v.estado === 'pagada' && matchVenta(v));
        const ventaIds = ventasCorte.map((v) => v.id);
        // Idem venta a venta: con `.catch(() => [])` el desglose por producto
        // salía incompleto y en silencio, ticket a ticket.
        // Una lectura para todos los renglones del corte, no una petición por venta.
        const detalles = await detallesDeVentas(ventasCorte);

        const gastosCorte = allGastos.filter((g) => {
          const t = g.created_date ? new Date(g.created_date).getTime() : 0;
          return t >= inicio && t <= cierre;
        });

        const descuentosCorte = allDescuentos.filter((d) => ventaIds.includes(d.venta_id));
        const ingMap = {};
        const ingPorId = Object.fromEntries(allIngredientes.map((i) => [i.id, i]));

        const addIng = (ingId, nombre, unidad, qty, costoUnit) => {
          if (!ingId || !qty) return;
          if (!ingMap[ingId])
            ingMap[ingId] = {
              nombre,
              unidad,
              cantidad: 0,
              costoUnit: costoUnit || 0,
              costoTotal: 0,
            };
          ingMap[ingId].cantidad += qty;
          ingMap[ingId].costoTotal += qty * (costoUnit || 0);
        };

        if (descuentosCorte.length > 0) {
          descuentosCorte.forEach((d) => {
            addIng(
              d.ingrediente_id,
              d.ingrediente_nombre,
              d.unidad_base,
              d.cantidad_total_descontada || 0,
              d.costo_unitario_snapshot || 0,
            );
          });
        } else {
          detalles.forEach((det) => {
            const recetaLines = allRecetas.filter(
              (r) => r.producto_id === det.producto_id && r.activo !== false,
            );
            recetaLines.forEach((l) => {
              const ing = ingPorId[l.ingrediente_id];
              if (!ing) return;
              const merma = 1 + (l.merma_porcentaje || 0) / 100;
              const cantPorProd = (l.cantidad_convertida_unidad_base || 0) * merma;
              const totalCant = cantPorProd * (det.cantidad || 0);
              addIng(
                ing.id,
                ing.nombre,
                ing.unidad_base,
                totalCant,
                ing.costo_por_unidad_base || 0,
              );
            });
          });
        }

        const ingredientesConsumidos = Object.values(ingMap).sort(
          (a, b) => b.costoTotal - a.costoTotal,
        );
        const alertas = allIngredientes
          .map((i) => ({ ...i, status: getStockStatus(i) }))
          .filter((i) => ['critico', 'agotado', 'bajo'].includes(i.status));

        if (!cancelled) {
          setData({
            ventas: ventasCorte,
            detalles,
            gastos: gastosCorte,
            ingredientes: ingredientesConsumidos,
            cancelaciones: cancelacionesLeidas.filas,
            cancelacionesNoLeidas: cancelacionesLeidas.noSePudieronLeer,
            // DP-13.2 · Las de las cuentas de esta caja, o (Cierre del día) todas las de la sucursal.
            alcanceDeCancelaciones: cancelacionesLeidas.alcance,
            // DP-14.6 · Todas las del corte: si la lista viene cortada, el corte lo dice.
            totalDeCancelaciones: cancelacionesLeidas.total ?? null,
            descuentos: descuentosLeidos,
            ventasDelDia,
            alertas,
            extras,
          });
          setCargadoBien(true);
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        toast.error(err?.message || 'No se pudo cargar el corte. Reintenta antes de imprimirlo.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, corte, veCostos]);

  // === Imprimir (sí abre diálogo del navegador) ===
  const handlePrintCashCut = () => {
    printDocument({ mode: 'letter', title: `Corte-${folioVisible(corte?.serie, corte?.folio, config, 'numero')}` });
  };

  // === Guardar el PDF en la carpeta de cortes (sólo en la app 1.0.2) ===
  const handleGuardarEnLaCarpeta = async () => {
    if (!ticketRef.current || !archivos || !cargadoBien) {
      toast.error('El corte todavía no se cargó. Espera un momento y vuelve a intentarlo.');
      return;
    }
    setGuardando(true);
    const entrega = await entregarElPdfDelCorte({
      archivos,
      datos: {
        folio: folioParaElArchivo(folioVisible(corte?.serie, corte?.folio, config), String(corte?.id ?? '')),
        fecha: fechaParaElArchivo(corte?.fecha_cierre),
      },
      generar: () => generatePDFBlobFromNode(ticketRef.current),
      descargar: () => Promise.resolve(),
    });
    setGuardando(false);
    if (entrega.ok === false) {
      toast.error(`No se guardó el PDF en la carpeta. ${entrega.mensaje}`);
      return;
    }
    toast.success('PDF guardado en tu carpeta de cortes');
    if (guardarAlCargar) onClose();
  };

  const handleAbrirCarpeta = async () => {
    const r = await abrirCarpeta();
    if (!r.ok) toast.error(r.mensaje);
  };

  useEffect(() => {
    if (!guardarAlCargar || !cargadoBien || loading || !archivos || yaGuardoSolo.current) return;
    yaGuardoSolo.current = true;
    const espera = setTimeout(handleGuardarEnLaCarpeta, 300);
    return () => clearTimeout(espera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardarAlCargar, cargadoBien, loading, archivos]);

  // === Descargar PDF (NO abre imprimir) ===
  const handleDownloadCashCutPDF = async () => {
    if (!ticketRef.current) {
      toast.error('No se encontró el contenido para generar el PDF');
      return;
    }
    setDownloading(true);
    try {
      const fecha = corte?.fecha_cierre
        ? format(new Date(corte.fecha_cierre), 'yyyyMMdd')
        : format(new Date(), 'yyyyMMdd');
      const negocio = safeFileName(
        config?.nombre_negocio || config?.platform_brand || MARCA_DE_PLATAFORMA,
      );
      const folio = safeFileName(folioVisible(corte?.serie, corte?.folio, config, 'numero') || 'corte');
      const filename = `Corte_${folio}_${fecha}_${negocio}.pdf`;
      await downloadNodeAsPDF(ticketRef.current, filename);
      toast.success('PDF descargado');
    } catch (err) {
      console.error('Error generando PDF:', err);
      toast.error('No se pudo generar el PDF');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0">
        <DialogHeader className="no-print px-6 pt-5 pb-3 border-b sticky top-0 bg-superficie z-10 flex-row items-center justify-between">
          <DialogTitle className="font-heading">PDF de corte · {folioVisible(corte?.serie, corte?.folio, config, 'numero')}</DialogTitle>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handlePrintCashCut} disabled={loading}>
              <Printer className="w-4 h-4 mr-1" /> Imprimir / PDF
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownloadCashCutPDF}
              disabled={loading || downloading}
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-1" />
              )}
              Descargar
            </Button>
            {archivos && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-11"
                  onClick={handleGuardarEnLaCarpeta}
                  disabled={loading || !cargadoBien || guardando}
                >
                  {guardando ? (
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <HardDriveDownload className="w-4 h-4 mr-1" />
                  )}
                  Guardar en la carpeta
                </Button>
                <Button size="sm" variant="outline" className="min-h-11" onClick={handleAbrirCarpeta}>
                  <FolderOpen className="w-4 h-4 mr-1" />
                  Abrir carpeta
                </Button>
              </>
            )}
            <Button size="sm" variant="outline" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>
        {archivos && <p className="no-print px-6 pt-2 text-xs text-muted-foreground">{AYUDA_DE_LA_CARPETA}</p>}
        <div className="p-4 bg-fondo-sutil">
          {loading ? (
            <p className="text-center py-12 text-muted-foreground">Cargando datos del corte...</p>
          ) : (
            <CorteTicket
              ref={ticketRef}
              corte={corte}
              ventas={data.ventas}
              detalles={data.detalles}
              gastos={data.gastos}
              ingredientes={data.ingredientes}
              cancelaciones={data.cancelaciones}
              cancelacionesNoLeidas={data.cancelacionesNoLeidas}
              alcanceDeCancelaciones={data.alcanceDeCancelaciones}
              totalDeCancelaciones={data.totalDeCancelaciones}
              descuentos={data.descuentos}
              ventasDelDia={data.ventasDelDia}
              extras={data.extras}
              alertas={data.alertas}
              config={config}
              sinCostos={sinCostos}
              haySala={haySala}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
