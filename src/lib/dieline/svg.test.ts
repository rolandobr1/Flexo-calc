import { describe, expect, test } from 'vitest';
import { calcularDieline, type EntradaDieline } from './calculo';
import { cuadriculaPorDefecto, svgPlano, type Cuadricula } from './svg';
import { areasPropuestas, rectsAreas } from './areas';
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

/** Caja (x, arriba, abajo) de cada silueta de envase, con rectas o curvas. */
function cajasDeLatas(svg: string) {
  return [...svg.matchAll(/data-pieza="lata" d="([^"]+)"/g)].map((m) => {
    const v = m[1].match(/-?\d*\.?\d+/g)!.map(Number);
    const xs = v.filter((_, k) => k % 2 === 0);
    const ys = v.filter((_, k) => k % 2 === 1);
    return { x: Math.min(...xs), arriba: Math.min(...ys), abajo: Math.max(...ys) };
  });
}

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

  test('2 marquillas cuando la cantidad es 2', () => {
    const m = grupo(plano({ ...entrada, marquilla: { ...entrada.marquilla, cantidad: 2 } }).svg, 'marquillas');
    expect((m.match(/<rect/g) ?? []).length).toBe(2);
  });

  test('sin NaN ni undefined, también con 12 y 24 latas', () => {
    for (const e of [
      entrada,
      { ...entrada, columnas: 4, filas: 3, lateral: 2, repeticion: 27.75 },
      { ...entrada, columnas: 6, filas: 4, lateral: 2, repeticion: 33.34 },
    ]) {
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
    const trazos = [...st.matchAll(/<path data-pieza="rayado"[^>]*clip-path="url\(#(dl-franja-\w+)\)"/g)].map(
      (m) => m[1],
    );
    expect(trazos.slice(0, 2)).toEqual(['dl-franja-arriba', 'dl-franja-abajo']); // + las laterales
    expect(svg).toContain('<clipPath id="dl-franja-arriba"><rect x="0" y="0" width="9.75" height="2"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-abajo"><rect x="0" y="20.875" width="9.75" height="2"/></clipPath>');
    expect((st.match(/ M/g) ?? []).length).toBeGreaterThan(50);
  });
});

describe('franjas sin tinta laterales', () => {
  test('0.25" en cada borde del rollo, de arriba abajo, con el mismo rayado', () => {
    const { svg } = plano(entrada);
    const st = grupo(svg, 'sin-tinta');
    const trazos = [...st.matchAll(/<path data-pieza="rayado"[^>]*clip-path="url\(#(dl-franja-\w+)\)"/g)].map(
      (m) => m[1],
    );
    expect(trazos).toEqual(['dl-franja-arriba', 'dl-franja-abajo', 'dl-franja-izq', 'dl-franja-der']);
    expect(svg).toContain('<clipPath id="dl-franja-izq"><rect x="0" y="0" width="0.25" height="22.875"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-der"><rect x="9.5" y="0" width="0.25" height="22.875"/></clipPath>');
  });
});

