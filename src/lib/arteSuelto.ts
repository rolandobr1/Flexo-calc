/**
 * Arte suelto: colocar una imagen (sin montaje) dentro de la funda del paso ①.
 * Todo en pulgadas. x = a lo largo de la plancha (largo de la bolsa), y = alrededor (ancho de funda).
 */
import { largoEnPlancha, type LargoEs } from './funda';
import type { RectIn } from './medicion';

/** Una cara de la lámina: frente o dorso (o la unidad completa). x0/ancho = la parte útil para el arte. */
export interface Cara {
  /** Inicio a lo largo dentro de la lámina. */
  x0: number;
  ancho: number;
  alto: number;
  /** Fuelle de esta cara (junto al doblez del centro): parte del largo donde no va el arte. */
  fuelle?: { x0: number; x1: number };
}

/** Imagen colocada, relativa a su cara. */
export interface Colocacion {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export type OpcionDorso = 'igual' | 'otra' | 'ninguno';

/**
 * Bolsa abierta: frente y dorso lado a lado; en otro caso, una sola cara.
 * El fuelle es parte del largo de cada cara y va junto al doblez del centro.
 */
export function carasDeFunda(d: {
  tipo: 'funda' | 'rollo';
  largo: number;
  ancho: number;
  largoEs: LargoEs;
  fuelle?: number;
}): Cara[] {
  if (d.tipo === 'funda' && d.largoEs === 'bolsa') {
    const f = d.fuelle && d.fuelle > 0 && d.fuelle < d.largo ? d.fuelle : 0;
    if (!f) {
      return [
        { x0: 0, ancho: d.largo, alto: d.ancho },
        { x0: d.largo, ancho: d.largo, alto: d.ancho },
      ];
    }
    return [
      { x0: 0, ancho: d.largo - f, alto: d.ancho, fuelle: { x0: d.largo - f, x1: d.largo } },
      { x0: d.largo + f, ancho: d.largo - f, alto: d.ancho, fuelle: { x0: d.largo, x1: d.largo + f } },
    ];
  }
  return [{ x0: 0, ancho: largoEnPlancha(d.tipo, d.largo, d.largoEs), alto: d.ancho }];
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Mete la imagen en la cara: la reduce (con su proporción) si no cabe y la mueve adentro. */
export function limitar(c: Colocacion, cara: Cara): Colocacion {
  const k = Math.min(1, cara.ancho / c.ancho, cara.alto / c.alto);
  const ancho = c.ancho * k;
  const alto = c.alto * k;
  return {
    x: clamp(c.x, 0, cara.ancho - ancho),
    y: clamp(c.y, 0, cara.alto - alto),
    ancho,
    alto,
  };
}

/** Lo más grande que cabe en la cara, centrada. proporcion = ancho ÷ alto de la imagen. */
export function colocacionInicial(proporcion: number, cara: Cara): Colocacion {
  const ancho = Math.min(cara.ancho, cara.alto * proporcion);
  const alto = ancho / proporcion;
  return { x: (cara.ancho - ancho) / 2, y: (cara.alto - alto) / 2, ancho, alto };
}

/** Nuevo tamaño con la misma proporción y el mismo centro, sin pasar de la cara. */
function redimensionar(c: Colocacion, ancho: number, cara: Cara): Colocacion {
  const p = c.ancho / c.alto;
  const w = Math.min(ancho, cara.ancho, cara.alto * p);
  const h = w / p;
  const cx = c.x + c.ancho / 2;
  const cy = c.y + c.alto / 2;
  return limitar({ x: cx - w / 2, y: cy - h / 2, ancho: w, alto: h }, cara);
}

export function conAncho(c: Colocacion, ancho: number, cara: Cara): Colocacion {
  return redimensionar(c, ancho, cara);
}

export function conAlto(c: Colocacion, alto: number, cara: Cara): Colocacion {
  return redimensionar(c, alto * (c.ancho / c.alto), cara);
}

/** Solo el ancho (sin proporción): mismo centro, sin pasar de la cara. */
export function conAnchoLibre(c: Colocacion, ancho: number, cara: Cara): Colocacion {
  const w = Math.min(ancho, cara.ancho);
  return limitar({ ...c, x: c.x + c.ancho / 2 - w / 2, ancho: w }, cara);
}

/** Solo el alto (sin proporción): mismo centro, sin pasar de la cara. */
export function conAltoLibre(c: Colocacion, alto: number, cara: Cara): Colocacion {
  const h = Math.min(alto, cara.alto);
  return limitar({ ...c, y: c.y + c.alto / 2 - h / 2, alto: h }, cara);
}

export function centrar(c: Colocacion, cara: Cara, eje: 'x' | 'y'): Colocacion {
  return eje === 'x' ? { ...c, x: (cara.ancho - c.ancho) / 2 } : { ...c, y: (cara.alto - c.alto) / 2 };
}

const enLamina = (c: Colocacion, cara: Cara): RectIn => ({
  x0: cara.x0 + c.x,
  x1: cara.x0 + c.x + c.ancho,
  y0: c.y,
  y1: c.y + c.alto,
});

/** Gira la imagen 90°: intercambia ancho y alto alrededor del mismo centro, sin salirse de la cara. */
export function girarColocacion(c: Colocacion, cara: Cara): Colocacion {
  const cx = c.x + c.ancho / 2;
  const cy = c.y + c.alto / 2;
  return limitar({ x: cx - c.alto / 2, y: cy - c.ancho / 2, ancho: c.alto, alto: c.ancho }, cara);
}

/** Rectángulos de las imágenes en la lámina (pulgadas). Con 'igual', el dorso es la imagen del frente (en su posición, si se da). */
export function colocacionesEnLamina(
  caras: Cara[],
  frente: Colocacion | null,
  dorso: Colocacion | null,
  opcion: OpcionDorso,
): RectIn[] {
  const r: RectIn[] = [];
  if (frente) r.push(enLamina(frente, caras[0]));
  const cd = caras[1];
  if (!cd) return r;
  const d = opcion === 'igual' ? dorso ?? frente : opcion === 'otra' ? dorso : null;
  if (d) r.push(enLamina(d, cd));
  return r;
}

/** Caja que abarca todas las imágenes: la zona con tinta (null si no hay ninguna). */
export function zonaTinta(rects: RectIn[]): RectIn | null {
  if (rects.length === 0) return null;
  return {
    x0: Math.min(...rects.map((r) => r.x0)),
    x1: Math.max(...rects.map((r) => r.x1)),
    y0: Math.min(...rects.map((r) => r.y0)),
    y1: Math.max(...rects.map((r) => r.y1)),
  };
}

/** Margen antes, tamaño y margen después en cada eje (suman la cara). */
export function cotasDeCara(c: Colocacion, cara: Cara): { x: [number, number, number]; y: [number, number, number] } {
  return {
    x: [c.x, c.ancho, cara.ancho - c.x - c.ancho],
    y: [c.y, c.alto, cara.alto - c.y - c.alto],
  };
}

/** Error del fuelle escrito en el paso Funda (null si está bien o no hay). */
export function errorFuelle(fuelle: number, largo: number): string | null {
  if (!fuelle) return null;
  if (fuelle < 0) return 'El fuelle no puede ser negativo.';
  if (fuelle >= largo) return 'El fuelle debe ser menor que el largo de la funda.';
  return null;
}

/** Inicio y fin de la cara completa, con su fuelle. */
export function extremosCara(c: Cara): { x0: number; x1: number } {
  return {
    x0: Math.min(c.x0, c.fuelle?.x0 ?? c.x0),
    x1: Math.max(c.x0 + c.ancho, c.fuelle?.x1 ?? c.x0 + c.ancho),
  };
}

/** Tramos de las cotas de arriba de una cara (en la lámina): margen | arte | margen y el fuelle en su lado. */
export function tramosArriba(cara: Cara, c: Colocacion | null): { x0: number; x1: number; fuelle?: boolean }[] {
  const a = cara.x0;
  const b = cara.x0 + cara.ancho;
  const utiles = c
    ? [
        { x0: a, x1: a + c.x },
        { x0: a + c.x, x1: a + c.x + c.ancho },
        { x0: a + c.x + c.ancho, x1: b },
      ]
    : [{ x0: a, x1: b }];
  if (!cara.fuelle) return utiles;
  const f = { ...cara.fuelle, fuelle: true };
  return cara.fuelle.x0 < a ? [f, ...utiles] : [...utiles, f];
}
