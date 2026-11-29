import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Configuracion de lint del monorepo (F1.0-T09).
 *
 * Se eligio **ESLint con typescript-eslint** y no Biome, aunque Biome es mucho
 * mas rapido, por una razon concreta: este proyecto necesita reglas **con
 * informacion de tipos**, y Biome todavia no las tiene.
 *
 * La que decide es `no-floating-promises`. En un sistema donde el cobro, la
 * comanda y el stock son transacciones (R10), un `await` olvidado no falla:
 * sigue adelante y deja la transaccion a medias sin que nadie se entere. Es
 * exactamente el defecto P0-03 de las dos fuentes. Una regla que lo detecta al
 * escribirlo vale mas que unos segundos de lint.
 *
 * Aqui vive tambien `lint:capas`: las cinco prohibiciones de
 * `04-ARQUITECTURA §2`, que hacen fallar el build.
 */

/** Rutas que nunca se lintean. */
const IGNORADO = [
  '**/node_modules/**',
  '**/.next/**',
  '**/dist/**',
  '**/coverage/**',
  '**/.turbo/**',
  // historico/ es la FUENTE del frontend (F1-02 §7: R30 derogada). Se copia a
  // apps/web/heredado y se portea; el original no se compila ni se lintea.
  'historico/**',
  // El codigo portado de Miguel. Se lintea con SUS reglas, no con las nuestras:
  // 244 archivos escritos en cuatro meses contra una configuracion
  // `strictTypeChecked` darian miles de hallazgos que no dicen nada sobre si su
  // sistema funciona. Tiene su propio tsconfig permisivo (F1-02 §4) y se
  // endurece despues, pantalla por pantalla, cuando cada una ya se ve y anda.
  'apps/web/heredado/**',
  // Los worktrees de los subagentes (TEAM.md §4): copias enteras del repositorio, ignoradas
  // por git. Lintearlas desde aquí es lintear el repositorio dos o tres veces —y con lo que
  // el subagente tenga a medias—.
  '.claude/**',
  // DP-20 · El arnés de la prueba del ticket, ya empaquetado: lo genera `pnpm test:impresion`.
  'pruebas/impresion/.arnes/**',
];

/**
 * Las cinco prohibiciones de dependencia entre capas.
 *
 * "359 llamadas a datos desde componentes es lo que hizo imposible cambiar de
 * plataforma. La regla de dependencia es lo que impide que vuelva a pasar."
 */
const PROHIBICIONES = [
  {
    // 1 · La interfaz nunca toca la base ni los repositorios.
    archivos: ['apps/web/**/*.{ts,tsx}'],
    patrones: [
      {
        group: ['@morphiqpos/data', '@morphiqpos/data/*'],
        message:
          'apps/web no importa packages/data. El navegador habla con /api, y la API con ' +
          'los repositorios (04-ARQUITECTURA §4). Este import es como la tiendita acabo ' +
          'con 19 de 22 repositorios corriendo en el navegador.',
      },
    ],
  },
  {
    // 2 · El dominio no hace I/O.
    archivos: ['packages/domain/**/*.ts'],
    patrones: [
      {
        group: [
          'node:*',
          'fs',
          'path',
          'http',
          'https',
          'crypto',
          'child_process',
          'react',
          'react-dom',
          'next',
          'next/*',
          'pg',
          'kysely',
          '@morphiqpos/data',
          '@morphiqpos/data/*',
          '@morphiqpos/app',
          '@morphiqpos/app/*',
          '@morphiqpos/ui',
          '@morphiqpos/ui/*',
        ],
        message:
          'packages/domain son reglas puras: entra un objeto, sale un objeto. Cero I/O, ' +
          'cero React, cero SQL (04-ARQUITECTURA §2, prohibicion 2).',
      },
    ],
  },
  {
    // 3 · El sistema de diseno recibe datos por props.
    archivos: ['packages/ui/**/*.{ts,tsx}'],
    patrones: [
      {
        group: [
          '@morphiqpos/domain',
          '@morphiqpos/domain/*',
          '@morphiqpos/data',
          '@morphiqpos/data/*',
          '@morphiqpos/app',
          '@morphiqpos/app/*',
        ],
        message:
          'packages/ui no importa domain, data ni app: recibe datos por props ' +
          '(04-ARQUITECTURA §2, prohibicion 3).',
      },
    ],
  },
  {
    // 4 · Una capacidad no importa otra capacidad (R25).
    archivos: ['capabilities/**/*.{ts,tsx}'],
    patrones: [
      {
        group: ['@morphiqpos/capabilities-*'],
        message:
          'Una capacidad no importa otra capacidad. Colaboran por contratos y eventos ' +
          '(R25). Un import directo aqui es como se pierde la modularidad.',
      },
    ],
  },
];

/**
 * 5 · Nada importa de `historico/`. Aplica a TODO archivo.
 *
 * Va aparte de las otras cuatro por una razon que costo encontrar: en la
 * configuracion plana de ESLint, dos bloques que tocan el mismo archivo y la
 * misma regla **no se suman: gana el ultimo**. Declararla como una quinta
 * entrada que aplicaba a todos los archivos desactivaba en silencio las cuatro
 * anteriores. Lo detecto la meta-prueba de F1.0-T09 — que es exactamente para
 * lo que sirve crear el fallo a proposito.
 *
 * Por eso se anade a los patrones de cada grupo, en vez de declararse suelta.
 */
