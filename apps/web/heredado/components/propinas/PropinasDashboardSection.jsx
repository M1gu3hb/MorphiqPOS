'use client';
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/cliente';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart, Wallet, Award, ChevronRight, History } from 'lucide-react';
import { formatCurrency } from '@/utils/financialUtils';
import { Aviso } from '@morphiqpos/ui/sistema';
import LiquidarPropinasDialog from '@/components/propinas/LiquidarPropinasDialog';
import { Link } from '@/enrutado';
import { useIsDark } from '@/lib/ThemeContext';
import { useConfig } from '@/lib/ConfigContext';
import { repartoDePropinasSeEnseña } from '@/utils/tipsUtils';
import { claves } from '~/cliente/claves-de-consulta';
import { invocarComando } from '~/cliente/api';
import {
  peticionesDelDashboard,
  resumenDelDashboard,
} from '~/registros/propinas-del-dashboard';

/**
 * Sección de propinas para el Dashboard.
 *
 * Las cifras las suma el SERVIDOR (`propinas.del_rango`, el mismo comando que Registros): antes se
 * leían las últimas 2 000 ventas y se sumaba aquí, y pasado el tope las propinas viejas desaparecían
 * sin aviso. Lo que se pide y cómo se arma cada cifra vive en `~/registros/propinas-del-dashboard`.
 * Dark-aware: en modo oscuro adopta paleta rosa profunda en lugar de bg claro.
 * Respeta colorear_importes_monetarios para importes en MetricMini.
 */
