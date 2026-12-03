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

## 11. Lateral y franjas sin tinta laterales (agregado 2026-11-24)
- ① Envase: "Envase y paquete" va antes que "Medidas del rollo del cliente". La vista previa al lado del formulario tiene zoom (−, +, Ajustar, Ctrl + rueda, arrastrar) en todas las pestañas.
- El lateral empieza siempre en **2"** al elegir el paquete (antes 1.125" hasta 6 latas); se puede cambiar a mano.
- Dentro del lateral, una **franja sin tinta de 0.25" en cada borde del rollo**, de arriba abajo, con el mismo rayado verde (`FRANJA_LATERAL`).
- La marquilla empieza en X = 0.25"; si cae en la franja (X < 0.25" desde su borde) sale un aviso amarillo "La marquilla cae en la franja sin tinta del borde (0.25”): ponla a X 0.25” o más." (no bloquea).

## 12. Áreas críticas de impresión y medidas del rollo (agregado 2026-11-24)
- La pestaña ③ se llama **"Marquillas y áreas críticas"**. Sección "Áreas críticas de impresión" con "Mostrar en el plano" (marcada) y cuatro medidas editables: ancho (todas), alto back/front, alto top panel, alto max. bottom. Propuestas (`areasPropuestas`): ancho = paquete − 2.5"; back/front = costado − 3"; top = centro − 1.6"; max. bottom = 2" (Dr Pepper: 14 × 2, 14 × 5, 14 × 8). Con otro paquete se vuelven a proponer; "Volver a las propuestas" borra lo escrito.
- Dibujo (`rectsAreas`, capa `areas` entre el dibujo y la franja sin tinta): rectángulo blanco con contorno magenta, centrado a lo ancho del paquete y en su cara; en las medias tapas, centrado en la parte que se imprime; la de arriba con el texto girado 180°. Nombres siempre en inglés: MAX. BOTTOM PRINT AREA · BACK PANEL · TOP PANEL · FRONT PANEL CRITICAL PRINT AREA · MAX. BOTTOM PRINT AREA, con su medida ("14” x 5”"). Si no cabe en su cara: aviso amarillo "No cabe en su cara: …".
- Medidas del rollo del cliente: sin marcar muestran en gris el valor calculado; al marcar parten de ese valor. En la distancia entre marquillas, ▲▼ y ↑↓ saltan a la medida siguiente de la tabla de mangas (`siguienteDesarrollo`); escrita a mano vale cualquiera. Debajo dice a qué manga pertenece ("Manga 584 · 1 rep") o la más cercana.
- Nested: las medias tapas tocan las siluetas de su columna (cada columna es continua).

## 13. Regla de áreas críticas calibrada (agregado 2026-11-24)
- Calibrada con 4 planos aprobados (36 pk 12 oz latas, 30 pk 7.5 oz latas, Dr Pepper 24 pk 16.9 oz, vidrio 24 pk 12 oz); los márgenes evitan lo que se deforma al termoencoger. Reemplaza la regla de márgenes fijos del §12.
- `areasPropuestas(geo, diámetro, tipo)`: ancho = paquete − 1 diámetro; back/front = costado × (1 − 2·12 %) en lata o × (1 − 2·20 %) en botella; top = centro − 0.7 diámetro; max. bottom = 2". Todo redondeado a pulgadas enteras (medias pulgadas solo por debajo de 1").
- Contra los 4 planos: max. bottom 4/4, costados 3/4 (vidrio da 5, el plano 4), centro 3/4 (30 pk da 11, el plano 10), ancho 1/4 (el ancho de esos planos no sigue una regla geométrica).
- **Max. bottom** (`rectsAreas(geo, medidas, diámetro)`): centrada en la primera fila de fondos, a medio diámetro del costado (arriba: costado 1 − d/2; abajo: costado 2 + d/2), lata o botella. Si se saldría de la parte que se imprime de la tapa, se corre hasta su borde. **Nunca entra en la franja sin tinta ni sube al costado**: la propuesta es 2" o, si la parte que se imprime de la media tapa (media tapa − solapado) es menor, lo que cabe en medias pulgadas hacia abajo; si se escribe más grande, se dibuja recortada a esa parte (la etiqueta muestra la medida dibujada) y sale el aviso "No cabe en su cara". Lo mismo vale para todos los recuadros: ninguno se sale de su cara ni pasa del ancho del paquete.
- ① Envase: **Tipo de envase: Lata | Botella** va primero y empieza sin elegir; hasta elegirlo, envase, diámetro y alto están bloqueados. El selector de envase muestra solo los del tipo elegido más "Personalizado" (hoy las botellas solo tienen Personalizado). Cambiar a un tipo distinto del envase de catálogo elegido lo vacía (envase, diámetro y alto); Personalizado se conserva. El paquete dice "6 latas" o "6 botellas".

