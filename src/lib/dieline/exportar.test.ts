import { describe, expect, test } from 'vitest';
import { nombreArchivo } from './exportar';

describe('nombreArchivo', () => {
  test('plano de marquillas: lleva "marquillas" en vez de "dieline"', () => {
    expect(nombreArchivo('2400557', 'DR PEPPER', 'es', 'pdf', 'marquillas')).toBe('2400557_DR-PEPPER_marquillas_ES.pdf');
  });
  test('código, empaque con guiones e idioma', () => {
    expect(nombreArchivo('2400557', 'EMPAQUE DE LATAS 330ML', 'es', 'pdf')).toBe(
      '2400557_EMPAQUE-DE-LATAS-330ML_dieline_ES.pdf',
    );
    expect(nombreArchivo('2400557', 'EMPAQUE DE LATAS 330ML', 'en', 'svg')).toBe(
      '2400557_EMPAQUE-DE-LATAS-330ML_dieline_EN.svg',
    );
  });
  test('espacios de más y caracteres que Windows no admite', () => {
    expect(nombreArchivo(' 24/005 ', '  Lata  "sleek":  355 ', 'es', 'pdf')).toBe(
      '24-005_Lata-sleek-355_dieline_ES.pdf',
    );
  });
  test('sin código ni empaque → dieline', () => {
    expect(nombreArchivo('', '', 'es', 'pdf')).toBe('dieline_ES.pdf');
    expect(nombreArchivo('', 'Atlantic', 'en', 'svg')).toBe('Atlantic_dieline_EN.svg');
  });
});