export default function PropinasDashboardSection() {
  const [showLiquidar, setShowLiquidar] = useState(false);
  const isDark = useIsDark();
  const { config } = useConfig();
  const colorize = config?.colorear_importes_monetarios !== false;
  const puedeRepartir = repartoDePropinasSeEnseña(config);

  // La clave conserva su nombre: Caja y la liquidación la invalidan al cobrar y al liquidar.
  const peticiones = peticionesDelDashboard();
  const { data: respuestas, isError } = useQuery({
    queryKey: ['propinas_dashboard_ventas', peticiones],
    queryFn: async ({ signal }) => {
      const [hoy, semana, anio] = await Promise.all([
        invocarComando('/api/propinas/del-rango', peticiones.hoy, { signal }),
        invocarComando('/api/propinas/del-rango', peticiones.semana, { signal }),
        invocarComando('/api/propinas/del-rango', peticiones.anio, { signal }),
      ]);
      return { hoy, semana, anio };
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const { data: meseros = [] } = useQuery({
    queryKey: claves.usuarios.activos(),
    queryFn: () => api.entidades.UsuarioPOS.filter({ activo: true }),
    initialData: [],
  });

  const stats = useMemo(
    () => (respuestas ? resumenDelDashboard(respuestas) : null),
    [respuestas],
  );

  if (isError && !stats) {
    return (
      <Aviso tono="atencion" titulo="No se pudieron leer las propinas">
        Abre el Dashboard otra vez para reintentar. Las propinas siguen en Registros.
      </Aviso>
    );
  }
  if (!stats?.hayPropinas) return null;


  // Paleta principal de la card. En light: rosa pálido elegante.
  // En dark: rosa profundo legible.
  const cardBg = isDark
    ? 'linear-gradient(135deg, #1f0d12 0%, #2c1019 100%)'
    : 'linear-gradient(135deg, #fff5f7 0%, #fef2f5 100%)';
  const cardShadow = isDark
    ? '0 1px 0 rgba(255,255,255,0.06) inset, 0 8px 20px rgba(244,63,94,0.18)'
    : '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 20px rgba(244,63,94,0.08)';
  const cardBorder = isDark ? 'border-peligro/80' : 'border-peligro/60';

  return (
    <>
      <Card
        className={`premium-sheen border-2 ${cardBorder}`}
        style={{ background: cardBg, boxShadow: cardShadow }}
      >
        <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-sm font-heading flex items-center gap-2">
            <Heart className="w-4 h-4 text-peligro" />
            Propinas
          </CardTitle>
          <div className="flex gap-1.5 flex-wrap">
            <Link to="/registros?tab=propinas">
              <Button size="sm" variant="ghost" className="text-xs h-8">
                <History className="w-3.5 h-3.5 mr-1" /> Ver más
              </Button>
            </Link>
            {puedeRepartir ? (
              <Button
                size="sm"
                onClick={() => setShowLiquidar(true)}
                className="text-xs h-8 text-exito-texto"
                style={{
                  background: 'linear-gradient(135deg, hsl(152,60%,40%) 0%, hsl(152,60%,32%) 100%)',
                }}
                disabled={stats.totalPendientes <= 0}
              >
                <Wallet className="w-3.5 h-3.5 mr-1" /> Liquidar
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <MetricMini
              label="Hoy"
              value={stats.propinasHoy}
              color="rose"
              isDark={isDark}
              colorize={colorize}
            />
            <MetricMini
              label="Esta semana"
              value={stats.propinasSemana}
              color="rose"
              isDark={isDark}
              colorize={colorize}
            />
            <MetricMini
              label="Pendientes"
              value={stats.totalPendientes}
              color="amber"
              highlight
              isDark={isDark}
              colorize={colorize}
            />
            <MetricMini
              label="Liquidadas"
              value={stats.totalLiquidadas}
              color="emerald"
              isDark={isDark}
              colorize={colorize}
            />
            <div
              className={`col-span-2 lg:col-span-1 rounded-xl border p-3 ${
                isDark ? 'bg-peligro/50 border-peligro' : 'bg-superficie/70 border-peligro/60'
              }`}
            >
              <p className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground flex items-center gap-1">
                <Award className="w-3 h-3" /> Mesero top (semana)
              </p>
              {stats.topMesero ? (
                <>
                  <p className="font-heading font-bold text-sm truncate mt-1">
                    {stats.topMesero.mesero_nombre}
                  </p>
                  <p
                    className={`font-bold text-sm ${
                      colorize ? (isDark ? 'text-peligro' : 'text-peligro') : 'text-foreground'
                    }`}
                  >
                    {formatCurrency(stats.topMesero.total)}
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">—</p>
              )}
            </div>
          </div>

          {stats.totalPendientes > 0 && (
            <div
              className={`mt-3 px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                isDark
                  ? 'bg-advertencia/60 border-advertencia text-advertencia'
                  : 'bg-advertencia/10 border-advertencia/30 text-advertencia'
              }`}
            >
              <span>
                Hay {formatCurrency(stats.totalPendientes)} de propinas pendientes por liquidar.
              </span>
              <Link
                to="/registros?tab=propinas"
                className="font-semibold flex items-center gap-1 shrink-0"
              >
                Ver detalle <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {puedeRepartir ? (
        <LiquidarPropinasDialog
          open={showLiquidar}
          onClose={() => setShowLiquidar(false)}
          meseros={meseros}
          rangoInicial="week"
        />
      ) : null}
    </>
  );
}

function MetricMini({ label, value, color, highlight, isDark, colorize = true }) {
  const palette = {
    rose: isDark
      ? { text: 'text-peligro', bg: 'bg-peligro/50', border: 'border-peligro' }
      : { text: 'text-peligro', bg: 'bg-superficie/70', border: 'border-peligro/60' },
    amber: isDark
      ? { text: 'text-advertencia', bg: 'bg-advertencia/50', border: 'border-advertencia' }
      : { text: 'text-advertencia', bg: 'bg-superficie/70', border: 'border-advertencia/60' },
    emerald: isDark
      ? { text: 'text-exito', bg: 'bg-exito/50', border: 'border-exito' }
      : { text: 'text-exito', bg: 'bg-superficie/70', border: 'border-exito/60' },
  }[color] || { text: 'text-foreground', bg: 'bg-card', border: 'border-border' };
  const ring = highlight ? (isDark ? 'ring-2 ring-advertencia/70' : 'ring-2 ring-advertencia/40') : '';
  // Si colorize=false, el monto va neutro (foreground); el fondo y borde de
  // identidad del estado SE MANTIENEN para distinguir tarjetas.
  const valueClass = colorize ? palette.text : 'text-foreground';
  return (
    <div className={`rounded-xl ${palette.bg} border ${palette.border} p-3 ${ring}`}>
      <p className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground">
        {label}
      </p>
      <p className={`font-heading font-black text-lg mt-1 ${valueClass}`}>
        {formatCurrency(value || 0)}
      </p>
    </div>
  );
}
