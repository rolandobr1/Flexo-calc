import { describe, expect, test } from 'vitest';
import type { Marquilla } from '../dieline/calculo';
import {
  calcularPlanoMarquillas,
  cuadriculaMarquillasPorDefecto,
  opcionesMangaRepeticion,
  repeticionesCercanas,
  svgPlanoMarquillas,
} from './plano';

const mq: Marquilla = { ancho: 0.25, alto: 0.5, x: 0.25, altura: 0, alineacion: 'superior', cantidad: 1, lado: 'izq' };
const base = { ancho: 15, repeticion: 7.5, bandas: 1, reps: 2, marquilla: mq };

describe('opcionesMangaRepeticion: la manga y las repeticiones en el cilindro', () => {
  test('7.5" es la manga 384 con 2 repeticiones (15")', () => {
    expect(opcionesMangaRepeticion(7.5)[0]).toMatchObject({ manga: 384, reps: 2, desarrollo: 7.5, diferencia: 0 });
  });
  test('38.45" es la 980 con 1 repetición (Dr Pepper)', () => {
    expect(opcionesMangaRepeticion(38.45)[0]).toMatchObject({ manga: 980, reps: 1, diferencia: 0 });
  });
  test('sin manga exacta: la más cercana primero', () => {
    const [o] = opcionesMangaRepeticion(7.6);
    expect(o.diferencia).toBeGreaterThan(0);
    expect(opcionesMangaRepeticion(7.6).every((x, i, a) => i === 0 || x.diferencia >= a[i - 1].diferencia)).toBe(true);
  });
  test('sin medida: ninguna', () => {
    expect(opcionesMangaRepeticion(NaN)).toEqual([]);
  });
});

describe('repeticionesCercanas: 2 de la tabla por debajo y 2 por encima', () => {
  test('7.59" no está: 7.22 y 7.5 por debajo, 7.62 y 7.75 por encima', () => {
    expect(repeticionesCercanas(7.59)).toEqual({ abajo: [7.22, 7.5], exacta: null, arriba: [7.62, 7.75] });
  });
  test('7.5" está: la exacta y sus vecinas', () => {
    expect(repeticionesCercanas(7.5)).toEqual({ abajo: [6.95, 7.22], exacta: 7.5, arriba: [7.62, 7.75] });
  });
  test('en el extremo de la tabla hay menos de 2 por un lado', () => {
    const r = repeticionesCercanas(1);
    expect(r.abajo).toEqual([]);
    expect(r.arriba).toHaveLength(2);
  });
  test('sin medida: vacío', () => {
    expect(repeticionesCercanas(NaN)).toEqual({ abajo: [], exacta: null, arriba: [] });
  });
});

