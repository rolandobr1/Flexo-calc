import { describe, expect, test } from 'vitest';
import {
  ENVASES,
  PAQUETES,
  acomodoPorDefecto,
  acomodoPropuesto,
  envaseSegunMedidas,
  lateralPorDefecto,
} from './envases';

describe('envases de lata', () => {
  test('el primero es la lata del plano de Atlantic (2.5" × 4.6")', () => {
    expect(ENVASES[0]).toMatchObject({ id: 'lata330-atlantic', diametro: 2.5, alto: 4.6 });
  });

  test('latas: las cuatro de siempre y los formatos estándar de la industria', () => {
    const m = Object.fromEntries(ENVASES.filter((e) => e.tipo === 'lata').map((e) => [e.id, [e.diametro, e.alto]]));
    expect(m).toEqual({
      'lata330-atlantic': [2.5, 4.6],
      lata330: [2.62, 4.54],
      'lata330-sleek': [2.29, 5.72],
      lata355: [2.62, 4.82],
      'lata222-mini': [2.28, 4.11],
      'lata250-slim': [2.1, 5.28],
      'lata250-sleek': [2.26, 4.53],
      'lata355-sleek': [2.26, 6.14],
      'lata355-slim': [2.1, 6.61],
      lata473: [2.6, 6.19],
      lata500: [2.6, 6.61],
    });
  });

  test('botellas: PET y vidrio más usadas', () => {
    const m = Object.fromEntries(
      ENVASES.filter((e) => e.tipo === 'botella').map((e) => [e.id, [e.diametro, e.alto, e.clase]]),
    );
    expect(m).toEqual({
      pet500: [2.63, 8.0, 'pet'],
      pet600: [2.8, 9.4, 'pet'],
      pet1000: [3.15, 11.0, 'pet'],
      pet2000: [4.3, 12.5, 'pet'],
      'vidrio355-longneck': [2.4, 9.0, 'longneck'],
      'vidrio355-stubby': [2.7, 6.2, 'stubby'],
    });
  });

  test('galones: cuadrados de leche/agua (con asa) y redondo de agua', () => {
    const m = Object.fromEntries(
      ENVASES.filter((e) => e.tipo === 'galon').map((e) => [e.id, [e.diametro, e.alto, e.clase]]),
    );
    expect(m).toEqual({
      'galon-cuadrado': [5.96, 9.79, 'galon'],
      'medio-galon-cuadrado': [3.83, 9.28, 'galon'],
      'galon-redondo': [6.2, 11.6, 'galon-redondo'],
    });
  });

  test('cada lata se dibuja como lata y cada botella como botella', () => {
    for (const e of ENVASES) {
      if (e.tipo === 'lata') expect(e.clase).toBe('lata');
      if (e.tipo === 'botella') expect(['pet', 'longneck', 'stubby']).toContain(e.clase);
      if (e.tipo === 'galon') expect(e.clase.startsWith('galon')).toBe(true);
    }
  });

  test('ids únicos', () => {
    expect(new Set(ENVASES.map((e) => e.id)).size).toBe(ENVASES.length);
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

  test('lateral por defecto: siempre 2"', () => {
    expect(lateralPorDefecto(6)).toBe(2);
    expect(lateralPorDefecto(8)).toBe(2);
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
    const r = (n: number) => {
      const a = acomodoPropuesto(n);
      return `${a.columnas}×${a.filas}`;
    };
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
