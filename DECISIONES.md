# Registro de decisiones — MorphiqPOS

Formato: cada decisión lleva fecha, alternativas evaluadas, elección y consecuencia.
**Una decisión superada no se borra: se marca y se apunta a la nueva.**

---

## Decisiones vigentes

| ID | Fecha | Decisión | Elegido | Consecuencia principal |
|---|---|---|---|---|
| **A-01** | 6-sep-2026 | Modelo de distribución | **Superada parcialmente por A-52** | Se conserva la entrega independiente por cliente; deja de regir la prohibición de copiar código. El generador sigue diferido hasta una necesidad real. |
| **A-02** | 7-sep-2026 | Modelo de venta | **Una tabla `ordenes`** con estrategias de captura, cumplimiento y consumo de inventario | Caja, pagos, costos, clientes y reportes se escriben una vez y sirven a todos los giros. Habilita servicios, espacios, producción y e-commerce sin reescribir el núcleo |
| **A-03** | 6-sep-2026 | Capacidad de ejecución | **Medio tiempo, solo** (~15–20 h/semana ≈ 2.25 jornadas) | Fase 0 ~4–5 semanas; Corte 0 ~8–9 semanas |
| **A-04** | 6-sep-2026 | Sistema Base44 | **Erradicación total.** No hay nada que congelar ni migrar | Se elimina el entregable de mapa de migración de datos. Repo nuevo = cero residuos por construcción |
| **A-05** | 6-sep-2026 | Piloto externo | **Ninguno.** Tenants internos de demostración | Confeti queda intacto y sirve sólo como *validador* de escenarios, sin tocar su sistema |
| **A-16** | 6-sep-2026 | Infraestructura inicial | **Todo local.** Sin despliegue por ahora | Docker en la laptop. Es además requisito de la demo: se demuestra donde el wifi es malo o no hay |
| **A-17** | 6-sep-2026 | Base de código | **Los dos sistemas.** Arquitectura de POS-MH-Tiendita + features y reglas del POS de restaurante | Nada desde cero. Se hereda también la responsabilidad de corregir los defectos de la tiendita antes de agregar features |
| **A-18** | 6-sep-2026 | Modelo de negocio | **No es SaaS.** Boutique, sistemas personalizados | No habrá autoservicio en línea. "No vende sacos, toma medidas" |
| **A-19** | 6-sep-2026 | Alcance del catálogo | **Todo el catálogo se construirá eventualmente** | El total no ordena el trabajo; el orden sí. Regla de admisión por corte |
| **A-20** | 7-sep-2026 | Stack del frontend | **Next.js 14 App Router único.** Sin segunda app en Vite | Las pantallas de operación son rutas 100% cliente: se sienten como SPA sin partir el proyecto, el build, el diseño ni la sesión |
| **A-21** | 7-sep-2026 | Dónde vive la lógica crítica | **API TypeScript con transacciones reales** contra Postgres (pg/Drizzle) | Nada de lógica de negocio en RPC de PL/pgSQL, RLS ni Edge Functions. Testeable, versionada y lista para exponerse por MCP a la IA |
| **A-22** | 7-sep-2026 | Stripe y suscripciones | **Fuera del núcleo** → capacidad opcional `membresias` | Sirve a clientes que sí venden suscripciones (gimnasios, academias). La cobranza de rentas de Miguel se maneja aparte |
| **A-23** | 7-sep-2026 | Motor de estilos | **Tokens + 4 perillas estructurales**: densidad, redondeo, elevación, movimiento | Se cambia entre premium, editorial e industrial sin duplicar componentes. Es feature de producto y jugada de venta |
| **A-24** | 7-sep-2026 | Primer corte | **Núcleo endurecido + motor de diseño al mismo tiempo** | Cero features nuevas. Las pantallas nacen sobre tokens en vez de retrofitearlos en 100 componentes |
| **A-25** | 7-sep-2026 | Multi-tenant | **Se conserva `negocio_id`** en todas las tablas | No para SaaS: para tener varios negocios de demostración y cambiar de giro frente al prospecto. Multisucursal es concepto aparte, llega con franquicias |
| **A-26** | 7-sep-2026 | Offline | **Sin offline por ahora.** Sólo online | El caso "cliente sin internet" se resuelve con servidor local propio, no con sincronización offline |
| **A-27** | 7-sep-2026 | Portabilidad del backend | **El backend completo debe poder correr en el servidor privado del cliente** (PC con Postgres, en su local) | **Regla dura:** cero lógica de negocio en RLS, Edge Functions o servicios propietarios. Todo desplegable con Docker. Es lo que impide repetir Base44 con otro proveedor. Miguel lo venderá como opción: "con internet o sin internet" |
| **A-28** | 7-sep-2026 | Acceso de empleados | **Terminal dada de alta + PIN por empleado verificado en servidor; correo y contraseña para el dueño** | Rápido entre cliente y cliente, seguro de verdad, y con trazabilidad de quién cobró qué. Corrige el agujero que tienen los dos sistemas |
| **A-29** | 7-sep-2026 | Pruebas | **Pirámide mínima obligatoria en el núcleo** (~20–25 % del tiempo) | Unitarias, integración contra Postgres real, concurrencia, inyección de fallos, idempotencia, aislamiento de tenant, E2E del guion de demo |
| **A-30** | 7-sep-2026 | Orden de ramas | **Restaurante → completar retail (variantes, lotes, series) → servicios y citas** | Restaurante primero: mejor demo, ~70 % construido, y valida `ordenes` con una segunda estrategia real |
| **A-35** | 8-sep-2026 | Repositorio de código | **Local por ahora**, sin remoto | Se conecta cuando F1.1 despliegue |
| **A-36** | 8-sep-2026 | Versiones del stack | **Next 16.3.4 · React 19.2.8 · TypeScript 6.0.3** | A-20 fijaba Next 14, que dejó de publicarse el 11-dic-2025. TS 6 y no 7 porque `typescript-eslint` sólo soporta `<6.1.0`, y sin él no hay reglas con información de tipos — que es lo que hace cumplir R19 |
| **A-37** | 8-sep-2026 | Acceso a Postgres | **Kysely** sobre `pg` (ADR 0001) | El esquema vive entero en `.sql` y los tipos se derivan de la base migrada. Con Drizzle habría dos fuentes de verdad del esquema: triggers, `check` e índices parciales no caben en TypeScript |
| **A-38** | 8-sep-2026 | Tailwind | **v4.3.3**, no v3 | La razón de v3 era "continuidad con ambos sistemas" y no aplica: repo nuevo, cero configuración reutilizada. `@theme` de v4 mapea directo sobre las variables CSS del motor de tokens |
| **A-39** | 8-sep-2026 | Infraestructura principal | **Supabase gestionado** — proyecto `MorphiqPOS`, ref `wyqmzhliurwyxuyxznpb`, us-east-2, Postgres 17.6. Sustituye a Docker | Supera a A-16. El `docker-compose` **se conserva y corre en CI como prueba de portabilidad**: si el sistema deja de arrancar contra un Postgres pelón, se coló una dependencia de Supabase y muere la promesa A-27 |
| **A-40** | 8-sep-2026 | Despliegue | **Un solo proyecto en Vercel**, conectado al repositorio | F1.1 termina desplegado y abierto desde el teléfono |
| **A-41** | 8-sep-2026 | **Secuencia de la Fase 1** | **Replanteada: producto vendible al final de F1.1**, no de F1.3 | El plan original secuenciaba por capa de arquitectura y violaba su propia regla de admisión ("cada corte agrega un capítulo al guion de demostración"). F1.0 no agregó ninguno. Se mantiene la **correctitud** (transacciones, precios en servidor, auth en servidor) y se difiere la **completitud** (matriz de permisos, registry con grafo, config multi-ámbito) |
| **A-42** | 8-sep-2026 | Forma del sistema de capacidades | **Selector de paquete en configuración**: Tienda · Ferretería · Farmacia · Cafetería · Restaurante | Resuelve A-32. Es lo que Miguel pidió y lo que usará frente a un cliente. El registry existe por debajo; lo que se ve y se usa es un desplegable. Se verifica en servidor, no ocultando botones |
| **A-43** | 8-sep-2026 | Autonomía del agente de desarrollo | **Total dentro de las reglas escritas.** Pregunta sólo ante lo irreversible, lo que contradice la documentación, o lo que toca datos de clientes reales | Con medio tiempo, esperar respuesta cuesta más que corregir una decisión escrita |
| **A-44** | 8-sep-2026 | Versión de Postgres | **17** | Supabase corre 17.6; el compose se alinea |
| **A-45** | 8-sep-2026 | **Dos agentes en paralelo** | **Claude Code = carril A** (venta, dinero, restaurante) · **Codex = carril B** (catálogo, inventario, gestión, público). 50/50 por área de negocio completa, no por capa | Duplica velocidad sin bloqueo mutuo. Zonas de propiedad en `TEAM.md`; sólo dos dependencias cruzadas, ambas entregadas en las primeras tareas. Carpetas separadas con `git worktree`, ramas `carril-a` y `carril-b` |
| **A-46** | 8-sep-2026 | Repositorio del código | **Se integra al repositorio `MorphiqPOS`**, junto a la documentación. Commits a nombre de `M1gu3hb` | Supera a A-35. Un solo lugar: la separación entre repo de planeación y repo de código era la causa del problema de contexto de la sesión del 7-sep |
| **A-47** | 8-sep-2026 | Credenciales | **Los agentes las extraen con Supabase CLI** y las escriben en `.env`, que está en `.gitignore` | Miguel lo autoriza expresamente. Los secretos nunca entran al repositorio, a un reporte ni a un commit — no por precaución abstracta, sino porque el repositorio es público |
| **A-48** | 8-sep-2026 | Reportes | **Obligatorios** en `docs/reports/`, folio correlativo compartido, uno por sesión, con la plantilla de `docs/reports/PLANTILLA.md` | Incluye campo obligatorio "Lo que NO hice". Es lo que permite auditar contra el código en vez de creerle al reporte — el acta de F1.0 declaraba pruebas "contra Postgres real" que no ejecutaban SQL |
| **A-49** | 9-sep-2026 | **Base del proyecto: se queda el monorepo** | **No se migra al repositorio de la tiendita** | El 8-sep recomendé evaluar la mudanza porque el monorepo llevaba 10 % y nada funcionaba. La auditoría del 9-sep revisa esa recomendación: el motor está mucho más avanzado (dominio, 7 comandos server-side, repositorios, decremento atómico, 28 tablas, 312 pruebas, 45 mutaciones). Lo que falta para vender son ~10–12 tareas de **cableado**, no meses. Cambiar de base costaría más que terminar. Las pantallas del restaurante se portan igual, en el carril A desde A-15 |
| **A-50** | 9-sep-2026 | Prioridad de la sesión 3 | **Cablear, no construir motor** | `apps/web` no importa nada del backend: cero rutas de API, cero Server Actions, cero sesión. Tres sesiones de motor sin conexión al mundo. Nueva tarea **X-01** (resolvedor de sesión + puente HTTP), de carril A, publicada temprano porque desbloquea a los dos |
| **A-51** | 9-sep-2026 | Arneses de mutación | **Si no está enganchado a `verify`, no cuenta** | Codex enganchó los suyos (`verify:catalogo`, `verify:inventario`, `verify:comandos-catalogo`). Claude Code reportó 17 mutaciones con tabla detallada y el arnés no está en el repositorio: no es reproducible |

