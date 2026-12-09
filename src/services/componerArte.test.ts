import { expect, test } from 'vitest';
import { escalaComposicion } from './componerArte';

test('lámina grande: el lado mayor queda en 2400 px', () => {
  expect(escalaComposicion(36, 12)).toBeCloseTo(2400 / 36);
  expect(36 * escalaComposicion(36, 12)).toBeLessThanOrEqual(2400 + 1e-9);
});

test('lámina chica: como máximo 150 px por pulgada', () => {
  expect(escalaComposicion(4, 3)).toBe(150);
});

test('el lado mayor puede ser el alto', () => {
  expect(30 * escalaComposicion(10, 30)).toBeCloseTo(2400);
});
