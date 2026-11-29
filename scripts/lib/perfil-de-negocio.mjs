/**
 * PAR-2.L8 · EL PERFIL DE ARRANQUE DE UN NEGOCIO.
 *
 * En el heredado de un cliente `configurar-produccion.mjs` traía fijos el prefijo, los folios 1001 y 101,
 * «Sin IVA» y dos cajas. En el maestro cada negocio es de alguien y todo eso es DATO del negocio: va
 * en un archivo `--perfil <ruta.json>`, validado aquí con un esquema estricto (un campo que no existe
 * no se ignora). En el repo sólo vive `scripts/perfiles/ejemplo.json`, neutro; el de un cliente se
 * guarda fuera del repositorio.
 *
 * Campos (obligatorios salvo los marcados con «?»):
 *   version                 1
 *   paraElNegocio           el slug al que pertenece: tiene que ser el `--org` con el que se corre
 *   folios                  { prefijo: 2-4 letras A-Z | null, primerFolioDeCuentas, primerFolioDeCortes }
 *   impuesto                { puntosBase: 0 | 800 | 1600, incluidoEnPrecio }
 *   cajas                   { simultaneas: 1 | 2, nombres: [uno por caja, hasta 4] }
 *   almacen                 nombre del almacén principal, o null si no se quiere crear
 *   propina?                { comensales, mesero, caja }: quién elige la propina (sólo restaurante)
 *   politicas?              { descuentoSiemprePidePin }: política de descuento del negocio
 *   silenciarAvisosDelAdministrador
 *   exigirMesasLibres       si el negocio tiene mesas, el arranque exige todas libres
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `zod` es dependencia de `packages/app`, no de la raíz: se pide desde allá.
const RAIZ = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const { z } = createRequire(join(RAIZ, 'packages', 'app', 'package.json'))('zod');

export const VERSION_DEL_PERFIL = 1;
const PRIMER_FOLIO_MAXIMO = 99_999_999;

const esquema = z.strictObject({
  version: z.literal(VERSION_DEL_PERFIL),
  descripcion: z.string().max(500).optional(),
  paraElNegocio: z.string().min(3).max(60),
  folios: z.strictObject({
    prefijo: z
      .string()
      .regex(/^[A-Z]{2,4}$/)
      .nullable(),
    primerFolioDeCuentas: z.number().int().min(1).max(PRIMER_FOLIO_MAXIMO),
    primerFolioDeCortes: z.number().int().min(1).max(PRIMER_FOLIO_MAXIMO),
  }),
  impuesto: z.strictObject({
    puntosBase: z.union([z.literal(0), z.literal(800), z.literal(1600)]),
    incluidoEnPrecio: z.boolean(),
  }),
  cajas: z
    .strictObject({
      simultaneas: z.number().int().min(1).max(2),
      nombres: z.array(z.string().trim().min(1).max(40)).min(1).max(4),
    })
    .refine((c) => c.nombres.length >= c.simultaneas, {
      message: 'tiene que haber al menos un nombre por caja simultánea',
      path: ['nombres'],
    }),
  almacen: z.string().trim().min(1).max(80).nullable(),
  propina: z
    .strictObject({ comensales: z.boolean(), mesero: z.boolean(), caja: z.boolean() })
    .optional(),
  politicas: z.strictObject({ descuentoSiemprePidePin: z.boolean() }).optional(),
  silenciarAvisosDelAdministrador: z.boolean(),
  exigirMesasLibres: z.boolean(),
});

/**
 * @param {unknown} crudo
 * @param {{ org?: string }} [opciones]  el `--org` con el que se corre.
 * @returns {{ ok: true, perfil: any } | { ok: false, errores: string[] }}
 */
export function validarPerfil(crudo, opciones = {}) {
  const r = esquema.safeParse(crudo);
  if (!r.success) {
    return {
      ok: false,
      errores: r.error.issues.map((i) => `${i.path.join('.') || '(perfil)'}: ${i.message}`),
    };
  }
  const { paraElNegocio } = r.data;
  // Un perfil sin dueño, o usado sin decir con qué negocio, valdría para cualquiera: no se acepta.
  if (opciones.org === undefined || paraElNegocio !== opciones.org) {
    return {
      ok: false,
      errores: [
        opciones.org === undefined
          ? 'paraElNegocio: no se dijo con qué --org se usa el perfil.'
          : `paraElNegocio: este perfil es de «${paraElNegocio}» y se está usando con «${opciones.org}».`,
      ],
    };
  }
  return { ok: true, perfil: r.data };
}

/**
 * Lee y valida un perfil. Nunca lanza: un archivo ausente o roto es un resultado `ok: false`.
 *
 * @param {string} ruta
 * @param {{ org?: string }} [opciones]
 */
export function leerPerfil(ruta, opciones = {}) {
  if (!existsSync(ruta)) return { ok: false, errores: [`No existe el perfil ${ruta}.`] };
  let crudo;
  try {
    crudo = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch {
    return { ok: false, errores: [`${ruta} no es un JSON válido.`] };
  }
  return validarPerfil(crudo, opciones);
}
