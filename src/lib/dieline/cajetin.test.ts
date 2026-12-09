import { describe, expect, test } from 'vitest';
import { ajustarTexto, anchoTexto, CAMPOS, colorDeNombre, limpiarPlantilla, PLANTILLAS, svgCajetin } from './cajetin';
import { svgHoja } from './svg';

describe('plantillas de cajetín', () => {
  test.each(['es', 'en'] as const)('%s: cada casilla cae dentro de la plantilla', (idioma) => {
    const p = PLANTILLAS[idioma];
    for (const campo of CAMPOS) {
      const c = p.casillas[campo];
      expect(c, campo).toBeDefined();
      expect(c.x, campo).toBeGreaterThanOrEqual(0);
      expect(c.y, campo).toBeGreaterThanOrEqual(0);
      expect(c.x + c.ancho, campo).toBeLessThanOrEqual(p.ancho);
      expect(c.y + c.alto, campo).toBeLessThanOrEqual(p.alto);
    }
  });
});

describe('ajustarTexto', () => {
  const casilla = PLANTILLAS.es.casillas.cliente;
  test('un texto corto queda igual', () => {
    expect(ajustarTexto('ATLANTIC CARIBBEAN', casilla)).toEqual({ texto: 'ATLANTIC CARIBBEAN', tam: casilla.tam });
  });
  test('un texto largo se achica hasta 60 % y, si no cabe, se corta con "…"', () => {
    const r = ajustarTexto('A'.repeat(60), casilla);
    expect(r.tam).toBeCloseTo(casilla.tam * 0.6, 9);
    expect(r.texto.endsWith('…')).toBe(true);
    expect(anchoTexto(r.texto, r.tam)).toBeLessThanOrEqual(casilla.ancho + 1e-9);
  });
  test('las mayúsculas miden más que las minúsculas: un nombre en mayúsculas que no cabe se achica', () => {
    const empaque = PLANTILLAS.es.casillas.empaque;
    expect(anchoTexto('EMPAQUE', 1)).toBeGreaterThan(anchoTexto('empaque', 1));
    const r = ajustarTexto('EMPAQUE DE LATAS 330ML', empaque);
    expect(r.tam).toBeLessThan(empaque.tam);
    expect(anchoTexto(r.texto, r.tam)).toBeLessThanOrEqual(empaque.ancho + 1e-9);
  });
});

