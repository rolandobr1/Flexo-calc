import { describe, expect, test } from 'vitest';
import { ajustarTexto, anchoTexto, CAMPOS, limpiarPlantilla, PLANTILLAS, svgCajetin } from './cajetin';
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