describe('zonas sin tinta: medida editable en cada extremo, escrita en el plano', () => {
  const geo = calcularDieline(entrada).geo!;
  const con = (st: object | null) =>
    svgPlano(geo, entrada.diametro, entrada.alto, entrada.columnas, entrada.filas, 'es', [], null, null, st as never)
      .svg;
  test('cada extremo con su propia medida', () => {
    const svg = con({ arriba: 1.5, abajo: 1, izq: 0.375, der: 0.5 });
    expect(svg).toContain('<clipPath id="dl-franja-arriba"><rect x="0" y="0" width="9.75" height="1.5"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-abajo"><rect x="0" y="21.875" width="9.75" height="1"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-izq"><rect x="0" y="0" width="0.375" height="22.875"/></clipPath>');
    expect(svg).toContain('<clipPath id="dl-franja-der"><rect x="9.25" y="0" width="0.5" height="22.875"/></clipPath>');
  });
  test('la medida escrita en los 4 extremos', () => {
    const st = grupo(con({ arriba: 1.5, abajo: 1, izq: 0.375, der: 0.5 }), 'sin-tinta');
    const etiqueta = (e: string) => st.match(new RegExp(`data-sin-tinta="${e}"[^>]*>([^<]+)<`))?.[1];
    expect(etiqueta('arriba')).toBe('Non-printable area · 1.5”');
    expect(etiqueta('abajo')).toBe('Non-printable area · 1.0”');
    expect(etiqueta('izq')).toBe('0.375”');
    expect(etiqueta('der')).toBe('0.5”');
  });
  test('sin medidas propias: el solapado arriba y abajo, 0.25" a los lados, también escritos', () => {
    const st = grupo(con(null), 'sin-tinta');
    expect(st).toContain('Non-printable area · 2.0”');
    expect(st.match(/data-sin-tinta="(izq|der)"[^>]*>0\.25”</g)).toHaveLength(2);
  });
  test('en 0 no se dibuja esa franja', () => {
    const svg = con({ arriba: 2, abajo: 2, izq: 0, der: 0.25 });
    expect(grupo(svg, 'sin-tinta')).not.toContain('dl-franja-izq');
    expect(grupo(svg, 'sin-tinta')).not.toContain('data-sin-tinta="izq"');
  });
});

