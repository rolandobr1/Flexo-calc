# Dieline: pestañas, zoom y marquillas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir la pantalla Dieline en 5 pestañas con vista previa al lado, zoom en ⑤ Revisar, marquillas con X desde su borde e inicio vacío.

**Architecture:** La lógica nueva va en funciones puras (`calculo.ts` para la marquilla, `zoom.ts` para el zoom) con pruebas unitarias; la UI reutiliza `BarraPasos` (generalizada) y un componente nuevo `VisorPlano`; `PantallaDieline` se reorganiza en pestañas sin cambiar cómo se genera la hoja.

**Tech Stack:** React 19 + TypeScript + Vite + Tailwind 4, Vitest, Playwright (Python) para e2e.

**Spec:** `docs/superpowers/specs/2026-10-21-dieline-pestanas-design.md` (amplía `docs/superpowers/specs/2026-10-20-dieline-design.md`).

## Global Constraints

- Todo en pulgadas internamente; los campos se escriben en pulg o mm con `useTextoEnUnidad` (`src/components/Campos.tsx`).
- Pestañas y títulos exactos: "Envase", "Manga", "Marquillas", "Cajetín", "Revisar".
- ② a ⑤ disponibles solo con ① completo: diámetro, alto, columnas, filas > 0; lateral y solapado ≥ 0; hay manga posible.
- Texto de la vista sin ① completo: "Elige el envase y el paquete para ver el plano".
- Aviso de marquilla (bloquea): "La marquilla queda fuera del rollo o de la repetición."
- Etiqueta: `MARQUILLA 0.25” × 0.5” · X 0.0” · Y 0.0”` / `EYE MARK …` (con `pulgCorta`).
- Zoom: pasos ×1.25, rango 100 % (= Ajustar) … 800 %; Ctrl + rueda en el cursor; pellizco; arrastrar para mover; el SVG cambia de ancho (no se escala como imagen).
- Valores iniciales: envase sin elegir, diámetro/alto/columnas/filas/lateral vacíos, ningún paquete; solapado 2, marquilla 0.25 × 0.5, X 0, Y 0, cantidad 1, lado izq.
- Barra inferior: en ① "Atrás" = "Calculadora"; "Siguiente" entre pestañas; en ⑤ principal "Descargar PDF", atajo "Descargar SVG".
- Las e2e existentes de la calculadora siguen en PASS.

## Review Focus

- Pasar de un paquete de 24 a 6 con la manga elegida a mano: la manga elegida ya no existe → vuelve a la sugerida (no queda una manga vieja). Prueba en Task 4 (e2e).
- X de marquilla en mm: 3.175 mm = 0.125" mueve la marquilla igual que en pulgadas. Prueba en Task 4 (e2e).
- Borrar el diámetro estando en ⑤ Revisar: las pestañas ②–⑤ se desactivan y se vuelve a ①. Prueba en Task 4 (e2e).
- Zoom al máximo y luego "Ajustar": vuelve a ver la hoja completa sin scroll. Prueba en Task 3 (unit de `limitarZoom`) y Task 4 (e2e).
- Con 2 marquillas y X grande se encimarían → aviso. Prueba en Task 1.

---

### Task 1: Marquilla con X desde su borde

**Files:**
- Modify: `src/lib/dieline/calculo.ts` (tipo `Marquilla`, cálculo de `marquillas`, aviso `marquilla-fuera`)
- Modify: `src/lib/dieline/svg.ts` (etiqueta de la marquilla)
- Test: `src/lib/dieline/calculo.test.ts`, `src/lib/dieline/svg.test.ts`

**Interfaces:**
- Produces: `Marquilla { ancho; alto; cantidad: 1 | 2; lado: 'izq' | 'der'; x: number /* desde su borde */; altura: number /* Y desde el inicio */ }`. `AVISOS['marquilla-fuera'].mensaje = 'La marquilla queda fuera del rollo o de la repetición.'`.

