import { describe, expect, test } from 'vitest';
import { COLOCACION_VACIA, imagenDelDorso } from './ColocarArte';

const frente = { dataUrl: 'f', proporcion: 2, col: { x: 5, y: 4, ancho: 8, alto: 4 } };
const propio = { dataUrl: 'f-girada', proporcion: 0.5, col: { x: 1, y: 1, ancho: 4, alto: 8 } };
const otra = { dataUrl: 'd', proporcion: 1, col: { x: 0, y: 0, ancho: 6, alto: 6 } };
const v = { ...COLOCACION_VACIA, frente, dorso: otra, dorsoPropio: propio };

describe('imagen del dorso', () => {
  test('"Igual al frente" con la casilla marcada copia al frente', () => {
    expect(imagenDelDorso({ ...v, dorsoSigueFrente: true }, 'igual')).toBe(frente);
  });
  test('desmarcada usa su propia copia (movida y girada aparte)', () => {
    expect(imagenDelDorso({ ...v, dorsoSigueFrente: false }, 'igual')).toBe(propio);
  });
  test('"Otra imagen" usa la del dorso', () => {
    expect(imagenDelDorso(v, 'otra')).toBe(otra);
  });
  test('"Sin arte" no lleva imagen', () => {
    expect(imagenDelDorso(v, 'ninguno')).toBeNull();
  });
});