---

## Decisiones superadas

| ID | Decisión original | Estado |
|---|---|---|
| A-16 | "Todo local, Docker, sin despliegue" | **Superada** por A-39. Supabase gestionado es el entorno principal; el compose queda como prueba de portabilidad |
| A-20 (versión) | Next.js 14 | **Superada** por A-36. Next 14 dejó de publicarse en dic-2025. La forma (Next único, operación como cliente puro) sigue vigente |
| A-32 | Nombres de perfiles de giro, pendiente | **Resuelta** por A-42: selector de paquete con cinco giros |
| Secuencia F1.0→F1.5 original | Fundación → núcleo → catálogo → inventario → restaurante | **Superada** por A-41. Ver `docs/fase-1/15-AUDITORIA-F1.0-Y-REPLANTEAMIENTO.md`. Los documentos 08–12 no se tiran: su contenido se redistribuye |
| A-01 (recomendación inicial) | "Un código configurable por tenant, muchos inquilinos" | **Superada** por A-01 vigente. Miguel eligió ensamblaje por cliente. El análisis comparativo se conserva en `docs/01_MODELO_MASTER_POS.md` §2 |
| A-05 (recomendación inicial) | Confeti como piloto 1 | **Superada.** No hay cliente próximo de sistema; Confeti opera bien y no se toca |
| Híbrido Next + Vite | Dos aplicaciones separadas | **Superada** por A-20. El objetivo real (pantallas de operación rápidas) se logra con rutas cliente dentro de Next |