- [ ] **Step 1: Tests** (en `calculo.test.ts`, con el 6-pack Atlantic, ancho 9.75): 
  - `x: 0.125, lado: 'izq'` → `marquillas[0].x === 0.125`.
  - `x: 0.125, lado: 'der'` → `marquillas[0].x === 9.75 - 0.25 - 0.125`.
  - `cantidad: 2, x: 0.5` → xs `[0.5, 9.0]`.
  - `x: 9.6` → aviso `marquilla-fuera`, `geo === null`, mensaje exacto.
  - `cantidad: 2, x: 4.7` (2·4.7 + 0.5 > 9.75) → `marquilla-fuera`.
  - Los tests existentes agregan `x: 0` al objeto `marquilla` del ejemplo.
  - En `svg.test.ts`: con `x: 0.125, altura: 3` la etiqueta contiene `MARQUILLA 0.25” × 0.5” · X 0.125” · Y 3.0”`; en inglés `EYE MARK`.
- [ ] **Step 2:** `npx vitest run src/lib/dieline` → FAIL.
- [ ] **Step 3:** Implementar: izquierda `x`, derecha `ancho − m.ancho − x`; fuera si `!(m.x ≥ 0)`, `m.x + m.ancho > ancho`, `altura + alto > repetición`, o con 2 `2·x + 2·m.ancho > ancho`; `x` entra en la validación de no negativos. Etiqueta con `pulgCorta`.
- [ ] **Step 4:** `npx vitest run` → PASS; `npx tsc --noEmit` limpio (PantallaDieline pasa `x: num(mq.x)`, con `mq.x = '0'` mientras llega Task 4).
- [ ] **Step 5:** `git commit -m "feat(dieline): marquilla con distancia X desde su borde"`

### Task 2: BarraPasos con ids y cantidad de pasos propios

**Files:**
- Modify: `src/components/BarraPasos.tsx`

**Interfaces:**
- Produces: `InfoPaso<T extends string = PasoId> { id: T; titulo; completo; disponible }`; `BarraPasos<T extends string = PasoId>({ pasos: InfoPaso<T>[]; activo: T; onIr: (p: T) => void })`. Columnas: 2 en móvil, `pasos.length` desde `sm` (estilo `gridTemplateColumns` en `sm` vía clase `sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]` con `--n`).

- [ ] **Step 1:** Cambiar tipos y columnas; la calculadora sigue usando `PasoId` sin cambios en `App.tsx`.
- [ ] **Step 2:** `npx tsc --noEmit` limpio; `e2e_tabs2.py` y `e2e_ux.py` → PASS (4 columnas en escritorio como antes).
- [ ] **Step 3:** `git commit -m "refactor: BarraPasos genérica en ids y cantidad de pasos"`

### Task 3: Zoom del visor

**Files:**
- Create: `src/lib/dieline/zoom.ts`, `src/lib/dieline/zoom.test.ts`
- Create: `src/components/dieline/VisorPlano.tsx`

**Interfaces:**
- Produces (`zoom.ts`): `ZOOM_MIN = 1`, `ZOOM_MAX = 8`, `PASO_ZOOM = 1.25`; `limitarZoom(z: number): number`; `pasoZoom(z: number, dir: 1 | -1): number` (= `limitarZoom(z · 1.25^dir)`); `scrollTrasZoom(scroll: number, punto: number, z1: number, z2: number): number` (= `(scroll + punto) · z2 / z1 − punto`, sin bajar de 0).
- Produces (`VisorPlano.tsx`): `export default function VisorPlano({ svg, ancho, alto }: { svg: string; ancho: number; alto: number })` — contenedor `data-testid="dl-visor"` con `overflow:auto`; el `<svg>` interno con ancho en px = ajuste × zoom (`data-zoom` en el contenedor); botones con `aria-label` "Alejar", "Acercar", "Ajustar" y el porcentaje `Math.round(zoom·100) %`; Ctrl + rueda con `scrollTrasZoom` en el punto del cursor; arrastre con pointer events cambia `scrollLeft/Top`; dos punteros → pellizco (zoom por razón de distancias).

