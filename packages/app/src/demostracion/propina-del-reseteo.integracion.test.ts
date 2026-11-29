import { GIROS, PLANTILLA_POR_GIRO } from '@morphiqpos/contracts';
import { conTransaccion } from '@morphiqpos/data';
import { describe, expect, it } from 'vitest';

import { documentoActual } from '../configuracion/pruebas/otra-escritura-en-medio.ts';
import { sembrarNegocio } from '../pruebas/negocio-real.ts';
import { reponerConfiguracion } from './resetear.ts';

/**
 * PAR-2 · LOTE 1 · EL RESETEO ESCRIBE LA PROPINA DE LA MESERA SÓLO EN LA DEMO DE RESTAURANTE,
 * contra Postgres real.
 *
 * Don Poncho enciende `propina_la_elige_mesero` en su restaurante de prueba (DP-21). En el maestro
 * hay una demo por giro y el reseteo comparte código: si la casilla se escribiera en todas, una
 * cafetería, una tienda, una ferretería o un salón nacerían con una pregunta de propina que su
 * operación no tiene. La prueba unitaria fija la función; ésta, lo que llega a la base.
 */
describe('lo que el reseteo deja en la configuración de cada demo', () => {
  for (const giro of GIROS) {
    it(`${giro}: la mesera elige la propina ${giro === 'restaurante' ? 'sí' : 'no'}`, async () => {
      const negocio = await sembrarNegocio({
        nombre: `Demo de ${giro}`,
        rol: 'dueno',
        giro,
        paquete: PLANTILLA_POR_GIRO[giro],
      });
      await conTransaccion((tx) =>
        reponerConfiguracion(tx, negocio.organizacionId, giro, 'pimienta-de-la-prueba'),
      );
      const { valores } = await documentoActual(negocio.organizacionId);
      const documento = valores as Record<string, unknown>;
      if (giro === 'restaurante') expect(documento['propina_la_elige_mesero']).toBe(true);
      else expect(documento).not.toHaveProperty('propina_la_elige_mesero');
      // Lo demás de una demo recién nacida sí es de todas.
      expect(documento).toHaveProperty('impuesto');
      expect(documento).toHaveProperty('apariencia');
    });
  }
});
