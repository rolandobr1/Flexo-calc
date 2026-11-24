# Generador de dielines (plano mecánico) — Diseño

**Proyecto:** FlexoCalc Pro · **Fecha:** 2026-10-20
**Estado:** aprobado en conversación (pendiente de revisión del documento)
**Referencias:** `2400557_6pack_empaque_de_latas_330ml_ATLANTIC_CARIBBEAN.pdf` (español) y `2300575_Therabreath_ATLANTIC_19_x_21.5.pdf` (inglés).

## 1. Objetivo
Generar el **plano mecánico (dieline)** que se envía al cliente para aprobación: el dibujo del empaque a escala real con cotas, las zonas sin tinta, las marquillas y el cajetín de Multiform, en **PDF** y **SVG** editables en Illustrator.

## 2. Alcance de la fase 1
- Envase: **lata de 330 ml** en película termoencogible (paquete envuelto).
- Paquetes de **6, 12 o 24 latas** (acomodo editable).
- **Una sola banda** por plano.
- Plano en **español o inglés** (el formulario siempre en español).
- **Fuera de alcance:** zonas de diseño (rectángulos gris claro de cada cara), varias bandas, otros envases, conexión con el cálculo de costo, capas en el PDF.

## 3. Datos de entrada
| Dato | Por defecto | Notas |
|---|---|---|
| Idioma del plano | Español | Se recuerda el último usado |
| Envase | Lata 330 ml | Único en la fase 1 |
| Paquete | 6 latas | 6 → 3 × 2 · 12 → 4 × 3 · 24 → 6 × 4; columnas × filas editables |
| Laterales (cada lado) | 1.125" (6-pack) · 2" (12 o más) | Editable |
| Solapado sin tinta (cada extremo) | 2" | Editable |
| Marquilla: tamaño | 0.25" × 0.5" | Ancho × alto |
| Marquilla: cantidad | 1 | 1 o 2 |
| Marquilla: lado | Izquierdo | Solo si es 1; con 2, una en cada lado |
| Marquilla: altura | 0" | Desde el inicio de la repetición |
| Manga | Sugerida (§4.3) | Se puede elegir otra de la lista |
| Datos del cajetín | — | §6.2 |

Las medidas se escriben en pulg o mm (mismo selector que el paso ①); internamente todo es en pulgadas.

**Ficha del envase "Lata 330 ml":** diámetro **2.5"**, alto de costado **4.6"**.

## 4. Reglas de cálculo
### 4.1 A lo ancho
- Paquete = columnas × diámetro (3 × 2.5 = 7.5").
- **Ancho = paquete + 2 × lateral** (6-pack: 7.5 + 2 × 1.125 = 9.75").

### 4.2 A lo largo (repetición = distancia entre marquillas)
- Paquete a lo largo = 2 × costado + fondo + tapa, con fondo = tapa = filas × diámetro.
  6-pack: 2 × 4.6 + 5.0 + 5.0 = **19.2"**.
- **Solapado real total = repetición − paquete a lo largo** (6-pack con 22.875": 3.675").
- Caras, de arriba hacia abajo: **media tapa · costado · fondo · costado · media tapa**, con
  media tapa = (repetición − 2 × costado − fondo) ÷ 2. Ejemplo: 4.3375 · 4.6 · 5.0 · 4.6 · 4.3375.

### 4.3 Elección de la manga (tabla de cilindros, columna de rollos)
- Ideal: solapado total = 2 × solapado (4" con 2" por extremo). A cada extremo le puede faltar hasta 0.5", así que el **rango válido es [2 × solapado − 1, 2 × solapado]**: 3"–4" por defecto.
- Candidatas: todo desarrollo (manga × repeticiones) con solapado total dentro del rango.
- **Sugerida:** la de **menos repeticiones**; si empatan, la más cercana al ideal.
- Si **ninguna** cumple, se sugiere la más cercana al ideal y se muestra un aviso.
- Resultados de referencia con la tabla actual:

| Paquete | Ancho | Rango de repetición | Sugerida |
|---|---|---|---|
| 6 (3 × 2) | 9.75" | 22.2"–23.2" | 584 · 1 rep (22.875") |
| 12 (4 × 3) | 14.0" | 27.2"–28.2" | 708 · 1 rep (27.75") |
| 24 (6 × 4) | 19.0" | 32.2"–33.2" | ninguna → 850 · 1 rep (33.34") con aviso |

### 4.4 Avisos
- Media tapa menor que el solapado sin tinta: no se puede armar el plano (bloquea la descarga).
- Ninguna manga en el rango de solapado: aviso, no bloquea.
- Marquilla fuera de la repetición (altura + alto > repetición): aviso, bloquea.
- Valores vacíos o ≤ 0: bloquea.

## 5. Qué se dibuja (escala 1:1, en pulgadas)
Capas (grupos con nombre en el SVG):
1. **Dibujo:** contorno de la repetición (ancho × repetición) con fondo gris claro; líneas finas negras entre caras; líneas magenta discontinuas verticales en los bordes del paquete (a un lateral de cada lado); latas:
   - medias tapas: la fila de círculos pegada al costado y la fila siguiente cortada por el borde;
   - costados: siluetas de lata (cuerpo de diámetro × costado, cuello hacia la tapa);
   - fondo: filas × columnas de círculos.
