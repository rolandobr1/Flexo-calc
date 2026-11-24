import { describe, expect, test } from 'vitest';
import { calcularDieline, type EntradaDieline } from './calculo';
import { svgPlano } from './svg';
import { cotaLarga, pulgCorta, TEXTOS } from './textos';

const entrada: EntradaDieline = {
  diametro: 2.5,
  alto: 4.6,
  columnas: 3,
  filas: 2,
  lateral: 1.125,
  solapado: 2,
  repeticion: 22.875,
  acomodo: 'normal',
  marquilla: { ancho: 0.25, alto: 0.5, cantidad: 1, lado: 'izq', x: 0, altura: 0, alineacion: 'superior' },
};
const plano = (e: EntradaDieline, idioma: 'es' | 'en' = 'es') =>
  svgPlano(calcularDieline(e).geo!, e.diametro, e.alto, e.columnas, e.filas, idioma);
const grupo = (svg: string, id: string) => {
  const i = svg.indexOf(`<g id="${id}"`);
  return svg.slice(i, svg.indexOf('<!--/' + id + '-->', i));
};

describe('textos de cotas', () => {
  test('cotaLarga: pulgadas con 2–3 decimales, mm con 1', () => {
    expect(cotaLarga(9.75)).toBe('9.75” (±1/8) (247.7 MM)');
    expect(cotaLarga(22.875)).toBe('22.875” (±1/8) (581.0 MM)');
    expect(cotaLarga(19.5)).toBe('19.50” (±1/8) (495.3 MM)');
  });
  test('pulgCorta', () => {
    expect(pulgCorta(1.125)).toBe('1.125”');
    expect(pulgCorta(7.5)).toBe('7.5”');
    expect(pulgCorta(2)).toBe('2.0”');
    expect(pulgCorta(4.3375)).toBe('4.3375”');
  });
  test('ES / EN', () => {
    expect(TEXTOS.es.anchoRollo).toBe('ANCHO DE ROLLO');
    expect(TEXTOS.en.distancia).toBe('DISTANCE BETWEEN REPETITION');
    expect(TEXTOS.en.sinTinta).toBe('Non-printable area');
  });
});

describe('svgPlano', () => {
  test('tiene las 4 capas', () => {
    const { svg } = plano(entrada);
    for (const id of ['dibujo', 'sin-tinta', 'marquillas', 'cotas']) expect(svg).toContain(`<g id="${id}"`);
  });

  test('cotas en español e inglés', () => {
    const es = plano(entrada).svg;
    expect(es).toContain('ANCHO DE ROLLO 9.75” (±1/8) (247.7 MM)');
    expect(es).toContain('DISTANCIA ENTRE MARQUILLAS 22.875” (±1/8) (581.0 MM)');
    for (const t of ['1.125”', '7.5”', '4.3375”', '4.6”', '5.0”', '2.0”']) expect(es).toContain(`>${t}<`);
    const en = plano(entrada, 'en').svg;
    expect(en).toContain('ROLL WIDTH 9.75” (±1/8) (247.7 MM)');
    expect(en).toContain('DISTANCE BETWEEN REPETITION 22.875”');
    expect(en).toContain('Non-printable area');
  });

  test('latas del 6-pack: 6 + 6 círculos en las medias tapas, 6 en el fondo y 6 siluetas', () => {
    const d = grupo(plano(entrada).svg, 'dibujo');
    expect((d.match(/<circle/g) ?? []).length).toBe(18);
    expect((d.match(/data-pieza="lata"/g) ?? []).length).toBe(6);
  });

  test('etiqueta de la marquilla con tamaño, X e Y', () => {
    const e = { ...entrada, marquilla: { ...entrada.marquilla, x: 0.125, altura: 3 } };
    expect(grupo(plano(e).svg, 'marquillas')).toContain('MARQUILLA 0.25” × 0.5” · X 0.125” · Y 3.0”');
    expect(grupo(plano(e, 'en').svg, 'marquillas')).toContain('EYE MARK 0.25” × 0.5” · X 0.125” · Y 3.0”');
  });

  test('2 marquillas cuando la cantidad es 2', () => {
    const m = grupo(plano({ ...entrada, marquilla: { ...entrada.marquilla, cantidad: 2 } }).svg, 'marquillas');
    expect((m.match(/<rect/g) ?? []).length).toBe(2);
  });

  test('sin NaN ni undefined, también con 12 y 24 latas', () => {
    for (const e of [entrada, { ...entrada, columnas: 4, filas: 3, lateral: 2, repeticion: 27.75 }, { ...entrada, columnas: 6, filas: 4, lateral: 2, repeticion: 33.34 }]) {
      const { svg, ancho, alto } = plano(e);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(ancho).toBeGreaterThan(e.columnas * e.diametro);
      expect(alto).toBeGreaterThan(e.repeticion);
    }
  });
});