- [ ] **Step 1: Tests** `zoom.test.ts`: `limitarZoom(0.5) === 1`, `limitarZoom(20) === 8`; `pasoZoom(1, 1) === 1.25`, `pasoZoom(1, -1) === 1`, `pasoZoom(8, 1) === 8`; `scrollTrasZoom(0, 100, 1, 2) === 100` (el punto bajo el cursor queda en su sitio); `scrollTrasZoom(0, 0, 2, 1) === 0`.
- [ ] **Step 2:** `npx vitest run src/lib/dieline/zoom.test.ts` → FAIL. **Step 3:** implementar `zoom.ts` y `VisorPlano.tsx` (ajuste = `min(anchoVisor / ancho, altoVisor / alto)` en px por pulgada, medido con `ResizeObserver`; alto del visor `min(75vh, 900px)`). **Step 4:** → PASS; `tsc` limpio.
- [ ] **Step 5:** `git commit -m "feat(dieline): visor con zoom"`

### Task 4: Pestañas e inicio vacío en PantallaDieline

**Files:**
- Modify: `src/components/dieline/PantallaDieline.tsx`
- Test: `e2e_dieline.py` (scratchpad), reescrito

**Interfaces:**
- Consumes: `BarraPasos<T>` (Task 2), `VisorPlano` (Task 3), `Marquilla.x` (Task 1).
- Produces: `PantallaDieline({ onVolver, unidad, onUnidad })` sin cambios de firma. Ids de pestaña: `'envase' | 'manga' | 'marquillas' | 'cajetin' | 'revisar'`. Campo nuevo `#dl-mq-x` ("X desde su borde"); `#dl-mq-altura` pasa a llamarse "Y desde el inicio". Select con opción vacía `value=""` "Elige un envase…".

- [ ] **Step 1: e2e (falla primero)**:
  - al abrir: `#dl-envase` = `""`, `#dl-diametro` vacío, vista con "Elige el envase y el paquete para ver el plano", pestañas Manga/Marquillas/Cajetín/Revisar desactivadas, sin aviso rojo;
  - elegir Atlantic + "6 latas" → Manga disponible; en el resumen 9.75”, caras y `584 · 1 rep`; "Siguiente" recorre Manga → Marquillas → Cajetín → Revisar;
  - en Marquillas X = 0.125 → el `rect` de la marquilla en la vista tiene `x="0.125"`; en mm, 3.175 → igual;
  - en Revisar: `[data-testid=dl-visor]` muestra 100 %; "Acercar" dos veces → 156 % y el `svg` más ancho; Ctrl + rueda cambia el zoom; "Ajustar" vuelve a 100 %;
  - Review Focus: 24 latas, elegir otra manga, volver a 6 → manga `584 · 1 rep`; borrar el diámetro estando en Revisar → vuelve a Envase y Revisar desactivada;
  - descargas PDF (pdftotext con `ANCHO DE ROLLO 9.75”`) y SVG; inglés `ROLL WIDTH`; recordar idioma y "realizado por"; ir a la calculadora y volver conserva datos; 390 px sin scroll horizontal; sin errores JS.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3:** Implementar: estado `pestana`; `envaseCompleto` según Global Constraints; si deja de estarlo y la pestaña no es ①, volver a ①; layout de ①–④ formulario + columna derecha con la hoja (`dl-vista`), `dl-resumen` y `dl-avisos`; ⑤ con `VisorPlano`, resumen y avisos; avisos y descarga solo con ① completo; cajetín sin plegable.
- [ ] **Step 4:** e2e → PASS; `npx vitest run`, `npx tsc --noEmit` limpios; e2e existentes en PASS.
- [ ] **Step 5:** capturas escritorio y 390 px de ① y ⑤; revisarlas.
- [ ] **Step 6:** `git commit -m "feat(dieline): pestañas, inicio vacío y revisión con zoom"`