## 14. Silueta real de la lata 330 ml sleek (agregado 2026-11-24)
- `public/CAN 330 ML.svg` (Illustrator) trae, dentro del área visible, solo el contorno blanco de la lata; lo demás del archivo (un plano completo) queda fuera del viewBox y no se usa. Su proporción (0.393 ancho/alto) coincide con la 330 ml sleek (2.29" × 5.72").
- El contorno se guardó en `siluetas.ts`, normalizado a una caja 1 × 1 con comandos absolutos M/L/C/Z; `siluetaReal` lo lleva a diámetro × alto en cada costado. El **fondo de cada lata apunta a su área no imprimible** (arriba en el costado de arriba, abajo en el de abajo) y el cuello hacia el centro; igual con la silueta simple. No se lee el archivo en tiempo de ejecución.
- `svgPlano(…, areas, forma)` usa el contorno real si la forma tiene uno; si no, la silueta simple de siempre. Vale para la vista, el SVG y el PDF, en normal y nested.
- La forma (estado `forma`) se fija al elegir un envase del catálogo y **se conserva al editar diámetro o alto** (el envase pasa a Personalizado pero el dibujo se queda, escalado a las medidas nuevas). Se cambia al elegir otro envase del catálogo; elegir "Personalizado" en el selector o cambiar de tipo la quita.
- Para agregar otro envase: su contorno en `SILUETAS` con el id del catálogo.

