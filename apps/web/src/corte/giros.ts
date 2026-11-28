import { seccionesExtraDelDia } from './del-dia.ts';
import {
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
  CANAL,
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
=======
  ajustesDeCaja,
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
  arqueo,
  cascada,
  comprasYGastosPagadosDeLaCaja,
  centavos,
  comisionDeTerminal,
  datosDelCorte,
  dinero,
  folioDe,
  gastos,
  hora,
  insumosConsumidos,
  esCritica,
  inventarioBajo,
  metodosConPropina,
  nombreDeArchivo,
  porcentaje,
  productosVendidos,
  resumenFinanciero,
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
  tasaEnPalabras,
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
=======
  tituloDelResumen,
  ventasDelDia,
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
  tablaSiHay,
  tasaEnPalabras,
  texto,
  totalDePropinas,
  type Columna,
  type DocumentoDelCorte,
  type ExtrasDelServidor,
  type HojaDelServidor,
  type Seccion,
  type Valor,
} from './hoja.ts';
import { cancelaciones } from './cancelaciones.ts';
import { ventasPorCanal } from './por-canal.ts';
import { retirosConPin } from './retiros-con-pin.ts';
import { opcionesVendidas } from './opciones-vendidas.ts';
import { pagosUnoPorUno } from './pagos-uno-por-uno.ts';
import { devolucionesDelDia } from './devoluciones.ts';
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
import { corteDeFerreteria, corteDeTienda } from './giros-mostrador.ts';
import { corteDeEstetica } from './giros-salon.ts';
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
=======
import { seccionesDeDescuentos } from './descuentos.ts';
import type { DescuentosLeidos } from '~/corte-heredado/descuentos-del-corte';
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba

/**
 * LOS CINCO CORTES, cada uno con SU contenido (C.6 de la 2.4).
 *
 * Cada función sigue, en orden, el §9.3 de su `02-DINERO-Y-CAJA.md`. Lo que se repite vive
 * en `hoja.ts`; aquí está lo que cada giro pregunta y en qué orden lo lee quien cierra:
 *   · restaurante — ¿cuadró la caja, y cuánto le toca a cada mesero?
 *   · cafetería   — ¿cuadró, cuánto se fue en leche, café y vaso, y cuánto hay en el bote?
 *   · tienda      — ¿cuadró, de dónde salió el esperado y cómo va el fiado?
 *   · ferretería  — ¿cuadró, y cuánto salió hoy sin cobrarse?
 *   · estética    — ¿cuadró, cuánto le toca a cada profesional y cómo viene mañana?
 */

type Extras<P extends ExtrasDelServidor['plantilla']> = Extract<
  ExtrasDelServidor,
  { plantilla: P }
>;

function documento(
  hoja: HojaDelServidor,
  titulo: string,
  secciones: readonly Seccion[],
  firmaDeCaja = 'Responsable de caja',
): DocumentoDelCorte {
  const folio = folioDe(hoja.sesion);
  return {
    titulo,
    negocio: hoja.negocio,
    folio,
    secciones,
    firmaDeCaja,
    responsable: hoja.sesion.cerro,
    nombreDeArchivo: nombreDeArchivo(hoja.negocio.nombre, titulo, folio),
  };
}

/**
 * DP-21 · Bloque 20 · La comisión de la terminal que se escribe en Configuración → Caja: con tasa
 * y cobros con tarjeta, entra al resumen como gasto ESTIMADO y baja la utilidad neta; sin tasa o sin
 * tarjeta, no sale (ninguna sección en cero).
 */
function comisionEstimada(
  hoja: HojaDelServidor,
): readonly { readonly etiqueta: string; readonly centavos: number }[] {
  const tasa = hoja.negocio.comisionTerminalBp;
  const comision = comisionDeTerminal(hoja);
  if (tasa === null || comision === null || comision === 0) return [];
  return [
    { etiqueta: `Comisión de la terminal, estimada (${tasaEnPalabras(tasa)})`, centavos: comision },
  ];
}

