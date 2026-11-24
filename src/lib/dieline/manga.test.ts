import { describe, expect, test } from 'vitest';
import { mangasPorCercania, opcionesManga } from './manga';

const id = (o: { manga: number; reps: number }) => `${o.manga}·${o.reps}`;

describe('opcionesManga (solapado total entre 2·s − 1 y 2·s)', () => {
  test('6-pack (19.2"): sugiere 584 · 1 rep (22.875"), como el plano de Atlantic', () => {
    const r = opcionesManga(19.2, 2);
    expect(r.enRango).toBe(true);
    expect(r.sugerida).toMatchObject({ manga: 584, reps: 1, desarrollo: 22.875, cumple: true });
    expect(r.sugerida!.solapadoTotal).toBeCloseTo(3.675, 9);
    const ids = r.cumplen.map(id);
    expect(ids).toContain('584·1');
    expect(ids).toContain('1170·2');
    expect(ids).not.toContain('554·1');
    expect(ids).not.toContain('594·1');
    expect(r.cumplen.map((o) => o.desarrollo)).toEqual([...r.cumplen.map((o) => o.desarrollo)].sort((a, b) => a - b));
  });

  test('12 latas (24.2"): sugiere 708 · 1 rep (27.75")', () => {
    expect(opcionesManga(24.2, 2).sugerida).toMatchObject({ manga: 708, reps: 1, desarrollo: 27.75 });
  });

  test('24 latas (29.2"): ninguna en rango → 850 · 1 rep (33.34") con enRango = false', () => {
    const r = opcionesManga(29.2, 2);
    expect(r.enRango).toBe(false);
    expect(r.cumplen).toEqual([]);
    expect(r.sugerida).toMatchObject({ manga: 850, reps: 1, desarrollo: 33.34, cumple: false });
  });

  test('solapado 1.5" → rango 2"–3"', () => {
    const r = opcionesManga(19.2, 1.5);
    r.cumplen.forEach((o) => {
      expect(o.solapadoTotal).toBeGreaterThanOrEqual(2 - 1e-9);
      expect(o.solapadoTotal).toBeLessThanOrEqual(3 + 1e-9);
    });
    expect(r.cumplen.length).toBeGreaterThan(0);
  });
});

describe('mangasPorCercania (repetición fijada por el cliente)', () => {
  test('23.0": la más cercana es 1170 · 2 rep (22.937", a 0.063"); luego 584 · 1 rep (a 0.125")', () => {
    const l = mangasPorCercania(23.0, 19.2, 2);
    expect(l[0]).toMatchObject({ manga: 1170, reps: 2, desarrollo: 22.937 });
    expect(l[1]).toMatchObject({ manga: 584, reps: 1, desarrollo: 22.875 });
    expect(l[0].solapadoTotal).toBeCloseTo(3.8, 9); // el solapado real usa la repetición del cliente
    const dif = l.map((o) => Math.abs(o.desarrollo - 23));
    expect(dif).toEqual([...dif].sort((a, b) => a - b));
  });
  test('coincidencia exacta: diferencia 0', () => {
    expect(mangasPorCercania(22.875, 19.2, 2)[0].desarrollo).toBe(22.875);
  });
  test('empate: gana la de menos repeticiones', () => {
    const l = mangasPorCercania(22.875, 19.2, 2);
    const iguales = l.filter((o) => o.desarrollo === l[0].desarrollo);
    expect(iguales.map((o) => o.reps)).toEqual([...iguales.map((o) => o.reps)].sort((a, b) => a - b));
  });
});