2. **Sin tinta:** franjas del solapado (2" en cada extremo) con rayado verde y el texto "Non-printable area". Solo se muestran esos 2"; el solapado real no se dibuja.
3. **Marquillas:** rectángulos negros sólidos pegados al borde, con cotas de tamaño y altura.
4. **Cotas:** arriba, ancho total en pulg y mm con "(±1/8)" y los tramos lateral · paquete · lateral; a la izquierda, la repetición en pulg y mm con "(±1/8)" y cada cara; cotas magenta de los 2" sin tinta.
5. **Cajetín** (§6).

Textos de cotas por idioma:
| Español | English |
|---|---|
| ANCHO DE ROLLO | ROLL WIDTH |
| DISTANCIA ENTRE MARQUILLAS | DISTANCE BETWEEN REPETITION |
| Non-printable area | Non-printable area |

## 6. Cajetín
### 6.1 Plantillas
De cada PDF de referencia se extrae solo el cajetín como SVG vectorial (logo, casillas, rueda de rotación de tintas, checklist, texto legal), sin los datos del trabajo: `cajetin-es.svg` y `cajetin-en.svg`, cada una con un archivo de **posiciones de casilla** (x, y, ancho máximo, tamaño de letra, alineación). Si cambia el cajetín, se reemplaza la plantilla sin tocar la lógica.

### 6.2 Datos
- **Se escriben:** cliente, empaque, código del producto, material a imprimir, sustrato, calibre, lineatura, fecha (hoy por defecto), revisión (No. y descripción, "NUEVO" por defecto), observaciones, colores y anilox 1–8, realizado por (se recuerda).
- **Se calculan:** ancho de material, distancia entre marquilla, máquina "COMEXI F2", manga, repeticiones, bandas = 1.
- **Fijos de la plantilla:** todo lo demás (logo, teléfonos y correo de Artes, título, casillas de firmas, texto legal).
- Los datos escritos **no se traducen**, salvo la descripción de revisión por defecto: "NUEVO" ↔ "NEW".
- Un texto que no cabe en su casilla se reduce de tamaño hasta un mínimo; si aún no cabe, se corta con "…".

### 6.3 Hoja
El dibujo con sus cotas va arriba y el cajetín debajo, como en las referencias. El ancho de la hoja es el mayor entre el dibujo (con cotas) y el cajetín; lo más angosto se centra.

## 7. Exportación
- **SVG:** unidades en pulgadas (viewBox en pulgadas, tamaño físico real) y capas como grupos con `id`/nombre.
- **PDF:** el mismo SVG convertido a PDF vectorial (jsPDF + svg2pdf.js), con textos editables y fuente Helvetica. Sin capas (OCG); los grupos se pueden seleccionar en Illustrator.
- **Nombre del archivo:** `{código}_{EMPAQUE}_dieline_{ES|EN}.pdf` / `.svg`, con los espacios del empaque como guiones.

## 8. Interfaz
- Botón **"Dieline"** en el encabezado, junto a "Tabla de mangas". Abre una pantalla aparte con "← Volver a la calculadora"; el estado de ambas se conserva al ir y volver.
- **Columna izquierda (formulario):** 1) idioma; 2) medidas (envase, paquete y acomodo, laterales, solapado, pulg | mm); 3) manga (sugerida y lista de las que cumplen, con su solapado); 4) marquillas; 5) datos del cajetín (sección plegable).
- **Columna derecha:** vista previa de la hoja completa, que se actualiza en vivo; debajo, las medidas calculadas y los avisos.
- **Barra inferior fija:** "Descargar PDF" (principal) y "Descargar SVG" (secundario), desactivados cuando hay un aviso que bloquea.
- En el celular las columnas se apilan.

## 9. Componentes
| Archivo | Responsabilidad |
|---|---|
| `lib/dieline/envases.ts` | Fichas de envase y paquetes predeterminados |
| `lib/dieline/calculo.ts` | Puro: ancho, caras, solapado, avisos, marquillas |
| `lib/dieline/manga.ts` | Puro: candidatas y manga sugerida desde `MANGA_DATABASE` |
| `lib/dieline/textos.ts` | Textos ES/EN de cotas y valores por defecto |
| `lib/dieline/svg.ts` | Puro: arma el SVG (dibujo, cotas, sin tinta, marquillas, cajetín) |
| `lib/dieline/exportar.ts` | Descarga de SVG y PDF (svg2pdf) |
| `assets/dieline/cajetin-{es,en}.svg` + `cajetin-{es,en}.ts` | Plantillas y posiciones de casilla |
| `components/dieline/PantallaDieline.tsx` | Pantalla: formulario, vista previa, barra |
| `App.tsx` | Botón "Dieline" y cambio de pantalla |

## 10. Pruebas
1. **Cálculo** (Vitest): ejemplo 6-pack → 9.75 · 1.125/7.5/1.125 y 4.3375/4.6/5.0/4.6/4.3375; 22.875" = 581.0 mm; 12 y 24 latas; todos los avisos; marquillas (1/2, lado, altura, fuera de rango).
2. **Manga:** sugerencias de la tabla de §4.3 (584, 708, 850 con aviso) y el desempate por repeticiones.
3. **SVG:** capas presentes; cotas con los textos ES y EN; posiciones en pulgadas; cada dato del cajetín dentro de su casilla; textos largos reducidos o cortados.
4. **Navegador (e2e):** llenar → vista previa → descargar PDF y SVG; leer el PDF (tamaño de hoja, textos, medidas).
5. **Comparación visual** con la referencia de Atlantic Caribbean (una banda).
