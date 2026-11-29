'use client';

import { Button } from '@morphiqpos/ui/primitivas/button';
import { Aviso, Esqueleto, Superficie } from '@morphiqpos/ui/sistema';
import { Download, FileText, FolderOpen, HardDriveDownload } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { ErrorApi, invocarComando } from '~/cliente/api';

import { leerDescuentosDelCorte } from '~/corte-heredado/descuentos-del-corte';

import { useFoliosDelNegocio, useFoliosListos } from '~/venta/usar-folios';

import { entregarSinEsperar } from './carpeta/entregar-el-pdf.ts';
import { fechaParaElArchivo, folioParaElArchivo } from './carpeta/nombre-del-pdf.ts';
import { AYUDA_DE_LA_CARPETA, useCarpetaDeCortes } from './carpeta/use-carpeta-de-cortes.ts';
import { documentoDelCorte } from './giros.ts';
import { HojaDelCorte } from './HojaDelCorte.tsx';
import type { DocumentoDelCorte, HojaDelServidor } from './hoja.ts';

/**
 * EL PDF DEL CORTE, al cerrar (F-234, C.6 de la 2.4).
 *
 * Lee `caja.hoja_del_corte`, arma el documento de ESTE giro y lo pinta fuera de pantalla
 * para que `generatePDFBlobFromNode` —el de Miguel, `heredado/lib/pdfDownload.js`— lo
 * capture. Se descarga solo si el negocio no apagó `descargar_pdf_corte_auto`: el dueño lo
 * manda al contador desde el coche, y un documento que hay que ir a buscar no se lee. El
 * botón queda siempre, para volverlo a bajar o para reintentar si el navegador lo bloqueó.
 *
 * Un fallo al leer NO produce archivo: un PDF con totales en cero guardado en el disco del
 * negocio como si fuera el corte es peor que ninguno (la misma regla del de Miguel).
 */

type Estado =
  | { readonly paso: 'leyendo' }
  | {
      readonly paso: 'listo';
      readonly documento: DocumentoDelCorte;
      readonly descargarSolo: boolean;
      /** Cuándo se selló, para la carpeta del mes del PDF. */
      readonly cerradaEn: string | null;
    }
  | { readonly paso: 'fallo'; readonly mensaje: string };

const FUERA_DE_PANTALLA = {
  position: 'fixed',
  left: '-10000px',
  top: 0,
  width: '210mm',
  zIndex: -1,
} as const;

/** El PDF sin descargarlo: para guardarlo en la carpeta de cortes de la app (DP-D153). */
async function armarElPdf(nodo: HTMLElement): Promise<Blob> {
  const { generatePDFBlobFromNode } = (await import('@/lib/pdfDownload')) as {
    generatePDFBlobFromNode: (nodo: HTMLElement) => Promise<Blob>;
  };
  return generatePDFBlobFromNode(nodo);
}

type SalidaDeLaCarpeta =
  | { readonly paso: 'guardado'; readonly ruta: string }
  | { readonly paso: 'fallo'; readonly mensaje: string };

async function descargar(nodo: HTMLElement, nombre: string): Promise<void> {
  // Import dinámico: html2canvas y jsPDF pesan, y sólo hacen falta al descargar.
  const { downloadNodeAsPDF } = (await import('@/lib/pdfDownload')) as {
    downloadNodeAsPDF: (nodo: HTMLElement, nombre: string) => Promise<Blob>;
  };
  await downloadNodeAsPDF(nodo, nombre);
}

export interface CorteEnPdfProps {
  readonly sesionCajaId: string;
  /**
   * `false` apaga la descarga sola aunque el negocio la tenga encendida: la pantalla del
   * restaurante tiene su propio interruptor al cerrar. Por omisión, manda la perilla.
   */
  readonly descargarAlCerrar?: boolean;
}

