import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { basename } from 'node:path';

/**
 * PAR-2.L8C · L8C-5, L8D-2 y L8D-6 · LA CLI DE SUPABASE QUE UN GUION LANZA: UNA SOLA FUNCIÓN.
 *
 * Todo guion que lanza la CLI (`migrar`, `generar-tipos`, `verificar-rls`, `verificar-esquema-aplicado`,
 * `ensayar-restauracion`, `paridad-laptop`) la resuelve aquí. Vive fuera del ejecutor de migraciones
 * (que importa `server-only`) para que un guion cualquiera lo pueda cargar.
 */

/** Los únicos nombres con los que se acepta el ejecutable de la CLI de Supabase. */
const NOMBRES_DE_LA_CLI: ReadonlySet<string> = new Set(['supabase', 'supabase.exe']);

/** La CLI imprime `2.33.9`; se tolera una `v` delante. Nada más antes ni después. */
const FORMA_DE_LA_VERSION = /^v?\d+\.\d+\.\d+\S*$/;

/**
 * Sin ruta (o vacía), la CLI del PATH. Con `SUPABASE_CLI_PATH`, sólo si apunta a un ARCHIVO que existe
 * y se llama `supabase` o `supabase.exe`: no se lanza cualquier ejecutable ni una carpeta.
 */
export function rutaDeLaCli(cliPath: string | undefined): string {
  if (cliPath === undefined || cliPath === '') return 'supabase';
  if (!existsSync(cliPath) || !statSync(cliPath).isFile()) {
    throw new Error('SUPABASE_CLI_PATH no apunta a un archivo que exista.');
  }
  if (!NOMBRES_DE_LA_CLI.has(basename(cliPath).toLowerCase())) {
    throw new Error(
      'SUPABASE_CLI_PATH no es la CLI de Supabase: el archivo tiene que llamarse supabase o supabase.exe.',
    );
  }
  return cliPath;
}

/** ¿La salida de `--version` tiene la forma de la de la CLI? */
export function pareceLaVersionDeLaCli(salida: string): boolean {
  return FORMA_DE_LA_VERSION.test(salida.trim());
}

export interface RespuestaDeVersion {
  readonly error?: Error | undefined;
  readonly status: number | null;
  readonly stdout: string;
}

/** Cómo se le pide la versión a la CLI; las pruebas ponen otra para simular una salida que no es de ella. */
export type PedirVersion = (cli: string) => RespuestaDeVersion;

const pedirVersionALaCli: PedirVersion = (cli) => {
  const r = spawnSync(cli, ['--version'], { encoding: 'utf8', windowsHide: true, timeout: 30_000 });
  return { error: r.error, status: r.status, stdout: r.stdout ?? '' };
};

/**
 * La CLI que se lanza: la ruta aceptada y, además, `<cli> --version` contesta como la CLI de Supabase.
 * ESTO NO ES UNA FRONTERA DE SEGURIDAD: cualquier binario con ese nombre puede imprimir una versión.
 * Sólo atrapa el error honesto de apuntar a otro programa (o a uno que no arranca) antes de pasarle
 * un proyecto y un archivo SQL.
 */
export function resolverCli(
  cliPath: string | undefined,
  pedirVersion: PedirVersion = pedirVersionALaCli,
): string {
  const cli = rutaDeLaCli(cliPath);
  const version = pedirVersion(cli);
  if (
    version.error !== undefined ||
    version.status !== 0 ||
    !pareceLaVersionDeLaCli(version.stdout)
  ) {
    throw new Error(
      'La CLI de Supabase no contestó como la CLI de Supabase a --version: revisa SUPABASE_CLI_PATH ' +
        'o instala la CLI.',
    );
  }
  return cli;
}
