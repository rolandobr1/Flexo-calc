import { describe, expect, test } from 'vitest';
import { contornoEnvase, huellaReal, radioTapa, radioTapaDe, siluetaReal, type ClaseSilueta } from './siluetas';

const fmt = (v: number) => String(+v.toFixed(4));
const numeros = (d: string) => d.match(/-?\d*\.?\d+/g)!.map(Number);
const caja = (d: string) => {
  const v = numeros(d);
  const xs = v.filter((_, k) => k % 2 === 0);
  const ys = v.filter((_, k) => k % 2 === 1);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
/** Ancho del contorno cerca de una altura relativa (0 = cuello, 1 = fondo), con los puntos de esa franja. */
const anchoEn = (d: string, y: number) => {
  const v = numeros(d);
  const xs = v.filter((_, k) => k % 2 === 0 && Math.abs(v[k + 1] - y) < 0.02);
  return Math.max(...xs) - Math.min(...xs);
};

describe('contornoEnvase: dibujo de lata y botellas a la medida', () => {
  const casos: [ClaseSilueta, number, number][] = [
    ['lata', 2.6, 4.83],
    ['lata', 2.1, 6.61],
    ['pet', 2.63, 8],
    ['pet', 4.3, 12.5],
    ['longneck', 2.4, 9],
    ['stubby', 2.7, 6.2],
    ['galon', 5.96, 9.79],
    ['galon-redondo', 6.2, 11.6],
  ];
  test.each(casos)('%s %s × %s: ocupa justo diámetro × alto', (clase, d, h) => {
    const c = contornoEnvase(clase, 1, 2, d, h, true, fmt);
    const b = caja(c.contorno);
    expect(b.x0).toBeCloseTo(1, 3);
    expect(b.x1).toBeCloseTo(1 + d, 3);
    expect(b.y0).toBeCloseTo(2, 3);
    expect(b.y1).toBeCloseTo(2 + h, 3);
  });
  test.each(casos)('%s: con curvas y cerrado', (clase, d, h) => {
    const c = contornoEnvase(clase, 0, 0, d, h, true, fmt).contorno;
    expect(c).toMatch(/^M /);
    expect(c).toMatch(/ C /);
    expect(c).toMatch(/Z$/);
  });
  test('lata: la tapa es más angosta que el cuerpo (cuello)', () => {
    const c = contornoEnvase('lata', 0, 0, 2.6, 4.83, true, fmt).contorno;
    expect(anchoEn(c, 0)).toBeLessThan(0.85 * 2.6);
    const b = caja(c);
    expect(b.x1 - b.x0).toBeCloseTo(2.6, 3); // el cuerpo sí mide el diámetro completo
  });
  test.each(['pet', 'longneck', 'stubby'] as const)('%s: tapa y cuello angostos', (clase) => {
    const c = contornoEnvase(clase, 0, 0, 2.6, 8, true, fmt).contorno;
    expect(anchoEn(c, 0)).toBeLessThan(0.5 * 2.6);
  });
  test('longneck: el cuello es más largo que el de la stubby', () => {
    const cuello = (clase: ClaseSilueta) => {
      const c = contornoEnvase(clase, 0, 0, 2.5, 8, true, fmt).contorno;
      // primera altura donde el contorno ya mide el diámetro completo
      const v = numeros(c);
      return Math.min(...v.filter((_, k) => k % 2 === 1 && Math.abs(v[k - 1] - 2.5) < 1e-6));
    };
    expect(cuello('longneck')).toBeGreaterThan(cuello('stubby') + 1);
  });
  test('con el cuello abajo se voltea', () => {
    const arriba = contornoEnvase('pet', 0, 0, 2.63, 8, true, fmt).contorno;
    const abajo = contornoEnvase('pet', 0, 0, 2.63, 8, false, fmt).contorno;
    expect(anchoEn(abajo, 8)).toBeCloseTo(anchoEn(arriba, 0), 6);
  });
  test('detalles (costura de la tapa, anillo del cuello) dentro de la caja', () => {
    for (const clase of ['lata', 'pet'] as const) {
      const c = contornoEnvase(clase, 0, 0, 2.6, 8, true, fmt);
      expect(c.detalles.length).toBeGreaterThan(0);
      for (const l of c.detalles) {
        const b = caja(l);
        expect(b.x0).toBeGreaterThanOrEqual(0);
        expect(b.x1).toBeLessThanOrEqual(2.6);
      }
    }
  });
  test.each(['galon', 'galon-redondo'] as const)('%s: tapa de 38 mm y asa dentro del envase', (clase) => {
    const c = contornoEnvase(clase, 0, 0, 5.96, 9.79, true, fmt);
    expect(anchoEn(c.contorno, 0)).toBeCloseTo(1.5, 2); // tapa 38 mm ≈ 1.5"
    const asa = c.detalles.find((l) => l.includes(' C '))!;
    const b = caja(asa);
    expect(b.x0).toBeGreaterThan(5.96 / 2); // del lado derecho
    expect(b.x1).toBeLessThan(5.96);
    expect(b.y1).toBeLessThan(9.79 / 2); // arriba, en el hombro
  });
});

describe('dibujos reales: botellas y galones', () => {
  const real = (id: string, d = 1, h = 1, arriba = true) => siluetaReal(id as never, 0, 0, d, h, arriba, fmt);
  test.each(['pet500', 'pet600', 'botella'])('%s: botella plástica de 20 oz', (id) => {
    expect(real(id)).not.toBeNull();
    expect(real(id)).toBe(real('pet600'));
  });
  test.each(['pet1000', 'pet2000'])('%s: botella de cuello alargado', (id) => {
    expect(real(id)).not.toBeNull();
    expect(real(id)).toBe(real('pet2000'));
    expect(real(id)).not.toBe(real('pet600'));
  });
  test.each(['galon-cuadrado', 'medio-galon-cuadrado', 'galon-redondo', 'galon'])('%s: galón', (id) => {
    expect(real(id)).not.toBeNull();
    expect(real(id)).toBe(real('galon-cuadrado'));
  });
  test('vidrio: sigue dibujado a la medida', () => {
    expect(real('vidrio355-longneck')).toBeNull();
    expect(real('vidrio355-stubby')).toBeNull();
  });
  test.each(['pet600', 'pet2000', 'galon-cuadrado'])('%s: llena justo su caja (diámetro × alto)', (id) => {
    // la caja incluye los puntos de control de las curvas, que pueden quedar un poco por fuera de la línea
    const c = caja(real(id, 2.8, 9.4)!);
    expect(Math.abs(c.x0)).toBeLessThan(0.05);
    expect(Math.abs(c.x1 - 2.8)).toBeLessThan(0.05);
    expect(Math.abs(c.y0)).toBeLessThan(0.1);
    expect(Math.abs(c.y1 - 9.4)).toBeLessThan(0.1);
  });
  test('con el cuello abajo se voltea', () => {
    expect(real('pet600', 1, 1, false)).not.toBe(real('pet600', 1, 1, true));
  });
  test('radio de la tapa sacado del dibujo', () => {
    expect(radioTapaDe('pet600', 2.8, 9.4)! / 2.8).toBeCloseTo(0.17, 2);
    expect(radioTapaDe('pet2000', 4.3, 12.5)! / 4.3).toBeCloseTo(0.231, 2);
    expect(radioTapaDe('galon-cuadrado', 5.96, 9.79)! / 5.96).toBeCloseTo(0.157, 2);
    expect(radioTapaDe('vidrio355-longneck', 2.42, 9.3)).toBe(radioTapa('longneck', 2.42, 9.3));
    expect(radioTapaDe('lata330', 2.62, 4.54)).toBeNull();
  });
  test('huella del galón cuadrado: la base del dibujo, en el cuadro del diámetro', () => {
    const c = caja(huellaReal('galon-cuadrado', 10, 20, 3, fmt)!);
    expect([c.x0, c.x1, c.y0, c.y1].map((v) => +v.toFixed(2))).toEqual([7, 13, 17, 23]);
    expect(huellaReal('galon-redondo', 0, 0, 1, fmt)).toBeNull();
    expect(huellaReal('pet600', 0, 0, 1, fmt)).toBeNull();
  });
});