export function CorteEnPdf({ sesionCajaId, descargarAlCerrar = true }: CorteEnPdfProps) {
  const [estado, setEstado] = useState<Estado>({ paso: 'leyendo' });
  const [descargando, setDescargando] = useState(false);
  const [descargado, setDescargado] = useState(false);
  const [falloAlDescargar, setFalloAlDescargar] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [salidaDeLaCarpeta, setSalidaDeLaCarpeta] = useState<SalidaDeLaCarpeta | null>(null);
  const carpeta = useCarpetaDeCortes();
  const config = useFoliosDelNegocio();
  const listos = useFoliosListos();
  // El documento se arma con el prefijo del negocio de ahora, sin volver a leer el corte.
  const armarDocumento = useEffectEvent(
    (hoja: HojaDelServidor, descuentos: Parameters<typeof documentoDelCorte>[1]) =>
      documentoDelCorte(hoja, descuentos, config),
  );
  const archivos = carpeta.archivos;
  const [generadoEn] = useState(() => new Date());
  const nodo = useRef<HTMLDivElement>(null);
  const yaSeBajoSolo = useRef(false);

  useEffect(() => {
    // El prefijo llega con la configuración: sin él el PDF saldría con los folios sin vestir.
    if (!listos) return;
    const control = new AbortController();
    // DP-15 · Los descuentos (quién y por qué) se leen aparte, como en el visor de Registros: si
    // sólo ellos fallan el PDF sale igual y su sección lo dice (`leerDescuentosDelCorte` no lanza).
    Promise.all([
      invocarComando<HojaDelServidor>(
        '/api/caja/hoja-del-corte',
        { sesionCajaId },
        { signal: control.signal },
      ),
      leerDescuentosDelCorte(sesionCajaId),
    ])
      .then(([hoja, descuentos]) => {
        if (control.signal.aborted) return;
        setEstado({
          paso: 'listo',
          documento: armarDocumento(hoja, descuentos),
          descargarSolo: hoja.negocio.descargarAlCerrar,
          cerradaEn: hoja.sesion.cerradaEn,
        });
      })
      .catch((fallo: unknown) => {
        if (control.signal.aborted) return;
        setEstado({
          paso: 'fallo',
          mensaje: fallo instanceof ErrorApi ? fallo.message : 'No se pudo leer el corte.',
        });
      });
    return () => {
      control.abort();
    };
  }, [sesionCajaId, listos]);

  async function bajar(documento: DocumentoDelCorte): Promise<void> {
    if (nodo.current === null) return;
    setDescargando(true);
    setFalloAlDescargar(null);
    try {
      await descargar(nodo.current, documento.nombreDeArchivo);
      setDescargado(true);
    } catch {
      setFalloAlDescargar(
        'La caja se cerró. No se pudo guardar el PDF: el navegador no dejó generarlo. Vuelve a intentarlo con el botón.',
      );
    } finally {
      setDescargando(false);
    }
  }

  /**
   * Con la app 1.0.2 el PDF va a la carpeta de cortes. SIN esperar: el corte ya está sellado y un
   * guardado lento o roto no lo retrasa; si falla, se avisa aquí y se reintenta con el botón.
   */
  function guardarEnLaCarpeta(documento: DocumentoDelCorte, cerradaEn: string | null): void {
    if (nodo.current === null || archivos === null) return;
    const elNodo = nodo.current;
    setGuardando(true);
    setSalidaDeLaCarpeta(null);
    entregarSinEsperar(
      {
        archivos,
        datos: {
          folio: folioParaElArchivo(documento.folio, sesionCajaId),
          fecha: fechaParaElArchivo(cerradaEn),
        },
        generar: () => armarElPdf(elNodo),
        descargar: () => Promise.resolve(),
      },
      (entrega) => {
        setGuardando(false);
        setSalidaDeLaCarpeta(
          entrega.ok === false
            ? { paso: 'fallo', mensaje: entrega.mensaje }
            : { paso: 'guardado', ruta: 'ruta' in entrega ? entrega.ruta : '' },
        );
      },
    );
  }

  async function abrirLaCarpeta(): Promise<void> {
    const r = await carpeta.abrirCarpeta();
    if (!r.ok) setSalidaDeLaCarpeta({ paso: 'fallo', mensaje: r.mensaje });
  }

  const bajarSolo = useEffectEvent((documento: DocumentoDelCorte, cerradaEn: string | null) => {
    if (archivos === null) void bajar(documento);
    else guardarEnLaCarpeta(documento, cerradaEn);
  });

  // La descarga sola, UNA vez, cuando la hoja ya está pintada fuera de pantalla.
  useEffect(() => {
    if (estado.paso !== 'listo' || !estado.descargarSolo || !descargarAlCerrar) return;
    if (yaSeBajoSolo.current) return;
    yaSeBajoSolo.current = true;
    const documento = estado.documento;
    const cerradaEn = estado.cerradaEn;
    const espera = setTimeout(() => {
      bajarSolo(documento, cerradaEn);
    }, 300);
    return () => {
      clearTimeout(espera);
    };
  }, [estado, descargarAlCerrar]);

  if (estado.paso === 'fallo') {
    return (
      <Aviso tono="peligro" titulo="No se pudo armar el PDF del corte">
        {estado.mensaje} La caja sí se cerró; el corte queda en el historial.
      </Aviso>
    );
  }

  return (
    <Superficie
      como="section"
      aria-label="PDF del corte"
      relleno={3}
      className="flex flex-col gap-(--espacio-2) sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      {estado.paso === 'leyendo' ? (
        // La forma de la línea que viene, no una rueda: al llegar la hoja nada salta.
        <div
          role="status"
          aria-label="Armando el PDF del corte"
          className="flex items-center gap-(--espacio-2)"
        >
          <FileText aria-hidden="true" className="text-texto-sutil" />
          <Esqueleto className="h-4 w-56" />
        </div>
      ) : (
        <p className="flex items-center gap-(--espacio-2) text-sm">
          <FileText aria-hidden="true" className="text-texto-sutil" />
          {salidaDeLaCarpeta?.paso === 'guardado'
            ? `PDF del corte ${estado.documento.folio} guardado en tu carpeta de cortes.`
            : descargado
              ? `PDF del corte ${estado.documento.folio} descargado.`
              : `PDF del corte ${estado.documento.folio} listo.`}
        </p>
      )}
      <Button
        variant="outline"
        disabled={estado.paso !== 'listo' || descargando}
        cargando={descargando}
        onClick={() => {
          if (estado.paso === 'listo') void bajar(estado.documento);
        }}
      >
        <Download aria-hidden="true" />
        Descargar el PDF del corte
      </Button>
      {archivos !== null && estado.paso === 'listo' ? (
        <>
          <Button
            variant="outline"
            className="min-h-[max(2.75rem,var(--altura-control))]"
            disabled={guardando}
            cargando={guardando}
            onClick={() => {
              guardarEnLaCarpeta(estado.documento, estado.cerradaEn);
            }}
          >
            <HardDriveDownload aria-hidden="true" />
            Guardar en la carpeta
          </Button>
          <Button
            variant="outline"
            className="min-h-[max(2.75rem,var(--altura-control))]"
            onClick={() => {
              void abrirLaCarpeta();
            }}
          >
            <FolderOpen aria-hidden="true" />
            Abrir carpeta
          </Button>
          <p className="text-xs text-texto-sutil sm:basis-full">{AYUDA_DE_LA_CARPETA}</p>
        </>
      ) : null}
      {salidaDeLaCarpeta?.paso === 'fallo' ? (
        <Aviso tono="peligro" titulo="No se guardó el PDF en la carpeta">
          {salidaDeLaCarpeta.mensaje} El corte ya quedó cerrado. Puedes reintentar aquí con «Guardar
          en la carpeta» o después, desde Registros → Cortes.
        </Aviso>
      ) : null}
      {falloAlDescargar === null ? null : (
        <Aviso tono="peligro" titulo="No se descargó el PDF">
          {falloAlDescargar}
        </Aviso>
      )}
      {estado.paso === 'listo'
        ? createPortal(
            <div style={FUERA_DE_PANTALLA} aria-hidden="true">
              <HojaDelCorte ref={nodo} documento={estado.documento} generadoEn={generadoEn} />
            </div>,
            document.body,
          )
        : null}
    </Superficie>
  );
}