## 15. Cargar la Solicitud de Producto en ④ Cajetín (agregado 2026-11-24)
- Botón **"Cargar solicitud (PDF)"** arriba de "Datos del cajetín". Se lee en el navegador con pdf.js (página 1, textos con posición); el PDF no se envía a ningún lado (`services/leerSolicitudPdf.ts`).
- `leerSolicitud(textos)` (`lib/dieline/solicitud.ts`) busca cada dato por su etiqueta: el valor a la derecha en el mismo renglón o justo debajo, nunca otra etiqueta. Sirve para las dos salidas conocidas del formulario (navegador y Access). Calibre y Diseño se toman de **ROLLOS** si vienen; si no, de **FUNDAS**.
- Al cajetín (`datosDeSolicitud`): Cliente ← Razón Social · Empaque ← Diseño · Código ← **No. Parte** · Material ← **Sustrato** ("Termo-Encogible" → TERMO) · Sustrato ← Color Pigmento ("Transparente" → TRANSP; lo demás en mayúsculas) · Calibre · Observaciones · Colores 1–8. Fecha, realizado por y revisión no se tocan (la revisión la escribe el usuario).
- Los campos llenados quedan marcados "· de la solicitud" hasta que se editan. Si un campo ya tenía otro texto, se reemplaza y se avisa con lo que había antes.
- **Medidas del rollo**: Ancho (ROLLOS) y Dist. Marquillas se comparan con el cálculo (ancho de rollo y repetición del plano, tolerancia 0.001"). Si difieren: aviso amarillo "La solicitud pide … y el cálculo da …" en la lista de avisos y en la sección, con el botón **"Usar las medidas de la solicitud"**, que activa las medidas del rollo del cliente en ① con esos valores. Si la solicitud no las trae: "no viene en la solicitud".
- Un PDF que no es solicitud: "No parece una Solicitud de Producto: no se encontraron sus datos."
- Pruebas con dos solicitudes reales (Dr Pepper, termoencogible en rollo, de Access; funda de carbón, del navegador) guardadas como textos en `__fixtures__/`, sin datos de contacto.

## 16. Cajetín sin rectángulos blancos (agregado 2026-11-24)
- Los datos del plano de referencia ya no se tapan con rectángulos blancos (tapaban también las líneas del cajetín). `quitarLetras` borra de la plantilla, una vez por idioma, las letras cuya línea base cae en la parte de abajo de una casilla (desde el 15 % de su alto); las etiquetas impresas ("Fecha:", "Calibre:", "Lineatura:", "Material a imprimir:") quedan arriba y no se tocan. Las tapas sin borde ("NO PRINT ZONE") también se quitan así; las que tienen borde siguen tapando y redibujando su cuadro.
- Casilla del cilindro (CIL.) más ancha (26 pt) para que quepan 4 cifras sin "…"; el Rev. No. se separa un poco de su etiqueta.

## 17. Manga y marquillas en una sola pestaña (agregado 2026-11-24)
- Las pestañas ② Manga y ③ Marquillas y áreas críticas se unen en **② "Manga y marquillas"**, con tres secciones en orden: Manga, Marquillas y Áreas críticas de impresión. Quedan 4 pasos: Envase · Manga y marquillas · Cajetín · Revisar.

## 18. Sin marquilla, cuadrícula e imprimir (agregado 2026-11-24)
- **Marquillas → Cantidad: Ninguna | Una | Dos.** Con Ninguna (`cantidad: 0`) el plano va sin marquilla ni su etiqueta; se ocultan tamaño, X, Y y alineación (se conservan si se vuelve a Una o Dos) y no salen avisos de marquilla fuera ni en la franja.
- **Cuadrícula de prueba** (sección debajo de Marquillas), apagada por defecto: zona con **fondo blanco y cuadros negros** (borde negro) para pruebas de impresión, dentro de las zonas sin tinta. Cuatro medidas editables (`Cuadricula`): tamaño del cuadro (0.25"), a los lados (0.25", la franja del borde), desde arriba y desde abajo (el solapado); campos vacíos = valores por defecto (`cuadriculaPorDefecto`), con "Volver a los valores por defecto". Si las medidas no dejan espacio, no se dibuja. Capa `cuadricula` entre el dibujo (lo tapa) y las áreas críticas; sale en la vista, el SVG y el PDF.
- **Imprimir** en ⑤ Revisar, junto a "Descargar PDF": imprime el mismo PDF (tamaño real) desde un marco oculto con el cuadro de impresión del navegador; si el navegador no lo permite, lo abre en otra pestaña (`imprimirPdf`).
- Barra inferior en pantallas angostas: con el botón secundario, "Atrás" queda solo con la flecha y "Descargar SVG" se muestra como "SVG", para que nada se encime.

## 19. Catálogo de latas y botellas estándar y dibujos a la medida (agregado 2026-11-26)
- Catálogo (`envases.ts`, medidas de fichas de fabricantes; editables): **latas** 330 Atlantic 2.5×4.6 · 330 estándar 2.62×4.54 · 330 sleek 2.29×5.72 · 355 (12 oz) estándar 2.62×4.82 · 222 mini 2.28×4.11 · 250 slim 2.1×5.28 · 250 sleek 2.26×4.53 · 355 sleek 2.26×6.14 · 355 slim 2.1×6.61 · 473 (16 oz) 2.6×6.19 · 500 2.6×6.61; **botellas** PET 500 ml 2.63×8.0 · PET 600 ml 2.8×9.4 · PET 1 L (aprox.) 3.15×11.0 · PET 2 L 4.3×12.5 · vidrio 355 longneck 2.4×9.0 · vidrio 355 stubby 2.7×6.2. El selector muestra las medidas de cada uno.
- Cada envase tiene `clase` de dibujo: `lata`, `pet`, `longneck`, `stubby`. `contornoEnvase(clase, x, y, d, h, cuelloArriba)` arma el perfil a la medida (no estira un dibujo fijo): lata = tapa al 80 % del diámetro con su costura, cuello curvo y fondo con chaflán redondeado; PET = tapa, anillo, cuello y hombro en campana, base redondeada; vidrio = corona y cuello largo (longneck) o corto (stubby). Ocupa justo diámetro × alto; con detalles (costura, inicio del cuerpo) como líneas finas.
- La sleek 330 sigue con su contorno real del SVG. Un envase personalizado se dibuja como lata o como PET según el tipo elegido.

## 20. Galones (agregado 2026-11-26)
- **Tipo de envase: Lata | Botella | Galón.** Catálogo de galones de HDPE (tapa 38 mm): galón cuadrado 1 gal (128 oz) con asa 5.96 × 9.79 · medio galón cuadrado (64 oz) con asa 3.83 × 9.28 · galón redondo 1 gal de agua con asa 6.2 × 11.6. En los cuadrados el "diámetro" es el lado de la base (el campo se llama "Ancho de la base").
- Dibujo: clases `galon` (cuadrado) y `galon-redondo`: tapa de 38 mm, cuello corto, hombro y hueco del asa del lado derecho; en el galón cuadrado las tapas y el fondo se dibujan con **cuadrados redondeados** (`huella`) en vez de círculos. Un galón personalizado se dibuja cuadrado.
- Áreas críticas: márgenes de costado como la botella (20 % por lado). Textos: "6 galones", "Del galón", "el galón acostado".
- Con el galón redondo (11.6" de alto) ninguna manga de la tabla alcanza para paquetes de 4 o 6: sale el aviso "Ninguna manga de la tabla alcanza para este paquete." (se puede trabajar con las medidas del rollo del cliente).

## 21. Botellas y galones: la línea del doblez marca donde termina la botella (agregado 2026-11-26)
- Como en el plano de referencia del cliente: en botellas y galones **la cara de arriba termina donde termina la botella** (en la tapa). `calcularDieline({…, radioTapa})`: la cara de arriba mide `fondo − 2·entra`, con `entra = radio del cuerpo − radio de la tapa` (`entraTapa`, `geo.entraTapa`); las medias tapas crecen `entra` cada una y el largo del paquete para elegir la manga se acorta `2·entra` (`paqueteLargo(…, entra)`). El costado sigue midiendo el alto del envase.
- Dibujo: las siluetas llenan su costado (la tapa termina justo en la línea del doblez). En la cara de arriba cada envase se ve desde arriba con el círculo del cuerpo, que pasa al costado `entra`, y el **círculo de su tapa** (`data-pieza="tapa"`), tangente al doblez. Las latas no cambian.
- Efecto: menos repetición para botellas y galones (12-pack PET 500 ml: 35.90" → 33.34"); el galón redondo de 6 ya tiene manga.