---

## Decisiones pendientes

| ID | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| **A-31** | Formato de ticket en v1: carta / 80 mm / 58 mm / combinación | Carta con `@media print` en F1.1; dejar la ruta abierta a 80 mm | F1.1-T16 |
| **A-33** | ¿Este repositorio se vuelve privado? | **Sí, privado.** Ver advertencia en `README.md` | Publicación de la auditoría de seguridad completa |
| **A-34** | Hardware del primer corte: impresora, cajón, báscula, escáner | Escáner de cámara y físico entran en F1.1-T17. Báscula, cajón y térmica se difieren | F1.1 cerrado |

---

## Reglas derivadas que no son negociables

Extraídas de las decisiones anteriores. Si una propuesta las viola, se rechaza.

1. **A-52:** repositorio y proyecto independientes por cliente; se permite extraer, copiar y adaptar piezas del Master POS. No se trasladan credenciales ni datos de otros clientes.
2. **Cero lógica de negocio** en RLS, Edge Functions o servicios propietarios. El backend debe correr en una PC del cliente.
3. **Los precios se calculan en el servidor.** Nunca se confía en el total que manda el cliente.
4. **Cobro, comanda, stock, caja y mesa son transaccionales e idempotentes.** O confirma todo, o no persiste nada.
5. **Los permisos se aplican en servidor.** Ocultar un botón no es autorización.
6. **Ningún error crítico se silencia.** Nada de `catch(() => {})`.
7. **El stock es un ledger inmutable.** Nunca leer-calcular-escribir un saldo.
8. **Ninguna función se declara terminada sin su prueba**, y sin pasar el estándar `morphiq-prs`.
9. **Cada corte debe agregar un capítulo al guion de demostración**, o ser cimentación obligatoria de algo que sí lo hace.
10. **Ningún PIN, contraseña, token ni dato de cliente** se copia a documentación o a este repositorio.

---

## Registro de sesiones

| Fecha | Dónde | Qué se resolvió |
|---|---|---|
| 6-sep-2026 | Cowork local | Lectura del paquete de auditoría Fase 0 (34 documentos). Interpretación de la visión, riesgos y contradicciones. Decisiones A-01, A-03, A-04, A-05, A-16 |
| 6-sep-2026 | Cowork local | Reencuadre: MorphiqPOS es herramienta de venta antes que producto. Guion de demostración. Decisiones A-17, A-18, A-19 |
| 7-sep-2026 | Cowork local | Auditoría del repo `POS-MH-Tiendita`. Catálogo de 9 ramas / ~180 capacidades / 30 giros. Entrevista dirigida: decisiones A-02, A-20 a A-30. Publicación de este repositorio |
| 7-sep-2026 | Cowork local | **Fase 0 cerrada.** Análisis estructural de ambas fuentes. Estrategia de fusión, modelo de datos unificado (~45 tablas), arquitectura del monorepo, sistema de diseño, mapa de defectos, y el plan completo de Fase 1 en 6 cortes. Ver `docs/fase-1/` |
| 7/8-sep-2026 | Claude Code | **Corte F1.0 ejecutado**, 12 de 13 tareas. Monorepo, TypeScript estricto, sistema de diseño con 36 primitivas tokenizadas, CSP con nonce, CI, 149 pruebas y 28 mutaciones. Decisiones A-35 a A-38. **SHA-256 del ZIP verificado: coincide.** Tres defectos encontrados por pruebas que la inspección no habría visto |
| 8-sep-2026 | Cowork local | **Auditoría independiente de F1.0 y replanteamiento.** F1.0 entregó fundación excelente y cero producto: 2 rutas, sin BD, sin auth, sin pantallas de negocio — culpa del plan, no de la ejecución. Decisiones A-39 a A-44. Nuevo corte **F1.1 POS que vende**. Ver `docs/fase-1/15` y `16` |
| 8-sep-2026 | Cowork local | **Reparto en dos carriles.** Codex entra como segundo desarrollador. Decisiones A-45 a A-48. `TEAM.md`, `18-REPARTO-DOS-CARRILES.md`, plantilla de reportes |
| 8/9-sep-2026 | Claude Code + Codex | **Sesión 2.** Carril A: A-01 (envoltorio `comando()`), 1 de 22. Carril B: B-01 a B-05 + 2 a medias, 5 de 24. Ambos reportes honestos |
| 9-sep-2026 | Cowork local | **Auditoría de la sesión 2.** Hallazgo central: `apps/web` no importa nada del backend — motor sin cableado. Se revisa y se descarta la mudanza a la tiendita (A-49). Decisiones A-49 a A-51. Prompts de la sesión 3 en `docs/fase-1/19` |
| 31-oct-2026 | Claude Code (nube) | **PAR-1 · paridad con POS Don Poncho.** Bloques A a D portados (PR A, sin migraciones) y el bloque E (pedido compartido y unir mesas, 186 y 187) listo sin fusionar. Decisiones A-53 a A-58. Progreso en `docs/paridad/PARIDAD-DON-PONCHO.md` |
| 31-oct-2026 | Claude Code (laptop) | **PAR-1 terminado.** Fase 3: la 186 y la 187 en la base compartida por `scripts/paridad-laptop.mjs` (ledger 117 → 119, puertas verdes, huella IDÉNTICA), PR #21 en producción. Fase 4: PR #1 de Don Poncho en `main` y en producción. Humo y huellas en los dos. El producto oculto del carrito compartido, arreglado en los dos repos (A-59). Reporte 023 §10 |

