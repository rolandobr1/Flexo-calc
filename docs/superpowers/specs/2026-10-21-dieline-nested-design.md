# Dieline: acomodo nested — diseño

Fecha: 2026-10-21 · Amplía `2026-10-20-dieline-design.md` y `2026-10-21-dieline-pestanas-design.md` (lo no mencionado aquí sigue igual).

## 1. Objetivo
Generar planos de paquetes con las latas (o botellas) intercaladas ("nested"), que es como se arman por lo general los paquetes de 24 en adelante, con medidas por geometría (las referencias de YOS solo se usan para el acomodo: su funda quedó más grande de lo necesario).

## 2. Opción en ① Envase
- **Acomodo: Normal | Nested** (segmentado, debajo del paquete).
- Al elegir un paquete se marca solo: **Nested con 24 latas o más**, Normal con menos. Se puede cambiar a mano; cambiar columnas o filas a mano no lo cambia.
- Con 1 columna, Nested da lo mismo que Normal.

## 3. Cálculo (d = diámetro, c = columnas, f = filas)
| | Normal | Nested (c ≥ 2) |
|---|---|---|
| Paquete a lo ancho | c · d | d + (c − 1) · d · √3⁄2 |
| Fondo = tapa (a lo largo) | f · d | f · d + d⁄2 |
| Paquete a lo largo | 2 · costado + 2 · fondo | igual |
| Media tapa | (repetición − 2 · costado − fondo) ÷ 2 | igual |
| Ancho de rollo | paquete + 2 · lateral | igual |

- Las columnas van a `d · √3⁄2` (≈ 0.866 · d) una de otra; las columnas impares (2.ª, 4.ª, …) van corridas `d⁄2` a lo largo.
- La manga sugerida usa el paquete a lo largo nested (misma regla de §4.3 del diseño original).
- Ejemplo, 24 Atlantic nested (6 × 4, d 2.5, costado 4.6, lateral 2): paquete 13.33" (13.3253), fondo 11.25", largo 31.7", ancho de rollo 17.33".

## 4. Dibujo
- **Fondo:** c columnas a `d·√3⁄2`; en cada una f círculos a paso d; las columnas impares, corridas d⁄2.
- **Medias tapas:** el mismo patrón continuado desde el costado hasta el borde (se recorta en el borde de la repetición).
- **Costados:** una silueta por columna, en su x; las columnas impares corridas d⁄2 a lo largo (lo que salga del plano se recorta).
- Las líneas magenta del paquete van en el ancho nested.

## 5. Interfaz y salida
- Resumen: "Acomodo: Normal" / "Acomodo: Nested". El cajetín no cambia.
- `EntradaDieline` lleva `acomodo: 'normal' | 'nested'`.

## 6. Pruebas
- Unitarias: 24 Atlantic nested → paquete 13.3253", fondo 11.25", largo 31.7", ancho 17.3253", caras con media tapa por la fórmula; nested con 1 columna = Normal; 6 latas Normal sin cambios; dibujo nested con 24 círculos en el fondo y x de columnas a paso `d·√3⁄2`; columnas impares corridas d⁄2.
- Navegador: elegir 24 latas marca Nested y el resumen muestra 17.33"; cambiar a Normal → 19.0"; volver a 6 latas → Normal.

## 7. Fuera de alcance
Intercalar por filas (corridas a lo ancho), latas y botellas desde SVG (se diseña aparte).
