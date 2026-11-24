# Dieline: acomodo nested — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar el acomodo nested (columnas intercaladas) al cálculo, al dibujo y a la pantalla del dieline.

**Architecture:** El cálculo nested vive en `calculo.ts` (ancho y fondo del paquete según el acomodo) y el dibujo en `svg.ts` (posición de columnas y corrimiento de las impares); la pantalla solo agrega el selector y lo pasa en `EntradaDieline`.

**Tech Stack:** TypeScript, React 19, Vitest, Playwright (Python).

**Spec:** `docs/superpowers/specs/2026-10-21-dieline-nested-design.md`

## Global Constraints

- `Acomodo = 'normal' | 'nested'`; nested solo cambia algo con columnas ≥ 2.
- Nested: paquete a lo ancho `d + (c − 1)·d·√3⁄2`; fondo = tapa `f·d + d⁄2`; paso entre columnas `d·√3⁄2`; columnas impares (índice 1, 3, …) corridas `d⁄2` a lo largo.
- Por defecto: nested con 24 latas o más (`acomodoPorDefecto(latas)`), normal con menos; solo se aplica al elegir un paquete.
- Ejemplo fijo para pruebas: 24 Atlantic nested (d 2.5, costado 4.6, 6 × 4, lateral 2): paquete 13.3253", fondo 11.25", largo 31.7", ancho 17.3253".
- Textos: "Acomodo", "Normal", "Nested"; resumen "Acomodo: Nested".

## Review Focus

- Cambiar a Nested con 1 columna: todo igual que Normal (sin `NaN` ni corrimiento). Prueba en Task 1 y Task 2.
- Nested con un solapado que deja la media tapa chica (manga corta): el aviso `media-tapa-chica` sigue saliendo con el fondo nested. Prueba en Task 1.
- 24 latas → Nested; luego escribir columnas a mano: el acomodo no cambia solo. Prueba en Task 3 (e2e).
- Manga sugerida nested distinta de la normal para 24 latas (el largo cambia de 29.2" a 31.7"). Prueba en Task 3 (e2e: la manga del resumen cambia al pasar Normal ↔ Nested).
- 12 latas en Nested a mano: ancho `2.5 + 3·2.165 = 8.995 + 4` = 12.995". Prueba en Task 1.

---

### Task 1: Cálculo nested

**Files:**
- Modify: `src/lib/dieline/calculo.ts`, `src/lib/dieline/envases.ts`
- Test: `src/lib/dieline/calculo.test.ts`, `src/lib/dieline/envases.test.ts`

**Interfaces:**
- Produces: `type Acomodo = 'normal' | 'nested'` (en `calculo.ts`); `EntradaDieline.acomodo: Acomodo`; `anchoPaquete(diametro: number, columnas: number, acomodo: Acomodo): number`; `fondoPaquete(diametro: number, filas: number, columnas: number, acomodo: Acomodo): number`; `paqueteLargo(alto: number, diametro: number, filas: number, columnas = 1, acomodo: Acomodo = 'normal'): number`; `Geometria.acomodo: Acomodo`; en `envases.ts`: `acomodoPorDefecto(latas: number): Acomodo`.

- [ ] **Step 1: Tests:** con el ejemplo fijo → `geo.paqueteAncho ≈ 13.3253`, `geo.ancho ≈ 17.3253`, caras `[m, 4.6, 11.25, 4.6, m]` con `m = (rep − 9.2 − 11.25)/2` para `repeticion: 34.95`, `geo.paqueteLargo ≈ 31.7`, `geo.acomodo === 'nested'`; 12 latas nested a mano (4 × 3) → ancho ≈ 12.9952; 1 columna nested = normal (ancho y caras iguales); `repeticion: 24` nested → `media-tapa-chica`; `acomodoPorDefecto(6|12) === 'normal'`, `acomodoPorDefecto(24) === 'nested'`. Los objetos de prueba existentes agregan `acomodo: 'normal'`.
- [ ] **Step 2:** `npx vitest run src/lib/dieline` → FAIL.
- [ ] **Step 3:** Implementar; `calcularDieline` usa `anchoPaquete` y `fondoPaquete`; PantallaDieline pasa `acomodo: 'normal'` mientras llega Task 3.
- [ ] **Step 4:** `npx vitest run` → PASS; `npx tsc --noEmit` limpio.
- [ ] **Step 5:** `git commit -m "feat(dieline): cálculo del acomodo nested"`