describe('etiqueta de la marquilla: dos renglones con ancho y alto, sin salirse de la hoja', () => {
  const con = (m: object, idioma: 'es' | 'en' = 'es') =>
    grupo(plano({ ...entrada, marquilla: { ...entrada.marquilla, ...m } }, idioma).svg, 'marquillas');
  const lineas = (g: string) => [...g.matchAll(/data-etiqueta="marquilla"[^>]*>([^<]+)</g)].map((m) => m[1]);
  test('solo ancho y alto', () => {
    expect(lineas(con({ alineacion: 'centro' }))).toEqual(['MARQUILLA · ANCHO 0.25”', 'ALTO 0.5”']);
    expect(lineas(con({ alineacion: 'inferior', altura: 1 }, 'en'))).toEqual(['EYE MARK · WIDTH 0.25”', 'HEIGHT 0.5”']);
  });
  test('cabe en el margen derecho de la hoja', () => {
    const p = plano(entrada);
    const g = grupo(p.svg, 'marquillas');
    for (const m of g.matchAll(
      /<text x="([^"]+)"[^>]*font-size="([^"]+)"[^>]*data-etiqueta="marquilla"[^>]*>([^<]+)</g,
    )) {
      const [x, tam, t] = [Number(m[1]), Number(m[2]), m[3]];
      // ancho aproximado del texto: 0.6 × tamaño por letra; el plano empieza en OX = 2.5 dentro del fragmento
      expect(2.5 + x + t.length * tam * 0.6).toBeLessThanOrEqual(p.ancho);
    }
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
    const latas = cajasDeLatas(svg);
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
  test('las medias tapas tocan las siluetas de su columna (sin huecos)', () => {
    const svg = grupo(plano(n24).svg, 'dibujo');
    const [t1, c1, , c2, t2] = geo.caras;
    const todos = circulos(plano(n24).svg);
    const latas = cajasDeLatas(svg);
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * paso;
      const col = todos.filter((c) => Math.abs(c.cx - (x + 1.25)) < 1e-3);
      const deCol = latas.filter((l) => Math.abs(l.x - x) < 1e-3);
      const sup = deCol.find((l) => l.arriba < c1.y0 + c1.alto)!;
      const inf = deCol.find((l) => l.abajo > c2.y0)!;
      // círculo de la media tapa de arriba más cercano al costado 1, y el de abajo más cercano al costado 2
      const tapaArriba = Math.max(...col.filter((c) => c.cy < sup.arriba).map((c) => c.cy));
      const tapaAbajo = Math.min(...col.filter((c) => c.cy > inf.abajo).map((c) => c.cy));
      expect(tapaArriba + 1.25).toBeCloseTo(sup.arriba, 6);
      expect(tapaAbajo - 1.25).toBeCloseTo(inf.abajo, 6);
      expect(tapaArriba).toBeLessThan(t1.y0 + t1.alto + 1.25 + 1e-6);
      expect(tapaAbajo).toBeGreaterThan(t2.y0 - 1.25 - 1e-6);
    }
  });
  test('nested con 1 columna dibuja igual que normal', () => {
    const una = { ...entrada, columnas: 1 };
    expect(plano({ ...una, acomodo: 'nested' }).svg).toBe(plano(una).svg);
  });
});

describe('áreas críticas en el plano', () => {
  const geo = calcularDieline(entrada).geo!;
  const conAreas = svgPlano(
    geo,
    entrada.diametro,
    entrada.alto,
    entrada.columnas,
    entrada.filas,
    'es',
    rectsAreas(geo, areasPropuestas(geo, entrada.diametro, 'lata'), entrada.diametro),
  ).svg;
  test('sin áreas, la capa queda vacía', () => {
    expect(grupo(plano(entrada).svg, 'areas')).toBe('<g id="areas"></g>');
  });
  test('5 rectángulos blancos con contorno magenta, nombre y medida', () => {
    const g = grupo(conAreas, 'areas');
    expect((g.match(/<rect [^>]*fill="#ffffff"[^>]*stroke="#ec008c"/g) ?? []).length).toBe(5);
    expect(g).toContain('BACK PANEL CRITICAL PRINT AREA');
    expect(g).toContain('FRONT PANEL CRITICAL PRINT AREA');
    expect(g).toContain('TOP PANEL CRITICAL PRINT AREA');
    expect((g.match(/MAX\. BOTTOM PRINT AREA/g) ?? []).length).toBe(2);
    expect((g.match(/5” x 3”/g) ?? []).length).toBe(3); // back, top y front
    expect((g.match(/5” x 2”/g) ?? []).length).toBe(2); // las dos max. bottom
  });
  test('max. bottom de arriba y back panel van girados 180°', () => {
    expect((grupo(conAreas, 'areas').match(/rotate\(180 /g) ?? []).length).toBe(2);
    expect(grupo(conAreas, 'areas')).toMatch(/rotate\(180 [^"]*"><text[^>]*>BACK PANEL/);
  });
  test('van debajo de la franja sin tinta y de las marquillas (orden de capas)', () => {
    const i = (id: string) => conAreas.indexOf(`<g id="${id}"`);
    expect(i('dibujo')).toBeLessThan(i('areas'));
    expect(i('areas')).toBeLessThan(i('sin-tinta'));
    expect(i('sin-tinta')).toBeLessThan(i('marquillas'));
  });
});

describe('silueta real del envase', () => {
  const geo = calcularDieline(entrada).geo!;
  const latas = (svg: string) => [...svg.matchAll(/<path data-pieza="lata" d="([^"]*)"/g)].map((m) => m[1]);
  const conForma = svgPlano(
    geo,
    entrada.diametro,
    entrada.alto,
    entrada.columnas,
    entrada.filas,
    'es',
    [],
    'lata330-sleek',
  ).svg;

  test('lata 330 sleek: las 6 siluetas usan el contorno con curvas del SVG', () => {
    const ds = latas(conForma);
    expect(ds).toHaveLength(6);
    for (const d of ds) expect(d).toMatch(/ C /);
  });

  test('cada silueta ocupa justo diámetro × alto', () => {
    const nums = latas(conForma)[0]
      .match(/-?\d*\.?\d+/g)!
      .map(Number);
    const xs = nums.filter((_, k) => k % 2 === 0);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(entrada.diametro, 2);
  });

  test('el fondo de la lata apunta al área no imprimible: arriba en el costado de arriba, abajo en el de abajo', () => {
    // El contorno empieza (M) en el fondo de la lata.
    const ys = (d: string) =>
      d
        .match(/-?\d*\.?\d+/g)!
        .map(Number)
        .filter((_, k) => k % 2 === 1);
    const [arriba, abajo] = [ys(latas(conForma)[0]), ys(latas(conForma)[3])];
    expect(arriba[0] - Math.min(...arriba)).toBeLessThan(0.1 * entrada.alto);
    expect(Math.max(...abajo) - abajo[0]).toBeLessThan(0.1 * entrada.alto);
  });

  test('sin contorno propio: lata o botella dibujada a la medida', () => {
    const lataGen = latas(plano(entrada).svg)[0];
    expect(lataGen).toMatch(/ C /);
    expect(lataGen).not.toBe(latas(conForma)[0]);
    const botella = svgPlano(
      geo,
      entrada.diametro,
      entrada.alto,
      entrada.columnas,
      entrada.filas,
      'es',
      [],
      'pet500',
    ).svg;
    expect(latas(botella)[0]).not.toBe(lataGen);
  });
});

describe('sin marquillas en el plano', () => {
  test('ni rectángulo negro ni etiqueta', () => {
    const sin = { ...entrada, marquilla: { ...entrada.marquilla, cantidad: 0 as const } };
    const g = grupo(plano(sin).svg, 'marquillas');
    expect(g).not.toContain('<rect');
    expect(g).not.toContain('MARQUILLA');
  });
});

describe('cuadrícula de prueba', () => {
  const geo = calcularDieline(entrada).geo!;
  const conCuadricula = (c: Cuadricula) =>
    svgPlano(geo, entrada.diametro, entrada.alto, entrada.columnas, entrada.filas, 'es', [], null, c).svg;
  // Por defecto: dentro de las zonas sin tinta (0.25" a los lados, el solapado arriba y abajo), cada 0.25".
  const porDefecto = cuadriculaPorDefecto(geo);
  test('por defecto: cuadros de 0.25" entre las zonas sin tinta', () => {
    expect(porDefecto).toEqual({ paso: 0.25, lados: 0.25, der: 0.25, arriba: geo.solapado, abajo: geo.solapado });
  });
  test('enlazada a las zonas sin tinta: sus márgenes son los de cada extremo', () => {
    expect(cuadriculaPorDefecto(geo, { arriba: 1.5, abajo: 1, izq: 0.375, der: 0.5 })).toEqual({
      paso: 0.25,
      lados: 0.375,
      der: 0.5,
      arriba: 1.5,
      abajo: 1,
    });
  });
  test('margen derecho propio', () => {
    const g = grupo(conCuadricula({ paso: 0.25, lados: 0.25, der: 0.75, arriba: 2, abajo: 2 }), 'cuadricula');
    const fondo = g.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="#ffffff"/)!;
    expect(fondo.slice(1).map(Number)).toEqual([0.25, 2, geo.ancho - 1, geo.repeticion - 4]);
  });
  test('etiqueta con el tamaño total del rectángulo de la cuadrícula, fuera del plano a la derecha', () => {
    // zona 0.25 → 9.5 (ancho 9.25) y 2 → 20.875 (alto 18.875), aunque el cuadro sea de 0.5"
    const g = grupo(conCuadricula({ ...porDefecto, paso: 0.5 }), 'cuadricula');
    const lineas = [...g.matchAll(/data-etiqueta="cuadricula"[^>]*>([^<]+)</g)].map((m) => m[1]);
    expect(lineas).toEqual(['CUADRÍCULA', '9.25” × 18.875”']);
    const xs = [...g.matchAll(/<text x="([^"]+)"[^>]*data-etiqueta="cuadricula"/g)].map((m) => Number(m[1]));
    for (const x of xs) expect(x).toBeGreaterThan(geo.ancho);
    const en = svgPlano(
      geo,
      entrada.diametro,
      entrada.alto,
      entrada.columnas,
      entrada.filas,
      'en',
      [],
      null,
      porDefecto,
    ).svg;
    expect(en).toContain('>TEST GRID<');
  });
  test('sin cuadrícula: no hay capa', () => {
    expect(plano(entrada).svg).not.toContain('id="cuadricula"');
  });
  test('fondo blanco del tamaño de la zona, con borde negro', () => {
    const g = grupo(conCuadricula(porDefecto), 'cuadricula');
    const fondo = g.match(
      /<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="#ffffff" stroke="#000000"/,
    )!;
    expect(fondo.slice(1).map(Number)).toEqual([0.25, 2, geo.ancho - 0.5, geo.repeticion - 4]);
  });
  test('líneas negras cada paso dentro de la zona', () => {
    const c = { paso: 1, lados: 0.25, arriba: 2, abajo: 2 };
    const g = grupo(conCuadricula(c), 'cuadricula');
    const lineas = [...g.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="#000000"/g)].map(
      (m) => m.slice(1).map(Number),
    );
    const verticales = lineas.filter(([x1, , x2]) => x1 === x2);
    const horizontales = lineas.filter(([, y1, , y2]) => y1 === y2);
    // zona 0.25 → 9.5 (ancho 9.25): x = 1.25 … 9.25; 2 → 20.875 (alto 18.875): y = 3 … 20
    expect(verticales.map((l) => l[0])).toEqual([1.25, 2.25, 3.25, 4.25, 5.25, 6.25, 7.25, 8.25, 9.25]);
    expect(horizontales.map((l) => l[1])).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    for (const [, y1, , y2] of verticales) expect([y1, y2]).toEqual([2, geo.repeticion - 2]);
    for (const [x1, , x2] of horizontales) expect([x1, x2]).toEqual([0.25, geo.ancho - 0.25]);
  });
  test('límites modificables: arriba 6", abajo 6", lados 0.5"', () => {
    const g = grupo(conCuadricula({ paso: 0.25, lados: 0.5, arriba: 6, abajo: 6 }), 'cuadricula');
    const fondo = g.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" fill="#ffffff"/)!;
    expect(fondo.slice(1).map(Number)).toEqual([0.5, 6, geo.ancho - 1, geo.repeticion - 12]);
  });
  test('si los límites no dejan espacio, no se dibuja', () => {
    expect(conCuadricula({ paso: 0.25, lados: 5, arriba: 2, abajo: 2 })).not.toContain('id="cuadricula"');
    expect(conCuadricula({ paso: 0, lados: 0.25, arriba: 2, abajo: 2 })).not.toContain('id="cuadricula"');
  });
  test('va encima del dibujo y debajo de las áreas, franjas sin tinta y marquillas', () => {
    const svg = conCuadricula(porDefecto);
    const orden = ['dibujo', 'cuadricula', 'areas', 'sin-tinta', 'marquillas'].map((id) =>
      svg.indexOf(`<g id="${id}"`),
    );
    expect(orden.every((v, i) => v >= 0 && (i === 0 || v > orden[i - 1]))).toBe(true);
  });
});

describe('galón cuadrado: huellas cuadradas en tapas y fondo', () => {
  const geo = calcularDieline(entrada).geo!;
  test('con galón: cuadrados redondeados en lugar de círculos', () => {
    const svg = grupo(
      svgPlano(geo, entrada.diametro, entrada.alto, entrada.columnas, entrada.filas, 'es', [], 'galon-cuadrado').svg,
      'dibujo',
    );
    // solo los círculos de las tapas vistas desde arriba; las huellas son cuadradas
    expect((svg.match(/<circle(?! data-pieza="tapa")/g) ?? []).length).toBe(0);
    // la base del dibujo del galón (cuadrado de esquinas redondeadas), del tamaño del diámetro
    const huellas = [...svg.matchAll(/<path data-pieza="huella" d="([^"]+)"/g)].map((m) => {
      const v = m[1].match(/-?\d*\.?\d+/g)!.map(Number);
      const xs = v.filter((_, k) => k % 2 === 0);
      const ys = v.filter((_, k) => k % 2 === 1);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    });
    expect(huellas).toHaveLength((grupo(plano(entrada).svg, 'dibujo').match(/<circle/g) ?? []).length);
    for (const [w, h] of huellas) {
      expect(w).toBeCloseTo(entrada.diametro, 2);
      expect(h).toBeCloseTo(entrada.diametro, 2);
    }
  });
  test('galón redondo sigue con círculos', () => {
    const svg = svgPlano(
      geo,
      entrada.diametro,
      entrada.alto,
      entrada.columnas,
      entrada.filas,
      'es',
      [],
      'galon-redondo',
    ).svg;
    expect(grupo(svg, 'dibujo')).toContain('<circle');
  });
});