// ── Restaurante ─────────────────────────────────────────────────────────────

export function corteDeRestaurante(
  hoja: HojaDelServidor,
<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
  extras: Extras<'restaurante'>,
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
  extras: ExtrasDelServidor,
=======
  extras: ExtrasDelServidor,
  descuentos: DescuentosLeidos | null = null,
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
): DocumentoDelCorte {
  const propinas = totalDePropinas(hoja);
  const ventas = centavos(hoja.resumen.totalCentavos);
  const seccionesDePropina: Seccion[] =
    propinas === 0
      ? []
      : [
          {
            tipo: 'celdas',
            titulo: 'Propinas',
            celdas: [
              { etiqueta: 'Total propinas', valor: dinero(propinas), fuerte: true },
              { etiqueta: 'Ventas reales sin propina', valor: dinero(ventas) },
              {
                etiqueta: 'Total cobrado con propina',
                valor: dinero(ventas + propinas),
                fuerte: true,
              },
            ],
          },
          ...tablaSiHay({
            tipo: 'tabla',
            titulo: 'Propinas por mesero',
            columnas: [
              { titulo: 'Mesero' },
              { titulo: 'Cuentas', numerica: true },
              { titulo: 'Propinas', numerica: true },
            ],
            filas: extras.propinasPorMesero.map((m) => [
              texto(m.mesero ?? 'Sin mesero'),
              texto(m.cuentas),
              dinero(m.propinaCentavos),
            ]),
          }),
        ];
  return documento(hoja, 'CORTE DE CAJA', [
    datosDelCorte(hoja, 'Cierre diario'),
    ...arqueo(hoja, 'Apertura y fondo'),
    // DP-21 · Bloque 11: de dónde salió el efectivo esperado, y cuadra a la vista.
    ...cascada(hoja),
    ...ajustesDeCaja(hoja),
    ...retirosConPin(hoja),
    ...ventasDelDia(hoja),
    // DP-17 · Las opciones y los retiros con PIN del día, de todas las cajas.
    ...seccionesExtraDelDia(hoja.ventasDelDia ?? null),
    resumenFinanciero(hoja, tituloDelResumen(hoja), [], comisionEstimada(hoja)),
    ...metodosConPropina(hoja),
    // DP-25 · Y debajo de los totales por método, cada pago por separado.
    ...pagosUnoPorUno(hoja),
    ...seccionesDePropina,
    // DP-16 · Mesas y pedidos para llevar, por separado.
    ...ventasPorCanal(hoja),
    ...productosVendidos(hoja),
    // DP-16 · De dónde salió lo que sumaron las opciones.
    ...opcionesVendidas(hoja),
    ...insumosConsumidos(hoja),
    ...comprasYGastosPagadosDeLaCaja(hoja),
    ...gastos(hoja),
    ...inventarioBajo(hoja),
    ...cancelaciones(hoja),
    // DP-15 · Cada descuento con quién lo autorizó y por qué: el mismo armado que el visor.
    ...seccionesDeDescuentos(descuentos),
    ...devolucionesDelDia(hoja),
  ]);
}

// ── Cafetería ───────────────────────────────────────────────────────────────

/** El orden fijo del consumo de una cafetería: café, leche, lo demás, y el empaque aparte. */
export function ordenDeBarra(nombre: string): number {
  const n = nombre.toLowerCase();
  if (/caf[eé]|grano|espresso/.test(n)) return 0;
  if (/leche|avena|almendra|deslactosada/.test(n)) return 1;
  if (/vaso|tapa|popote|manga|bolsa|empaque|charola/.test(n)) return 3;
  return 2;
}

