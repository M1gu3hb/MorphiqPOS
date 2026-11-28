# ORIGEN-PAR2 · de dónde sale lo que entró en la PAR-2

El commit `PAR-2.2` de la rama `paridad-2` trae a este repositorio el trabajo de **POS Don Poncho**
(`M1gu3hb/POS-Don-Poncho`) posterior a la PAR-1. Entró como **un árbol**, sin su historia de git: es
el repositorio de un cliente. Este archivo dice de qué commits sale cada cosa, para poder ir a
leerlos allá.

## Los puntos

| Qué                                       | Repositorio    | Commit                                         |
| ----------------------------------------- | -------------- | ---------------------------------------------- |
| Donde Don Poncho nació del maestro        | MorphiqPOS     | `5f4534c` (25-10-2026)                         |
| La raíz de Don Poncho (importa ese árbol) | POS-Don-Poncho | `cf12dcd`                                      |
| Hasta donde la PAR-1 ya lo había traído   | POS-Don-Poncho | `6ade1d9` (31-10-2026)                         |
| Lo que entra en la PAR-2                  | POS-Don-Poncho | `6ade1d9..a6c2649` (DP-12 a DP-25, 21-11-2026) |
| Sobre qué entra                           | MorphiqPOS     | `main` en `0dabd47` («PAR-1 cerrado»)          |

## Cómo se hizo

Una fusión de tres vías, sin tocar la historia (ADR `docs/adr/0002-par-2-como-entra-don-poncho.md`):

```bash
git remote add donponcho https://github.com/M1gu3hb/POS-Don-Poncho.git
git remote set-url --push donponcho NO-SE-EMPUJA-A-DON-PONCHO
git fetch donponcho
node scripts/paridad-2/importar.mjs      # base 6ade1d9 · nuestro = paridad-2 · suyo = a6c2649
```

El guion es mecánico y se puede repetir: el mismo punto de partida da el mismo árbol
(`b34460d9d390` sobre `a812dfe`). No resuelve nada:

- **entraron 1,938 archivos** (1,453 nuevos y 485 cambiados);
- **48 quedaron con las marcas de choque** de git (estilo `zdiff3`); se resuelven en los commits
  siguientes, uno por zona: la lista viva está en `docs/paridad-2/CHOQUES.md`;
- **143 se quedaron como estaban en el maestro**: lo que es del cliente (su marca, su carta, sus
  documentos, sus guiones), lo que una herramienta del maestro regenera, y 10 archivos que Don
  Poncho borró y el maestro conserva hasta decidirlos. Las reglas: `scripts/paridad-2/reglas.mjs`.

## Lo que entró, por etapa de Don Poncho

Cada renglón es un PR de Don Poncho (su commit de primer padre en `main`).

| Etapa | Commit                                                                          | Qué                                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DP-12 | `bb06497`                                                                       | Correcciones y funcionamiento final                                                                                                                                   |
| DP-13 | `2896f4c` `7b36dd0` `187c172`                                                   | Los bloqueantes de la auditoría, el portal del comensal, lo que encontró el QA                                                                                        |
| DP-14 | `68f12a2` `c5709f6` `7aa5389` `7bdd524`                                         | Lo quitado, descuentos con clave, dos cajas, barbacoa por kilo, opciones en el servidor, el papel que suma, el corte y los topes                                      |
| DP-15 | `cd76829` `8e06826`                                                             | La auditoría por función, el 25006, la cajera (su mudanza a base propia no entra: es de su operación)                                                                 |
| DP-16 | `8f271a2` `2e8da35` `4343e62` `a947fcb`                                         | Para llevar desde la Caja, retiros con PIN, las opciones cobran, la cocina con volumen, el teléfono de cocina, el menú del comensal                                   |
| DP-17 | `afc7bd4`                                                                       | Las mejoras que dejó el QA de DP-16                                                                                                                                   |
| DP-18 | `197614f` `f8420ba` `6222130` `3a02a1e`                                         | Lo que encontró Miguel, el simulador de jornada, lo que dejó la semana                                                                                                |
| DP-20 | `0b754ed` `faed6cc`                                                             | La impresión directa por la app, el cajón, las copias, el laboratorio de hardware; el «modo compatible»                                                               |
| DP-21 | `13e9d77` `bed26a5` `a69b8b2` `8971c94`                                         | IVA, PIN, propina, cajas con nombre, folios, cajón y voz; lo táctil, cambiar de mesa, gastos, el ticket; el tablero, la Configuración y las guías                     |
| DP-22 | `ff03687` `829b13d` `e4c45f5` `6b76050` `e4e0a70` `ca7e6f1` `409623e` `1c450ec` | El día del negocio, los guiones de producción, el dinero contra el oráculo, el arnés táctil, salón y cocina, inventario, el costo exacto, el día de bots              |
| DP-23 | `101f86f`                                                                       | El toque seguro del mesero y Apariencia responsive                                                                                                                    |
| DP-24 | `2177da7` `515d451` `2637e80` `16a5c41` `e3d80ac` `548e216`                     | Quién quita y cancela; el menú con su orden y sus colores; las copias; la Caja manda; la cocina por platillo; unir mesas poco a poco                                  |
| DP-25 | `0f09342` `8f1d6b0` `5632f7f` `77cc47b` `6e22e21` `4e0232e` `1e42c68` `a6c2649` | Dinero y permisos, pedir la cuenta con pendientes, unir sin equivocarse, lo que ve el mesero, ocultar eligiendo dónde, el dueño ve el PIN, el número de mesa repetido |

Migraciones que entran: 189 a 197, 201 y 204. La 188 de Don Poncho (archiva los demos) no entra: en
el maestro los demos son el producto.

## Lo que NO entró y por qué

- **Lo del cliente**: `don-poncho.*` (marca y estilo), `apps/web/public/menu-qr/`, `docs/cliente/`,
  y los guiones atados a su organización.
- **Sus documentos** (`DECISIONES.md`, `docs/BITACORA.md`, `docs/PROGRESO-DP*.md`, `docs/reports/`,
  `docs/para-el-maestro/`, `docs/qa*/`): se citan desde `docs/paridad-2/`, no se copian.
- **Las podas DP-2a a DP-2h** (giros, demos, modo presentación, dueño general, selector de modelos,
  puertas y CI reducidas): son anteriores a `6ade1d9` y nunca salieron del maestro.