describe('calcularPlanoMarquillas', () => {
  test('el cilindro lleva las repeticiones una debajo de la otra, cada una con su marquilla', () => {
    const { geo, avisos } = calcularPlanoMarquillas(base);
    expect(avisos).toEqual([]);
    expect(geo).toMatchObject({ anchoTotal: 15, altoTotal: 15, reps: 2, bandas: 1 });
    expect(geo!.marquillas).toEqual([
      { x: 0.25, y: 0, ancho: 0.25, alto: 0.5 },
      { x: 0.25, y: 7.5, ancho: 0.25, alto: 0.5 },
    ]);
  });
  test('con 2 bandas el rollo se repite a lo ancho, con sus marquillas', () => {
    const { geo } = calcularPlanoMarquillas({ ...base, bandas: 2, marquilla: { ...mq, lado: 'der' } });
    expect(geo!.anchoTotal).toBe(30);
    expect(geo!.marquillas.map((m) => [m.x, m.y])).toEqual([
      [14.5, 0],
      [29.5, 0],
      [14.5, 7.5],
      [29.5, 7.5],
    ]);
  });
  test('dos marquillas, centradas a lo largo', () => {
    const { geo } = calcularPlanoMarquillas({ ...base, marquilla: { ...mq, cantidad: 2, alineacion: 'centro' } });
    expect(geo!.marquillas.map((m) => [m.x, m.y])).toEqual([
      [0.25, 3.5],
      [14.5, 3.5],
      [0.25, 11],
      [14.5, 11],
    ]);
  });
  test('sin marquillas', () => {
    expect(calcularPlanoMarquillas({ ...base, marquilla: { ...mq, cantidad: 0 } }).geo!.marquillas).toEqual([]);
  });
  test('marquilla fuera del rollo o de la repetición: bloquea', () => {
    const r = calcularPlanoMarquillas({ ...base, marquilla: { ...mq, x: 15 } });
    expect(r.geo).toBeNull();
    expect(r.avisos[0]).toMatchObject({ codigo: 'marquilla-fuera', bloquea: true });
    expect(calcularPlanoMarquillas({ ...base, marquilla: { ...mq, altura: 7.2 } }).geo).toBeNull();
  });
  const st = { arriba: 0.25, abajo: 0.25, izq: 0.25, der: 0.25 };
  test('con zonas sin tinta: marquilla dentro de la franja del lado → aviso amarillo', () => {
    const r = calcularPlanoMarquillas({ ...base, sinTinta: st, marquilla: { ...mq, x: 0.1, altura: 1 } });
    expect(r.geo).not.toBeNull();
    expect(r.avisos.map((a) => a.codigo)).toContain('marquilla-franja');
  });
  test('cada lado con su medida: a la derecha 0.5"', () => {
    const der = { ...mq, lado: 'der' as const, x: 0.3, altura: 1 };
    expect(calcularPlanoMarquillas({ ...base, sinTinta: st, marquilla: der }).avisos).toEqual([]);
    const r = calcularPlanoMarquillas({ ...base, sinTinta: { ...st, der: 0.5 }, marquilla: der });
    expect(r.avisos.map((a) => a.codigo)).toContain('marquilla-franja');
  });
  test('marquilla en la franja de arriba o de abajo del cilindro → aviso', () => {
    expect(
      calcularPlanoMarquillas({ ...base, sinTinta: st, marquilla: { ...mq, x: 1, altura: 0 } }).avisos[0]?.codigo,
    ).toBe('marquilla-franja');
    const abajo = { ...mq, x: 1, alineacion: 'inferior' as const, altura: 0 };
    expect(calcularPlanoMarquillas({ ...base, sinTinta: st, marquilla: abajo }).avisos[0]?.codigo).toBe(
      'marquilla-franja',
    );
  });
  test('sin zonas sin tinta (por defecto) no hay aviso de franja', () => {
    const r = calcularPlanoMarquillas({ ...base, marquilla: { ...mq, x: 0.1 } });
    expect(r.geo!.sinTinta).toBeNull();
    expect(r.avisos).toEqual([]);
  });
  test('medidas vacías o en cero: faltan medidas', () => {
    expect(calcularPlanoMarquillas({ ...base, ancho: 0 }).avisos[0].codigo).toBe('dato-invalido');
    expect(calcularPlanoMarquillas({ ...base, reps: 0 }).geo).toBeNull();
  });
});

describe('cuadrícula enlazada a las zonas sin tinta', () => {
  test('sus márgenes son los de cada extremo', () => {
    expect(cuadriculaMarquillasPorDefecto({ arriba: 0.5, abajo: 0.375, izq: 0.25, der: 0.125 })).toEqual({
      paso: 0.25,
      lados: 0.25,
      der: 0.125,
      arriba: 0.5,
      abajo: 0.375,
    });
  });
});

