# Registro de cambios — FlexoCalc Pro

Aquí se anota **cada cambio** de la app: qué cambió, por qué y qué archivos tocó.
Los cambios nuevos van en **Sin publicar**; en cada punto de control se cierran con fecha y etiqueta de git.

Formato de cada entrada:

```
- AAAA-MM-DD · Qué cambió (en palabras de quien lo usa).
  Por qué: pedido de Rolando / motivo.
  Archivos: ruta/uno.ts, ruta/dos.tsx
  Pruebas: qué prueba lo cubre (unitaria o de pantalla).
```

---

## Sin publicar

_(nada todavía)_

---

## Punto de control 2026-12-09 — etiqueta `checkpoint-2026-12-09`

Estado de la app en este punto: React 19 + TypeScript + Vite + Tailwind 4. 408 pruebas unitarias (Vitest) y 20 pruebas de pantalla (Playwright) pasando.

### General
- Barra de navegación superior fija y en el mismo lugar en todas las pantallas: 4 botones iguales (Cálculo de costo de placas, Dieline, Marquillas, Tabla de mangas) que ocupan todo el ancho.
- Costo de placas, Dieline y Marquillas con el mismo ancho de pantalla (7xl); la barra inferior (Atrás/Siguiente) también.

### Cálculo de costo de placas
- **Datos del plano (opcional)** al inicio del paso Funda, antes de elegir Fundas o Rollos:
  - Botón siempre visible "Cargar solicitud de producto (PDF)".
  - La solicitud llena: ancho, largo y fuelle de la funda (sección FUNDAS), bandas sugeridas, dorso impreso (1/2 caras), cantidad y nombres de colores, cliente, diseño, código, código de barras, sustrato, calibre, Frente/Reverso, observaciones y Lip/Flap. Lo que no trae no borra lo escrito.
  - Desplegable "Ver y editar los datos del cajetín" con Material, Lip/Flap, Lineatura, Plano No., Rev., Fecha, Realizado por, Juegos (1), Frente/Reverso.
- **Nombres de los colores** junto a "Colores": nombre, muestra de color (CYAN/MAGENTA/AMARILLO/NEGRO/BLANCO automáticos; Pantone con selector) y anilox. Los nombres se usan en el visor, Montaje, Resultados y el cajetín.
- **Fuelle** (opcional, solo bolsa frente + dorso): parte del largo de cada cara junto al doblez; línea continua; el arte no entra en el fuelle; no cambia el largo ni el costo de la lámina.
- **Arte suelto** ("Es solo el arte (sin funda)"): colocar una imagen dentro de la funda del paso ①.
  - Frente; dorso "Igual al frente" / "Otra imagen" / "Sin arte" (solo si el dorso va impreso).
  - Tamaño real (ancho o alto), proporción enlazada con botón de cadena (desenlazada = estirar), "Lo más grande posible", centrar, distancias a los bordes, arrastrar.
  - Girar 90° cada cara por separado; casilla "Misma posición que el frente" (desmarcada = dorso independiente).
  - Vista con líneas punteadas en los bordes del arte y cotas: margen | arte | margen (+ "Fuelle 2"" o "FF 2"" si no cabe), total por cara y total de la lámina.
  - "Listo, medir" arma la lámina y la entrega al visor con el marco confirmado y la zona con tinta marcada; el costo sale igual que siempre.
  - Con una imagen ya cargada como montaje, el botón "Es solo el arte (sin funda)" la pasa a colocarse.
  - Si cambia el tamaño en el paso Funda, la lámina se rearma sola.
- **Plano para descargar** en Resultados (PDF/SVG, Español/English): funda con el arte y sus cotas (o la imagen del montaje a escala) + cajetín de Multiform lleno, con ESPECIFICACIONES (CIL., Caras, Bandas, Repetic., Juegos) y **Costo de placas** (US$) de la opción recomendada.

### Cajetín (compartido por Dieline, Marquillas y Calculadora)
- Casillas nuevas: Dimensiones de funda, Lip/Flap, Fuelle, Plano No., Caras, Juegos, Costo de placas, Código de barras; X roja en FRENTE/REVERSO; muestra de color de cada tinta. Ubicadas en las plantillas ES y EN.
- La casilla CIL. se ajustó a su celda (no pisa a CARAS).
- La solicitud del Dieline también marca FRENTE y CARAS si las trae.

### Dieline
- Extractor de la solicitud de producto en la primera pestaña (Envase).
- Siluetas reales (dibujos de Rolando) para botellas plásticas, cuellos alargados y galones; las de vidrio siguen generadas.
- Zonas sin tinta editables en los 4 extremos, con su medida escrita en el plano.
- Se quitó el resumen; visualización más grande.
- Etiqueta de la marquilla en dos líneas (ancho / alto), sin salirse.
- Cuadrícula de prueba: etiqueta con el tamaño total; ancho y alto de la cuadrícula enlazados a las zonas sin tinta (o con márgenes propios).

### Marquillas
- Zonas sin tinta editables en los 4 extremos y cuadrícula de prueba con tamaño total, igual que el Dieline.

---

## Historial anterior (commits)
- `fa95192` — Plano de marquillas, menú de inicio y mejoras del dieline y del costo de placas.
- `c0f2efc` — Generador de dielines: cajetín ES/EN, PDF y SVG, pestañas, zoom, nested, marquillas y medidas del cliente.
- `e086b92` — FlexoCalc Pro v1.0: selección de mangas, montaje y costo de planchas.