export function corteDeCafeteria(
  hoja: HojaDelServidor,
  extras: Extras<'cafeteria'>,
): DocumentoDelCorte {
  const bebidas = hoja.productos
    .filter((p) => p.familia === 'bebida')
    .reduce((suma, p) => suma + Number(p.cantidad), 0);
  const total = centavos(hoja.resumen.totalCentavos);
  const comision = comisionDeTerminal(hoja);

  const propinaEfectivo = centavos(
    hoja.metodos.find((m) => m.metodo === 'efectivo')?.propinasCentavos,
  );
  const propinaOtra = totalDePropinas(hoja) - propinaEfectivo;
  const bote = hoja.sesion.boteContadoCentavos;
  const seccionesDelBote: Seccion[] =
    bote === null && totalDePropinas(hoja) === 0
      ? []
      : [
          {
            tipo: 'celdas',
            titulo: 'Bote del turno y su reparto',
            celdas: [
              { etiqueta: 'Bote contado (efectivo)', valor: dinero(bote) },
              { etiqueta: 'Esperado en el bote', valor: dinero(propinaEfectivo) },
              {
                etiqueta: 'Diferencia del bote',
                valor: dinero(bote === null ? null : centavos(bote) - propinaEfectivo),
                fuerte: true,
              },
              { etiqueta: 'Propina de tarjeta y transferencia', valor: dinero(propinaOtra) },
              {
                etiqueta: 'Total a repartir',
                valor: dinero((bote === null ? propinaEfectivo : centavos(bote)) + propinaOtra),
                fuerte: true,
              },
            ],
          },
          ...tablaSiHay({
            tipo: 'tabla',
            titulo: 'Reparto por horas presentes',
            columnas: [
              { titulo: 'Persona' },
              { titulo: 'Horas', numerica: true },
              { titulo: 'Importe', numerica: true },
            ],
            filas: extras.reparto.map((r) => [
              texto(r.persona),
              texto(r.minutos === null ? null : (r.minutos / 60).toFixed(1)),
              dinero(r.montoCentavos),
            ]),
          }),
        ];

  const insumos = [...(hoja.insumos ?? [])].sort(
    (a, b) => ordenDeBarra(a.nombre) - ordenDeBarra(b.nombre),
  );
  const empaque = insumos.filter((i) => ordenDeBarra(i.nombre) === 3);
  const ingredientes = insumos.filter((i) => ordenDeBarra(i.nombre) !== 3);

  const sellos = extras.sellos;
  const seccionesDeSellos: Seccion[] =
    sellos.otorgados === 0 && sellos.canjes === 0 && Number(sellos.sellosVivos) === 0
      ? []
      : [
          {
            tipo: 'celdas',
            titulo: 'Sellos y canjes',
            celdas: [
              { etiqueta: 'Sellos otorgados en el turno', valor: texto(sellos.otorgados) },
              {
                etiqueta: 'Canjes del turno',
                // El costo de lo canjeado es COSTO: sólo para quien lo ve. Se imprimía
                // sin guarda (auditoría de la 2.4); ahora tampoco llega del servidor.
                valor: texto(
                  hoja.verCostos && sellos.costoCanjesCentavos !== null
                    ? `${String(sellos.canjes)} · costo ${pesos(sellos.costoCanjesCentavos)}`
                    : String(sellos.canjes),
                ),
              },
              {
                etiqueta: 'Sellos pendientes de canje (todo el programa)',
                valor: texto(sellos.sellosVivos),
                fuerte: true,
              },
              ...(hoja.verCostos && sellos.costoPremioCentavos !== null
                ? [
                    {
                      etiqueta: 'Costo si se canjearan todos',
                      valor: dinero(
                        Math.floor(Number(sellos.sellosVivos) / sellos.sellosPorPremio) *
                          centavos(sellos.costoPremioCentavos),
                      ),
                      fuerte: true,
                    },
                  ]
                : []),
            ],
          },
        ];

  const noRecogidos: (readonly Valor[])[] = extras.noRecogidos.map((n) => [
    texto('—'),
    hora(n.horaPrometida),
    texto(`No recogido · ${n.nombre}`),
    texto(null),
    texto(
      n.costoCentavos === null
        ? 'No se recogió'
        : `No se recogió · insumo perdido ${pesos(n.costoCentavos)}`,
    ),
    dinero(n.totalCentavos),
  ]);

  return documento(
    hoja,
    'CORTE DE TURNO',
    [
      datosDelCorte(hoja, 'Corte de turno'),
      ...arqueo(hoja, 'Apertura, fondo y cambio', { desglose: true }),
      resumenFinanciero(
        hoja,
        'Resumen financiero (sin propinas)',
        [
          { etiqueta: 'Bebidas vendidas', valor: texto(bebidas) },
          {
            etiqueta: 'Bebidas por ticket',
            valor: texto(
              hoja.resumen.tickets === 0 ? null : (bebidas / hoja.resumen.tickets).toFixed(2),
            ),
          },
        ],
        // La comisión de la terminal, ESTIMADA y rotulada así (§7): sin tasa no se inventa.
        comision === null || hoja.negocio.comisionTerminalBp === null
          ? []
          : [
              {
                etiqueta: `Comisión estimada de terminal (${tasaEnPalabras(hoja.negocio.comisionTerminalBp)})`,
                centavos: comision,
              },
            ],
      ),
      ...tablaSiHay({
        tipo: 'tabla',
        titulo: 'Ventas por canal',
        columnas: [
          { titulo: 'Canal' },
          { titulo: 'Pedidos', numerica: true },
          { titulo: 'Unidades', numerica: true },
          { titulo: 'Importe', numerica: true },
          { titulo: 'Empaque consumido', numerica: true },
          { titulo: '% del total', numerica: true },
        ],
        filas: extras.canales.map((c) => [
          texto(CANAL[c.canal] ?? c.canal),
          texto(c.pedidos),
          texto(c.unidades),
          dinero(c.importeCentavos),
          texto(empaqueDelCanal(extras, c.canal)),
          porcentaje(centavos(c.importeCentavos), total),
        ]),
      }),
      ...metodosConPropina(hoja),
      ...seccionesDelBote,
      ...detalleDeVentas(
        hoja,
        { titulo: 'Nombre del pedido', de: (v) => v.nombrePedido ?? v.cliente },
        true,
      ),
      ...productosConModificadores(hoja, extras),
      ...insumosConsumidos(
        hoja,
        'Insumos consumidos (teórico): café, leche y lo demás',
        ingredientes,
      ),
      ...insumosConsumidos(hoja, 'Empaque consumido (teórico)', empaque),
      ...tablaSiHay({
        tipo: 'tabla',
        titulo: 'Merma de barra del turno',
        columnas: [
          { titulo: 'Motivo' },
          { titulo: 'Insumo' },
          { titulo: 'Cantidad', numerica: true },
          { titulo: 'Costo', numerica: true },
        ],
        filas: extras.mermaDeBarra.map((m) => [
          texto(m.motivo),
          texto(m.insumo),
          texto(`${m.cantidad} ${m.unidad}`),
          dinero(hoja.verCostos ? m.costoCentavos : null),
        ]),
      }),
      ...tablaSiHay({
        tipo: 'tabla',
        titulo: 'Consumo del personal y cortesías',
        columnas: [
          { titulo: 'Tipo' },
          { titulo: 'Producto' },
          { titulo: 'Cantidad', numerica: true },
          { titulo: 'Costo', numerica: true },
          { titulo: 'Quién lo autorizó' },
        ],
        filas: extras.consumoDeLaCasa.map((c) => [
          texto(c.tipo),
          texto(c.producto),
          texto(`${c.cantidad} ${c.unidad}`),
          dinero(hoja.verCostos ? c.costoCentavos : null),
          texto(c.autorizo),
        ]),
      }),
      ...seccionesDeSellos,
      ...gastos(hoja),
      ...inventarioBajo(
        hoja,
        'Inventario bajo o crítico',
        [
          { titulo: 'Insumo' },
          { titulo: 'Existencia', numerica: true },
          { titulo: 'Días que alcanza', numerica: true },
          { titulo: 'Estado' },
          { titulo: 'Recomendación' },
        ],
        (a) => [
          texto(a.nombre),
          texto(`${a.existencia} ${a.unidad}`),
          texto(a.diasQueAlcanza === null ? 'sin consumo' : String(a.diasQueAlcanza)),
          texto(esCritica(a) ? 'Crítico' : 'Bajo'),
          texto(
            a.diasQueAlcanza !== null && a.diasQueAlcanza <= 1 ? 'Comprar hoy' : 'Comprar pronto',
          ),
        ],
      ),
      ...cancelaciones(hoja, 'Cancelaciones y no recogidos', noRecogidos),
      ...devolucionesDelDia(hoja),
    ],
    'Responsable del turno',
  );
}

