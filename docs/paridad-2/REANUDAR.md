# PAR-2 · Cómo reanudar (pausa del 28-11-2026, 18:30)

Miguel pidió parar: necesita su uso del plan para otra tarea. **Todo quedó detenido y sin nada a
medias.** Este archivo es lo primero que se lee al reanudar; después, `ESTADO.md` (la bitácora
completa) y `HALLAZGOS.md`.

## 0. Estado al 29-11, 07:15 (léelo antes que lo demás: lo de abajo es de la pausa del 28-11)

- **El PR 23 está UNIDO a `main` (`b00a074e`) y desplegado** (`morphiqpos-5ueuc3mk1`, 07:00). La rama
  `paridad-2` ya cumplió; el trabajo sigue en **`par2/fase-4`** (árbol `.work\par2\m`, sale de `main`).
- **Producción está en la migración 204** (130 filas en el registro). Respaldo de los once negocios
  en `D:\mpos-tmp\par2\respaldo\2026-11-29\`. Para volver atrás el código: despliegue anterior
  `morphiqpos-pypg6sabp`.
- **Modo DIRECTOR desde el 75 %** de la ventana de 5 horas (o cualquier semanal sobre 85 %).
- **Lo que falta, en orden:**
  1. **Lote `par2/f4-contrato`** (árbol `l11`, flujo `wf_f77883b2-34b`): migración 900 (H-060) y
     contrato del esquema (H-059). Al entregar: leerlo; unirlo a `par2/fase-4`; PR a `main`; CI;
     `node ../herramientas/fase4-env.mjs cli -- pnpm --filter @morphiqpos/data ensayo` y luego
     `… -- pnpm db:migrate` (UNA migración, sólo en modo TRABAJO);
     `node ../herramientas/fase4-env.mjs verificar -- pnpm verify:esquema` y `… verify:rls`: las dos
     en verde; unir.
  2. **Una hora después del despliegue (≈08:00):** releer los errores de Vercel
     (`vercel logs --no-branch --environment production --since 90m --level error`, desde
     `scratchpad\vercel-maestro`, con `XDG_DATA_HOME=%APPDATA%\xdg.data`).
  3. **Fase 5:** la pasada completa del restaurante del maestro (arnés táctil, un día de bots), el
     humo final de los otros giros y del modo presentación, y H-058 con más muestra.
  4. **Informe de cierre** (`docs/reports/`) y resumen corto en el chat.
- **Cómo se entra a producción** (nada de esto imprime valores): `herramientas\fase4-env.mjs`.
  `sesion` = leer por el pooler de sesión con la credencial de `_PRIVADO\fase-a.env`; `cli` = migrar
  por la CLI de Supabase vinculada; `verificar` = las dos verificaciones. **`fase-a.env` es del
  despliegue antiguo del cliente de origen: su `PIN_PEPPER` y su `SESSION_SECRET` NO son los del
  maestro y no se usan.** Los del maestro sólo existen en Vercel (sensibles, no se leen de vuelta).
- **Nunca desde aquí:** teclear un PIN en producción (ni de demo), `sembrar-demos` contra
  producción (dejaría a los demos sin entrar: no hay pimienta), `verify:esquema --actualizar`.
- **Para Miguel, hasta ahora:** el humo con sesión; resembrar los cuatro demos desde su pantalla; no
  hay copia fuera de Vercel de `PIN_PEPPER`/`SESSION_SECRET` del maestro; respaldar
  `_PRIVADO\maestro-pin-cifrado.clave.txt` y la llave de las apps; probar el `.exe` y la `.apk` en
  un aparato; unir el PR 4 del repo de apps; decidir H-043/H-048.
- Lo último, siempre, en las «Novedades» de `ESTADO.md`.

## 1. Qué se detuvo y cómo quedó

- **Agentes:** detenidos los dos flujos que corrían. Ningún worktree quedó con cambios sin guardar
  (comprobado uno por uno a las 18:30) y no quedó ningún proceso de los agentes vivo.
  - Tanda 5 (`wf_dbc0ae3d-7c6`): entregaron 6 de 7. `lote-7b` (las pruebas de navegador) se cortó a
    media corrida; lo que hizo está en commits (`PAR-2.L7.5` a `.7`), pero su informe no cubre esa
    parte.
  - Tanda 6 (`wf_2a6d65da-26d`): `l8e-esceptico` y `lote-6c` llevaban 2 minutos; no dejaron nada.
    `l4-r3`, `l10b-r3` y `apps-r2-revisor` no llegaron a empezar.
- **Temporizadores:** detenidos. Nada va a despertar la sesión.
- **Postgres desechable** (`127.0.0.1:55433`): sigue arrancado; no gasta uso del plan.
- **Producción:** no se tocó nada en todo el encargo. No hay PR abierto a `main`. No se migró nada.

## 2. Dónde está `paridad-2` (empujada)

Unido y verificado sobre el árbol entero (`D:\mpos-tmp\par2\post-union-5\`): **unitarias 9,445 de
9,445, integración 1,483 de 1,483**, tipos, lint y formato en 0, las nueve puertas sueltas en verde.

Unido: lotes 0, 1, 2, 5, 10 (y su primera vuelta de arreglos), 8 (con su segunda vuelta), 9a, 6a,
9b, H-006, H-012, H-016, H-017/H-018 y el lote 4 (H-034).

## 3. Ramas entregadas y SIN unir

| Rama                                             | Worktree | HEAD       | Qué trae                                                                                                        | Qué le falta para unirse                                                                                          |
| ------------------------------------------------ | -------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `par2/lote-8-tercera`                            | `l8`     | `bcaac582` | Tercera y cuarta vuelta de la guarda de base (H-045, L8D-1 a L8D-10). **Bloquea la Fase 4.**                    | Su escéptico (`l8e-esceptico`) y la lectura de la dirección en TRABAJO.                                           |
| `par2/lote-9-politicas`                          | `l9`     | `2a5ce1b0` | El cajero en la política del cajón (H-044).                                                                     | Lectura de la dirección. Pruebas de 5 mutantes vivos. ESLint sin confirmar (se le colgó al autor).                |
| `par2/lote-4-dinero`                             | `h017`   | `13fc50ff` | H-039 (la parte sin líneas se cancela sola).                                                                    | `l4-r3` (el importe anulado es el VALOR de lo anulado, nunca negativo) y la lectura de la dirección.              |
| `par2/lote-10-arreglos`                          | `l10`    | `c0818469` | Segunda vuelta de las puertas de fuga y acople, H-032 y H-046.                                                  | `l10b-r3` (quitar un `@ts-expect-error` nuevo y dos bordes).                                                      |
| `par2/lote-7-e2e`                                | `l1`     | `0fe92297` | Pruebas de navegador: la paridad del restaurante corrida, 3 arreglos, `jugo-mixto` fuera, el modo presentación. | Relanzar `lote-7b` (lee su `LOTE-7.md` y sigue): el resto de la CI y los otros giros. Su revisor.                 |
| `par2/lote-6b-giros`                             | `l6`     | `2f1cb241` | H-042 (vocabulario) y un contrato por giro del modo compatible.                                                 | `lote-6c`: la impresión sin diálogo en los otros cuatro giros (H-049, ALTO). Su revisor.                          |
| `par2/catalogo`                                  | `l5`     | `7bbff4a1` | `docs/CATALOGO-DE-FUNCIONES.md` (90 funciones) y su generador.                                                  | Un vistazo y unir.                                                                                                |
| `par2/cliente-morphiq` (repo `morphiq-pos-apps`) | `apps`   | `c13fead`  | El maestro como cliente de las apps, con los arreglos de su revisión.                                           | `apps-r2-revisor`. Después, la dirección: crear la llave propia, escribir su huella, compilar, publicar (Fase 3). |

Todos los worktrees están en `D:\MIS PROYECTOS\MORPHIQ POS\.work\par2\`. Los informes de revisión,
en `.work\par2\resumenes\` (`rev-*.md`).

## 4. Cómo relanzar a los agentes

El guion con TODAS las tareas ya escritas es `.work\par2\herramientas\wf-tanda-3b.js`. Se lanza con
la herramienta Workflow por `scriptPath`, y en `args` va `{ "tareas": [...], "maximo": 3 }`.

1. **Primera tanda al reanudar** (en este orden): `l8e-esceptico`, `lote-7b`, `lote-6c`, `l4-r3`,
   `l10b-r3`, `apps-r2-revisor`.
2. **Tareas que faltan por ESCRIBIR en el guion:** lote 9c (PO-01 el PIN del cajero al cancelar,
   PO-25 el mesero mueve sólo sus cuentas, PO-23 la zona horaria fija en 15 archivos, y generalizar
   los 18 comandos con `PAQUETES_RESTAURANTE` que sirven a otros giros); las pruebas de los mutantes
   vivos del cajero; y los revisores de los lotes 6b, 6c, 7 y del catálogo.
3. Reglas que ya van en cada encargo: sólo Sonnet o Haiku, máximo 3 a la vez, nada remoto, los
   agentes no publican ni unen, y sólo matan sus propios procesos por PID.

## 5. Lo que hace la dirección (modo TRABAJO)

1. Leer los diffs de `par2/lote-8-tercera`, `par2/lote-9-politicas` y `par2/lote-4-dinero` (seguridad
   y dinero), unirlos con `git merge --no-ff`, y verificar con
   `bash .work/par2/herramientas/verificar-arbol.sh <carpeta>` (25 a 40 minutos, no gasta uso).
2. Unir lo demás conforme pase su revisión. Correr `pnpm verify` completo.
3. Fase 3: publicar las apps del maestro (llave propia en `_PRIVADO\apps`, sin imprimirla).
4. PR único de `paridad-2` a `main`, con la CI en verde.
5. **Fase 4**, sólo después de unir `par2/lote-8-tercera`: respaldo con `scripts/exportar-negocio.mjs`
   a `D:\mpos-tmp\par2\respaldo\`; migrar con `pnpm db:migrate` (nunca con `paridad-laptop.mjs`,
   nunca `--emitir` sin archivo, y revisando antes a qué proyecto está vinculada la CLI); variables
   de Vercel (una `PIN_CIFRADO_CLAVE` nueva, generada y sin imprimir); desplegar; humo sin cobrar;
   volver a sembrar los demos.
6. Fase 5 (la pasada completa al restaurante del maestro) y el informe de cierre.

## 6. Hallazgos abiertos que importan (el detalle, en `HALLAZGOS.md`)

- **H-045 (alto):** caminos que escriben en la base fuera de la guarda; arreglado en
  `par2/lote-8-tercera`, sin unir.
- **H-049 (alto):** sólo el restaurante imprime sin diálogo; los otros cuatro giros no.
- **H-025 (medio):** las pruebas de navegador de la CI no se han corrido completas.
- **H-047 (medio):** `next build` falla a veces con `SecurityFatalError`; sin causa todavía.
- **H-043 y H-048 (medios, anteriores a la paridad):** el pago a proveedor en efectivo y el canje en
  efectivo descuadran el corte. No se tocan en esta paridad: piden diseño propio.

## 7. El uso del plan: lo aprendido (léelo antes de lanzar nada)

- Al pausar: ventana de 5 h en ~30 %, semanal de todos los modelos en 83 %, semanal de Fable en 88 %.
  La semana reinicia el 29-11 a las 02:00 (hora local).
- **Esta conversación ya es muy larga (unos 700 mil tokens): cada llamada cuesta cerca de un tercio
  de punto del semanal de Fable, y una llamada después de más de una hora sin actividad cuesta unos
  7 puntos** (la caché caduca a la hora y se relee todo). **Lo más barato para reanudar es abrir una
  sesión NUEVA y pedirle que lea este archivo y `ESTADO.md`.**
- Tres agentes Sonnet a la vez gastan cerca de 1 punto de la ventana de 5 h por minuto (menos si
  corren pruebas largas) y unos 2 puntos del semanal por hora de agente.
- No dejar temporizadores ni agentes corriendo si Miguel necesita su uso.

## 8. Para Miguel (lo que sólo él puede hacer o decidir)

- Respaldar fuera de la máquina la llave de firma de la app del maestro cuando se cree (es lo único
  irreversible de la Fase 3).
- Decidir de qué cajón sale un pago a proveedor en efectivo (H-043, H-048).
- Decidir si se sube la versión de Next (H-047), cuando se sepa la causa.
- La próxima construcción de la app del cliente de origen desde `main` del repo de apps llevará el
  filtro USB del DP-24: probarlo en su aparato antes de publicar.
- Probar en aparatos reales (impresora, tableta) y teclear los PIN reales: nada de eso lo hace un
  agente.
- H-008: la sesión de la presentación conserva sus 8 horas (no sigue la política de 30 minutos).
- Los 7 worktrees viejos de `MorphiqPOS\.claude\worktrees\` siguen ahí, sin tocar.
