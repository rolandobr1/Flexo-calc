import { describe, expect, test } from 'vitest';
import { desarrollosDisponibles, mangasConDesarrollo, mangasPorCercania, opcionesManga, siguienteDesarrollo } from './manga';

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

describe('siguienteDesarrollo (subir o bajar la distancia entre marquillas por la tabla)', () => {
  const lista = desarrollosDisponibles();
  test('lista ordenada, sin repetidos, con 22.875 y 22.937', () => {
    expect(lista).toEqual([...new Set(lista)].sort((a, b) => a - b));
    expect(lista).toContain(22.875);
    expect(lista).toContain(22.937);
  });
  test('desde una medida de la tabla salta a la vecina', () => {
    const i = lista.indexOf(22.875);
    expect(siguienteDesarrollo(22.875, 1)).toBe(lista[i + 1]);
    expect(siguienteDesarrollo(22.875, -1)).toBe(lista[i - 1]);
  });
  test('desde una medida escrita a mano salta a la de la tabla más próxima en esa dirección', () => {
    expect(siguienteDesarrollo(22.9, 1)).toBe(22.937);
    expect(siguienteDesarrollo(22.9, -1)).toBe(22.875);
  });
  test('en los extremos se queda; sin valor empieza por la primera o la última', () => {
    expect(siguienteDesarrollo(lista[lista.length - 1], 1)).toBe(lista[lista.length - 1]);
    expect(siguienteDesarrollo(lista[0], -1)).toBe(lista[0]);
    expect(siguienteDesarrollo(NaN, 1)).toBe(lista[0]);
    expect(siguienteDesarrollo(NaN, -1)).toBe(lista[lista.length - 1]);
  });
});

describe('mangasConDesarrollo (a qué manga pertenece una distancia entre marquillas)', () => {
  test('22.875 es la 584 · 1 rep; 22.937 la 1170 · 2 rep', () => {
    expect(mangasConDesarrollo(22.875)).toContainEqual({ manga: 584, reps: 1 });
    expect(mangasConDesarrollo(22.937)).toContainEqual({ manga: 1170, reps: 2 });
  });
  test('una medida que no está en la tabla no pertenece a ninguna', () => {
    expect(mangasConDesarrollo(22.9)).toEqual([]);
    expect(mangasConDesarrollo(NaN)).toEqual([]);
  });
});
