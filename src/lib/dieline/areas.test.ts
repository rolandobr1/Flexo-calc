import { describe, expect, test } from 'vitest';
import type { Geometria } from './calculo';
import { areasPropuestas, rectsAreas, type MedidasAreas } from './areas';

/** Geometría como la del plano de Dr Pepper 24 pk: caras 7.7 · 8 · 9.6 · 8 · 7.7, paquete 16.5, laterales 2.25. */
function geoDe(caras: number[], paquete: number, lateral: number, solapado: number): Geometria {
  let y = 0;
  const cs = caras.map((alto, i) => {
    const c = { nombre: (['mediaTapa', 'costado', 'fondo', 'costado', 'mediaTapa'] as const)[i], y0: y, alto };
    y += alto;
    return c;
  });
  return {
    acomodo: 'normal',
    ancho: paquete + 2 * lateral,
    paqueteAncho: paquete,
    lateral,
    paqueteLargo: 0,
    entraTapa: 0,
    repeticion: y,
    mediaTapa: caras[0],
    caras: cs,
    solapado,
    marquillas: [],
    alineacionMarquilla: 'superior',
  };
}
const drPepper = geoDe([7.7, 8, 9.6, 8, 7.7], 16.5, 2.25, 2);
const atlantic = geoDe([4.3375, 4.6, 5.0, 4.6, 4.3375], 7.5, 2, 2);

describe('áreas críticas: medidas propuestas (regla calibrada con 4 planos, en pulgadas enteras)', () => {
  // [plano, tipo, diámetro, caras, paquete, esperado (ancho, panel, top, bottom)]
  const casos: [string, 'lata' | 'botella', number, number[], number, MedidasAreas][] = [
    [
      '36 pk 12 oz latas',
      'lata',
      2.6,
      [5.525, 9.8, 7.8, 9.8, 5.525],
      16,
      { ancho: 13, altoPanel: 7, altoTop: 6, altoBottom: 2 },
    ],
    [
      '24 pk 16.9 oz Dr Pepper',
      'botella',
      2.75,
      [7.7, 8, 9.6, 8, 7.7],
      16.5,
      { ancho: 14, altoPanel: 5, altoTop: 8, altoBottom: 2 },
    ],
    [
      '24 pk 12 oz vidrio',
      'botella',
      2.5,
      [6.95, 8, 8.6, 8, 6.95],
      16.5,
      { ancho: 14, altoPanel: 5, altoTop: 7, altoBottom: 2 },
    ],
    [
      '30 pk 7.5 oz latas',
      'lata',
      2.56,
      [7.325, 3.9, 12.8, 3.9, 7.325],
      15.5,
      { ancho: 13, altoPanel: 3, altoTop: 11, altoBottom: 2 },
    ],
    [
      '6 pk Atlantic',
      'lata',
      2.5,
      [4.3375, 4.6, 5.0, 4.6, 4.3375],
      7.5,
      { ancho: 5, altoPanel: 3, altoTop: 3, altoBottom: 2 },
    ],
  ];
  test.each(casos)('%s', (_n, tipo, d, caras, paquete, esperado) => {
    expect(areasPropuestas(geoDe(caras, paquete, 2, 2), d, tipo)).toEqual(esperado);
  });
  test('la botella deja más alto libre en los costados que la lata (hombro y cuello)', () => {
    const g = geoDe([7, 8, 9, 8, 7], 16, 2, 2);
    expect(areasPropuestas(g, 2.5, 'botella').altoPanel).toBeLessThan(areasPropuestas(g, 2.5, 'lata').altoPanel);
  });
  test('siempre pulgadas enteras, salvo caras muy chicas (medias pulgadas)', () => {
    const chica = geoDe([2.5, 1.2, 1.4, 1.2, 2.5], 2, 2, 2);
    const a = areasPropuestas(chica, 1, 'lata');
    for (const v of Object.values(a)) expect(Number.isInteger(v * 2)).toBe(true);
    expect(Math.min(...Object.values(a))).toBeGreaterThanOrEqual(0);
  });
});

