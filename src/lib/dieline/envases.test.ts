import { describe, expect, test } from 'vitest';
import { ENVASES, PAQUETES, acomodoPorDefecto, acomodoPropuesto, envaseSegunMedidas, lateralPorDefecto } from './envases';

describe('envases de lata', () => {
  test('el primero es la lata del plano de Atlantic (2.5" × 4.6")', () => {
    expect(ENVASES[0]).toMatchObject({ id: 'lata330-atlantic', diametro: 2.5, alto: 4.6 });
  });

  test('medidas de los cuatro envases predeterminados', () => {
    const m = Object.fromEntries(ENVASES.map((e) => [e.id, [e.diametro, e.alto]]));
    expect(m).toEqual({
      'lata330-atlantic': [2.5, 4.6],
      lata330: [2.62, 4.54],
      'lata330-sleek': [2.29, 5.72],
      lata355: [2.62, 4.82],
    });
  });

  test('envaseSegunMedidas reconoce un predeterminado o pasa a personalizado', () => {
    expect(envaseSegunMedidas(2.62, 4.54)).toBe('lata330');
    expect(envaseSegunMedidas(2.5, 4.6)).toBe('lata330-atlantic');
    expect(envaseSegunMedidas(2.6, 4.6)).toBe('personalizado');
  });
});

describe('paquetes', () => {
  test('6 → 3×2, 12 → 4×3, 24 → 6×4', () => {
    expect(PAQUETES[6]).toEqual({ columnas: 3, filas: 2 });
    expect(PAQUETES[12]).toEqual({ columnas: 4, filas: 3 });
    expect(PAQUETES[24]).toEqual({ columnas: 6, filas: 4 });
  });

  test('lateral por defecto: 1.125" hasta 6 latas, 2" con más', () => {
    expect(lateralPorDefecto(6)).toBe(1.125);
    expect(lateralPorDefecto(12)).toBe(2);
    expect(lateralPorDefecto(24)).toBe(2);
  });
});

describe('acomodo por defecto', () => {
  test('nested con 24 latas o más, normal con menos', () => {
    expect([6, 12, 24, 36].map(acomodoPorDefecto)).toEqual(['normal', 'normal', 'nested', 'nested']);
  });
});

describe('acomodo propuesto para una cantidad personalizada', () => {
  test('el más cuadrado, con más columnas que filas', () => {
    const r = (n: number) => { const a = acomodoPropuesto(n); return `${a.columnas}×${a.filas}`; };
    expect([8, 9, 10, 15, 18, 20].map(r)).toEqual(['4×2', '3×3', '5×2', '5×3', '6×3', '5×4']);
  });
  test('coincide con los paquetes de siempre', () => {
    for (const n of [6, 12, 24] as const) expect(acomodoPropuesto(n)).toEqual(PAQUETES[n]);
  });
  test('un número que no se divide queda en una fila', () => {
    expect(acomodoPropuesto(7)).toEqual({ columnas: 7, filas: 1 });
    expect(acomodoPropuesto(11)).toEqual({ columnas: 11, filas: 1 });
  });
});
