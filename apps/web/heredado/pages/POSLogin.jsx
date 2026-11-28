'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from '@/enrutado';
import { api } from '@/api/cliente';
import { usePOSAuth } from '@/lib/POSAuthContext';
import { useConfig } from '@/lib/ConfigContext';
import { ROLE_LABELS } from '@/lib/constants';
import { inicioDeLaSesion } from '@/lib/packageConfig';
import { hasPermission } from '@/lib/permissions';
import { Delete, User, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import LoginBrandColors from '@/components/common/LoginBrandColors';
import { MarcaMorphiq } from '~/marca/MarcaMorphiq';
import {
  MARCA_DE_PLATAFORMA,
  NOMBRE_DEL_SISTEMA,
  nombreVisibleDelNegocio,
  nombreVisibleDelSistema,
} from '~/marca/nombre-visible';
import { sonarAntesDeIrse } from '~/sonidos/gestor';

export default function POSLogin() {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [usuarios, setUsuarios] = useState([]);
  // 6A.3: distinguir "todavía cargando" de "ya cargó y está vacío" para
  // no mostrar "Sin usuarios activos" antes del primer fetch en móvil.
  const [usuariosCargando, setUsuariosCargando] = useState(true);
  const [usuariosError, setUsuariosError] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [vistaDeAcceso, setVistaDeAcceso] = useState('');
  const { login, posUser } = usePOSAuth();
  const { config } = useConfig();
  const navigate = useNavigate();
  const hiddenInputRef = useRef(null);

  // Cada negocio abre donde le toca: el mapa de mesas en un restaurante, el
  // cobro en una tiendita, la agenda en una estética. Lo decide la plantilla y
  // el rol, no una tabla aparte que no conoce los modelos.
  //
  // Esto es para quien llega aquí CON la sesión abierta. Al teclear el PIN manda
  // `tryLogin`, que recarga la página entera; si este efecto navegaba también, lo hacía
  // con la configuración de la pantalla de acceso —sin sesión es la de omisión, `tienda`—
  // y la cocina, la caja y la mesera del restaurante rebotaban entre `/abarrotes/cobrar` y
  // el mapa de mesas mientras llegaba la recarga; con la red del preview, la cocina se
  // quedó en abarrotes (cierre del 21-10). La plantilla es la de la sesión, del servidor.
  const entrandoConPin = useRef(false);
  useEffect(() => {
    if (!posUser || entrandoConPin.current) return;
    navigate(inicioDeLaSesion(posUser.rol, posUser.paquete ?? config?.paquete_modo, hasPermission), {
      replace: true,
    });
  }, [posUser, navigate, config?.paquete_modo]);

  // Carga la lista de usuarios activos para el panel inferior.
  // 6A.3: reintento ligero si la primera carga falla (móvil con red lenta).
  //
  // Aquí NO se llama a `ensureDefaultAdmin()`. Creaba un administrador con PIN
  // `1234` desde el navegador si la plantilla estaba vacía: un alta de
  // credenciales que puede disparar cualquiera que abra la página. El primer
  // acceso lo da `pnpm db:bootstrap`, del lado del servidor (E2-3).
  const cargarUsuarios = useCallback(async () => {
    setUsuariosCargando(true);
    setUsuariosError(false);
    try {
      const list = await api.auth.usuarios();
      const disponibles = Array.isArray(list) ? list : [];
      setUsuarios(disponibles);
      const equipo = disponibles.filter((u) => u.esDuenoGeneral);
      if (equipo.length === 1) setSelectedUser((actual) => actual ?? equipo[0]);
      setUsuariosError(false);
    } catch (err) {
      console.error('[POSLogin] cargar usuarios:', err);
      setUsuariosError(true);
    } finally {
      setUsuariosCargando(false);
    }
  }, []);

  useEffect(() => {
    // Con la sesión ya puesta la pantalla va de salida (el efecto de arriba navega): pedir otra
    // vez la lista sólo gasta el cupo de `/api/auth/empleados`, que es por red y lo comparten
    // todos los aparatos del restaurante (21-10).
    if (posUser) return undefined;
    let cancelled = false;
    (async () => {
      if (cancelled) return;
      await cargarUsuarios();
    })();
    return () => {
      cancelled = true;
    };
  }, [cargarUsuarios]);

  // El aviso de «sigues usando el PIN 1234» desaparece: dependía de leer los
  // PIN desde el cliente. Con el hash en la base el navegador no puede saberlo,
  // y mandarle una pista sobre la credencial sería reabrir el mismo agujero.
  const usingDefaultPin = false;

  // Foco persistente
  useEffect(() => {
    hiddenInputRef.current?.focus();
  }, [selectedUser]);

  // ── LO ÚNICO QUE CAMBIA DE ESTA PANTALLA, Y NO SE NEGOCIA ────────────────
  // Antes esto era `usuarios.find(u => u.pin === pinToUse)`: los PIN de toda
  // la plantilla descargados al navegador y comparados ahí. Es el defecto
  // D-01. Ahora el PIN viaja al servidor, que lo verifica con Argon2id y
  // pimienta contra un hash que no sale de la base, cuenta los intentos
  // fallidos y bloquea.
  //
  // Consecuencia visible, y hay que decirla: el servidor necesita saber DE
  // QUIÉN es el PIN. Probarlo contra cada empleado sería el barrido que el
  // límite por IP existe para frenar, así que hay que tocar el nombre antes de
  // teclear. Cuando el negocio tiene una sola persona dada de alta, se
  // selecciona sola y el flujo queda idéntico al suyo.
  const tryLogin = async (pinToUse) => {
    if (!pinToUse || pinToUse.length < 4) return;
    const quien = selectedUser ?? (usuarios.length === 1 ? usuarios[0] : null);
    if (!quien) {
      toast.error('Toca tu nombre para entrar');
      setPin('');
      return;
    }
    setLoading(true);
    try {
      await api.auth.entrar({ id: quien.id, pin: pinToUse });
      const entrado = await api.auth.me();
      // DP-11.3: suena la entrada ANTES de cambiar la sesión: al cambiarla, la pantalla ya navega
      // sola, y la recarga de abajo llegaría encima (dos navegaciones). La recarga corta el audio.
      await sonarAntesDeIrse('entrar');
      entrandoConPin.current = true;
      login(entrado);
      toast.success(`Bienvenido, ${entrado.nombre}`);
      // Recarga el árbol del servidor con la cookie recién emitida; sus proveedores
      // y su configuración no deben conservar la versión anterior al PIN.
      window.location.replace(inicioDeLaSesion(entrado.rol, entrado.paquete ?? config?.paquete_modo, hasPermission));
    } catch (err) {
      entrandoConPin.current = false;
      // El servidor ya decidió qué se puede decir: PIN incorrecto, demasiados
      // intentos, o el bloqueo con sus minutos. Aquí no se reinterpreta.
      toast.error(err?.message || 'PIN incorrecto');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pin.length === 4) tryLogin(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const handleKey = (key) => {
    if (loading) return;
    if (pin.length < 4) setPin((p) => p + key);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (loading) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (pin.length < 4) setPin((p) => p + e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPin((p) => p.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (pin.length >= 4) tryLogin(pin);
      } else if (e.key === 'Escape') {
        setPin('');
        setSelectedUser(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, loading, usuarios, selectedUser]);

  // Llegó aquí porque el restaurante entró o salió del modo presentación (21-10): se dice por
  // qué, una vez, y se limpia la dirección para que recargar no lo repita.
  useEffect(() => {
    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get('aviso') !== 'presentacion') return;
    toast.info('El restaurante cambió de modo presentación. Entra con tu PIN para continuar.');
    parametros.delete('aviso');
    const resto = parametros.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${resto ? `?${resto}` : ''}`);
  }, []);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  const sistema = nombreVisibleDelSistema(config.nombre_sistema);

  // Una entrada para el equipo y las demostraciones. El servidor delimita la lista;
  // elegir un modelo sólo filtra las tarjetas, nunca concede permisos.
  const negociosServidos = [...new Set(usuarios.map((u) => u.negocioSlug).filter(Boolean))];
  const variosNegocios = negociosServidos.length > 1;
  const generales = usuarios.filter((u) => u.esDuenoGeneral);
  const vista = vistaDeAcceso || (generales.length ? 'equipo' : negociosServidos[0] || '');
  const visibles = !variosNegocios ? usuarios : vista === 'equipo'
    ? generales : usuarios.filter((u) => u.negocioSlug === vista && !u.esDuenoGeneral);
  // El nombre se IMPRIME sin el prefijo con que nace una demostración («Demo del acople · …»):
  // el dato queda como está en la base, lo que se lee en pantalla no.
  const nombreDelNegocio = nombreVisibleDelNegocio(usuarios[0]?.negocio || config.nombre_negocio);
  // Sin un negocio propio, el título es el del producto —«Morphiq POS»—, no sólo la marca.
  const negocio =
    variosNegocios || nombreDelNegocio === MARCA_DE_PLATAFORMA ? NOMBRE_DEL_SISTEMA : nombreDelNegocio;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#04070f] via-[#0a1428] to-[#0b1d3a] relative overflow-hidden">
      {/* Aplica color_primario/color_acento como CSS vars en <html>. */}
      <LoginBrandColors />

      {/* Glow decorativo — usa la paleta de marca dinámica.
          El fondo base siempre es oscuro/premium; solo cambian los tonos del glow. */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full blur-[120px]"
          style={{ background: 'var(--brand-primary-glow, rgba(37, 99, 235, 0.20))' }}
        />
        <div
          className="absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full blur-[140px] opacity-80"
          style={{ background: 'var(--brand-accent-glow, rgba(56, 189, 248, 0.18))' }}
        />
        {config.background_logo_url && (
          /* Marca de agua decorativa: más visible que antes (0.04 → 0.10)
             con un leve drop-shadow tintado de la marca para que se note
             como elemento premium sin competir con el logo principal. */
          <img
            src={config.background_logo_url}
            alt=""
            aria-hidden
            className="absolute right-[-10%] bottom-[-10%] w-[55vw] max-w-[700px] select-none brand-watermark"
            style={{
              opacity: 0.1,
              filter: 'drop-shadow(0 0 30px var(--brand-primary-glow, rgba(59,130,246,0.35)))',
              mixBlendMode: 'screen',
            }}
          />
        )}
      </div>

      {/* Hidden input */}
      <input
        ref={hiddenInputRef}
        type="password"
        inputMode="numeric"
        autoFocus
        value={pin}
        onChange={(e) => {
          if (!loading) setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
        }}
        className="sr-only"
        aria-label="PIN"
      />

      {/* HEADER central: logo + nombre + PIN + keypad */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 relative z-10">
        {/* Logo grande sin caja — drop-shadow usa color primario dinámico */}
        {config.logo_url ? (
          <img
            src={config.logo_url}
            alt={negocio}
            className="w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44 object-contain mb-4"
            style={{
              filter: 'drop-shadow(0 0 30px var(--brand-primary-glow, rgba(59,130,246,0.45)))',
            }}
          />
        ) : (
          <div
            className="w-28 h-28 mb-4 rounded-2xl flex items-center justify-center text-5xl font-bold text-primario-texto/80"
            style={{ background: 'var(--brand-primary-soft, rgba(37,99,235,0.20))' }}
          >
            M
          </div>
        )}

        <h1 className="text-3xl sm:text-4xl font-heading font-black text-primario-texto tracking-wide text-center">
          {negocio}
        </h1>
        <p className="text-primario-texto/60 text-sm mt-1 tracking-wider uppercase">{variosNegocios ? 'Sistema maestro · demostración' : sistema}</p>

        {selectedUser && (
          <p
            className="mt-3 px-3 py-1 rounded-full border text-primario-texto/90 text-xs font-medium"
            style={{
              background: 'var(--brand-accent-soft, rgba(56,189,248,0.15))',
              borderColor: 'var(--brand-accent, rgba(96,165,250,0.4))',
            }}
          >
            Iniciando como: {selectedUser.nombre}
            {variosNegocios && selectedUser.negocio && !selectedUser.esDuenoGeneral ? ` · ${nombreVisibleDelNegocio(selectedUser.negocio)}` : ''}
          </p>
        )}

        {/* PIN dots — usa color de acento dinámico */}
        <div className="flex justify-center gap-3 mt-6 mb-5">
          {[0, 1, 2, 3].map((i) => {
            const filled = i < pin.length;
            return (
              <div
                key={i}
                className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${filled ? 'scale-110' : ''}`}
                style={
                  filled
                    ? {
                        background: 'var(--brand-accent, #60a5fa)',
                        borderColor: 'var(--brand-accent, #60a5fa)',
                        boxShadow: '0 0 12px var(--brand-accent-glow, rgba(96,165,250,0.8))',
                      }
                    : {
                        borderColor: 'rgba(255,255,255,0.2)',
                        background: 'transparent',
                      }
                }
              />
            );
          })}
        </div>

        {/* Keypad — hover/border usan acento dinámico. DP-11.3: suena con el sonido de teclado. */}
        <div data-sonido="tecla" className="grid grid-cols-3 gap-2.5 w-full max-w-[280px]">
          {keys.map((key, idx) =>
            key === '' ? (
              <div key={idx} />
            ) : key === '⌫' ? (
              <button
                key={idx}
                onClick={() => setPin((p) => p.slice(0, -1))}
                aria-label="Borrar un dígito"
                disabled={loading}
                className="keypad-btn h-14 sm:h-16 rounded-xl bg-primario-texto/5 border border-primario-texto/10 text-primario-texto active:scale-95 transition-all flex items-center justify-center backdrop-blur-sm"
              >
                <Delete className="w-5 h-5" />
              </button>
            ) : (
              <button
                key={idx}
                onClick={() => handleKey(key)}
                disabled={loading}
                className="keypad-btn h-14 sm:h-16 rounded-xl bg-primario-texto/5 border border-primario-texto/10 text-primario-texto text-xl sm:text-2xl font-heading font-medium active:scale-95 transition-all backdrop-blur-sm"
              >
                {key}
              </button>
            ),
          )}
        </div>
        {/* Hover dinámico para keypad sin necesidad de Tailwind plugin */}
        <style>{`
          .keypad-btn:hover {
            background: var(--brand-accent-soft, rgba(59,130,246,0.18));
            border-color: var(--brand-accent, rgba(96,165,250,0.4));
          }
        `}</style>

<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
        <p className="text-center text-primario-texto/40 text-[11px] mt-4">
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
        <p className="text-center text-lateral-texto/40 text-[11px] mt-4">
=======
        <p className="text-center text-lateral-texto/60 text-[11px] mt-4">
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
          Selecciona tu nombre e ingresa tu PIN
        </p>

        {/* La firma de la plataforma: la palabra Morphiq mientras no exista el logo oficial
            (`~/marca/logo`). La variante lleva sus propios espacios y colores. */}
        <MarcaMorphiq variante="acceso" nombre={config.platform_brand} />

        {/* Banner discreto: el admin sigue usando PIN default. */}
        {usingDefaultPin && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-advertencia/40 bg-advertencia/10 text-advertencia text-[11px]">
            <ShieldAlert className="w-3.5 h-3.5" />
            Por seguridad, cambia el PIN del administrador inicial (1234) en Configuración.
          </div>
        )}
      </div>

      {/* USUARIOS abajo, full-width */}
      <div className="relative z-10 border-t border-primario-texto/10 bg-velo backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <p className="text-primario-texto/60 text-[10px] uppercase tracking-widest mb-2 text-center sm:text-left">
            {variosNegocios
              ? 'Equipo Morphiq y usuarios de demostración'
              : 'Usuarios disponibles'}
          </p>
          {variosNegocios && (
            <div className="mb-4 flex flex-col gap-2 text-sm text-primario-texto">
              <label htmlFor="vista-de-acceso">Elige tu acceso</label>
              <select
                id="vista-de-acceso"
                value={vista}
                onChange={(e) => {
                  setVistaDeAcceso(e.target.value);
                  setSelectedUser(null);
                  setPin('');
                }}
                className="rounded-lg border border-primario-texto/20 bg-sidebar text-sidebar-foreground p-3"
              >
                {generales.length > 0 && <option value="equipo">Equipo Morphiq · dueño general</option>}
                {negociosServidos.map((slug) => (
                  <option key={slug} value={slug}>{nombreVisibleDelNegocio(usuarios.find((u) => u.negocioSlug === slug)?.negocio)}</option>
                ))}
              </select>
              <p className="text-primario-texto/60 text-xs">Entra como dueño general para recorrer todos los modelos, o elige una demostración para probar sus puestos.</p>
            </div>
          )}
          {usuariosCargando ? (
            <div className="flex items-center justify-center gap-2 py-6 text-primario-texto/60 text-sm">
              <div className="w-4 h-4 border-2 border-primario-texto/20 border-t-primario-texto/80 rounded-full animate-spin" />
              <span>Cargando usuarios…</span>
            </div>
          ) : usuariosError ? (
            <div className="flex flex-col items-center gap-2 py-5 text-primario-texto/60 text-sm">
              <p>No pudimos cargar los usuarios.</p>
              <button
                type="button"
                onClick={cargarUsuarios}
                className="px-3 py-1.5 rounded-lg bg-primario-texto/10 border border-primario-texto/20 text-primario-texto text-xs hover:bg-primario-texto/20"
              >
                Reintentar
              </button>
            </div>
          ) : !Array.isArray(usuarios) || usuarios.length === 0 ? (
            <div className="text-center py-6 text-primario-texto/40 text-sm">
              Sin usuarios activos. Crea uno desde Configuración.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5">
              {visibles.map((u) => {
                const active = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => {
                      setSelectedUser(u);
                      setPin('');
                      hiddenInputRef.current?.focus();
                    }}
                    className="user-tile group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all bg-primario-texto/5 border-primario-texto/10"
                    data-active={active ? 'true' : 'false'}
                    style={
                      active
                        ? {
                            background: 'var(--brand-accent-soft, rgba(59,130,246,0.2))',
                            borderColor: 'var(--brand-accent, #60a5fa)',
                            boxShadow:
                              '0 0 0 2px var(--brand-accent-soft, rgba(96,165,250,0.4)), 0 0 20px var(--brand-accent-glow, rgba(59,130,246,0.35))',
                          }
                        : undefined
                    }
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-primario-texto"
                      style={{
                        background: active
                          ? 'var(--brand-accent, #3b82f6)'
                          : 'rgba(255,255,255,0.10)',
                      }}
                    >
                      {u.nombre?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 w-full text-center">
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
                      <p className="text-primario-texto text-xs font-medium truncate">{u.nombre}</p>
                      <p className="text-primario-texto/50 text-[10px] truncate">
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
                      <p className="text-lateral-texto text-xs font-medium truncate">{u.nombre}</p>
                      <p className="text-lateral-texto/50 text-[10px] truncate">
=======
                      <p className="text-lateral-texto text-xs font-medium truncate">{u.nombre}</p>
                      <p className="text-lateral-texto/70 text-[10px] truncate">
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
                        {/* El rol como lo llama SU giro —la estilista no es «Mesero»—;
                            lo rotula el servidor con el vocabulario del negocio. */}
                        {u.etiqueta || ROLE_LABELS[u.rol]}
                      </p>
                      {/* Con varios negocios en un despliegue, el rol no basta:
                          hay un dueño en cada uno. El negocio va en la tarjeta
                          porque es lo que se elige al tocarla. */}
                      {variosNegocios && u.negocio && !u.esDuenoGeneral && (
                        <p
                          className="text-[9px] truncate mt-0.5"
                          style={{ color: 'var(--brand-accent, #60a5fa)' }}
                        >
                          {nombreVisibleDelNegocio(u.negocio)}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <style>{`
          .user-tile[data-active="false"]:hover {
            background: var(--brand-accent-soft, rgba(59,130,246,0.12));
            border-color: var(--brand-accent, rgba(96,165,250,0.3));
          }
        `}</style>
      </div>
    </div>
  );
}