/** Las unidades de empaque que salieron por un canal: los vasos de «para llevar». */
export function empaqueDelCanal(extras: Extras<'cafeteria'>, canal: string): string | null {
  const piezas = extras.consumoPorCanal
    .filter((c) => c.canal === canal && ordenDeBarra(c.insumo) === 3)
    .reduce((suma, c) => suma + Number(c.cantidad), 0);
  return piezas === 0 ? null : String(Math.round(piezas * 1000) / 1000);
}

/** Productos por utilidad, con los dos modificadores más usados de cada uno. */
function productosConModificadores(
  hoja: HojaDelServidor,
  extras: Extras<'cafeteria'>,
): readonly Seccion[] {
  const conCostos = hoja.verCostos;
  const columnas: Columna[] = [
    { titulo: 'Producto' },
    { titulo: 'Modificadores más usados' },
    { titulo: 'Unidades', numerica: true },
    { titulo: 'Total', numerica: true },
  ];
  if (conCostos) {
    columnas.push({ titulo: 'Costo', numerica: true }, { titulo: 'Utilidad', numerica: true });
  }
  return tablaSiHay({
    tipo: 'tabla',
    titulo: 'Productos vendidos',
    columnas,
    filas: hoja.productos.map((p) => [
      texto(p.nombre),
      texto(
        extras.modificadores
          .filter((m) => m.producto === p.nombre)
          .slice(0, 2)
          .map((m) => `${String(m.veces)} ${m.opcion}`)
          .join(', ') || null,
      ),
      texto(p.cantidad),
      dinero(p.totalCentavos),
      ...(conCostos
        ? [dinero(p.costoCentavos), dinero(centavos(p.totalCentavos) - centavos(p.costoCentavos))]
        : []),
    ]),
  });
}