## A-52 · 20-oct-2026 · Master POS interno y extracción por cliente

Miguel aclaró expresamente el objetivo: el mismo POS completo para él y su equipo,
login central por PIN, dueño general con acceso a todos los modelos y demostraciones
por puesto. Los clientes reciben proyectos independientes ensamblados con piezas del
maestro y funciones nuevas cuando hagan falta. Se permite copiar y adaptar código.

Supera la restricción de A-01/R3 y cualquier texto anterior equivalente. Alternativa
rechazada: exigir paquetes publicados como única entrega o accesos separados por URL.
Consecuencia: cada extracción debe declarar su origen y llevar dependencias, esquema,
permisos y pruebas; las mejoras genéricas pueden regresar al maestro mediante revisión.
No elimina el aislamiento de datos ni los permisos en servidor. Ver D-42 y
[objetivo vigente](docs/MASTER-POS-VIGENTE.md).

## A-53 · 31-oct-2026 · PAR-1 · paridad con POS Don Poncho: cómo se porta

POS Don Poncho nació de `MorphiqPOS@5f4534c` y le quitó todo lo que no es restaurante. Lo que
arregló o construyó después vuelve al maestro **por cambio, nunca por carpeta** (copiar
carpetas borraría los otros giros): `git cherry-pick -n` de cada commit, choques resueltos a
favor del maestro multigiro, y sólo lo genérico. Alternativas descartadas: copiar los
archivos finales de Don Poncho (se perdería todo lo que el maestro tiene y Don Poncho podó) y
reescribir cada función (cuesta semanas que Miguel no tiene). Plan, tabla commit por commit y
estado en [`docs/paridad/PARIDAD-DON-PONCHO.md`](docs/paridad/PARIDAD-DON-PONCHO.md). Las
fichas de Don Poncho (`docs/para-el-maestro/`) se citan; no se copian.

- Las pruebas de navegador portadas usan la demo del restaurante del maestro
  (`demo-acople-restaurante`, `/api/catalogo/demostracion/resetear`, `equipo-demo.ts`) en vez
  del negocio de prueba de Don Poncho.
- Las excepciones de `verify:aspecto` y `verify:lecturas` se rehicieron con los testigos y las
  cuentas reales del maestro (las de Don Poncho daban por quitada la pestaña «Presentación»).
- La galería se regenera en la CI del maestro, no se copian los retratos de Don Poncho.

## A-54 · 31-oct-2026 · PAR-1 bloque A · los arreglos del arranque de Don Poncho

Los ocho defectos heredados que Don Poncho encontró al arrancar (su reporte 001 §4; DP-D14 a
DP-D19) los tenía también el maestro:

