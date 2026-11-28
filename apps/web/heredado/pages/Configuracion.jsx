'use client';
import React, { useEffect, useState } from 'react';
import { api } from '@/api/cliente';
import { useQuery } from '@tanstack/react-query';
import PageHeader from '@/components/common/PageHeader';
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Settings,
  Users,
  UtensilsCrossed,
  Plus,
  Trash2,
  AlertTriangle,
  Save,
  Palette,
  Cloud,
  Sparkles,
  ShieldAlert,
  Database,
  Tablet,
  Volume2,
} from 'lucide-react';
import IntegracionesRespaldos from '@/components/configuracion/IntegracionesRespaldos';
import DatosSection from '@/components/datos/DatosSection';
import { PresentacionDelDueno } from '~/configuracion/PresentacionDelDueno';
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Settings,
  Users,
  UtensilsCrossed,
  Plus,
  Trash2,
  AlertTriangle,
  Save,
  Palette,
  Cloud,
  Sparkles,
  ShieldAlert,
  Database,
  Tablet,
  Volume2,
} from 'lucide-react';
import IntegracionesRespaldos from '@/components/configuracion/IntegracionesRespaldos';
import DatosSection from '@/components/datos/DatosSection';
=======
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, ChevronRight, Tablet } from 'lucide-react';
import { useLocation, useNavigate } from '@/enrutado';
import { canAccessModule } from '@/lib/packageConfig';
import { useConfig } from '@/lib/ConfigContext';
import { tituloDeLosAjustes } from '~/marca/nombre-visible';
import { usePOSAuth } from '@/lib/POSAuthContext';
import { esUsuarioDePlataforma, hasPermission } from '@/lib/permissions';
import { usePuesto } from '@/components/configuracion/usePuesto';
import { esDeMando } from '@/components/configuracion/puestos';
import IdentidadNegocio from '@/components/configuracion/IdentidadNegocio';
import ColoresSistemaSection from '@/components/configuracion/ColoresSistemaSection';
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
import ConfiguracionDeVoz from '@/components/configuracion/ConfiguracionDeVoz';
import UsuariosPOSSection from '@/components/configuracion/UsuariosPOSSection';
import ReiniciarSistemaSection from '@/components/configuracion/ReiniciarSistemaSection';
import CategoriasProductoSection from '@/components/configuracion/CategoriasProductoSection';
import { OrdenDelMenu } from '~/restaurante/personalizar-menu/OrdenDelMenu';
import UnidadesMedidaSection from '@/components/configuracion/UnidadesMedidaSection';
import ProveedoresSection from '@/components/configuracion/ProveedoresSection';
import EstacionesDeCocina from '@/components/configuracion/EstacionesDeCocina';
import AlertasDeEsperaDeCocina from '@/components/configuracion/AlertasDeEsperaDeCocina';
import MapaDeMesasDeConfiguracion from '@/components/configuracion/MapaDeMesasDeConfiguracion';
import ExportarDatos from '@/components/datos/ExportarDatos';
import ImportarDatos from '@/components/datos/ImportarDatos';
import ConfiguracionQRTab from '@/components/portalqr/ConfiguracionQRTab';
import { SelectorDeApariencia } from '~/configuracion/SelectorDeApariencia';
import { ExperienciaDelNegocio } from '~/configuracion/ExperienciaDelNegocio';
import { AnuncioDeComandasDelAparato } from '~/configuracion/AnuncioDeComandasDelAparato';
import { ModoEsperaDelAparato } from '~/configuracion/ModoEsperaDelAparato';
import { SonidoDelAparato } from '~/configuracion/SonidoDelAparato';
import { SonidosDelNegocio } from '~/configuracion/SonidosDelNegocio';
import { PruebaDeLaVozDeComandas } from '~/configuracion/PruebaDeLaVozDeComandas';
import { CajasALaVez, PermitirDescuentos } from '~/configuracion/CajaYDescuentos';
import { AparatosDeLaSucursal } from '~/configuracion/TerminalesDeLaSucursal';
import { UmbralDeRetiro } from '~/configuracion/UmbralDeRetiro';
import { IvaDelNegocio } from '~/configuracion/IvaDelNegocio';
import { FoliosDelNegocio } from '~/configuracion/FoliosDelNegocio';
import { PapelATuGusto } from '~/configuracion/PapelATuGusto';
import { CorteDeLaCaja } from '~/configuracion/CorteDeLaCaja';
import { CandadoDeMando } from '~/configuracion/CandadoDeMando';
import { QuienEligeLaPropina } from '~/configuracion/QuienEligeLaPropina';
import { TarjetaDeAjustes } from '~/configuracion/TarjetaDeAjustes';
import { BarraLateralDelAparato } from '~/configuracion/BarraLateralDelAparato';
import { ImpresionDelAparato } from '~/impresion/pantallas/ImpresionDelAparato';
import { CopiasDeImpresion } from '~/impresion/pantallas/CopiasDeImpresion';
import { EntradaAlLaboratorio } from '~/impresion/pantallas/EntradaAlLaboratorio';
import {
  SECCIONES,
  destinoDeLaUrl,
  direccionDeLaSeccion,
  seccionAMostrar,
  seccionesVisibles,
  tarjetasDe,
} from '~/configuracion/secciones';
import {
  puedoSalir,
  useAvisoAlCerrar,
} from '~/configuracion/cambios-sin-guardar';

/**
 * CONFIGURACIÓN (DP-21 · Bloque 21: «ordenada, sin quitar nada»).
 *
 * Dieciséis secciones en una columna a la izquierda y su contenido a la derecha; en el teléfono,
 * la lista de secciones y luego su página. Cada ajuste vive en UNA tarjeta, con su botón y su
 * «✓ Guardado», y guarda sólo lo suyo (se acabó el «Guardar configuración» que mandaba todo el
 * formulario). Salir con cambios sin guardar avisa. Los `?tab=` de antes siguen sirviendo
 * (`secciones.ts`). El mapa —qué va dónde y quién lo ve— es `~/configuracion/secciones`.
 */

