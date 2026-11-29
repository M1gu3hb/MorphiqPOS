# PAR-2 · H-017 y H-018 · Los dos huecos viejos que encontró el escéptico (para OTRO lote)

**Estado:** sin arreglar a propósito. H-006 no los creó ni los toca (decisión de la dirección). Este archivo es
texto para el lote que los cierre: las rutas exactas y la prueba de ataque que cada uno demuestra. Las pruebas de
abajo **no corren** (están aquí como texto y no en el árbol de pruebas, porque hoy salen en rojo).

Origen: revisión escéptica de H-006 (`rev-h006-esceptico.md`, hallazgos H6-A y H6-B), con la base
`par2_h006_esc`. Ataques completos en `.work/par2/resumenes/rev-h006-esceptico-ataques.integracion.test.ts.txt`.

## H-017 · La cotización de la ferretería salta el tope y el PIN (H6-A, ALTO)

- **Qué pasa:** `cotizacion.crear` acepta `descuentoCentavos` hasta el subtotal (y precios por línea libres) sin
  tope ni firma; `cotizacion.convertir_en_nota` lo reparte y la nota nace descontada. Ni «sobre el tope» ni el
  interruptor «todo descuento pide PIN» gobiernan esa ruta.
- **Rutas:** `packages/app/src/ferreteria/cotizacion.ts` líneas 88, 182-195, 346, 380-399 (roles de mostrador, sin
  `topeDe`) y `packages/app/src/ferreteria/cotizacion-a-nota.ts` líneas 47 y 110-153.
- **Evidencia del escéptico:** cajera, línea de $175, `descuentoCentavos: 14000` (80 %) → crear, `registrar_envio`,
  convertir. Salida: `A4 resultado conversion: OK total=3500`, sin firma ni auditoría de supervisor.
- **Arreglo propuesto:** pasar el descuento de la cotización por la misma regla (`descontarLaOrden`: tope del puesto,
  política del negocio, firma con monto, gasto del nonce), o exigir la aprobación de un gerente al convertir si pasa
  del tope. Si la dirección decide que la cotización es negociación libre, decirlo en las REGLAS.
- **Prueba de ataque (debe quedar en verde cuando se arregle):**

```ts
it(
  'a4 RUTA COTIZACION: el cajero cotiza con descuento enorme y la convierte en nota sin firma',
  { timeout: T },
  async () => {
    const c = exigirOk(
      await comando(crearCotizacion, {
        entrada: {
          vigenciaDias: 15,
          nombreLibre: 'Ing. Loera',
          descuentoCentavos: 14_000,
          lineas: [
            {
              productoId: ferre.productoId,
              descripcion: 'x',
              cantidad: '1.0000',
              unidad: 'pieza',
              precioUnitarioCentavos: 17_500,
            },
          ],
        } as never,
        ambito: ferre.ambito,
        idempotencyKey: clave(),
      }),
      'cotizacion.crear',
    );
    exigirOk(
      await comando(registrarEnvio, {
        entrada: { cotizacionId: c.cotizacionId, medio: 'mostrador' },
        ambito: ferre.ambito,
        idempotencyKey: clave(),
      }),
      'envio',
    );
    const n = await comando(convertirCotizacionEnNota, {
      entrada: { cotizacionId: c.cotizacionId },
      ambito: ferre.ambito,
      idempotencyKey: clave(),
    });
    // DEFENSA esperada: rechazo. Si es ok => ROMPIÓ (80 % de descuento de una cajera, sin PIN).
    console.log(
      'A4 resultado conversion:',
      n.ok ? `OK total=${n.datos.totalCentavos}` : codigo(n),
    );
    expect(n.ok).toBe(false);
  },
);
```

## H-018 · Cambiar la cantidad después de descontar deja el descuento sobre el tope (H6-B, ALTO)

- **Qué pasa:** `venta.cambiar_cantidad` no vuelve a evaluar ni a repartir el descuento: la línea conserva su
  `descuento_centavos` absoluto. La cajera descuenta $50 de $840 (5,9 %, cabe), baja la cantidad a 1 y cobra $34 de
  $84 (59 %). Probablemente también aplica a Don Poncho si usa el carrito de mostrador (el PIN firmado cubre un
  monto y la base baja después).
- **Rutas:** `packages/app/src/venta/carrito.ts` líneas 380-460 (`actualizarImportesDeLinea` no toca
  `descuento_centavos`); el tope sólo se mira en `packages/app/src/venta/descuento-de-mostrador.ts` (`descontarLaOrden`).
- **Evidencia del escéptico:** base 84000, `aplicar_descuento` 5000 libre, `cambiar_cantidad` a 1: `cotizar` da
  `desc=5000 total=3400` y `venta.cobrar` al 3400 devuelve OK.
- **Arreglo propuesto:** cualquier edición de líneas (`cambiar_cantidad`, `agregar_linea`, `quitar_linea`) pone
  `descuento_centavos = 0` en el borrador y la pantalla lo vuelve a pedir; o lo reevalúa contra el tope.
- **Prueba de ataque (debe quedar en verde cuando se arregle):**

```ts
it(
  'a5 cambiar_cantidad DESPUES del descuento no deja pasar el tope',
  { timeout: T },
  async () => {
    const o = await carrito(tienda, '10'); // base 84000
    exigirOk(await aplicar(tienda, o, 5_000), 'libre'); // <= 10% y <= $50
    const lin = await obtenerDb()
      .selectFrom('orden_lineas')
      .select('id')
      .where('orden_id', '=', o)
      .executeTakeFirstOrThrow();
    exigirOk(
      await comando(cambiarCantidad, {
        entrada: { ordenId: o, lineaId: lin.id, cantidad: '1' },
        ambito: tienda.ambito,
        idempotencyKey: clave(),
      }),
      'cambiar',
    );
    const { d, t } = await descuentoDe(o);
    const cot = await conTransaccion((tx) =>
      cotizar(tx, tienda.negocio.organizacionId, o),
    );
    console.log(
      'A5 cotizar tras cambiar:',
      JSON.stringify({
        desc: cot.totales.descuentoCentavos.toString(),
        total: cot.totales.totalCentavos.toString(),
      }),
    );
    const c1 = await cobrarEnEfectivo(
      tienda.ambito,
      o,
      Number(cot.totales.totalCentavos),
    );
    console.log(
      'A5 cobro al total recalculado:',
      c1.ok ? 'OK' : JSON.stringify(c1.error).slice(0, 200),
    );
    // 5000 sobre 8400 = 59 %: tope del cajero 10 %. Mira lo que queda en la orden tras la edicion.
    const re = await armarVenta(tienda.ambito, []).catch(() => null);
    void re;
    console.log(
      'A5 tras cambiar cantidad: descuento',
      d.toString(),
      'total',
      t.toString(),
    );
    expect(d * 10_000n <= 1_000n * 8_400n).toBe(true);
  },
);
```

Ayudantes que usan (sembrar, firma, carrito, descuentoDe, aplicar): están en el archivo de ataques del escéptico, líneas 1-195.
