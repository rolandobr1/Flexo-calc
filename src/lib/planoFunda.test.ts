import { describe, expect, test } from 'vitest';
import { datosCajetinCalculadora, medidaCajetin, svgPlanoMontaje } from './planoFunda';

const funda = {
  tipo: 'funda' as const,
  medidaManga: '11.5',
  largo: '18',
  bandas: '1',
  colores: '3',
  largoEs: 'bolsa' as const,
  dorsoImpreso: true,
  fuelle: '2.5',
};
const opcion = { manga: 594, bands: 1, reps: 2, costoTotal: 1800 };
const hoy = new Date(2026, 11, 3);

describe('medidas en el cajetín', () => {
  test('al menos un decimal, sin ceros de más', () => {
    expect(medidaCajetin(18)).toBe('18.0”');
    expect(medidaCajetin(11.5)).toBe('11.5”');
    expect(medidaCajetin(12.125)).toBe('12.125”');
  });
});

describe('datos del cajetín de la calculadora', () => {
  test('funda: dimensiones, fuelle, especificaciones y costo', () => {
    const d = datosCajetinCalculadora(funda, { cliente: 'X' }, opcion, hoy);
    expect(d).toMatchObject({
      cliente: 'X',
      dimensiones: '11.5” x 18.0”',
      fuelle: '2.5”',
      lipFlap: 'N/A',
      manga: '594',
      caras: '2',
      bandas: '1',
      reps: '2',
      juegos: '1',
      costo: 'US$ 1,800.00',
      fecha: '03-12-2026',
    });
    expect(d.anchoMaterial).toBeUndefined();
  });
  test('lo escrito a mano manda: juegos, lip/flap y fecha', () => {
    const d = datosCajetinCalculadora(funda, { juegos: '2', lipFlap: 'LIP 1"', fecha: '01-01-2027' }, opcion, hoy);
    expect(d).toMatchObject({ juegos: '2', lipFlap: 'LIP 1"', fecha: '01-01-2027' });
  });
  test('sin fuelle y dorso sin imprimir: N/A y 1 cara', () => {
    const d = datosCajetinCalculadora({ ...funda, fuelle: '', dorsoImpreso: false }, {}, opcion, hoy);
    expect(d.fuelle).toBe('N/A');
    expect(d.caras).toBe('1');
  });
  test('colores: solo los que se usan, con su muestra', () => {
    const d = datosCajetinCalculadora(
      funda,
      { color1: 'CYAN', color2: 'PANTONE 185 C', muestra2: '#e4002b', color5: 'SOBRA', muestra5: '#123456' },
      opcion,
      hoy,
    );
    expect(d.color1).toBe('CYAN');
    expect(d.muestra1).toBe('#00aeef');
    expect(d.muestra2).toBe('#e4002b');
    expect(d.color3).toBeUndefined();
    expect(d.color5).toBeUndefined();
    expect(d.muestra5).toBeUndefined();
  });
  test('rollo: ancho de material y distancia, sin dimensiones de funda', () => {
    const d = datosCajetinCalculadora({ ...funda, tipo: 'rollo', medidaManga: '22.875', largo: '19.5' }, {}, opcion, hoy);
    expect(d.anchoMaterial).toBe('19.5”');
    expect(d.distancia).toBe('22.875');
    expect(d.dimensiones).toBeUndefined();
    expect(d.caras).toBe('1');
  });
});

describe('plano con el montaje de la funda (imagen)', () => {
  const arte = { dataUrl: 'data:image/png;base64,AAA', anchoPx: 1000, altoPx: 500, paginas: 1, pagina: 1, pulgadasPorPx: null };
  test('la imagen recortada al marco y a escala real, con cotas', () => {
    const p = svgPlanoMontaje(arte, { izq: 100, arr: 50, der: 900, aba: 450 }, { anchoIn: 36, altoIn: 18 }, true);
    expect(p.svg).toContain('<image');
    expect(p.svg).toContain('xlink:href="data:image/png;base64,AAA"');
    expect(p.svg).toContain('clipPath');
    expect(p.svg).toContain('>36.0”<');
    expect(p.svg).toContain('>18.0”<');
    expect(p.ancho).toBeGreaterThan(36);
    expect(p.alto).toBeGreaterThan(18);
  });
});