describe('botellas: la línea del doblez marca donde termina la botella', () => {
  // 6-pack de botellas PET de 2.63 × 6 (para que haya manga): tapa de 0.21 × 2.63 de radio.
  const R = 2.63 / 2;
  const rTapa = 0.21 * 2.63;
  const entra = R - rTapa;
  const pet: EntradaDieline = { ...entrada, diametro: 2.63, alto: 6, radioTapa: rTapa };
  const geo = calcularDieline(pet).geo!;
  const svg = grupo(svgPlano(geo, 2.63, 6, pet.columnas, pet.filas, 'es', [], 'pet500').svg, 'dibujo');
  const [, c1, centro, c2, t2] = geo.caras;
  const cajas = cajasDeLatas(svg);
  test('las siluetas llenan su costado: la tapa termina justo en el doblez', () => {
    const sup = cajas.filter((l) => l.arriba < c1.y0 + c1.alto);
    expect(sup).toHaveLength(3);
    // La tapa, exacta en el doblez. La base: a menos de 0.005" (los puntos de control de la base de pétalos
    // del dibujo quedan un poco por fuera de la línea).
    for (const l of sup) {
      expect(l.arriba).toBeCloseTo(c1.y0, 2);
      expect(l.abajo).toBeCloseTo(centro.y0, 6);
    }
    for (const l of cajas.filter((l) => l.arriba >= centro.y0 + centro.alto - 1e-6)) {
      expect(l.arriba).toBeCloseTo(c2.y0, 6);
      expect(l.abajo).toBeCloseTo(t2.y0, 2);
    }
  });
  test('en la cara de arriba: círculo de la tapa tangente al doblez y el del cuerpo pasa al costado', () => {
    const tapas = [...svg.matchAll(/<circle data-pieza="tapa" cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((m) =>
      m.slice(1).map(Number),
    );
    expect(tapas).toHaveLength(6); // 3 columnas × 2 filas
    for (const [, , r] of tapas) expect(r).toBeCloseTo(rTapa, 6);
    const ys = tapas.map((t) => t[1]);
    expect(Math.min(...ys) - rTapa).toBeCloseTo(centro.y0, 6);
    expect(Math.max(...ys) + rTapa).toBeCloseTo(centro.y0 + centro.alto, 6);
    const cuerpos = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)]
      .map((m) => m.slice(1).map(Number))
      .filter(([, cy]) => cy > centro.y0 && cy < centro.y0 + centro.alto);
    expect(Math.min(...cuerpos.map(([, cy]) => cy)) - R).toBeCloseTo(centro.y0 - entra, 6);
  });
  test('las latas no cambian', () => {
    const lataSvg = grupo(plano(entrada).svg, 'dibujo');
    expect(lataSvg).not.toContain('data-pieza="tapa"');
  });
});
