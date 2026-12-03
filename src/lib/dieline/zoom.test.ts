import { describe, expect, test } from 'vitest';
import { ajusteVisor, limitarZoom, pasoZoom, scrollTrasZoom, ZOOM_MAX, ZOOM_MIN } from './zoom';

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

describe('ajusteVisor: al 100 % la hoja cabe con holgura (sin barras que hagan parpadear el visor)', () => {
  // Visor de 640.4 × 600.6 px (escala de Windows al 125 %), hoja de 23.1 × 30.96 pulg, margen 12 px.
  const casos: [number, number, number, number][] = [
    [640.4, 600.6, 23.1, 30.96],
    [1000, 500, 20.6, 19.96],
    [733.33, 620, 17.5, 29.2],
    [500, 900, 40, 10],
  ];
  test.each(casos)('visor %s × %s, hoja %s × %s', (w, h, ancho, alto) => {
    const a = ajusteVisor(w, h, ancho, alto, 12);
    // Con cualquier redondeo del navegador (hasta 1 px) la hoja sigue cabiendo en ambas direcciones.
    expect(Math.ceil(ancho * a) + 2 * 12).toBeLessThanOrEqual(w);
    expect(Math.ceil(alto * a) + 2 * 12).toBeLessThanOrEqual(h);
    // …y no queda mucho más chica de lo necesario.
    expect(a).toBeGreaterThan(Math.min((w - 24) / ancho, (h - 24) / alto) * 0.99);
  });
  test('sin tamaño: 0', () => {
    expect(ajusteVisor(0, 600, 10, 10, 12)).toBe(0);
  });
});
