import { describe, expect, test } from 'vitest';
import {
  carasDeFunda,
  centrar,
  colocacionInicial,
  colocacionesEnLamina,
  conAlto,
  conAncho,
  conAnchoLibre,
  conAltoLibre,
  cotasDeCara,
  errorFuelle,
  extremosCara,
  tramosArriba,
  girarColocacion,
  limitar,
  zonaTinta,
} from './arteSuelto';

const cara = { x0: 0, ancho: 18, alto: 12 };

describe('caras de la funda', () => {
  test('bolsa abierta: frente y dorso lado a lado', () => {
    expect(carasDeFunda({ tipo: 'funda', largo: 18, ancho: 12, largoEs: 'bolsa' })).toEqual([
      { x0: 0, ancho: 18, alto: 12 },
      { x0: 18, ancho: 18, alto: 12 },
    ]);
  });
  test('largo = lámina: una sola cara', () => {
    expect(carasDeFunda({ tipo: 'funda', largo: 36, ancho: 12, largoEs: 'lamina' })).toEqual([{ x0: 0, ancho: 36, alto: 12 }]);
  });
  test('rollo: una sola cara', () => {
    expect(carasDeFunda({ tipo: 'rollo', largo: 20, ancho: 10, largoEs: 'bolsa' })).toEqual([{ x0: 0, ancho: 20, alto: 10 }]);
  });
});

describe('colocación', () => {
  test('inicial: lo más grande que cabe, centrada', () => {
    expect(colocacionInicial(2, cara)).toEqual({ x: 0, y: 1.5, ancho: 18, alto: 9 });
  });
  test('inicial con imagen muy alargada: completa y dentro', () => {
    const c = colocacionInicial(30, cara);
    expect(c.ancho).toBe(18);
    expect(c.alto).toBeCloseTo(0.6);
    expect(c.y).toBeCloseTo(5.7);
  });
  test('conAncho mantiene proporción y centro', () => {
    const c = conAncho(colocacionInicial(2, cara), 8, cara);
    expect(c).toEqual({ x: 5, y: 4, ancho: 8, alto: 4 });
  });
  test('conAncho mayor que la cara se reduce al máximo que cabe', () => {
    const c = conAncho(colocacionInicial(2, cara), 40, cara);
    expect(c.ancho).toBe(18);
    expect(c.alto).toBe(9);
  });
  test('conAlto mayor que la cara respeta ambos lados', () => {
    const c = conAlto({ x: 0, y: 0, ancho: 4, alto: 4 }, 20, cara);
    expect(c.alto).toBe(12);
    expect(c.ancho).toBe(12);
    expect(c.x + c.ancho).toBeLessThanOrEqual(18);
  });
  test('centrar a lo ancho', () => {
    expect(centrar({ x: 0, y: 1, ancho: 8, alto: 4 }, cara, 'x')).toEqual({ x: 5, y: 1, ancho: 8, alto: 4 });
    expect(centrar({ x: 0, y: 1, ancho: 8, alto: 4 }, cara, 'y')).toEqual({ x: 0, y: 4, ancho: 8, alto: 4 });
  });
  test('limitar la mete en la cara', () => {
    expect(limitar({ x: 15, y: -2, ancho: 6, alto: 4 }, cara)).toEqual({ x: 12, y: 0, ancho: 6, alto: 4 });
  });
  test('limitar reduce si ya no cabe (la funda se achicó)', () => {
    const c = limitar({ x: 2, y: 1, ancho: 16, alto: 8 }, { x0: 0, ancho: 10, alto: 12 });
    expect(c.ancho).toBe(10);
    expect(c.alto).toBe(5);
    expect(c.x).toBe(0);
  });
});

describe('lámina y zona con tinta', () => {
  const caras = carasDeFunda({ tipo: 'funda', largo: 18, ancho: 12, largoEs: 'bolsa' });
  const f = { x: 5, y: 4, ancho: 8, alto: 4 };
  test('dorso igual al frente: desplazado un largo', () => {
    const r = colocacionesEnLamina(caras, f, null, 'igual');
    expect(r).toEqual([
      { x0: 5, x1: 13, y0: 4, y1: 8 },
      { x0: 23, x1: 31, y0: 4, y1: 8 },
    ]);
    expect(zonaTinta(r)).toEqual({ x0: 5, x1: 31, y0: 4, y1: 8 });
  });
  test('dorso sin arte: solo el frente', () => {
    expect(colocacionesEnLamina(caras, f, { x: 0, y: 0, ancho: 1, alto: 1 }, 'ninguno')).toHaveLength(1);
  });
  test('dorso con otra imagen', () => {
    const r = colocacionesEnLamina(caras, f, { x: 1, y: 2, ancho: 3, alto: 4 }, 'otra');
    expect(r[1]).toEqual({ x0: 19, x1: 22, y0: 2, y1: 6 });
  });
  test('una sola cara ignora el dorso', () => {
    expect(colocacionesEnLamina([cara], f, null, 'igual')).toHaveLength(1);
  });
  test('sin imágenes no hay zona', () => {
    expect(zonaTinta([])).toBeNull();
  });
});

test('cotas de una cara', () => {
  expect(cotasDeCara({ x: 5, y: 4, ancho: 8, alto: 4 }, cara)).toEqual({ x: [5, 8, 5], y: [4, 4, 4] });
});