1. Next 16.3.8 con ejecución remota de código, DOMPurify y Zod → Next 16.4.3, DOMPurify
   3.4.17, Zod 4.6.7 (PR #19, lockfile regenerado con pnpm, no copiado).
2. Los arreglos del puente no llegaban a su columna `jsonb` (DP-D15); y un producto por medida
   acepta receta (DP-D14).
3. Las zonas fijas del salón (DP-D16).
4. Costo $0 y margen 100 % «sano» en un platillo sin receta: «receta pendiente» (DP-D17).
5. Las opciones que no salían en el menú público (DP-D18; la regla del título la reemplazó
   después DP-9.7).
6. El área de preparación con la que nace un producto: el servidor la aprende al crear (DP-9.1).
7. Los colores fijos de Morphiq en el carrito del mesero y en el marcador sin foto.
8. Las dos carreras de toques en la cocina (DP-D19).

**No entró:** DP-7b (sólo existía porque Don Poncho quitó la ruta de plantilla) ni el cambio
de DP-7g a la mutación de FORCE RLS (depende de DP-7f, el `verify:acople` reducido, DP-D21).

De paso, la CI del PR #19 sacó dos defectos del maestro que no venían de Don Poncho y se
arreglaron allí: `lista_espera_citas.anotar` aceptaba la clienta de otro negocio (R16) y la
galería dependía del día de la semana.

## A-55 · 31-oct-2026 · PAR-1 bloque B · DP-9 (el paquete 1 de cambios del cliente)

Recetas no pisa área ni visibilidad (DP-D22); el portal sin asignación de mesas y los globos
(DP-D23); la vista «Solicitudes» y la caja que ya no las ve (DP-D24, sólo el paquete
restaurante); cocina en el teléfono (DP-D25); botones sobre el menú QR (DP-D26, sin las
posiciones de la carta de Don Poncho); QR de las mesas con diseño (DP-D28); demo local en la
red y cookies `Secure` sólo con https (DP-D27).

**Adaptado:** `cookiesSeguras` también en las dos rutas del modo presentación (sólo del
maestro); `demo-local.mjs` arma una de las cinco demos del maestro con sus PIN públicos, en
vez de dar de alta a Don Poncho.

## A-56 · 31-oct-2026 · PAR-1 bloque C · DP-10 (el funcionamiento)

Estaciones Cocina y Bebidas con la estación en la sesión del servidor (DP-D31); la última caja
no cierra con cuentas vivas (DP-D32, sólo cuentas con mesa: los otros giros no cambian); el
puente de las mesas unidas (DP-D33, lo reemplaza el bloque E); la mudanza de un negocio
(DP-D34).

**Adaptado:** en la entrada con PIN la estación se lee del negocio y el empleo EFECTIVOS (el
gemelo del modo presentación); la mudanza se parametriza por negocio (`--org <slug> --id
<uuid>`, sin ningún id fijo) y la base nueva admite sólo los tres negocios que siembra la 042.

## A-57 · 31-oct-2026 · PAR-1 bloque D · DP-11.0 a 11.3 (la experiencia)

`idAlAzar` (DP-D37), el medidor de fluidez y la huella de los negocios; Morfi (DP-D38), el modo
espera (DP-D39) y los sonidos (DP-D40), para todos los giros. DP-11.4 (el diseño nuevo) NO
entra: Miguel no lo aprobó.

**Adaptado:**

- `idAlAzar` también en la cafetería y la ferretería (el contrato de Don Poncho las encontró).
- La huella toma todos los negocios (`--solo`/`--excluir`), compara sobre las columnas de la
  primera toma y conoce el relleno de la 187.
- El modo espera enseña la hora de `organizaciones.zona_horaria` (en Don Poncho estaba fija) y
  conoce las pantallas de cada giro: cobro y mostrador son caja, la barra de la cafetería es
  cocina; nunca la agenda, la recogida, los accesos ni el portal.
- El acceso por PIN de la cafetería suena y quita el candado del modo espera, como los otros dos.
- El medidor de fluidez entra a la demo con los PIN públicos de las demos.

## A-58 · 31-oct-2026 · PAR-1 bloque E · el pedido compartido y unir mesas desde el mapa (migraciones 186 y 187)

Lo que en POS Don Poncho vive en `fase-b`: el pedido compartido de la mesa (DP-D29) y unir mesas
desde el mapa (DP-D30), con las migraciones **186 y 187 copiadas byte por byte** (mismo número,
nombre y contenido; el ejecutor de cada repo les da el mismo hash), para que la base compartida
las reciba una sola vez y sirvan a los dos sistemas. Reemplaza el puente de DP-10.3.

- Entra como la diferencia `main..fase-b` de Don Poncho (ya trae resueltas sus fusiones), sin la
  188 (archiva demos en una base nueva: aquí dañaría a tres negocios reales).
- **No se fusiona** hasta que la base compartida tenga la 186 y la 187: el código lee tablas y
  columnas que todavía no existen. La migración la hace la laptop de Miguel con
  `scripts/paridad-laptop.mjs` (RUNBOOK §2: sólo `pnpm db:migrate`, por el CLI vinculado), que
  aborta si lo pendiente no es exactamente la 186 y la 187 y compara la huella de todos los
  negocios antes y después.
- Alternativa descartada: migrar desde la nube con el conector de Supabase (prohibido por el
  RUNBOOK y por el encargo).
- Convivencia: el código viejo del maestro y de Don Poncho pasa su integración contra una base con
  la 187. Riesgo de ventana (una unión creada con código viejo después de migrar no queda marcada):
  la fase 3 y la 4 van seguidas y fuera del horario de Don Poncho.
- En Don Poncho (`fase-b`): su `verify:acople` deja de exigir la 188 en la base compartida y su
  `db:migrate` se niega a migrar la compartida; la 188 sigue siendo para su base propia.

## A-59 · 31-oct-2026 · PAR-1 · lo que ya no se puede pedir sale del carrito compartido al enviar

Si el negocio ocultaba, desactivaba o cambiaba la regla de cantidad de un producto que ya estaba en
el carrito compartido de una mesa, «Enviar» fallaba para TODOS (`PRODUCTO_NO_ENCONTRADO` o
`CATALOGO_INVALIDO`) y sólo el teléfono que lo agregó podía quitar la línea.

- **Elección:** al enviar, en la misma transacción y bajo el mismo candado, se apartan las líneas
  que ya no se pueden pedir (`portal/carrito-disponibilidad.ts`), se quitan del carrito, el pedido
  sale con lo demás y la respuesta dice qué se quitó (`noDisponibles`). El estado del carrito marca
  cada línea con `disponible`, para que todos los teléfonos la vean antes de enviar. Agregar valora
  la cantidad con las reglas del envío. El mismo cambio en POS Don Poncho.
- **Alternativas descartadas:** quitar las líneas en el momento de ocultar el producto (acopla el
  catálogo con el portal y no cubre el cambio de regla de cantidad); dejar que cualquier teléfono
  quite una línea ajena no disponible (sigue trabando hasta que alguien la vea y la quite).
- **Consecuencia:** el teléfono que envía ve qué se quitó; los demás ven la línea marcada y luego
  el «Pedido enviado» de siempre, sin la lista. Guardar la lista para todos pediría una columna en
  `carritos_mesa` (migración): no entra hasta que haga falta.

## A-60 · 27-nov-2026 · PAR-2 · lo de Don Poncho posterior a la PAR-1 entra en bloque, con el maestro como tronco

- **Elección:** una sola fusión de tres vías con base `6ade1d9` (lo que la PAR-1 ya trajo), nuestro =
  el maestro, suyo = Don Poncho `a6c2649`. Entra como un commit de importación mecánico en la rama
  de integración `paridad-2` (sin la historia de git de Don Poncho ni lo que es del cliente), con los
  choques marcados y resueltos en commits posteriores. Los lotes son por zona y en orden de
  dependencia, cada uno un PR hacia `paridad-2`; a `main` entra un solo PR con la CI completa en
  verde y después de migrar producción. Detalle y mediciones: `docs/adr/0002-par-2-como-entra-don-poncho.md`.
- **Alternativas descartadas:** commit por commit como la PAR-1 (107 choques en los primeros 11 de
  58 commits de primer padre: ya son PR enteros y los archivos calientes chocan cada vez);
  reconstruir sobre Don Poncho revirtiendo DP-2b a DP-2g (28 choques al revertir más 159 al fusionar
  el maestro, el doble en el núcleo, y con el árbol podado de Don Poncho como tronco).
- **Consecuencia:** 137 choques en 2,155 archivos, 74 de ellos pruebas de navegador con el cambio de
  nombres de la PAR-1. La CI de `paridad-2` está roja hasta que cierran los lotes; cada lote declara
  las pruebas que lo cierran en `docs/paridad-2/PLAN.md`.

## A-61 · 27-nov-2026 · PAR-2 · la migración 188 de Don Poncho no entra; las demás, byte por byte

- **Elección:** del 189 al 204 el maestro lleva las migraciones de POS Don Poncho con su número y
  su contenido exactos (189 a 197, 201 y 204), fijadas por hash en
  `packages/data/src/migraciones/paridad-2.contrato.test.ts`. La 188 no entra y su número queda
  vacío para siempre.
- **Por qué no la 188:** en Don Poncho apaga los tres negocios de demostración de la 042 cuando la
  base no tiene más negocios que ésos. En una base nueva del maestro esa condición se cumple —la de
  la CI, la de quien desarrolla, la de un cliente recién extraído— y apagaría los demos, que aquí
  son el producto.
- **Alternativas descartadas:** una 188 «neutra» con el mismo número (el mismo número con otro hash
  es peor que un hueco: dos bases dirían cosas distintas de la misma versión); renumerar las
  siguientes (rompería la igualdad de ledger con Don Poncho, que es lo que deja mudar un negocio de
  una base a otra).
- **Consecuencia:** el ledger del maestro salta de la 187 a la 189; el ejecutor acepta huecos (Don
  Poncho mismo salta la 198-200, 202 y 203). El esquema que resulta es idéntico al de Don Poncho en
  la 204. Evidencia: `docs/paridad-2/lotes/LOTE-2.md`.

## A-62 · 28-nov-2026 · PAR-2 · las políticas de Don Poncho son configuración del negocio, con el valor por omisión según su plantilla; la primera, los descuentos

- **Elección:** lo que POS Don Poncho fijó en código como regla de SU restaurante y en otro negocio
  puede ser distinto se vuelve configuración del negocio (`configuracion.valores`, con su comando,
  su auditoría y su interruptor). El valor por omisión depende de la plantilla del negocio: en la
  plantilla restaurante, el de Don Poncho; en las de mostrador y salón, el que ya tenían en el
  maestro. Nadie cambia de comportamiento sin pedirlo.
- **La primera, los descuentos (H-006):** `descuento_siempre_pide_pin`. Encendida (restaurante por
  omisión, DP-D61): todo descuento, aunque sea de $1, lo firma un supervisor con su PIN. Apagada
  (tienda, cafetería, ferretería, estética por omisión; F-205 y D-28): cada puesto descuenta solo
  hasta su tope y, por encima, firma el supervisor. Lo decide `venta/politica-de-descuento.ts`, una
  función pura, y lo aplica `descontarLaOrden`, el único sitio donde se descuenta.
- **Lo que NO es configurable:** que la firma vaya atada a la cuenta. Va atada donde la cuenta existe
  antes de pedir el PIN (plantilla restaurante); en el mostrador la orden nace después del PIN y la
  firma lleva el monto exacto y es de un solo uso. Un negocio o una plantilla que no se reconoce cae
  en lo estricto en las dos cosas.
- **Alternativas descartadas:** dejar la regla de Don Poncho para todos (la tienda, la cafetería y la
  ferretería se quedaban sin descuentos: su orden no existe cuando el supervisor teclea el PIN);
  volver a la regla del maestro para todos (el restaurante perdería lo que Don Poncho endureció); una
  copia de la regla por giro (la que se queda atrás el día que el tope cambie).
- **Consecuencia:** el restaurante se comporta exactamente como en Don Poncho (sus pruebas pasan sin
  tocarse). El cobro del salón de la estética descuenta por su propio camino (`salon/cobro.ts`) con
  su tope: el interruptor no lo gobierna todavía. Las demás políticas (el PIN del cajero al cancelar,
  qué puestos pagan del cajón, quién mueve una cuenta, el folio por giro) siguen esta misma decisión
  en el lote 9. Evidencia: `docs/paridad-2/lotes/H-006.md`.

## A-63 · 28-nov-2026 · PAR-2 · si la cuenta cambia, el descuento se vuelve a valorar; y una cotización que se vuelve dinero pasa por la misma regla

- **Elección (H-018):** un descuento se autoriza para UNA cuenta. Todo comando que cambia las líneas
  de una orden con descuento lo vuelve a valorar en su misma transacción
  (`venta/revaluar-descuento.ts`, el único sitio que decide): se conserva sólo si sigue siendo menor
  que la venta y cabe en el tope de quien lo respalda; si no, **se quita**, y el comando lo dice en
  su respuesta y en su auditoría. Nunca se ajusta solo a otro monto: un descuento nuevo pide su
  propia autorización. Los descuentos son montos en centavos, no porcentajes: una cuenta que crece
  nunca agranda el descuento.
- **Quién lo respalda:** el puesto que lo autorizó con su PIN o, si se aplicó libre, el de quien lo
  pidió (`pidioRol`). El respaldo se lee de la auditoría del comando que lo aplicó. Es una LISTA:
  cuando las cuentas se unen o se dividen, la cuenta que resulta hereda los respaldos de las de
  origen y el descuento tiene que caber en el tope de TODOS. Un descuento sin respaldo (anterior a
  esta regla y aplicado libre) se quita al primer cambio de la cuenta; quien cobra lo vuelve a
  aplicar.
- **Elección (H-017):** una cotización es una propuesta; la nota es dinero. Al convertirla, el
  descuento global Y la rebaja por debajo del precio de catálogo pasan por `descontarLaOrden`, como
  cualquier descuento: bajo el tope de quien convierte, libre; por encima, la firma de un
  supervisor por ESE monto, de un solo uso. Honrar un precio cotizado cuando el catálogo subió
  también cuenta: es un PIN de más en un caso raro, contra un hueco de dinero.
- **Atómico:** todo comando que cambia líneas, descuenta o cobra bloquea primero la fila de la orden
  (`FOR UPDATE`). Sin eso la regla se burla con dos peticiones a la vez (H-027).
- **Sin migración:** el respaldo no vive en una columna de `ordenes`. La numeración de migraciones se
  comparte con POS Don Poncho y una del maestro pide reservar un número; se hará si la lectura de la
  auditoría llega a pesar (hoy va por el índice `auditoria_por_accion`).
- **Descartado:** ajustar el descuento al tope cuando ya no cabe (cambia un monto que nadie
  autorizó); comparar con el puesto de quien edita (el dueño que corrige una cuenta «lavaría» el
  descuento libre de la cajera); guardar el precio de catálogo del día de la cotización para
  distinguir «el catálogo subió» de «se cotizó por debajo» (no hay esa columna y pide migración).
- **Consecuencia:** en el restaurante («siempre con PIN») anular un platillo puede quitar el
  descuento; la pantalla avisa y el supervisor lo vuelve a firmar. A la cajera de la ferretería ya no
  le basta cotizar para descontar por encima de su tope. Evidencia y ataques:
  `docs/paridad-2/lotes/H-017-H-018.md` y los informes de revisión en `.work\par2\resumenes\`.

## A-64 · 28-nov-2026 · PAR-2 · qué puestos pagan una compra con el efectivo del cajón es política del negocio, por plantilla

- **Contexto (H-014):** con la paridad entró al código que comparte la ferretería una regla del
  restaurante de origen: el almacén ya no registra compras de contado que salen del cajón. En la
  ferretería del maestro el almacén sí pagaba del cajón, y sus dos pruebas quedaron en rojo.
- **Elección:** es una política más del negocio (A-62), con su valor por omisión según la plantilla:
  en la plantilla de restaurante el almacén NO paga del cajón (lo hace quien tiene la caja, como
  llegó); en ferretería, tienda, abarrotes, cafetería y estética el almacén SÍ puede, como antes de
  la paridad. El dueño lo cambia en su configuración. La regla vive en el servidor (R11): el comando
  la lee del documento de configuración dentro de su transacción; la pantalla sólo la refleja.
- **Lo que no cambia:** pagar del cajón exige caja abierta y deja su movimiento de caja, sea quien
  sea; un puesto sin permiso recibe `SIN_PERMISO`, no un error interno.
- **Descartado:** dejar la regla del restaurante para todos (le quita a la ferretería una función
  que tenía) o quitarla para todos (el restaurante perdería una política que pidió).

## A-65 · 28-nov-2026 · PAR-2 · el folio se pinta siempre con el formato del negocio; nadie pinta el folio crudo

- **Contexto:** con la paridad entró el contrato «ningún papel ni pantalla pinta el folio crudo»; en
  el maestro quedan pantallas y papeles de otros giros que leen `.folio` directo, y la prueba del
  contrato está en rojo.
- **Elección:** todo folio que ve una persona (ticket, nota, cotización, pantallas, reportes y
  exportaciones) pasa por el formateador único, que toma el prefijo de la configuración del negocio.
  Por omisión NO hay prefijo en ninguna plantilla: el prefijo es marca del negocio y lo pone su
  dueño. El número guardado no cambia; no hay migración.
- **Descartado:** un prefijo fijo por giro (sería una marca que nadie eligió) y exceptuar a los otros
  giros del contrato (el contrato es justo lo que impide que el folio se pinte de dos maneras).

### Enmienda a A-64 · 28-nov-2026 · el cajero también es política del negocio

- **Contexto (L9E-2 del escéptico):** antes de la paridad, el cajero de un giro de mostrador pagaba
  del cajón una nota recibida (el comando no miraba el puesto). La regla del restaurante de origen
  (sólo la gerencia paga del cajón) se lo quitó a todos los giros.
- **Elección:** la misma política, con un segundo interruptor: `cajero_paga_del_cajon`, con el mismo
  patrón que el del almacén (clave en la configuración, sólo por su comando, dueño o administrador,
  auditada) y el mismo valor por omisión según la plantilla: en restaurante NO; en ferretería, tienda,
  abarrotes, cafetería y estética SÍ, como antes. No abre nada nuevo: el cajero sólo paga del cajón en
  los comandos de compra que su puesto ya podía ejecutar; mesero, cocina y los demás, nunca.
- **Lo que no se toca aquí (H-043):** el pago a proveedor en efectivo que no deja movimiento de caja y
  el retiro con motivo libre son anteriores a la paridad y piden su propio diseño (de qué cajón sale).

## A-66 · 29-nov-2026 · PAR-2 · las migraciones propias del maestro se numeran desde el 900

- **Contexto:** al aplicar en producción las once migraciones de Don Poncho (189 a 204), `verify:rls`
  encontró que dos funciones de disparador (`costo_exacto_coherente()`, de la 195, y
  `productos_orden_al_cambiar_de_categoria()`, de la 196) conservan `EXECUTE` para `PUBLIC`: esas
  migraciones las crean sin revocar, y un `alter default privileges in schema public` no quita el
  `EXECUTE` que Postgres da de fábrica a `PUBLIC`. La 195 y la 196 están fijadas por hash y ya
  aplicadas: no se editan (A-61). Hace falta una migración nueva que sólo existe en el maestro.
- **Elección:** las migraciones propias del maestro se numeran **del 900 en adelante**. La primera,
  la 900, revoca ese `EXECUTE`. Don Poncho sigue numerando desde el 205.
- **Por qué no la 205:** es el siguiente número de Don Poncho. Si allá nace otra 205, las dos bases
  dirían cosas distintas de la misma versión, que es justo lo que A-61 llama peor que un hueco.
- **Por qué no un número vacío (198 a 200, 202, 203):** ninguna rama de Don Poncho los usa hoy
  (comprobado en sus 72 ramas remotas), pero son cinco y se acaban; y un número menor que el último
  aplicado se lee como una migración vieja.
- **Por qué funciona:** el ejecutor aplica lo que está en disco y no en el registro
  (`ejecutor.ts`), así que acepta huecos y números altos; con tres dígitos el orden numérico y el
  alfabético coinciden; en una base nueva la 900 corre después de todas las de la paridad, que es
  donde tiene que correr una corrección.
- **Consecuencia:** el registro del maestro tendrá filas que el de Don Poncho no tiene. Si Don
  Poncho quiere la misma corrección puede traer la 900 tal cual (el número también está libre allá)
  o escribir la suya; revocar dos veces no hace daño. Va anotado en
  `docs/paridad-2/PARA-DON-PONCHO.md` (DP-P16). El contrato de migraciones
  (`paridad-2.contrato.test.ts`) anota cada 9xx como propia del maestro.

## A-67 · 29-nov-2026 · PAR-2 · DP-26 entra como último lote; que una caja de otro día no cobre es política del negocio, por plantilla

- **Contexto:** Don Poncho unió el 28-11 un commit más (`b9a524fa`, DP-26, sin migración) después de
  la línea base de esta paridad (`a6c2649`): una caja abierta en un día de trabajo anterior no cobra
  hasta su corte, el corte «sin conteo» con el PIN de un supervisor y un guion de soporte para
  repartir una caja olvidada. Trae su ficha para el maestro
  (`docs/para-el-maestro/43-caja-pendiente-de-corte.md`), que lo declara genérico.
- **Elección:** se trae en esta misma paridad (lote 11, `par2/lote-11-dp26`), para cerrar al nivel de
  Don Poncho de hoy y no al de antier. El candado sigue el patrón de A-62 y A-64: una clave en
  `configuracion.valores`, leída dentro de la transacción del comando, que sólo fijan el dueño o el
  administrador por su propio comando, con auditoría. Valor por omisión según la plantilla:
  **restaurante, encendida** (como en Don Poncho); **cafetería, tienda/abarrotes, ferretería y
  estética, apagada** (como estaban: nadie cambia de comportamiento sin pedirlo). Con la política
  apagada el negocio se comporta exactamente como antes.
- **El espejo del modo presentación nunca queda bloqueado**, tenga la plantilla que tenga: su caja
  es escenografía y lleva días abierta. Un bloqueo ahí rompería una presentación de venta.
- **Lo que es dinero se trae tal cual:** mismo cálculo, mismo orden de candados, mismas
  autorizaciones de un solo uso. «Corte sin conteo» y la hora de cambio de día existen para todos
  los giros (son herramientas); el aviso grande y el bloqueo, sólo con la política encendida.
- **Alternativas descartadas:** dejarlo para una PAR-3 (el maestro cerraría un commit por detrás de
  Don Poncho, y es justo una regla de dinero); encenderlo para todos los giros (una tienda con una
  caja de días atrás dejaría de cobrar al desplegar, sin haberlo pedido).
- **Consecuencia en producción:** el restaurante real del maestro tiene cajas abiertas de días
  atrás; al desplegar este lote no cobrará en ellas hasta hacer su corte (con conteo, o sin conteo
  con el PIN de un supervisor) y abrir la de hoy. Es lo que la regla busca, pero hay que avisarle a
  Miguel antes de desplegar.
