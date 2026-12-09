import { describe, expect, test } from 'vitest';
import { compararRollo, datosDeSolicitud, leerSolicitud, type TextoPdf } from './solicitud';
import drPepper from './__fixtures__/solicitud-dr-pepper.json';
import fundaCarbon from './__fixtures__/solicitud-funda-carbon.json';

describe('leerSolicitud: Dr Pepper (exportada de Access, termoencogible en rollo)', () => {
  const s = leerSolicitud(drPepper as TextoPdf[]);
  test('datos del producto', () => {
    expect(s.noSolicitud).toBe('20260805-114336');
    expect(s.razonSocial).toBe('ATLANTIC CORPORATION OF WILMINGTON, INC');
    expect(s.noParte).toBe('2300587');
    expect(s.sustrato).toBe('Termo-Encogible');
    expect(s.colorPigmento).toBe('Transparente');
  });
  test('de la sección ROLLOS: calibre, diseño, ancho y distancia entre marquillas', () => {
    expect(s.calibre).toBe('200');
    expect(s.diseno).toBe('Dr. Pepper 2-6pack 16 Oz');
    expect(s.anchoRollo).toBe(15);
    expect(s.distMarquillas).toBe(38.45);
  });
  test('lo que viene vacío queda vacío', () => {
    expect(s.observaciones).toBe('');
    expect(s.colores).toEqual(['', '', '', '', '', '', '', '']);
  });
});

describe('leerSolicitud: funda de carbón (exportada del navegador, funda impresa)', () => {
  const s = leerSolicitud(fundaCarbon as TextoPdf[]);
  test('datos del producto', () => {
    expect(s.noSolicitud).toBe('20261008-075114');
    expect(s.razonSocial).toBe('365 CARBONES INTERNACIONALES, S.R.L');
    expect(s.noParte).toBe('2100094');
    expect(s.sustrato).toBe('Baja');
    expect(s.colorPigmento).toBe('Blanco');
    expect(s.observaciones).toBe('Muestra con over print mate');
  });
  test('sin datos en ROLLOS: calibre y diseño de FUNDAS, sin medidas de rollo', () => {
    expect(s.calibre).toBe('400');
    expect(s.diseno).toBe('Funda Carbon Plaza Lama');
    expect(s.anchoRollo).toBeNull();
    expect(s.distMarquillas).toBeNull();
  });
});

describe('colores de impresión', () => {
  test('cada número toma el texto a su derecha, sin pasarse a la otra columna', () => {
    const base = drPepper as TextoPdf[];
    const uno = base.find((i) => i.str === '1')!;
    const seis = base.find((i) => i.str === '6')!;
    const s = leerSolicitud([
      ...base,
      { str: 'PANTONE 186 C', x: uno.x + 15, y: uno.y, w: 60 },
      { str: 'Negro', x: seis.x + 15, y: seis.y, w: 25 },
    ]);
    expect(s.colores).toEqual(['PANTONE 186 C', '', '', '', '', 'Negro', '', '']);
  });
});

describe('datosDeSolicitud: lo que va al cajetín', () => {
  test('Dr Pepper', () => {
    expect(datosDeSolicitud(leerSolicitud(drPepper as TextoPdf[]))).toEqual({
      cliente: 'ATLANTIC CORPORATION OF WILMINGTON, INC',
      empaque: 'Dr. Pepper 2-6pack 16 Oz',
      codigo: '2300587',
      material: 'TERMO',
      sustrato: 'TRANSP',
      calibre: '200',
    });
  });
  test('funda: sustrato y color en mayúsculas, observaciones', () => {
    expect(datosDeSolicitud(leerSolicitud(fundaCarbon as TextoPdf[]))).toMatchObject({
      material: 'BAJA',
      sustrato: 'BLANCO',
      observaciones: 'Muestra con over print mate',
    });
  });
  test('nunca toca fecha, realizado por ni revisión', () => {
    const d = datosDeSolicitud(leerSolicitud(drPepper as TextoPdf[]));
    for (const c of ['fecha', 'realizadoPor', 'revNo', 'revDesc'] as const) expect(d).not.toHaveProperty(c);
  });
});

describe('compararRollo: la solicitud contra nuestro cálculo', () => {
  const sol = leerSolicitud(drPepper as TextoPdf[]);
  test('iguales: sin diferencias', () => {
    expect(compararRollo(sol, { ancho: 15, repeticion: 38.45 })).toEqual([]);
  });
  test('distintas: dice cuál, cuánto pide la solicitud y cuánto da el cálculo', () => {
    expect(compararRollo(sol, { ancho: 16.206, repeticion: 35.9 })).toEqual([
      { campo: 'ancho', solicitud: 15, calculo: 16.206 },
      { campo: 'repeticion', solicitud: 38.45, calculo: 35.9 },
    ]);
  });
  test('sin medidas de rollo en la solicitud: nada que comparar', () => {
    expect(compararRollo(leerSolicitud(fundaCarbon as TextoPdf[]), { ancho: 15, repeticion: 20 })).toEqual([]);
  });
});

describe('leerSolicitud: sección FUNDAS y casillas marcadas', () => {
  const s = leerSolicitud(fundaCarbon as TextoPdf[]);
  test('ancho, largo y fuelle de la funda', () => {
    expect(s.anchoFunda).toBe(11.5);
    expect(s.largoFunda).toBe(18);
    expect(s.fuelle).toBe(2.5);
  });
  test('impresión a 2 caras, por superficie (no reverso)', () => {
    expect(s.dosCaras).toBe(true);
    expect(s.superficie).toBe(true);
    expect(s.reverso).toBe(false);
  });
  test('código de barras y lip/flap vacío', () => {
    expect(s.codigoBarras).toBe('2 299902 621224');
    expect(s.lipFlap).toBe('');
  });
  test('al cajetín: código de barras, frente marcado y 2 caras', () => {
    const d = datosDeSolicitud(s);
    expect(d.codigoBarras).toBe('2 299902 621224');
    expect(d.frente).toBe('X');
    expect(d.reverso).toBeUndefined();
    expect(d.caras).toBe('2');
  });
  test('Dr Pepper (rollo) no trae funda', () => {
    const r = leerSolicitud(drPepper as TextoPdf[]);
    expect(r.anchoFunda).toBeNull();
    expect(r.largoFunda).toBeNull();
    expect(r.fuelle).toBeNull();
  });
});