const PROHIBICION_HISTORICO = {
  group: ['**/historico/**', '../historico/*', '../../historico/*', '../../../historico/*'],
  message:
    'historico/ se COPIA a apps/web/heredado, no se importa. Un import cruzado ' +
    'volveria a atar el producto a una carpeta que no se compila.',
};

export default tseslint.config(
  { ignores: IGNORADO },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // --- R19: cero `any`, cero `@ts-ignore` -----------------------------
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true },
      ],

      // --- R10 y R12: la razon por la que se eligio ESLint ------------------
      // Un `await` olvidado en un comando transaccional no falla: sigue y deja
      // la transaccion a medias. Es el defecto P0-03 de las dos fuentes.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/require-await': 'error',

      // --- R12: ningun error critico se silencia ---------------------------
      'no-empty': ['error', { allowEmptyCatch: false }],
      '@typescript-eslint/only-throw-error': 'error',

      // --- 04-ARQUITECTURA §7: nada de console.log en produccion -----------
      'no-console': ['error', { allow: ['warn', 'error'] }],

      // --- R15: el dinero nunca pasa por punto flotante ---------------------
      // parseFloat y Number() sobre un importe es como entra el error de
      // redondeo. Para dinero se usa desdeTexto de packages/domain.
      'no-restricted-globals': [
        'error',
        {
          name: 'parseFloat',
          message:
            'Para importes usa desdeTexto de @morphiqpos/domain/dinero: parseFloat ' +
            'reintroduce el punto flotante y con el los errores de redondeo (R15).',
        },
      ],

      // En espanol se interpola un numero en casi cada mensaje. Exigir
      // String(n) en todos ensucia mas de lo que protege.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: false, allowNullish: false },
      ],

      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },

  // --- Las cinco prohibiciones de capas ----------------------------------
  // La quinta se anade a cada grupo, no como bloque suelto: ver el comentario
  // de PROHIBICION_HISTORICO.
  {
    files: ['**/*.{ts,tsx,mjs}'],
    rules: {
      'no-restricted-imports': 'off',
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [PROHIBICION_HISTORICO] }],
    },
  },
  ...PROHIBICIONES.map((prohibicion) => ({
    files: prohibicion.archivos,
    rules: {
      'no-restricted-imports': 'off',
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [...prohibicion.patrones, PROHIBICION_HISTORICO] },
      ],
    },
  })),

  // --- React y Next, solo donde aplican ----------------------------------
  {
    files: ['apps/web/**/*.{ts,tsx}', 'packages/ui/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks, '@next/next': next },
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,
    },
  },

  // --- Las primitivas son codigo adoptado de shadcn -----------------------
  {
    files: ['packages/ui/src/primitivas/**/*.tsx'],
    rules: {
      // Se adoptan con su forma original y se tokenizan con un codemod
      // (scripts/tokenizar-primitivas.mjs). Reescribirlas a mano rompe la
      // posibilidad de volver a generarlas.
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      // shadcn usa || donde nosotros usariamos ??. Reescribirlo a mano rompe
      // la posibilidad de volver a generar la primitiva con la CLI.
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
    },
  },

  // --- Scripts y configuracion: corren en Node ----------------------------
  // Sin reglas con informacion de tipos: estos archivos estan fuera de los
  // tsconfig de los paquetes a proposito (no forman parte del producto), y
  // meterlos solo para lintearlos ensuciaria el type-check de verdad.
  {
    // `permisos-del-navegador.mjs` (DP-13.2): la leen `next.config.mjs` y la puerta de cabeceras,
    // fuera de todo tsconfig; su forma la da `permisos-del-navegador.d.mts`.
    files: [
      'scripts/**/*.mjs',
      // El gancho sin red de las pruebas se carga con `node --require`: tiene que ser CommonJS.
      'scripts/**/*.cjs',
      '**/bin/*.mjs',
      '**/*.config.{mjs,js}',
      'apps/web/permisos-del-navegador.mjs',
    ],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      'no-console': 'off',
    },
  },

  // --- El simulador de la semana (DP-18) ----------------------------------
  // `qa/simulador/` es una herramienta de línea de comandos que corre en la laptop contra una
  // copia (su candado lo exige): imprime su avance y su informe. Tiene su tsconfig, así que se
  // lintea con tipos como el producto; sólo `console` queda permitido.
  {
    // Un módulo que se carga con `node --require` es CommonJS por fuerza: ahí `require` es la única
    // forma de importar (el gancho sin red de las pruebas de los guiones).
    files: ['scripts/**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['qa/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: {
      'no-console': 'off',
    },
  },

  // --- Pruebas -------------------------------------------------------------
  {
    files: ['**/*.test.{ts,tsx}', '**/pruebas/**/*.ts'],
    rules: {
      // Una prueba SI puede afirmar cosas sobre valores no nulos.
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      // Un doble implementa un puerto asincrono: sus metodos DEBEN devolver una
      // promesa aunque no esperen nada dentro, o no satisfacen la interfaz. Lo
      // mismo el cuerpo de un comando de juguete. La regla sigue entera en el
      // codigo de produccion, que es donde un `async` de mas si esconde un
      // `await` olvidado.
      '@typescript-eslint/require-await': 'off',
    },
  },

  // Prettier al final: apaga todo lo que sea de formato.
  prettier,
);
