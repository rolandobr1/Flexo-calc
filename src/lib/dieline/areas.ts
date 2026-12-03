/**
 * Áreas críticas de impresión (como en el plano de Dr Pepper): un rectángulo por cara, centrado a lo
 * ancho del paquete. Puro, en pulgadas.
 */
import type { Geometria } from './calculo';

/** Medidas de las áreas: un ancho para todas; BACK y FRONT comparten alto, y las dos MAX. BOTTOM también. */
export interface MedidasAreas {
  ancho: number;
  altoBottom: number;
  altoPanel: number;
  altoTop: number;
}

export interface RectArea {
  nombre: string;
  x: number;
  y: number;
  ancho: number;
  alto: number;
  /** Girada 180°: la de la media tapa de arriba y el back panel (se leen como la parte de atrás). */
  girado: boolean;
  /** Cabe en su cara (y a lo ancho del paquete). */
  cabe: boolean;
}

export type TipoEnvase = 'lata' | 'botella' | 'galon';

/**
 * Regla calibrada con planos aprobados (36 pk 12 oz, 30 pk 7.5 oz, Dr Pepper 24 pk 16.9 oz, vidrio 24 pk 12 oz).
 * Los márgenes evitan las zonas que se deforman al termoencoger:
 * - a lo ancho, la curva del primer y último envase (medio diámetro por lado);
 * - en los costados, cuello y fondo de la lata (12 % del alto por lado) u hombro y cuello de la botella (20 %);
 * - en el centro, los dobleces hacia los costados (0.35 × diámetro por lado);
 * - max. bottom: 2" fijo.
 * Todo se redondea a pulgadas enteras, como en los planos (medias pulgadas solo por debajo de 1").
 */
const MARGEN_COSTADO: Record<TipoEnvase, number> = { lata: 0.12, botella: 0.2, galon: 0.2 };
const MARGEN_CENTRO = 0.35;
const ALTO_BOTTOM = 2;
const EPS = 1e-9;

/** Pulgadas enteras; por debajo de 1", medias pulgadas. Nunca negativa. */
export function redondearArea(v: number): number {
  if (!(v > 0)) return 0;
  return v >= 1 ? Math.round(v) : Math.round(v * 2) / 2;
}

export function areasPropuestas(geo: Geometria, diametro: number, tipo: TipoEnvase): MedidasAreas {
  const [, costado, centro] = geo.caras;
  return {
    ancho: redondearArea(geo.paqueteAncho - diametro),
    // 2" fijo, salvo que la parte que se imprime de la media tapa sea menor: entonces lo que cabe (medias pulgadas hacia abajo).
    altoBottom: Math.min(ALTO_BOTTOM, Math.max(0, Math.floor((geo.caras[0].alto - geo.solapado) * 2 + EPS) / 2)),
    altoPanel: redondearArea(costado.alto * (1 - 2 * MARGEN_COSTADO[tipo])),
    altoTop: redondearArea(centro.alto - 2 * MARGEN_CENTRO * diametro),
  };
}

export function rectsAreas(geo: Geometria, m: MedidasAreas, diametro: number): RectArea[] {
  const [t1, c1, centro, c2, t2] = geo.caras;
  const s = geo.solapado;
  const r = diametro / 2;
  // Nunca más ancho que el paquete (no entra en los laterales).
  const ancho = Math.min(m.ancho, geo.paqueteAncho);
  const x = geo.lateral + (geo.paqueteAncho - ancho) / 2;
  const cabeAncho = m.ancho <= geo.paqueteAncho + EPS;
  // [nombre, desde, hasta (parte que se imprime de la cara), centro deseado, alto, girado]
  // Max. bottom: centrada en la primera fila de fondos, a medio diámetro del costado.
  const filas: [string, number, number, number, number, boolean][] = [
    ['MAX. BOTTOM PRINT AREA', t1.y0 + s, t1.y0 + t1.alto, c1.y0 - r, m.altoBottom, true],
    ['BACK PANEL CRITICAL PRINT AREA', c1.y0, c1.y0 + c1.alto, c1.y0 + c1.alto / 2, m.altoPanel, true],
    [
      'TOP PANEL CRITICAL PRINT AREA',
      centro.y0,
      centro.y0 + centro.alto,
      centro.y0 + centro.alto / 2,
      m.altoTop,
      false,
    ],
    ['FRONT PANEL CRITICAL PRINT AREA', c2.y0, c2.y0 + c2.alto, c2.y0 + c2.alto / 2, m.altoPanel, false],
    ['MAX. BOTTOM PRINT AREA', t2.y0, t2.y0 + t2.alto - s, c2.y0 + c2.alto + r, m.altoBottom, false],
  ];
  return filas.map(([nombre, desde, hasta, medio, altoPedido, girado]) => {
    // Nunca se sale de la parte que se imprime de su cara: si no cabe, se dibuja recortado y se avisa.
    const cabe = altoPedido <= hasta - desde + EPS;
    const alto = Math.min(altoPedido, Math.max(0, hasta - desde));
    const y = Math.min(Math.max(medio - alto / 2, desde), hasta - alto);
    return { nombre, x, y, ancho, alto, girado, cabe: cabeAncho && cabe };
  });
}