describe('svgCajetin', () => {
  test('las tapas de marcas dentro de un cuadro lo vuelven a dibujar', () => {
    for (const idioma of ['es', 'en'] as const) {
      const conBorde = PLANTILLAS[idioma].tapas.filter((t) => t.borde);
      expect(conBorde.length).toBeGreaterThan(0);
      const { svg } = svgCajetin({}, idioma);
      expect(svg.match(/data-tapa="borde"/g)?.length).toBe(conBorde.length);
    }
  });
  test('escribe el cliente una vez como texto', () => {
    const { svg } = svgCajetin({ cliente: 'ATLANTIC CARIBBEAN' }, 'es');
    expect(svg.match(/>ATLANTIC CARIBBEAN</g)).toHaveLength(1);
  });
  test('revisión vacía → NUEVO (es) / NEW (en)', () => {
    expect(svgCajetin({}, 'es').svg).toContain('>NUEVO<');
    expect(svgCajetin({}, 'en').svg).toContain('>NEW<');
  });
  test('campos con prefijo: el ancho del material lleva su etiqueta en cada idioma', () => {
    expect(svgCajetin({ anchoMaterial: '9.75”' }, 'es').svg).toContain('>ANCHO DE MATERIAL 9.75”<');
    expect(svgCajetin({ anchoMaterial: '9.75”' }, 'en').svg).toContain('>ROLL WIDTH 9.75”<');
  });
  test.each(['es', 'en'] as const)('%s: solo usa prefijos de atributo declarados en la hoja (xlink)', (idioma) => {
    const prefijos = new Set([...svgCajetin({}, idioma).svg.matchAll(/\s([a-zA-Z]+):[a-zA-Z-]+="/g)].map((m) => m[1]));
    expect([...prefijos].filter((p) => p !== 'xlink')).toEqual([]);
  });
  test('escapa caracteres especiales', () => {
    expect(svgCajetin({ cliente: 'A & B <C>' }, 'es').svg).toContain('>A &amp; B &lt;C&gt;<');
  });
});

describe('svgHoja', () => {
  test('hoja completa en pulgadas con el grupo cajetin', () => {
    const h = svgHoja({ svg: '<g/>', ancho: 15, alto: 26 }, svgCajetin({}, 'es'));
    expect(h.svg.startsWith('<svg')).toBe(true);
    expect(h.svg).toMatch(/width="[\d.]+in"/);
    expect(h.svg).toContain('<g id="cajetin"');
    expect(h.ancho).toBeCloseTo(Math.max(15, PLANTILLAS.es.ancho), 9);
    expect(h.alto).toBeCloseTo(26 + 0.5 + PLANTILLAS.es.alto, 9);
  });
  test('ajustar el cajetín: se escala para llenar el ancho de la página', () => {
    const c = svgCajetin({}, 'es');
    const ancho = 2 * c.ancho;
    const h = svgHoja({ svg: '<g/>', ancho, alto: 26 }, c, { ajustarCajetin: true });
    expect(h.ancho).toBeCloseTo(ancho, 9);
    expect(h.alto).toBeCloseTo(26 + 0.5 + 2 * c.alto, 9);
    expect(h.svg).toMatch(/<g id="cajetin" transform="translate\(0 26\.5\) scale\(2\)"/);
  });
});

describe('limpiarPlantilla', () => {
  // Al copiar los archivos a Windows se les agregó un manifiesto C2PA cuyo prefijo se declara en la etiqueta <svg>;
  // al quitar esa etiqueta, <c2pa:manifest> quedaba sin declarar y el PDF salía en blanco.
  const conC2pa =
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:c2pa="http://c2pa.org/manifest" viewBox="0 0 10 10">' +
    '<metadata><c2pa:manifest>AAAA</c2pa:manifest></metadata>' +
    '<g inkscape:label="x"><path d="M0 0H1"/></g><c2pa:otro a="1"/><use xlink:href="#a"/></svg>';
  test('quita la etiqueta <svg>, los metadatos y todo prefijo que no sea xlink', () => {
    const r = limpiarPlantilla(conC2pa);
    expect(r).not.toMatch(/<svg|<metadata|c2pa|inkscape/);
    expect(r).toContain('<path d="M0 0H1"/>');
    expect(r).toContain('xlink:href="#a"');
  });
});

describe('letras del cajetín', () => {
  // Con <use> cada letra pasa al PDF como figura reutilizable con un contorno invisible (opacidad 0);
  // algunos programas (p. ej. Illustrator) aplican esa opacidad a toda la letra y no se ve.
  test.each(['es', 'en'] as const)('%s: cada letra es un <path> con relleno y sin contorno (sin <use>)', (idioma) => {
    const { svg } = svgCajetin({}, idioma);
    expect(svg).not.toMatch(/<use[^>]*#font_/);
    expect(svg).not.toMatch(/<path id="font_/);
    const letras = svg.match(/<path data-letra="[^"]*"[^>]*stroke="none"[^>]*\/>/g) ?? [];
    expect(letras.length).toBeGreaterThan(1000);
  });
});

describe('datos de la referencia: se quitan sin tapar las líneas del cajetín', () => {
  /** Origen (pulgadas, relativo al recorte) de cada letra de la plantilla. */
  const origenes = (svg: string) =>
    [...svg.matchAll(/<path data-letra="[^"]*" transform="matrix\(([^)]*)\)"/g)].map((m) => {
      const v = m[1].split(',').map(Number);
      return { x: v[4] / 72, y: v[5] / 72 };
    });
  test.each(['es', 'en'] as const)('%s: sin rectángulos blancos encima de la plantilla', (idioma) => {
    const { svg } = svgCajetin({ cliente: 'X', calibre: '200', manga: '850' }, idioma);
    const blancos = (svg.match(/<rect[^>]*fill="#ffffff"[^>]*>/g) ?? []).filter((r) => !r.includes('data-tapa'));
    expect(blancos).toEqual([]);
  });
  test.each(['es', 'en'] as const)('%s: no queda ninguna letra de la referencia dentro de las casillas', (idioma) => {
    const p = PLANTILLAS[idioma];
    const letras = origenes(svgCajetin({}, idioma).svg);
    for (const c of Object.values(p.casillas).filter((c) => !c.fija)) {
      const dentro = letras.filter(
        (l) => l.x >= c.x && l.x <= c.x + c.ancho && l.y >= c.y + c.alto * 0.15 && l.y <= c.y + c.alto,
      );
      expect(dentro, JSON.stringify(c)).toEqual([]);
    }
  });
  test.each(['es', 'en'] as const)('%s: las etiquetas impresas del cajetín siguen ahí', (idioma) => {
    const antes = (svgCajetin({}, idioma).svg.match(/data-letra=/g) ?? []).length;
    expect(antes).toBeGreaterThan(900);
  });
  test.each([
    ['es', ['Fecha:', 'Calibre:', 'Lineatura:', 'Material a imprimir:']],
    ['en', ['Date:', 'Gauge:', 'Line Screen:', 'Material to print:']],
  ] as const)('%s: las etiquetas de las casillas se conservan', (idioma, etiquetas) => {
    const texto = [...svgCajetin({}, idioma).svg.matchAll(/data-letra="([^"]*)"/g)].map((m) => m[1]).join('');
    for (const e of etiquetas) expect(texto).toContain(e);
  });
});

describe('cajetín de la calculadora: casillas nuevas, marcas y muestras', () => {
  const datos = {
    dimensiones: '11.5” x 18.0”',
    lipFlap: 'N/A',
    fuelle: '2.5”',
    planoNo: '243-2026',
    caras: '2',
    juegos: '1',
    costo: 'US$ 1,800.00',
    codigoBarras: '2 299902 621224',
    frente: 'X',
    color1: 'CYAN',
    muestra1: '#00aeef',
  };
  for (const idioma of ['es', 'en'] as const) {
    test(`textos en su casilla (${idioma})`, () => {
      const { svg } = svgCajetin(datos, idioma);
      for (const t of ['11.5” x 18.0”', 'N/A', '2.5”', '243-2026', 'US$ 1,800.00', '2 299902 621224'])
        expect(svg).toContain(`>${t}<`);
      const p = PLANTILLAS[idioma];
      for (const c of ['dimensiones', 'lipFlap', 'fuelle', 'planoNo', 'caras', 'juegos', 'costo', 'codigoBarras'] as const) {
        const k = p.casillas[c];
        expect(k.x).toBeGreaterThan(0);
        expect(k.x + k.ancho).toBeLessThan(p.ancho);
        expect(k.y + k.alto).toBeLessThan(p.alto);
      }
    });
    test(`marca de FRENTE y muestra del color 1 (${idioma})`, () => {
      const { svg } = svgCajetin(datos, idioma);
      expect(svg).toContain('data-marca="frente"');
      expect(svg).not.toContain('data-marca="reverso"');
      expect(svg).toMatch(/data-muestra="1"[^>]*fill="#00aeef"/);
      expect(svg).not.toContain('data-muestra="2"');
    });
  }
  test('sin datos nuevos no se dibujan marcas ni muestras', () => {
    const { svg } = svgCajetin({ cliente: 'X' }, 'es');
    expect(svg).not.toContain('data-marca');
    expect(svg).not.toContain('data-muestra');
  });
  test('color por nombre: proceso sí, Pantone no', () => {
    expect(colorDeNombre('CYAN')).toBe('#00aeef');
    expect(colorDeNombre('Magenta')).toBe('#ec008c');
    expect(colorDeNombre('AMARILLO')).toBe('#fff200');
    expect(colorDeNombre('yellow')).toBe('#fff200');
    expect(colorDeNombre('NEGRO FONDO')).toBe('#000000');
    expect(colorDeNombre('BLANCO')).toBe('#ffffff');
    expect(colorDeNombre('PANTONE 185 C')).toBeNull();
  });
});
