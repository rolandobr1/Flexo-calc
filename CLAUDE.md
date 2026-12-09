# FlexoCalc Pro — guía del proyecto

App de Plásticos Multiform para calcular mangas Comexi F2 ML, costo de placas, dielines y planos de marquillas.
Usuario y dueño: Rolando (habla español; toda la interfaz y la documentación van en español).

## Stack
- React 19 + TypeScript + Vite + Tailwind CSS 4.
- Dibujos en SVG (pulgadas); PDF con jsPDF + svg2pdf; lectura de PDF con pdf.js.
- Pruebas: `npx vitest run` (unitarias) y `npx tsc --noEmit`. Pruebas de pantalla con Playwright (Python) fuera del repo.
- Correr local: `npm run dev` → http://localhost:3000

## Regla: documentar cada cambio (desde el punto de control 2026-12-09)
Todo cambio que Rolando proponga se documenta **en el mismo trabajo**, antes de darlo por terminado:
1. **`CHANGELOG.md` → "Sin publicar"**: una entrada con fecha, qué cambió (en palabras del usuario), por qué / quién lo pidió, archivos tocados y qué prueba lo cubre.
2. **Cambios medianos o grandes** (varias pantallas, datos nuevos, decisiones de diseño): además un diseño en el Proyecto Flexo-calc (`specs/AAAA-MM-DD-tema-design.md`) y, si hace falta, su plan (`plans/AAAA-MM-DD-tema.md`).
3. **Decisiones tomadas por Claude** sin preguntar: anotarlas en la entrada del CHANGELOG ("Decisión: …") para que Rolando las revise.
4. **Puntos de control**: cuando Rolando lo pida, mover "Sin publicar" a una sección con fecha, hacer commit y etiqueta `checkpoint-AAAA-MM-DD`.

## Reglas de trabajo
- Prueba primero (TDD): la prueba que falla, luego el código, luego todas las pruebas.
- Entrega a la PC de Rolando y verificación (md5) de cada archivo; él sube con `git push origin main`.
- Nunca subir ni mostrar `.env.local` (clave de Gemini). `.gitignore` excluye `.env*` y `*.zip`.
- No guardar datos de contacto de clientes en las pruebas ni en los fixtures.
- Textos de la interfaz exactos y en español; medidas en pulgadas con opción a mm.

## Mapa rápido
- `src/App.tsx` — pantallas, calculadora (pasos Funda → Arte → Montaje → Resultados), estado del cajetín y de la solicitud.
- `src/components/` — pasos de la calculadora, `ColocarArte` (arte suelto), `DatosPlano`, `DescargarPlano`, visores.
- `src/components/dieline/`, `src/components/marquillas/` — pantallas de Dieline y Marquillas.
- `src/lib/dieline/` — cálculo, SVG, cajetín (`cajetin.ts` + plantillas en `src/assets/dieline/`), solicitud, exportar.
- `src/lib/arteSuelto.ts`, `src/lib/planoFunda.ts` — colocación del arte, fuelle, cotas y datos del plano de la calculadora.
- Diseños y planes: Proyecto Flexo-calc (claude.ai) y `docs/superpowers/`.