const useIsMobile = () => {
  const [m, setM] = useState(typeof window !== 'undefined' && window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setM(window.innerWidth < 768);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return m;
};

export default function Configuracion() {
  const location = useLocation();
  const navigate = useNavigate();
  const { posUser } = usePOSAuth();
  const { paquete_modo } = useConfig();
  const tieneMesas = canAccessModule('mesas', paquete_modo);
  const puedeEliminarMesas =
    esUsuarioDePlataforma(posUser) && hasPermission(posUser?.rol, 'eliminar_mesas');
  const isMobile = useIsMobile();
  // DP-14 · El puesto REAL de quien tiene la sesión (`posUser.rol` junta dueño, administrador y
  // gerente en «administrador»): decide quién cambia cada cosa.
  const miPuesto = usePuesto();
  useAvisoAlCerrar();

  const { data: config, isPending: configLoading } = useQuery({
    queryKey: ['config'],
    queryFn: () => api.entidades.ConfiguracionNegocio.list(),
    placeholderData: (prev) => prev,
    staleTime: 3000,
  });
  const cfg = Array.isArray(config) && config[0] ? config[0] : null;

  const quien = {
    puesto: miPuesto ?? null,
    tieneMesas,
    rolAdministrador: posUser?.rol === 'administrador',
    esPlataforma: esUsuarioDePlataforma(posUser),
    paquete: paquete_modo ?? null,
  };
  const visibles = seccionesVisibles(quien);
  const busqueda = location.search;
  const hayDestino = new URLSearchParams(busqueda).has('seccion') || new URLSearchParams(busqueda).has('tab');
  const destino = destinoDeLaUrl(busqueda);
  const activa = hayDestino
    ? seccionAMostrar(destino, visibles)
    : isMobile
      ? null
      : (visibles[0]?.id ?? null);

  // Un `?tab=` de antes que apuntaba a una tarjeta concreta: se baja hasta ella.
  const ancla = hayDestino ? destino.ancla : null;
  useEffect(() => {
    if (ancla === null || activa === null) return;
    document.getElementById(ancla)?.scrollIntoView({ block: 'start' });
  }, [ancla, activa]);

  const elegir = (id) => {
    if (id === activa) return;
    if (!puedoSalir((texto) => window.confirm(texto))) return;
    navigate(id === null ? '/configuracion' : direccionDeLaSeccion(id), { replace: true });
  };

  if (configLoading && !cfg) {
    return (
      <div className="space-y-6">
        <PageHeader title="Configuración" description={tituloDeLosAjustes(cfg?.nombre_negocio)} />
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-3 text-muted-foreground">
            <div className="w-8 h-8 border-2 border-muted-foreground/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm">Cargando configuración…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  /** El contenido de cada tarjeta. La clave es su `id` en `secciones.ts`. */
  const CONTENIDO = {
    'datos-del-negocio': () => <TarjetaDeAjustes id="datos-del-negocio" configuracion={cfg} />,
    'logo-y-marca': () => <IdentidadNegocio cfg={cfg} grupo="marca" />,
    estilo: () =>
      miPuesto === 'dueno' ? (
        <SelectorDeApariencia />
      ) : (
        <p className="text-sm text-muted-foreground">
          La apariencia del negocio (colores y estilo) la cambia el dueño.
        </p>
      ),
    colores: () => (
      <Card className="mt-4">
        <CardContent className="pt-2">
          <ColoresSistemaSection cfg={cfg} />
        </CardContent>
      </Card>
    ),
    fondo: () => <IdentidadNegocio cfg={cfg} grupo="fondo" />,
    'importes-en-color': () => <IdentidadNegocio cfg={cfg} grupo="importes" />,
    morfi: () => <ExperienciaDelNegocio grupo="morfi" />,
    iva: () => <IvaDelNegocio puedeCambiar={esDeMando(miPuesto)} />,
    propinas: () => <TarjetaDeAjustes id="propinas" configuracion={cfg} />,
    'quien-elige-la-propina': () => <QuienEligeLaPropina puedeCambiar={esDeMando(miPuesto)} />,
    descuentos: () => <PermitirDescuentos />,
    ticket: () => <TarjetaDeAjustes id="ticket" configuracion={cfg} />,
    'papel-a-tu-gusto': () => <PapelATuGusto puedeCambiar={esDeMando(miPuesto)} />,
    'logos-de-papel': () => <IdentidadNegocio cfg={cfg} grupo="logos-de-papel" />,
    'pdf-y-reportes': () => <TarjetaDeAjustes id="pdf-y-reportes" configuracion={cfg} />,
    folios: () => <FoliosDelNegocio puedeCambiar={miPuesto === 'dueno'} />,
    copias: () => <CopiasDeImpresion puedeCambiar={esDeMando(miPuesto)} />,
    'las-cajas': () => <CajasALaVez />,
    'pin-en-retiros': () => <UmbralDeRetiro />,
    'corte-de-la-caja': () => <CorteDeLaCaja puedeCambiar={esDeMando(miPuesto)} />,
    'pdf-al-cerrar': () => <TarjetaDeAjustes id="pdf-al-cerrar" configuracion={cfg} />,
    'mapa-de-mesas': () => (
      <MapaDeMesasDeConfiguracion
        miPuesto={miPuesto}
        cfg={cfg}
        puedeEliminarMesas={puedeEliminarMesas}
      />
    ),
    'asignacion-de-mesas': () => (
      <TarjetaDeAjustes id="asignacion-de-mesas" configuracion={cfg} />
    ),
    estaciones: () => <EstacionesDeCocina cfg={cfg} />,
    'alertas-de-espera': () => <AlertasDeEsperaDeCocina cfg={cfg} />,
    'voz-de-las-comandas': () => <PruebaDeLaVozDeComandas />,
    'portal-activacion': () => <ConfiguracionQRTab config={cfg} grupo="activacion" />,
    // DP-24 · El orden del menú y qué platillos se ven en él (comandos de catálogo, con auditoría).
    'portal-orden-del-menu': () => (
      <div className="mt-4">
        <OrdenDelMenu />
      </div>
    ),
    'portal-pedidos': () => (
      <ConfiguracionQRTab config={cfg} grupo="pedidos" conMesas={tieneMesas} />
    ),
    'portal-cuenta': () => <ConfiguracionQRTab config={cfg} grupo="cuenta" />,
    categorias: () => (
      <div className="mt-4">
        <CategoriasProductoSection />
      </div>
    ),
    unidades: () => (
      <div className="mt-4">
        <UnidadesMedidaSection />
      </div>
    ),
    proveedores: () => (
      <div className="mt-4">
        <ProveedoresSection />
      </div>
    ),
    'usuarios-pos': () => <UsuariosPOSSection cfg={cfg} />,
    'pin-al-despertar': () => <ExperienciaDelNegocio grupo="pin" />,
    'candado-de-mando': () => <CandadoDeMando puedeCambiar={esDeMando(miPuesto)} />,
    'sonidos-de-cada-momento': () => <SonidosDelNegocio />,
    'avisos-del-administrador': () => (
      <TarjetaDeAjustes id="avisos-del-administrador" configuracion={cfg} />
    ),
    exportar: () => <ExportarDatos />,
    importar: () => <ImportarDatos />,
    'nombre-del-aparato': () => (
      <AparatosDeLaSucursal puedeCambiar={miPuesto === 'dueno' || miPuesto === 'administrador'} />
    ),
    'impresora-y-cajon': () => <ImpresionDelAparato rol={posUser?.rol} />,
    'sonido-del-aparato': () => <SonidoDelAparato />,
    'modo-espera': () => <ModoEsperaDelAparato />,
    'voz-del-aparato': () => <ConfiguracionDeVoz />,
    'anuncio-de-comandas': () => <AnuncioDeComandasDelAparato puesto={miPuesto} />,
    'barra-lateral': () => <BarraLateralDelAparato />,
    laboratorio: () => <EntradaAlLaboratorio />,
    'reiniciar-sistema': () => <ReiniciarSistemaSection />,
    'usar-mesas': () => <TarjetaDeAjustes id="usar-mesas" configuracion={cfg} />,
    'vender-sin-existencia': () => (
      <TarjetaDeAjustes id="vender-sin-existencia" configuracion={cfg} />
    ),
    'texto-legal': () => <TarjetaDeAjustes id="texto-legal" configuracion={cfg} />,
  };

  const seccion = SECCIONES.find((s) => s.id === activa) ?? null;
  const tarjetas = seccion === null ? [] : tarjetasDe(seccion.id, quien);

  const lista = (
    <nav aria-label="Secciones de la configuración">
      <div
        role="tablist"
        aria-orientation="vertical"
        aria-label="Secciones de la configuración"
        className="flex flex-col gap-1"
      >
        {visibles.map((s, i) => {
          const separar = i > 0 && visibles[i - 1].grupo !== s.grupo;
          return (
            <React.Fragment key={s.id}>
              {separar && <div className="my-2 border-t" aria-hidden="true" />}
              <button
                type="button"
                role="tab"
                aria-selected={s.id === activa}
                onClick={() => elegir(s.id)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  s.id === activa ? 'bg-primary text-primario-texto' : 'hover:bg-muted'
                }`}
              >
                <span className="flex items-center gap-2">
                  {s.grupo === 'aparato' && <Tablet className="w-4 h-4" aria-hidden="true" />}
                  {s.nombre}
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-60 md:hidden" aria-hidden="true" />
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );

  const pagina =
    seccion === null ? null : (
      <section role="tabpanel" aria-label={seccion.nombre} className="min-w-0 flex-1">
        {isMobile && (
          <button
            type="button"
            onClick={() => elegir(null)}
            className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Secciones
          </button>
        )}
        <h2 className="text-xl font-heading font-bold">{seccion.nombre}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{seccion.paraQue}</p>
        {seccion.grupo === 'aparato' && (
          <p className="mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold">
            Sólo este aparato
          </p>
        )}
        {tarjetas.map((t) => {
          const pintar = CONTENIDO[t.id];
          if (pintar === undefined) return null;
          if (seccion.id === 'avanzado') {
            return (
              <details key={t.id} id={t.id} className="mt-4 rounded-xl border p-3">
                <summary className="cursor-pointer text-sm font-semibold">{t.titulo}</summary>
                <p className="mt-2 text-xs text-muted-foreground">Qué era: {t.queEra}</p>
                {pintar()}
              </details>
            );
          }
          return (
            <div key={t.id} id={t.id}>
              {pintar()}
            </div>
          );
        })}
      </section>
    );

  return (
    <div className="space-y-6">
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
      <PageHeader title="Configuración" description="Ajustes de Morphiq POS" />

      <Tabs defaultValue={new URLSearchParams(location.search).get('tab') || 'identidad'}>
        <TabsList className="mb-4 flex-wrap h-auto">
          <TabsTrigger value="identidad">
            <Palette className="w-3 h-3 mr-1" />
            Identidad
          </TabsTrigger>
          <TabsTrigger value="apariencia">Apariencia</TabsTrigger>
          <TabsTrigger value="aparato">
            <Tablet className="w-3 h-3 mr-1" />
            Este aparato
          </TabsTrigger>
          <TabsTrigger value="sonidos">
            <Volume2 className="w-3 h-3 mr-1" />
            Sonidos
          </TabsTrigger>
          <TabsTrigger value="negocio">
            <Settings className="w-3 h-3 mr-1" />
            Operación
          </TabsTrigger>
          <TabsTrigger value="usuarios">
            <Users className="w-3 h-3 mr-1" />
            Usuarios POS
          </TabsTrigger>
          {showMesasTab && (
            <TabsTrigger value="mesas">
              <UtensilsCrossed className="w-3 h-3 mr-1" />
              Mesas
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="datos">
              <Database className="w-3 h-3 mr-1" />
              Datos
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="integraciones">
              <Cloud className="w-3 h-3 mr-1" />
              Integraciones
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="presentacion">
              <Sparkles className="w-3 h-3 mr-1" />
              Presentación
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="mantenimiento">
              <ShieldAlert className="w-3 h-3 mr-1" />
              Mantenimiento
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="identidad">
          <IdentidadNegocio cfg={cfg} />
        </TabsContent>

        <TabsContent value="apariencia">
          <div className="space-y-6">
            <SelectorDeApariencia />
            {/* DP-11.1 y 11.2: «Mascota Morfi» y «Pedir PIN al despertar», por negocio. */}
            <ExperienciaDelNegocio />
            {/* La voz de los avisos es de ESTE dispositivo: la cocina o la tableta de la sala
                eligen la suya entrando aquí desde ese equipo. */}
            <ConfiguracionDeVoz />
          </div>
        </TabsContent>

        {/* DP-11.2: lo que es de ESTE aparato y no del negocio (el modo espera). */}
        <TabsContent value="aparato">
          <div className="space-y-6">
            <ModoEsperaDelAparato />
            {/* DP-11.3: cuánto suena ESTE aparato (Apagado, Suave, Normal). */}
            <SonidoDelAparato />
          </div>
        </TabsContent>

        {/* DP-11.3: cada momento con su sonido, el del teclado y el portal (del negocio). */}
        <TabsContent value="sonidos">
          <SonidosDelNegocio />
        </TabsContent>

        <TabsContent value="negocio">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-heading">Datos del negocio</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Estos datos aparecen en tickets, PDFs y Portal QR. El nombre del negocio se edita en
                la pestaña <strong>Identidad</strong>.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label className="text-xs">Dirección</Label>
                  <Input
                    value={bizForm.direccion}
                    onChange={(e) => setBizForm({ ...bizForm, direccion: e.target.value })}
                    placeholder="Calle, número, colonia, ciudad"
                  />
                </div>
                <div>
                  <Label className="text-xs">Teléfono</Label>
                  <Input
                    value={bizForm.telefono}
                    onChange={(e) => setBizForm({ ...bizForm, telefono: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Correo</Label>
                  <Input
                    value={bizForm.correo}
                    onChange={(e) => setBizForm({ ...bizForm, correo: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">IVA / Impuesto (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={bizForm.iva_porcentaje}
                    onChange={(e) =>
                      setBizForm({ ...bizForm, iva_porcentaje: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="0"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Porcentaje de IVA o impuesto. Si no manejas impuesto desglosado, déjalo en 0.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs">Mensaje en ticket</Label>
                  <Input
                    value={bizForm.mensaje_ticket}
                    onChange={(e) => setBizForm({ ...bizForm, mensaje_ticket: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Usar mesas</Label>
                <Switch
                  checked={bizForm.usa_mesas}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, usa_mesas: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Permitir venta sin stock</Label>
                <Switch
                  checked={bizForm.permitir_venta_sin_stock}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, permitir_venta_sin_stock: v })}
                />
              </div>

              {/* === PROPINAS === */}
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-semibold">Propinas</p>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">Activar propinas</Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Si está apagado, no se preguntará propina en ningún flujo (POS, mesero, caja).
                      Las ventas no se ven afectadas. Las propinas nunca se suman a las ventas
                      reales ni a la utilidad.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.propinas_activas !== false}
                    onCheckedChange={(v) => setBizForm({ ...bizForm, propinas_activas: v })}
                  />
                </div>
                {bizForm.propinas_activas !== false && (
                  <div>
                    <Label className="text-xs">Porcentajes sugeridos (separados por coma)</Label>
                    <Input
                      value={bizForm.propina_porcentajes_sugeridos}
                      onChange={(e) =>
                        setBizForm({ ...bizForm, propina_porcentajes_sugeridos: e.target.value })
                      }
                      placeholder="5,10,15,20"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Hasta 6 valores. Estos aparecen como botones rápidos en el modal de propina.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs">Abrir PDF automático al cerrar caja</Label>
                  <p className="text-[10px] text-muted-foreground">
                    Muestra el reporte para imprimir/descargar al cerrar el corte.
                  </p>
                </div>
                <Switch
                  checked={bizForm.descargar_pdf_corte_auto !== false}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, descargar_pdf_corte_auto: v })}
                />
              </div>

              {/* === ASIGNACIÓN DE MESAS A MESEROS === */}
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-semibold">Asignación de mesas y notificaciones</p>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">
                      Activar asignación de mesas a meseros
                    </Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Si está apagado, todos los meseros ven todas las mesas y la mesa muestra
                      "Atiende: …" cuando alguien la toma. Si está encendido, cada mesa tiene un
                      mesero fijo y las solicitudes QR se rutean al mesero asignado.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.asignacion_mesas_activa === true}
                    onCheckedChange={(v) => setBizForm({ ...bizForm, asignacion_mesas_activa: v })}
                  />
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">
                      Silenciar notificaciones del administrador
                    </Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Recomendado: encendido. El administrador no escucha sonidos ni voz; sigue
                      viendo los badges e indicadores visuales.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.silenciar_notificaciones_admin !== false}
                    onCheckedChange={(v) =>
                      setBizForm({ ...bizForm, silenciar_notificaciones_admin: v })
                    }
                  />
                </div>
              </div>

              {/* === PEDIDOS DESDE PORTAL QR (Prompt 6C) ===
                  Solo visible con módulo de mesas. Desde DP-9.2 no depende de la asignación de
                  mesas: sin ella la cuenta es del mesero que la atiende. */}
              {showMesasTab && (
                <div className="border-t pt-4 space-y-3">
                  <p className="text-sm font-semibold">Pedidos desde Portal QR</p>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <Label className="text-sm font-medium">
                        Permitir que el comensal envíe pedidos desde el QR
                      </Label>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Si está activo, el comensal puede agregar productos a un carrito y enviar el
                        pedido a cocina. El cobro siempre se realiza en caja. Funciona con y sin
                        asignación de mesas.
                      </p>
                    </div>
                    <Switch
                      checked={bizForm.portal_qr_permitir_pedidos_cliente === true}
                      onCheckedChange={(v) =>
                        setBizForm({ ...bizForm, portal_qr_permitir_pedidos_cliente: v })
                      }
                    />
                  </div>
                </div>
              )}

              <Button onClick={saveBiz}>Guardar configuración</Button>
            </CardContent>
          </Card>

          {/* === ESTACIONES DE PREPARACIÓN (6A) ===
              UNA sola card que contiene:
              - switch para activar
              - explicación corta
              - ayuda expandible
              - CRUD de estaciones (solo si está activo)
              No se duplica el título ni el card. */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base font-heading flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-primary" />
                Estaciones de preparación
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permite separar pedidos por áreas como cocina, barra, postres, bebidas, etc.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium">Activar estaciones de preparación</Label>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Si está apagado, la cocina funciona como flujo normal. Si está encendido, cada
                    categoría puede asignarse a una estación y cada usuario de cocina puede ver solo
                    su estación.
                  </p>
                </div>
                <Switch
                  checked={bizForm.estaciones_preparacion_activas === true}
                  onCheckedChange={(v) => {
                    setBizForm({ ...bizForm, estaciones_preparacion_activas: v });
                  }}
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={saveBiz}>
                  Guardar
                </Button>
              </div>

              {/* Contenido expandible — solo se ve si el switch está encendido */}
              {bizForm.estaciones_preparacion_activas === true && (
                <div className="pt-3 border-t space-y-3">
                  <EstacionesAyuda />
                  <EstacionesPreparacionSection embedded />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Categorías de productos — fuente única para Recetas, Productos, Mesero y Portal QR */}
          <div className="mt-4">
            <CategoriasProductoSection />
          </div>

          {/* Unidades de medida — disponibles en Registrar compra y Registrar inventario existente */}
          <div className="mt-4">
            <UnidadesMedidaSection />
          </div>

          {/* Proveedores — administración CRUD básica para compras */}
          <div className="mt-4">
            <ProveedoresSection />
          </div>
        </TabsContent>

        <TabsContent value="usuarios">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-heading">Usuarios POS</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingUser(null);
                  setShowUserForm(true);
                }}
              >
                <Plus className="w-4 h-4 mr-1" />
                Nuevo usuario
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {usuarios.map((u) => {
                // F2: badge de estación para usuarios de cocina cuando estaciones están activas.
                const mostrarEstacionInfo =
                  cfg?.estaciones_preparacion_activas === true && u.rol === 'cocina';
                // Dot de color visible para mesero siempre; para cocina solo si estaciones activas.
                const mostrarColorDot =
                  u.rol === 'mesero' ||
                  (u.rol === 'cocina' && cfg?.estaciones_preparacion_activas === true);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {mostrarColorDot && (
                        <span
                          aria-hidden
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            background: u.color || '#94a3b8',
                            boxShadow: u.color ? `0 0 6px ${u.color}88` : 'none',
                          }}
                          title={u.color || 'Sin color'}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{u.nombre}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {ROLE_LABELS[u.rol]} · PIN: ••••
                        </p>
                        {/* F2: badge de estación para cocina */}
                        {mostrarEstacionInfo && (
                          <div className="mt-1">
                            {u.puede_ver_todas_estaciones ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border bg-primary/10 text-primary border-primary/30">
                                Todas las estaciones
                              </span>
                            ) : u.estacion_preparacion_id ? (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border"
                                style={{
                                  borderColor: (u.estacion_preparacion_color || '#94a3b8') + '66',
                                  color: u.estacion_preparacion_color || '#475569',
                                  background: (u.estacion_preparacion_color || '#94a3b8') + '15',
                                }}
                              >
                                {u.estacion_preparacion_nombre || 'Estación'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border bg-advertencia/10 text-advertencia border-advertencia/30">
                                Sin estación
                              </span>
                            )}
                          </div>
                        )}
                        {(u.telefono || u.correo) && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                            {u.telefono && (
                              <span className="inline-flex items-center gap-0.5">
                                <Phone className="w-2.5 h-2.5" />
                                {u.telefono}
                              </span>
                            )}
                            {u.correo && (
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <Mail className="w-2.5 h-2.5" />
                                {u.correo}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingUser(u);
                          setShowUserForm(true);
                        }}
                        title="Editar usuario / cambiar NIP"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteUser(u.id)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Desactivar usuario"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
              {usuarios.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Sin usuarios registrados
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {posUser?.rol === 'administrador' && (
          <TabsContent value="datos">
            <DatosSection />
          </TabsContent>
        )}

        {posUser?.rol === 'administrador' && (
          <TabsContent value="integraciones">
            <IntegracionesRespaldos />
          </TabsContent>
        )}

        {posUser?.rol === 'administrador' && (
          <TabsContent value="presentacion">
            <PresentacionDelDueno cfg={cfg} />
          </TabsContent>
        )}

        {posUser?.rol === 'administrador' && (
          <TabsContent value="mantenimiento">
            <ReiniciarSistemaSection />
          </TabsContent>
        )}

        {showMesasTab && (
          <TabsContent value="mesas">
            <Card>
              <CardHeader className="flex flex-col gap-3">
                <div className="flex flex-row items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base font-heading">Mapa de mesas</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Arrastra cada mesa para colocarla. Click para editar.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {puedeEliminarMesas && mesas.length > 0 && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setShowEliminarMesas(true)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Eliminar todas
                      </Button>
                    )}
                    <Button size="sm" onClick={openNew}>
                      <Plus className="w-4 h-4 mr-1" />
                      Nueva mesa
                    </Button>
                  </div>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {zonasDelEditor.map((z) => (
                    <button
                      key={z}
                      onClick={() => setZonaFiltro(z)}
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium ${zonaFiltro === z ? 'bg-primary text-primario-texto' : 'bg-superficie border text-muted-foreground'}`}
                    >
                      {z}{' '}
                      <span className="opacity-60">
                        ({cargandoMesas ? '…' : mesasDelPlano(mesasActivas, z).length})
                      </span>
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                {isMobile ? (
                  <>
                    <MesaListMobile
                      mesas={mesasFiltradas}
                      cargando={cargandoMesas}
                      onEdit={(m) => {
                        setEditingMesa(m);
                        setShowMesaDialog(true);
                      }}
                      onReorder={handleReorder}
                    />
                    <p className="text-xs text-muted-foreground mt-3">
                      En móvil puedes editar y reordenar las mesas. Para usar el mapa libre con drag
                      & drop, abre la app en computadora o tablet.
                    </p>
                  </>
                ) : (
                  <>
                    <MesaMapEditor
                      mesas={mesasFiltradas}
                      cargando={cargandoMesas}
                      selectedId={editingMesa?.id}
                      onMesaClick={(m) => {
                        setEditingMesa(m);
                        setShowMesaDialog(true);
                      }}
                      onPositionChange={handlePositionChange}
                      onCreateFirst={openNew}
                    />
                    <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                      <Save className="w-3 h-3" />
                      Las posiciones se guardan automáticamente al soltar.
                    </p>
                  </>
                )}
                {mesasDesactivadas.length > 0 && (
                  <div className="mt-4 rounded-lg border p-3" aria-label="Mesas desactivadas">
                    <p className="text-sm font-semibold">
                      Mesas desactivadas ({mesasDesactivadas.length})
                    </p>
                    <p className="text-xs text-muted-foreground mb-2">
                      No aparecen en el mapa ni con los meseros. Su historial se conserva.
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {mesasDesactivadas.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                          <span>
                            Mesa {m.numero}
                            {m.nombre ? ` · ${m.nombre}` : ''} · {m.zona || 'Interior'}
                          </span>
                          <Button size="sm" variant="outline" onClick={() => reactivarMesa(m)}>
                            Reactivar
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* User Form Dialog — crear/editar usuario POS (con NIP, contacto, color) */}
      <UsuarioPOSDialog
        open={showUserForm}
        user={editingUser}
        onClose={() => {
          setShowUserForm(false);
          setEditingUser(null);
        }}
        onSave={handleSaveUser}
      />

      {/* Eliminar mesas demo Dialog */}
      <Dialog open={showEliminarMesas} onOpenChange={setShowEliminarMesas}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Eliminar mesas demo
            </DialogTitle>
          </DialogHeader>
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm">
            <p className="font-semibold mb-2">
              Esto eliminará las mesas actuales para que puedas crear el mapa desde cero. ¿Seguro?
            </p>
            <p className="text-xs text-muted-foreground">
              No se borrarán: ventas, productos, recetas, inventario, usuarios ni configuración.
              Solo las mesas.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEliminarMesas(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={eliminando} onClick={eliminarMesasDemo}>
              {eliminando ? 'Eliminando...' : 'Sí, eliminar todas'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mesa Edit Dialog (crear/editar) */}
      <MesaEditDialog
        open={showMesaDialog}
        mesa={editingMesa}
        zonas={zonasDelEditor}
        onClose={() => {
          setShowMesaDialog(false);
          setEditingMesa(null);
        }}
        onSave={handleSaveMesa}
        onDelete={handleDeleteMesa}
      />
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
      <PageHeader title="Configuración" description="Ajustes de Morphiq POS" />

      <Tabs defaultValue={new URLSearchParams(location.search).get('tab') || 'identidad'}>
        <TabsList className="mb-4 flex-wrap h-auto">
          <TabsTrigger value="identidad">
            <Palette className="w-3 h-3 mr-1" />
            Identidad
          </TabsTrigger>
          <TabsTrigger value="apariencia">Apariencia</TabsTrigger>
          <TabsTrigger value="aparato">
            <Tablet className="w-3 h-3 mr-1" />
            Este aparato
          </TabsTrigger>
          <TabsTrigger value="sonidos">
            <Volume2 className="w-3 h-3 mr-1" />
            Sonidos
          </TabsTrigger>
          <TabsTrigger value="negocio">
            <Settings className="w-3 h-3 mr-1" />
            Operación
          </TabsTrigger>
          <TabsTrigger value="usuarios">
            <Users className="w-3 h-3 mr-1" />
            Usuarios POS
          </TabsTrigger>
          {showMesasTab && (
            <TabsTrigger value="mesas">
              <UtensilsCrossed className="w-3 h-3 mr-1" />
              Mesas
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="datos">
              <Database className="w-3 h-3 mr-1" />
              Datos
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="integraciones">
              <Cloud className="w-3 h-3 mr-1" />
              Integraciones
            </TabsTrigger>
          )}
          {posUser?.rol === 'administrador' && (
            <TabsTrigger value="mantenimiento">
              <ShieldAlert className="w-3 h-3 mr-1" />
              Mantenimiento
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="identidad">
          <IdentidadNegocio cfg={cfg} />
        </TabsContent>

        <TabsContent value="apariencia">
          <div className="space-y-6">
            <SelectorDeApariencia />
            {/* DP-11.1 y 11.2: «Mascota Morfi» y «Pedir PIN al despertar», por negocio. */}
            <ExperienciaDelNegocio />
            {/* La voz de los avisos es de ESTE dispositivo: la cocina o la tableta de la sala
                eligen la suya entrando aquí desde ese equipo. */}
            <ConfiguracionDeVoz />
          </div>
        </TabsContent>

        {/* DP-11.2: lo que es de ESTE aparato y no del negocio (el modo espera). */}
        <TabsContent value="aparato">
          <div className="space-y-6">
            <ModoEsperaDelAparato />
            {/* DP-11.3: cuánto suena ESTE aparato (Apagado, Suave, Normal). */}
            <SonidoDelAparato />
          </div>
        </TabsContent>

        {/* DP-11.3: cada momento con su sonido, el del teclado y el portal (del negocio). */}
        <TabsContent value="sonidos">
          <SonidosDelNegocio />
        </TabsContent>

        <TabsContent value="negocio">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-heading">Datos del negocio</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Estos datos aparecen en tickets, PDFs y Portal QR. El nombre del negocio se edita en
                la pestaña <strong>Identidad</strong>.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label className="text-xs">Dirección</Label>
                  <Input
                    value={bizForm.direccion}
                    onChange={(e) => setBizForm({ ...bizForm, direccion: e.target.value })}
                    placeholder="Calle, número, colonia, ciudad"
                  />
                </div>
                <div>
                  <Label className="text-xs">Teléfono</Label>
                  <Input
                    value={bizForm.telefono}
                    onChange={(e) => setBizForm({ ...bizForm, telefono: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Correo</Label>
                  <Input
                    value={bizForm.correo}
                    onChange={(e) => setBizForm({ ...bizForm, correo: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="text-xs">IVA / Impuesto (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={bizForm.iva_porcentaje}
                    onChange={(e) =>
                      setBizForm({ ...bizForm, iva_porcentaje: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="0"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Porcentaje de IVA o impuesto. Si no manejas impuesto desglosado, déjalo en 0.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs">Mensaje en ticket</Label>
                  <Input
                    value={bizForm.mensaje_ticket}
                    onChange={(e) => setBizForm({ ...bizForm, mensaje_ticket: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Usar mesas</Label>
                <Switch
                  checked={bizForm.usa_mesas}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, usa_mesas: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Permitir venta sin stock</Label>
                <Switch
                  checked={bizForm.permitir_venta_sin_stock}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, permitir_venta_sin_stock: v })}
                />
              </div>

              {/* === PROPINAS === */}
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-semibold">Propinas</p>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">Activar propinas</Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Si está apagado, no se preguntará propina en ningún flujo (POS, mesero, caja).
                      Las ventas no se ven afectadas. Las propinas nunca se suman a las ventas
                      reales ni a la utilidad.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.propinas_activas !== false}
                    onCheckedChange={(v) => setBizForm({ ...bizForm, propinas_activas: v })}
                  />
                </div>
                {bizForm.propinas_activas !== false && (
                  <div>
                    <Label className="text-xs">Porcentajes sugeridos (separados por coma)</Label>
                    <Input
                      value={bizForm.propina_porcentajes_sugeridos}
                      onChange={(e) =>
                        setBizForm({ ...bizForm, propina_porcentajes_sugeridos: e.target.value })
                      }
                      placeholder="5,10,15,20"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Hasta 6 valores. Estos aparecen como botones rápidos en el modal de propina.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs">Abrir PDF automático al cerrar caja</Label>
                  <p className="text-[10px] text-muted-foreground">
                    Muestra el reporte para imprimir/descargar al cerrar el corte.
                  </p>
                </div>
                <Switch
                  checked={bizForm.descargar_pdf_corte_auto !== false}
                  onCheckedChange={(v) => setBizForm({ ...bizForm, descargar_pdf_corte_auto: v })}
                />
              </div>

              {/* === ASIGNACIÓN DE MESAS A MESEROS === */}
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-semibold">Asignación de mesas y notificaciones</p>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">
                      Activar asignación de mesas a meseros
                    </Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Si está apagado, todos los meseros ven todas las mesas y la mesa muestra
                      "Atiende: …" cuando alguien la toma. Si está encendido, cada mesa tiene un
                      mesero fijo y las solicitudes QR se rutean al mesero asignado.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.asignacion_mesas_activa === true}
                    onCheckedChange={(v) => setBizForm({ ...bizForm, asignacion_mesas_activa: v })}
                  />
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Label className="text-sm font-medium">
                      Silenciar notificaciones del administrador
                    </Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Recomendado: encendido. El administrador no escucha sonidos ni voz; sigue
                      viendo los badges e indicadores visuales.
                    </p>
                  </div>
                  <Switch
                    checked={bizForm.silenciar_notificaciones_admin !== false}
                    onCheckedChange={(v) =>
                      setBizForm({ ...bizForm, silenciar_notificaciones_admin: v })
                    }
                  />
                </div>
              </div>

              {/* === PEDIDOS DESDE PORTAL QR (Prompt 6C) ===
                  Solo visible con módulo de mesas. Desde DP-9.2 no depende de la asignación de
                  mesas: sin ella la cuenta es del mesero que la atiende. */}
              {showMesasTab && (
                <div className="border-t pt-4 space-y-3">
                  <p className="text-sm font-semibold">Pedidos desde Portal QR</p>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <Label className="text-sm font-medium">
                        Permitir que el comensal envíe pedidos desde el QR
                      </Label>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Si está activo, el comensal puede agregar productos a un carrito y enviar el
                        pedido a cocina. El cobro siempre se realiza en caja. Funciona con y sin
                        asignación de mesas.
                      </p>
                    </div>
                    <Switch
                      checked={bizForm.portal_qr_permitir_pedidos_cliente === true}
                      onCheckedChange={(v) =>
                        setBizForm({ ...bizForm, portal_qr_permitir_pedidos_cliente: v })
                      }
                    />
                  </div>
                </div>
              )}

              <Button onClick={saveBiz}>Guardar configuración</Button>
            </CardContent>
          </Card>

          {/* === ESTACIONES DE PREPARACIÓN (6A) ===
              UNA sola card que contiene:
              - switch para activar
              - explicación corta
              - ayuda expandible
              - CRUD de estaciones (solo si está activo)
              No se duplica el título ni el card. */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base font-heading flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-primary" />
                Estaciones de preparación
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permite separar pedidos por áreas como cocina, barra, postres, bebidas, etc.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium">Activar estaciones de preparación</Label>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Si está apagado, la cocina funciona como flujo normal. Si está encendido, cada
                    categoría puede asignarse a una estación y cada usuario de cocina puede ver solo
                    su estación.
                  </p>
                </div>
                <Switch
                  checked={bizForm.estaciones_preparacion_activas === true}
                  onCheckedChange={(v) => {
                    setBizForm({ ...bizForm, estaciones_preparacion_activas: v });
                  }}
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={saveBiz}>
                  Guardar
                </Button>
              </div>

              {/* Contenido expandible — solo se ve si el switch está encendido */}
              {bizForm.estaciones_preparacion_activas === true && (
                <div className="pt-3 border-t space-y-3">
                  <EstacionesAyuda />
                  <EstacionesPreparacionSection embedded />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Categorías de productos — fuente única para Recetas, Productos, Mesero y Portal QR */}
          <div className="mt-4">
            <CategoriasProductoSection />
          </div>

          {/* Unidades de medida — disponibles en Registrar compra y Registrar inventario existente */}
          <div className="mt-4">
            <UnidadesMedidaSection />
          </div>

          {/* Proveedores — administración CRUD básica para compras */}
          <div className="mt-4">
            <ProveedoresSection />
          </div>
        </TabsContent>

        <TabsContent value="usuarios">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-heading">Usuarios POS</CardTitle>
              <Button
                size="sm"
                onClick={() => {
                  setEditingUser(null);
                  setShowUserForm(true);
                }}
              >
                <Plus className="w-4 h-4 mr-1" />
                Nuevo usuario
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {usuarios.map((u) => {
                // F2: badge de estación para usuarios de cocina cuando estaciones están activas.
                const mostrarEstacionInfo =
                  cfg?.estaciones_preparacion_activas === true && u.rol === 'cocina';
                // Dot de color visible para mesero siempre; para cocina solo si estaciones activas.
                const mostrarColorDot =
                  u.rol === 'mesero' ||
                  (u.rol === 'cocina' && cfg?.estaciones_preparacion_activas === true);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {mostrarColorDot && (
                        <span
                          aria-hidden
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            background: u.color || '#94a3b8',
                            boxShadow: u.color ? `0 0 6px ${u.color}88` : 'none',
                          }}
                          title={u.color || 'Sin color'}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{u.nombre}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {ROLE_LABELS[u.rol]} · PIN: ••••
                        </p>
                        {/* F2: badge de estación para cocina */}
                        {mostrarEstacionInfo && (
                          <div className="mt-1">
                            {u.puede_ver_todas_estaciones ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border bg-primary/10 text-primary border-primary/30">
                                Todas las estaciones
                              </span>
                            ) : u.estacion_preparacion_id ? (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border"
                                style={{
                                  borderColor: (u.estacion_preparacion_color || '#94a3b8') + '66',
                                  color: u.estacion_preparacion_color || '#475569',
                                  background: (u.estacion_preparacion_color || '#94a3b8') + '15',
                                }}
                              >
                                {u.estacion_preparacion_nombre || 'Estación'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border bg-advertencia/10 text-advertencia border-advertencia/30">
                                Sin estación
                              </span>
                            )}
                          </div>
                        )}
                        {(u.telefono || u.correo) && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                            {u.telefono && (
                              <span className="inline-flex items-center gap-0.5">
                                <Phone className="w-2.5 h-2.5" />
                                {u.telefono}
                              </span>
                            )}
                            {u.correo && (
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <Mail className="w-2.5 h-2.5" />
                                {u.correo}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingUser(u);
                          setShowUserForm(true);
                        }}
                        title="Editar usuario / cambiar NIP"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteUser(u.id)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Desactivar usuario"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
              {usuarios.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Sin usuarios registrados
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {posUser?.rol === 'administrador' && (
          <TabsContent value="datos">
            <DatosSection />
          </TabsContent>
        )}

        {posUser?.rol === 'administrador' && (
          <TabsContent value="integraciones">
            <IntegracionesRespaldos />
          </TabsContent>
        )}

        {posUser?.rol === 'administrador' && (
          <TabsContent value="mantenimiento">
            <ReiniciarSistemaSection />
          </TabsContent>
        )}

        {showMesasTab && (
          <TabsContent value="mesas">
            <Card>
              <CardHeader className="flex flex-col gap-3">
                <div className="flex flex-row items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base font-heading">Mapa de mesas</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Arrastra cada mesa para colocarla. Click para editar.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {puedeEliminarMesas && mesas.length > 0 && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setShowEliminarMesas(true)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Eliminar todas
                      </Button>
                    )}
                    <Button size="sm" onClick={openNew}>
                      <Plus className="w-4 h-4 mr-1" />
                      Nueva mesa
                    </Button>
                  </div>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {zonasDelEditor.map((z) => (
                    <button
                      key={z}
                      onClick={() => setZonaFiltro(z)}
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium ${zonaFiltro === z ? 'bg-primary text-primario-texto' : 'bg-superficie border text-muted-foreground'}`}
                    >
                      {z}{' '}
                      <span className="opacity-60">
                        ({cargandoMesas ? '…' : mesasDelPlano(mesasActivas, z).length})
                      </span>
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                {isMobile ? (
                  <>
                    <MesaListMobile
                      mesas={mesasFiltradas}
                      cargando={cargandoMesas}
                      onEdit={(m) => {
                        setEditingMesa(m);
                        setShowMesaDialog(true);
                      }}
                      onReorder={handleReorder}
                    />
                    <p className="text-xs text-muted-foreground mt-3">
                      En móvil puedes editar y reordenar las mesas. Para usar el mapa libre con drag
                      & drop, abre la app en computadora o tablet.
                    </p>
                  </>
                ) : (
                  <>
                    <MesaMapEditor
                      mesas={mesasFiltradas}
                      cargando={cargandoMesas}
                      selectedId={editingMesa?.id}
                      onMesaClick={(m) => {
                        setEditingMesa(m);
                        setShowMesaDialog(true);
                      }}
                      onPositionChange={handlePositionChange}
                      onCreateFirst={openNew}
                    />
                    <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                      <Save className="w-3 h-3" />
                      Las posiciones se guardan automáticamente al soltar.
                    </p>
                  </>
                )}
                {mesasDesactivadas.length > 0 && (
                  <div className="mt-4 rounded-lg border p-3" aria-label="Mesas desactivadas">
                    <p className="text-sm font-semibold">
                      Mesas desactivadas ({mesasDesactivadas.length})
                    </p>
                    <p className="text-xs text-muted-foreground mb-2">
                      No aparecen en el mapa ni con los meseros. Su historial se conserva.
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {mesasDesactivadas.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                          <span>
                            Mesa {m.numero}
                            {m.nombre ? ` · ${m.nombre}` : ''} · {m.zona || 'Interior'}
                          </span>
                          <Button size="sm" variant="outline" onClick={() => reactivarMesa(m)}>
                            Reactivar
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* User Form Dialog — crear/editar usuario POS (con NIP, contacto, color) */}
      <UsuarioPOSDialog
        open={showUserForm}
        user={editingUser}
        onClose={() => {
          setShowUserForm(false);
          setEditingUser(null);
        }}
        onSave={handleSaveUser}
      />

      {/* Eliminar mesas demo Dialog */}
      <Dialog open={showEliminarMesas} onOpenChange={setShowEliminarMesas}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Eliminar mesas demo
            </DialogTitle>
          </DialogHeader>
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm">
            <p className="font-semibold mb-2">
              Esto eliminará las mesas actuales para que puedas crear el mapa desde cero. ¿Seguro?
            </p>
            <p className="text-xs text-muted-foreground">
              No se borrarán: ventas, productos, recetas, inventario, usuarios ni configuración.
              Solo las mesas.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEliminarMesas(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={eliminando} onClick={eliminarMesasDemo}>
              {eliminando ? 'Eliminando...' : 'Sí, eliminar todas'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mesa Edit Dialog (crear/editar) */}
      <MesaEditDialog
        open={showMesaDialog}
        mesa={editingMesa}
        zonas={zonasDelEditor}
        onClose={() => {
          setShowMesaDialog(false);
          setEditingMesa(null);
        }}
        onSave={handleSaveMesa}
        onDelete={handleDeleteMesa}
      />
=======
      <PageHeader title="Configuración" description={tituloDeLosAjustes(cfg?.nombre_negocio)} />
      {isMobile ? (
        seccion === null ? (
          lista
        ) : (
          pagina
        )
      ) : (
        <div className="flex items-start gap-6">
          <div className="w-60 shrink-0">{lista}</div>
          {pagina}
        </div>
      )}
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
    </div>
  );
}
