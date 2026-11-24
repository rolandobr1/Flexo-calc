import { describe, expect, test } from 'vitest';
import { limitarZoom, pasoZoom, scrollTrasZoom, ZOOM_MAX, ZOOM_MIN } from './zoom';

describe('zoom del visor', () => {
  test('rango 100 % (ajustar) … 800 %', () => {
    expect([ZOOM_MIN, ZOOM_MAX]).toEqual([1, 8]);
    expect(limitarZoom(0.5)).toBe(1);
    expect(limitarZoom(20)).toBe(8);
    expect(limitarZoom(NaN)).toBe(1);
  });
  test('pasos de ×1.25', () => {
    expect(pasoZoom(1, 1)).toBe(1.25);
    expect(pasoZoom(1.25, 1)).toBeCloseTo(1.5625, 9);
    expect(pasoZoom(1, -1)).toBe(1);
    expect(pasoZoom(8, 1)).toBe(8);
  });
  test('el punto bajo el cursor queda en su sitio', () => {
    expect(scrollTrasZoom(0, 100, 1, 2)).toBe(100);
    expect(scrollTrasZoom(50, 100, 1, 2)).toBe(200);
    expect(scrollTrasZoom(0, 0, 2, 1)).toBe(0);
    expect(scrollTrasZoom(10, 300, 2, 1)).toBe(0); // no baja de 0
  });
});