describe('rayado sin tinta', () => {
  // Una trama (pattern) de cuadritos hace lento el PDF en los visores: el rayado va con líneas reales.
  test('sin pattern; un trazo de diagonales por franja, recortado a la franja', () => {
    const { svg } = plano(entrada);
    expect(svg).not.toMatch(/<pattern|url\(#dl-rayado\)/);
    const st = grupo(svg, 'sin-tinta');
    const trazos = [...st.matchAll(/<path data-pieza="rayado"[^>]*clip-path="url\(#(dl-franja-\w+)\)"/g)].map((m) => m[1]);
    expect(trazos).toEqual(['dl-franja-arriba', 'dl-franja-abajo']);
    expect(svg).toContain('<clipPath id="dl-franja-arriba"><rect x="0" y="0" width="9.75" height="2"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-abajo"><rect x="0" y="20.875" width="9.75" height="2"/></clipPath>');
    expect((st.match(/ M/g) ?? []).length).toBeGreaterThan(50);
  });
});

describe('etiqueta según la alineación', () => {
  const con = (m: object, idioma: 'es' | 'en' = 'es') =>
    grupo(plano({ ...entrada, marquilla: { ...entrada.marquilla, ...m } }, idioma).svg, 'marquillas');
  test('centrada / desde abajo', () => {
    expect(con({ alineacion: 'centro' })).toContain('MARQUILLA 0.25” × 0.5” · X 0.0” · centrada');
    expect(con({ alineacion: 'centro' }, 'en')).toContain('EYE MARK 0.25” × 0.5” · X 0.0” · centered');
    expect(con({ alineacion: 'inferior', altura: 1 })).toContain('· X 0.0” · Y 1.0” desde abajo');
    expect(con({ alineacion: 'inferior', altura: 1 }, 'en')).toContain('· X 0.0” · Y 1.0” from bottom');
  });
});

describe('svgPlano nested', () => {
  const n24: EntradaDieline = { ...entrada, columnas: 6, filas: 4, lateral: 2, repeticion: 34.95, acomodo: 'nested' };
  const geo = calcularDieline(n24).geo!;
  const fondo = geo.caras[2];
  const circulos = (svg: string) =>
    [...grupo(svg, 'dibujo').matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => ({ cx: +m[1], cy: +m[2] }));
  const enFondo = circulos(plano(n24).svg).filter((c) => c.cy > fondo.y0 && c.cy < fondo.y0 + fondo.alto);
  const paso = 2.5 * (Math.sqrt(3) / 2);

  test('fondo: 24 círculos en 6 columnas a paso d·√3⁄2', () => {
    expect(enFondo.length).toBe(24);
    const xs = [...new Set(enFondo.map((c) => c.cx))].sort((a, b) => a - b);
    expect(xs.length).toBe(6);
    xs.forEach((x, i) => expect(x).toBeCloseTo(2 + 1.25 + i * paso, 3));
  });
  test('columnas impares corridas medio diámetro', () => {
    const primero = (i: number) =>
      Math.min(...enFondo.filter((c) => Math.abs(c.cx - (3.25 + i * paso)) < 1e-3).map((c) => c.cy));
    expect(primero(0)).toBeCloseTo(fondo.y0 + 1.25, 3);
    expect(primero(1)).toBeCloseTo(fondo.y0 + 1.25 + 1.25, 3);
  });
  test('12 siluetas y bordes magenta en el ancho nested', () => {
    const svg = plano(n24).svg;
    expect((grupo(svg, 'dibujo').match(/data-pieza="lata"/g) ?? []).length).toBe(12);
    const xs = [...grupo(svg, 'dibujo').matchAll(/<line x1="([\d.]+)"[^>]*stroke="#ec008c"/g)].map((m) => +m[1]);
    expect(xs[0]).toBeCloseTo(2, 3);
    expect(xs[1]).toBeCloseTo(2 + 13.3253, 3);
  });
  test('las siluetas de los costados no chocan con los círculos del fondo de su columna', () => {
    const svg = grupo(plano(n24).svg, 'dibujo');
    const [, c1, , c2] = geo.caras;
    const latas = [...svg.matchAll(/data-pieza="lata" d="M([^"]+) Z"/g)].map((m) => {
      const pts = m[1].split(' L').map((p) => p.split(' ').map(Number));
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      return { x: Math.min(...xs), arriba: Math.min(...ys), abajo: Math.max(...ys) };
    });
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * paso;
      const col = enFondo.filter((c) => Math.abs(c.cx - (x + 1.25)) < 1e-3);
      const tope = Math.min(...col.map((c) => c.cy)) - 1.25;
      const piso = Math.max(...col.map((c) => c.cy)) + 1.25;
      const deCol = latas.filter((l) => Math.abs(l.x - x) < 1e-3);
      const sup = deCol.find((l) => l.arriba < c1.y0 + c1.alto)!;
      const inf = deCol.find((l) => l.abajo > c2.y0)!;
      expect(sup.abajo).toBeLessThanOrEqual(tope + 1e-6); // costado 1 termina donde empieza su columna del fondo
      expect(inf.arriba).toBeGreaterThanOrEqual(piso - 1e-6); // costado 2 empieza donde termina su columna
      // y se pegan a su columna: no queda hueco
      expect(sup.abajo).toBeCloseTo(tope, 6);
      expect(inf.arriba).toBeCloseTo(piso, 6);
    }
  });
  test('nested con 1 columna dibuja igual que normal', () => {
    const una = { ...entrada, columnas: 1 };
    expect(plano({ ...una, acomodo: 'nested' }).svg).toBe(plano(una).svg);
  });
});
