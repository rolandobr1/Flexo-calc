# Dieline: pestañas, zoom, marquillas con posición e inicio vacío — diseño

Fecha: 2026-10-21 · Amplía `2026-10-20-dieline-design.md` (lo no mencionado aquí sigue igual).

## 1. Objetivo
Que el generador de dielines se use por pasos, como la calculadora, que el plano se pueda revisar de cerca antes de enviarlo, que las marquillas se ubiquen donde las pide el cliente y que no aparezca un plano hasta que el usuario dé los datos.

## 2. Pestañas
| Pestaña | Contenido | Disponible cuando |
|---|---|---|
| ① Envase | idioma del plano, pulg/mm, envase, diámetro, alto, paquete, columnas × filas, laterales, solapado | siempre |
| ② Manga | sugerida y lista de las que cumplen, con repetición y solapado | ① completo y válido |
| ③ Marquillas | tamaño, cantidad, lado, X, Y | ① completo |
| ④ Cajetín | datos del trabajo, colores y anilox (ya no plegable) | ① completo |
| ⑤ Revisar | plano grande con zoom, medidas calculadas, avisos, descarga | ① completo |

- Se usa la misma barra de pasos que la calculadora (`BarraPasos`), generalizada para recibir sus propios ids.
- **① completo** = diámetro, alto, columnas y filas > 0, lateral y solapado ≥ 0 y una manga posible.
- En ①–④: formulario a la izquierda; a la derecha el plano chico (vista previa en vivo), las medidas y los avisos. En pantallas angostas, la vista va debajo del formulario.
- Barra inferior: "Atrás" / "Siguiente" entre pestañas; en ① "Atrás" es "Calculadora". En ⑤ la acción principal es "Descargar PDF" y el atajo "Descargar SVG", desactivados con la pista del primer aviso que bloquea.
- El estado se conserva al cambiar de pestaña y al ir a la calculadora y volver.

## 3. Zoom (⑤ Revisar)
- Controles: **−**, **+**, **Ajustar** (hoja completa en el visor) y el porcentaje actual. Pasos de zoom: ×1.25; rango: Ajustar … 800 %.
- **Ctrl + rueda** acerca o aleja en el punto del cursor; **dos dedos** (pellizco) en pantallas táctiles; **arrastrar** con el mouse o un dedo mueve el plano.
- El SVG se vuelve a dibujar al tamaño del zoom (se cambia su ancho, no se escala una imagen): las líneas y los textos se ven nítidos a cualquier zoom.
- Al entrar a ⑤ el visor está en "Ajustar".

## 4. Marquillas
- **Lado:** Izquierdo | Derecho (solo con 1). **Cantidad:** 1 | 2 (con 2, una en cada borde, en espejo).
- **X:** distancia desde su borde hasta la marquilla (0 = pegada al borde, por defecto).
- **Y:** distancia desde el inicio de la repetición (antes "altura"; 0 por defecto).
- Posición: izquierda `x = X`; derecha `x = ancho − ancho_marquilla − X`.
- **Aviso que bloquea** "La marquilla queda fuera del rollo o de la repetición." si `X + ancho_marquilla > ancho` o `Y + alto_marquilla > repetición`. Con 2 marquillas, también si se encimarían (`2·X + 2·ancho_marquilla > ancho`).
- La etiqueta del plano muestra: `MARQUILLA 0.25” × 0.5” · X 0.0” · Y 0.0”` (EYE MARK en inglés).

## 5. Inicio vacío
- Envase: "Elige un envase…" (sin elegir); diámetro y alto vacíos; ningún paquete marcado; columnas, filas y lateral vacíos.
- Elegir un paquete llena columnas × filas y el lateral por defecto (1.125" hasta 6 latas, 2" con más).
- Quedan con valor: solapado 2", marquilla 0.25" × 0.5", X 0, Y 0, cantidad 1, lado izquierdo, fecha de hoy, idioma y "realizado por" recordados.
- Sin ① completo, la vista dice "Elige el envase y el paquete para ver el plano", no hay avisos rojos todavía y no se puede descargar.

## 6. Pruebas
- Unitarias: posición X izquierda/derecha y con 2 marquillas; avisos de marquilla fuera del ancho, de la repetición y encimadas.
- Navegador (Playwright): inicio sin plano y ②–⑤ desactivadas; recorrido por las 5 pestañas con el 6-pack de Atlantic (9.75”, caras 4.3375 · 4.6 · 5.0 · 4.6 · 4.3375, manga 584 · 1 rep); X de marquilla mueve el rectángulo; zoom +, −, Ajustar y Ctrl + rueda cambian el ancho del plano; descarga de PDF y SVG con contenido; 390 px sin scroll horizontal; las pruebas de la calculadora siguen pasando.

## 7. Fuera de alcance
Dibujos SVG de latas y botellas propios (se diseña aparte), varias bandas, capas en el PDF.

## 8. Alineación de la marquilla (agregado 2026-10-21)
- En ③ Marquillas: **Alineación a lo largo de la funda: Superior | Centro | Inferior** (Superior por defecto).
- Superior: Y desde el borde de arriba de la repetición. Inferior: Y desde el borde de abajo (`y = repetición − alto − Y`). Centro: siempre centrada (`y = (repetición − alto) ÷ 2`), sin campo Y.
- Etiqueta: `· Y 3.0”` / `· Y 1.0” desde abajo` (`from bottom`) / `· centrada` (`centered`).
- Fuera de la repetición → aviso "La marquilla queda fuera del rollo o de la repetición." (bloquea).

## 9. Medidas del rollo del cliente (agregado 2026-10-23)
- En ① Envase, sección opcional con dos casillas independientes: **Ancho de rollo** y **Distancia entre marquillas**.
- Ancho fijo: laterales = (ancho − paquete) ÷ 2 (campo Lateral bloqueado mostrando el valor). Ancho < paquete → "El ancho de rollo del cliente es menor que el paquete." (bloquea).
- Repetición fija: el plano usa la repetición del cliente tal cual; la manga del cajetín es la más cercana (menor diferencia; en empate, menos repeticiones), elegible en ② entre las 6 más cercanas. Avisos amarillos (no bloquean): diferencia con la manga y solapado fuera de 2·s − 1 … 2·s.
- Ejemplo: 6-pack Atlantic con 23.0" → caras 4.4 · 4.6 · 5.0 · 4.6 · 4.4; la más cercana es 1170 · 2 rep (22.937", diferencia 0.063"), luego 584 · 1 rep (0.125").

## 10. Paquete personalizado (agregado 2026-10-23)
- Paquete: **6 · 12 · 24 · Otro**. Con Otro se escribe la cantidad y se propone el acomodo más cuadrado con más columnas que filas (`acomodoPropuesto`): 8 → 4 × 2, 9 → 3 × 3, 10 → 5 × 2, 15 → 5 × 3, 18 → 6 × 3, 20 → 5 × 4; un número que no se divide queda en 1 fila (7 → 7 × 1) con aviso amarillo "El paquete queda en una sola fila: revisa columnas y filas."
- Lateral y acomodo como siempre según la cantidad (1.125" hasta 6, 2" con más; nested con 24 o más). Columnas y filas siguen editables; debajo se muestra "c columnas × f filas = N latas".