describe('girar 90°', () => {
  test('intercambia ancho y alto manteniendo el centro', () => {
    expect(girarColocacion({ x: 5, y: 4, ancho: 8, alto: 4 }, cara)).toEqual({ x: 7, y: 2, ancho: 4, alto: 8 });
  });
  test('si al girar no cabe, se reduce y queda dentro', () => {
    const c = girarColocacion({ x: 0, y: 1.5, ancho: 18, alto: 9 }, cara);
    expect(c.alto).toBe(12);
    expect(c.ancho).toBe(6);
    expect(c.y).toBe(0);
  });
});

describe('dorso con la misma imagen, movido aparte', () => {
  const frente = { proporcion: 2, col: { x: 5, y: 4, ancho: 8, alto: 4 } };
  test('en la lámina, "igual" usa la posición del dorso si se da', () => {
    const caras = carasDeFunda({ tipo: 'funda', largo: 18, ancho: 12, largoEs: 'bolsa' });
    const r = colocacionesEnLamina(caras, frente.col, { x: 1, y: 1, ancho: 6, alto: 3 }, 'igual');
    expect(r[1]).toEqual({ x0: 19, x1: 25, y0: 1, y1: 4 });
  });
});

describe('fuelle (ejemplo Selectos: 18.25" con fuelle de 2.5")', () => {
  const caras = carasDeFunda({ tipo: 'funda', largo: 18.25, ancho: 12.17, largoEs: 'bolsa', fuelle: 2.5 });
  test('cada cara pierde el fuelle junto al doblez del centro', () => {
    expect(caras).toEqual([
      { x0: 0, ancho: 15.75, alto: 12.17, fuelle: { x0: 15.75, x1: 18.25 } },
      { x0: 20.75, ancho: 15.75, alto: 12.17, fuelle: { x0: 18.25, x1: 20.75 } },
    ]);
  });
  test('sin fuelle, sin el campo fuelle', () => {
    expect(carasDeFunda({ tipo: 'funda', largo: 18, ancho: 12, largoEs: 'bolsa', fuelle: 0 })[0]).toEqual({ x0: 0, ancho: 18, alto: 12 });
  });
  test('lámina completa y rollo no llevan fuelle', () => {
    expect(carasDeFunda({ tipo: 'funda', largo: 36, ancho: 12, largoEs: 'lamina', fuelle: 2.5 })).toEqual([{ x0: 0, ancho: 36, alto: 12 }]);
    expect(carasDeFunda({ tipo: 'rollo', largo: 20, ancho: 10, largoEs: 'bolsa', fuelle: 2.5 })).toEqual([{ x0: 0, ancho: 20, alto: 10 }]);
  });
  test('extremos de la cara completa (con su fuelle)', () => {
    expect(extremosCara(caras[0])).toEqual({ x0: 0, x1: 18.25 });
    expect(extremosCara(caras[1])).toEqual({ x0: 18.25, x1: 36.5 });
    expect(extremosCara({ x0: 0, ancho: 18, alto: 12 })).toEqual({ x0: 0, x1: 18 });
  });
  test('cotas del frente: 3.25 | 12 | 0.5 | Fuelle 2.5', () => {
    const t = tramosArriba(caras[0], { x: 3.25, y: 0.25, ancho: 12, alto: 11.67 });
    expect(t.map((r) => [+(r.x1 - r.x0).toFixed(3), !!r.fuelle])).toEqual([
      [3.25, false],
      [12, false],
      [0.5, false],
      [2.5, true],
    ]);
  });
  test('cotas del dorso: Fuelle 2.5 | 0.5 | 12 | 3.25', () => {
    const t = tramosArriba(caras[1], { x: 0.5, y: 0.25, ancho: 12, alto: 11.67 });
    expect(t.map((r) => [+(r.x1 - r.x0).toFixed(3), !!r.fuelle])).toEqual([
      [2.5, true],
      [0.5, false],
      [12, false],
      [3.25, false],
    ]);
    expect(t[0].x0).toBe(18.25);
    expect(t[3].x1).toBe(36.5);
  });
  test('cara sin imagen: la parte útil y el fuelle', () => {
    expect(tramosArriba(caras[0], null).map((r) => [r.x0, r.x1, !!r.fuelle])).toEqual([
      [0, 15.75, false],
      [15.75, 18.25, true],
    ]);
  });
  test('la imagen no entra en el fuelle', () => {
    expect(limitar({ x: 10, y: 0, ancho: 12, alto: 4 }, caras[0]).x).toBe(3.75);
  });
  test('errores del fuelle', () => {
    expect(errorFuelle(0, 18.25)).toBeNull();
    expect(errorFuelle(2.5, 18.25)).toBeNull();
    expect(errorFuelle(18.25, 18.25)).toBe('El fuelle debe ser menor que el largo de la funda.');
    expect(errorFuelle(-1, 18.25)).toBe('El fuelle no puede ser negativo.');
  });
});

describe('tamaño sin proporción (cadena desenlazada)', () => {
  test('cambia solo el ancho, con el mismo centro', () => {
    expect(conAnchoLibre({ x: 5, y: 4, ancho: 8, alto: 4 }, 6, cara)).toEqual({ x: 6, y: 4, ancho: 6, alto: 4 });
  });
  test('cambia solo el alto, con el mismo centro', () => {
    expect(conAltoLibre({ x: 5, y: 4, ancho: 8, alto: 4 }, 6, cara)).toEqual({ x: 5, y: 3, ancho: 8, alto: 6 });
  });
  test('no pasa de la cara', () => {
    const c = conAnchoLibre({ x: 5, y: 4, ancho: 8, alto: 4 }, 40, cara);
    expect(c).toEqual({ x: 0, y: 4, ancho: 18, alto: 4 });
  });
});