// ── Cuál ────────────────────────────────────────────────────────────────────

<<<<<<< a812dfe60e2ce126a667983431204adf862eed23
export function documentoDelCorte(hoja: HojaDelServidor): DocumentoDelCorte {
  const extras = hoja.extras;
  switch (extras.plantilla) {
    case 'restaurante':
      return corteDeRestaurante(hoja, extras);
    case 'cafeteria':
      return corteDeCafeteria(hoja, extras);
    case 'estetica':
      return documento(hoja, 'CORTE DEL DÍA', corteDeEstetica(hoja, extras));
    case 'ferreteria':
      return documento(hoja, 'CORTE DE CAJA', corteDeFerreteria(hoja, extras));
    case 'tienda':
      return documento(hoja, 'CORTE DE CAJA', corteDeTienda(hoja, extras));
  }
}

const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
function pesos(centavosEnTexto: string): string {
  return PESOS.format(centavos(centavosEnTexto) / 100);
||||||| 6ade1d9e165f911d438aed68c165ea8ce36e4b9d
export function documentoDelCorte(hoja: HojaDelServidor): DocumentoDelCorte {
  return corteDeRestaurante(hoja, hoja.extras);
=======
export function documentoDelCorte(
  hoja: HojaDelServidor,
  descuentos: DescuentosLeidos | null = null,
): DocumentoDelCorte {
  return corteDeRestaurante(hoja, hoja.extras, descuentos);
>>>>>>> a6c2649ffc928b0a88838520f061624427eaadba
}