### Task 2: Dibujo nested

**Files:**
- Modify: `src/lib/dieline/svg.ts`
- Test: `src/lib/dieline/svg.test.ts`

**Interfaces:**
- Consumes: `Geometria.acomodo` (Task 1).
- Produces: `svgPlano` sin cambio de firma.

- [ ] **Step 1: Tests** con el ejemplo fijo (`repeticion: 34.95`): el fondo tiene 24 círculos (contar los `<circle` cuyo `cy` cae dentro de la cara fondo); los `cx` distintos del fondo forman 6 valores a paso `2.5·√3⁄2` (±1e-3) empezando en `lateral + 1.25`; en la columna 1 el primer `cy` del fondo es `fondo.y0 + 1.25 + 1.25`, en la columna 0 `fondo.y0 + 1.25`; hay 12 siluetas (`data-pieza="lata"`); las líneas magenta están en `x = 2` y `x = 2 + 13.3253`; con 1 columna nested el SVG es igual al normal.
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Implementar: `xLata(i) = lateral + i·paso` con `paso = d·√3⁄2` en nested (d en normal); corrimiento `dy(i) = nested && i impar ? d⁄2 : 0`. Fondo: centros `fondo.y0 + r + dy(i) + j·d`. Media tapa de arriba: centros `tapaArriba.fin − r − dy(i) − k·d` hasta salir del borde; media tapa de abajo: `tapaAbajo.y0 + r + (d⁄2 − dy(i)) + k·d` en nested (sin cambio en normal). Costados: silueta de la columna i desplazada `dy(i)` hacia el fondo (`costado1.y0 + dy(i)`, `costado2.y0 − dy(i)`), recortada por el `dl-clip`.
- [ ] **Step 4:** `npx vitest run` → PASS.
- [ ] **Step 5:** `git commit -m "feat(dieline): dibujo nested"`

### Task 3: Selector de acomodo en la pantalla

**Files:**
- Modify: `src/components/dieline/PantallaDieline.tsx`
- Test: `e2e_dieline_nested.py` (scratchpad)

**Interfaces:**
- Consumes: `Acomodo`, `acomodoPorDefecto` (Task 1).

- [ ] **Step 1: e2e (falla primero):** Atlantic + "24 latas" → botón "Nested" con `aria-pressed=true`, resumen con "Acomodo" "Nested" y `17.3253”`; la manga del resumen anotada; "Normal" → `19.0”` y otra manga; "Nested" de nuevo → `17.3253”`; escribir columnas 5 → sigue Nested; "6 latas" → Normal y `9.75”`; vista con `<g id="cajetin"`; sin errores JS. La e2e anterior (`e2e_dieline.py`) sigue en PASS.
- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Estado `acomodo` (inicial 'normal'); `elegirLatas(n)` aplica `acomodoPorDefecto(n)`; `Segmentado` "Acomodo" con Normal | Nested debajo de Columnas/Filas; `paqueteLargo(a, d, fil, cols, acomodo)` para las mangas; resumen con `Dato titulo="Acomodo"`; cambiar el acomodo vuelve a la manga sugerida.
- [ ] **Step 4:** e2e → PASS; `npx vitest run`, `npx tsc --noEmit`, e2e de la calculadora en PASS.
- [ ] **Step 5:** captura de ⑤ Revisar con 24 nested; revisarla.
- [ ] **Step 6:** `git commit -m "feat(dieline): selector de acomodo normal o nested"`