describe('svgPlanoMarquillas', () => {
  const grupo = (svg: string, id: string) => svg.slice(svg.indexOf(`<g id="${id}"`), svg.indexOf(`<!--/${id}-->`));
  const geo = calcularPlanoMarquillas({ ...base, bandas: 2 }).geo!;
  const svg = svgPlanoMarquillas(geo, 'es', null).svg;
  test('una marquilla por repetición y banda', () => {
    expect((grupo(svg, 'marquillas').match(/<rect /g) ?? []).length).toBe(4);
  });
  test('líneas entre repeticiones y bordes de banda', () => {
    const d = grupo(svg, 'dibujo');
    expect(d).toContain('data-pieza="division"');
    expect((d.match(/data-pieza="division"/g) ?? []).length).toBe(1); // 2 repeticiones → 1 línea
    expect((d.match(/data-pieza="banda"/g) ?? []).length).toBe(1); // 2 bandas → 1 borde
  });
  test('sin franja sin tinta por defecto', () => {
    expect(svg).not.toContain('mq-franja-');
  });
  const conST = (sinTinta: object) =>
    svgPlanoMarquillas(calcularPlanoMarquillas({ ...base, bandas: 2, sinTinta: sinTinta as never }).geo!, 'es', null)
      .svg;
  test('si el usuario las pide: franjas en los bordes de cada rollo y arriba y abajo del cilindro', () => {
    const conF = conST({ arriba: 0.25, abajo: 0.25, izq: 0.25, der: 0.25 });
    expect((grupo(conF, 'sin-tinta').match(/clip-path="url\(#mq-franja-/g) ?? []).length).toBe(6);
  });
  test('cada extremo con su medida, escrita en el plano', () => {
    const svg = conST({ arriba: 0.5, abajo: 0.375, izq: 0.25, der: 0.125 });
    expect(svg).toContain('<clipPath id="mq-franja-arriba"><rect x="0" y="0" width="30" height="0.5"/></clipPath>');
    expect(svg).toContain(
      '<clipPath id="mq-franja-abajo"><rect x="0" y="14.625" width="30" height="0.375"/></clipPath>',
    );
    expect(svg).toContain(
      '<clipPath id="mq-franja-1-der"><rect x="29.875" y="0" width="0.125" height="15"/></clipPath>',
    );
    const st = grupo(svg, 'sin-tinta');
    const etiqueta = (e: string) => st.match(new RegExp(`data-sin-tinta="${e}"[^>]*>([^<]+)<`))?.[1];
    expect(etiqueta('arriba')).toBe('Non-printable area · 0.5”');
    expect(etiqueta('abajo')).toBe('Non-printable area · 0.375”');
    expect(etiqueta('izq')).toBe('0.25”');
    expect(etiqueta('der')).toBe('0.125”');
  });
  test('en 0 no se dibuja esa franja', () => {
    const svg = conST({ arriba: 0, abajo: 0, izq: 0.25, der: 0.25 });
    expect(svg).not.toContain('mq-franja-arriba');
    expect(svg).not.toContain('data-sin-tinta="arriba"');
  });
  test('etiqueta de la marquilla en renglones: nombre, pulgadas y mm', () => {
    const m = grupo(svg, 'marquillas');
    expect(m).toContain('>MARQUILLA<');
    expect(m).toContain('>0.25” × 0.5”<');
    expect(m).toContain('>6.35 × 12.7 MM<');
    expect(m).not.toMatch(/>[^<]*X [0-9]/);
    expect(m).toMatch(/font-size="0\.3"/);
  });
  test('cotas: ancho de rollo, distancia entre marquillas y desarrollo del cilindro', () => {
    const c = grupo(svg, 'cotas');
    expect(c).toContain('ANCHO DE ROLLO 15.00”');
    expect(c).toContain('DISTANCIA ENTRE MARQUILLAS');
    expect(c).toContain('7.50” (±1/8) (190.5 MM)');
    expect(c).toContain('DESARROLLO DEL CILINDRO 15.00”');
  });
  test('cada repetición lleva su etiqueta de distancia entre marquillas con la medida', () => {
    const c = grupo(svg, 'cotas');
    expect((c.match(/>DISTANCIA ENTRE MARQUILLAS</g) ?? []).length).toBe(2);
    expect((c.match(/>7\.50” \(±1\/8\) \(190\.5 MM\)</g) ?? []).length).toBe(2);
  });
  test('en inglés', () => {
    const en = svgPlanoMarquillas(geo, 'en', null).svg;
    expect(en).toContain('ROLL WIDTH');
    expect(en).toContain('CYLINDER REPEAT');
  });
  test('con cuadrícula de prueba', () => {
    const conC = svgPlanoMarquillas(geo, 'es', { paso: 0.25, lados: 0.25, arriba: 0.5, abajo: 0.5 }).svg;
    expect(conC).toContain('<g id="cuadricula"');
    expect(conC).toContain('>CUADRÍCULA<');
    expect(conC).toContain('>29.5” × 14.0”<'); // rectángulo total: 30 − 0.25 − 0.25 por 15 − 0.5 − 0.5
  });
});
