# Plano de marquillas — diseño

Fecha: 2026-11-26 · Estado: implementado

## Qué es
Igual que el dieline pero sin envases: el rollo (una o más bandas) repetido en el cilindro tantas veces como diga la manga, con la marquilla en cada repetición y en cada banda. Se entra desde el menú de inicio ("Plano de marquillas") o desde el botón "Marquillas" de la barra superior.

## Flujo (4 pasos)
1. **Solicitud y rollo** — "Cargar solicitud (PDF)" llena el cajetín (mismas reglas que el dieline) y el ancho de rollo y la distancia entre marquillas (marcados "· de la solicitud" hasta que se editen). Si la solicitud no trae alguna medida, se avisa y se escribe a mano. También se puede llenar todo a mano sin solicitud.
   - Bandas: 1 por defecto, editable (entero ≥ 1).
   - Franja sin tinta en los bordes del rollo (0.25"): apagada por defecto; el usuario la marca si la quiere. El aviso de "marquilla en la franja" solo sale con la franja puesta.
   - Distancia entre marquillas: se escribe libre (o viene de la solicitud tal cual); ▲▼ recorren la tabla. Debajo salen las medidas de la tabla de mangas cercanas (`repeticionesCercanas`): hasta 2 por debajo, la exacta si está (marcada) y hasta 2 por encima, cada una con sus mangas (p. ej. `7.5” · 384×2`). Tocar una la pone en el campo. Si la medida escrita no está en la tabla, no hay plano ni Siguiente hasta elegir una de ellas (aviso "no está en la tabla de mangas: elige una de estas medidas").
   - Manga: las mangas con esa repetición (p. ej. 7.5" → 384 · 2 rep; 38.45" → 980 · 1 rep); el cilindro lleva tantas repeticiones como diga la manga elegida.
2. **Marquillas** — el mismo editor del dieline (Ninguna/Una/Dos, lado, X, Y, alineación) y la cuadrícula de prueba opcional. El tamaño y la posición siempre se escriben a mano.
3. **Cajetín** — el mismo formulario del dieline; manga, repeticiones, bandas, ancho de material, distancia y máquina se llenan solos.
4. **Revisar** — Imprimir y Descargar PDF (`<código>_<empaque>_marquillas_<ES|EN>.pdf`).

## Geometría (`src/lib/marquillas/plano.ts`)
- Ancho total = bandas × ancho de rollo; desarrollo del cilindro = reps × repetición.
- Marquilla en cada repetición r y banda b: x = b·ancho + (X o ancho − m.ancho − X), y = r·rep + Y (superior), r·rep + rep − alto − Y (inferior) o r·rep + (rep − alto)/2 (centro).
- Bloquea si la marquilla se sale del rollo o de la repetición; aviso amarillo si cae en la franja sin tinta (X < 0.25").

## Dibujo
Capas `dibujo` (rollo blanco, divisiones magenta punteadas entre repeticiones `data-pieza="division"`, bordes de banda `data-pieza="banda"`), `cuadricula`, `sin-tinta` (franja rayada de 0.25" en los dos bordes de cada banda, solo si se pidió), `marquillas` (etiqueta en tres renglones a la derecha: MARQUILLA, tamaño en pulgadas y en mm; sin la ubicación), `cotas` (ancho de rollo por banda, ancho total si hay más de una, DISTANCIA ENTRE MARQUILLAS con su medida en cada repetición, en dos renglones y DESARROLLO DEL CILINDRO / CYLINDER REPEAT). Se apila con el mismo cajetín por `svgHoja(..., { ajustarCajetin: true })`: el cajetín se escala para ocupar todo el ancho de la página (crece con rollos anchos o varias bandas, se achica con rollos angostos). El dieline no lo usa.

## Código compartido
- `src/lib/dieline/svg.ts` exporta `texto`, `linea`, `cotaVertical`, `cotaHorizontal`, `rayado`, `svgCuadricula` y los colores.
- `src/components/dieline/comunes.tsx`: `Medida`, `Texto`, `Seccion`, `Dato`, `EditorMarquilla`, `EditorCuadricula`, `CargarSolicitud`, `FormCajetin`, `ListaAvisos` — los usan el dieline y el plano de marquillas.