describe('áreas críticas: rectángulos', () => {
  const r = rectsAreas(drPepper, areasPropuestas(drPepper, 2.75, 'botella'), 2.75);
  test('5 áreas con sus nombres, de arriba hacia abajo', () => {
    expect(r.map((a) => a.nombre)).toEqual([
      'MAX. BOTTOM PRINT AREA',
      'BACK PANEL CRITICAL PRINT AREA',
      'TOP PANEL CRITICAL PRINT AREA',
      'FRONT PANEL CRITICAL PRINT AREA',
      'MAX. BOTTOM PRINT AREA',
    ]);
    expect(r.map((a) => a.girado)).toEqual([true, true, false, false, false]); // max. bottom de arriba y back panel
  });
  test('centradas a lo ancho del paquete', () => {
    for (const a of r) expect(a.x + a.ancho / 2).toBeCloseTo(2.25 + 16.5 / 2, 9);
  });
  test('costados y centro: centradas en su cara', () => {
    for (const i of [1, 2, 3]) {
      const c = drPepper.caras[i];
      expect(r[i].y + r[i].alto / 2).toBeCloseTo(c.y0 + c.alto / 2, 9);
    }
  });
  test('max. bottom: centrada en la primera fila de fondos (a medio diámetro del costado)', () => {
    const [, c1, , c2] = drPepper.caras;
    expect(r[0].y + r[0].alto / 2).toBeCloseTo(c1.y0 - 2.75 / 2, 9);
    expect(r[4].y + r[4].alto / 2).toBeCloseTo(c2.y0 + c2.alto + 2.75 / 2, 9);
  });
  test('max. bottom alto: se queda dentro de la parte que se imprime de su tapa', () => {
    const [t1, , , , t2] = drPepper.caras;
    const alta = rectsAreas(drPepper, { ...areasPropuestas(drPepper, 2.75, 'botella'), altoBottom: 4 }, 2.75);
    expect(alta[0].y).toBeGreaterThanOrEqual(t1.y0 + 2 - 1e-9);
    expect(alta[4].y + alta[4].alto).toBeLessThanOrEqual(t2.y0 + t2.alto - 2 + 1e-9);
  });
  test('todas caben; una que no cabe se marca', () => {
    expect(r.every((a) => a.cabe)).toBe(true);
    const grande = rectsAreas(drPepper, { ...areasPropuestas(drPepper, 2.75, 'botella'), altoPanel: 9 }, 2.75);
    expect(grande.map((a) => a.cabe)).toEqual([true, false, true, false, true]);
    const ancha = rectsAreas(drPepper, { ...areasPropuestas(drPepper, 2.75, 'botella'), ancho: 17 }, 2.75);
    expect(ancha.every((a) => !a.cabe)).toBe(true);
  });
});

describe('max. bottom con media tapa chica (nunca entra en la franja sin tinta ni en el costado)', () => {
  // Media tapa 3.2" con 2" de franja sin tinta: quedan 1.2" que se imprimen.
  const chica = geoDe([3.2, 5.7, 5.0, 5.7, 3.2], 7, 2, 2);
  test('la propuesta baja a lo que cabe, en medias pulgadas hacia abajo', () => {
    expect(areasPropuestas(chica, 2.3, 'lata').altoBottom).toBe(1);
    expect(areasPropuestas(drPepper, 2.75, 'botella').altoBottom).toBe(2);
  });
  test('escrita más grande: se dibuja recortada a la parte que se imprime y avisa', () => {
    const r = rectsAreas(chica, { ...areasPropuestas(chica, 2.3, 'lata'), altoBottom: 2 }, 2.3);
    const [t1, c1, , c2, t2] = chica.caras;
    for (const a of [r[0], r[4]]) expect(a.cabe).toBe(false);
    expect(r[0].y).toBeGreaterThanOrEqual(t1.y0 + 2 - 1e-9);
    expect(r[0].y + r[0].alto).toBeLessThanOrEqual(c1.y0 + 1e-9);
    expect(r[4].y).toBeGreaterThanOrEqual(c2.y0 + c2.alto - 1e-9);
    expect(r[4].y + r[4].alto).toBeLessThanOrEqual(t2.y0 + t2.alto - 2 + 1e-9);
  });
  test('ningún recuadro se sale de su cara aunque se escriba enorme', () => {
    const r = rectsAreas(chica, { ancho: 5, altoPanel: 20, altoTop: 20, altoBottom: 20 }, 2.3);
    chica.caras.forEach((c, i) => {
      expect(r[i].y).toBeGreaterThanOrEqual(c.y0 - 1e-9);
      expect(r[i].y + r[i].alto).toBeLessThanOrEqual(c.y0 + c.alto + 1e-9);
    });
  });
});

describe('galones', () => {
  test('mismos márgenes de costado que la botella', () => {
    expect(areasPropuestas(drPepper, 2.75, 'galon')).toEqual(areasPropuestas(drPepper, 2.75, 'botella'));
  });
});
