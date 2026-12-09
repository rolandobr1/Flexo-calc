import { describe, expect, test } from 'vitest';
import {
  FRANJA_LATERAL,
  anchoPaquete,
  calcularDieline,
  fondoPaquete,
  marquillaEnFranjaLateral,
  paqueteLargo,
  type EntradaDieline,
} from './calculo';

const atlantic: EntradaDieline = {
  diametro: 2.5,
  alto: 4.6,
  columnas: 3,
  filas: 2,
  lateral: 1.125,
  solapado: 2,
  repeticion: 22.875,
  acomodo: 'normal',
  marquilla: { ancho: 0.25, alto: 0.5, cantidad: 1, lado: 'izq', x: 0, altura: 0, alineacion: 'superior' },
};
const cerca = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 9));

describe('calcularDieline', () => {
  test('ejemplo Atlantic: 9.75" y caras 4.3375 · 4.6 · 5.0 · 4.6 · 4.3375', () => {
    const { geo, avisos } = calcularDieline(atlantic);
    expect(avisos).toEqual([]);
    expect(geo!.ancho).toBeCloseTo(9.75, 9);
    expect(geo!.paqueteAncho).toBeCloseTo(7.5, 9);
    expect(geo!.paqueteLargo).toBeCloseTo(19.2, 9);
    expect(geo!.caras.map((c) => c.nombre)).toEqual(['mediaTapa', 'costado', 'fondo', 'costado', 'mediaTapa']);
    cerca(
      geo!.caras.map((c) => c.alto),
      [4.3375, 4.6, 5.0, 4.6, 4.3375],
    );
    cerca(
      geo!.caras.map((c) => c.y0),
      [0, 4.3375, 8.9375, 13.9375, 18.5375],
    );
  });

  test('12 latas (4 × 3, lateral 2"): ancho 14", paquete a lo largo 24.2"', () => {
    const { geo } = calcularDieline({ ...atlantic, columnas: 4, filas: 3, lateral: 2, repeticion: 27.75 });
    expect(geo!.ancho).toBeCloseTo(14, 9);
    expect(paqueteLargo(4.6, 2.5, 3)).toBeCloseTo(24.2, 9);
  });

  test('media tapa más chica que el solapado: aviso que bloquea', () => {
    const { geo, avisos } = calcularDieline({ ...atlantic, repeticion: 18 }); // media tapa (18 − 14.2) ÷ 2 = 1.9 < 2
    expect(geo).toBeNull();
    expect(avisos).toEqual([
      expect.objectContaining({
        codigo: 'media-tapa-chica',
        bloquea: true,
        mensaje: 'El solapado sin tinta ocupa toda la media tapa: elige una manga más grande.',
      }),
    ]);
  });

  test('marquillas: 2 → una en cada borde; 1 derecha → borde derecho', () => {
    const dos = calcularDieline({ ...atlantic, marquilla: { ...atlantic.marquilla, cantidad: 2 } }).geo!;
    cerca(
      dos.marquillas.map((m) => m.x),
      [0, 9.5],
    );
    const der = calcularDieline({ ...atlantic, marquilla: { ...atlantic.marquilla, lado: 'der', altura: 3 } }).geo!;
    expect(der.marquillas).toEqual([{ x: 9.5, y: 3, ancho: 0.25, alto: 0.5 }]);
  });

  test('marquilla: X desde su borde (izquierda, derecha y dos en espejo)', () => {
    const mq = atlantic.marquilla;
    expect(calcularDieline({ ...atlantic, marquilla: { ...mq, x: 0.125 } }).geo!.marquillas[0].x).toBeCloseTo(0.125, 9);
    expect(
      calcularDieline({ ...atlantic, marquilla: { ...mq, x: 0.125, lado: 'der' } }).geo!.marquillas[0].x,
    ).toBeCloseTo(9.75 - 0.25 - 0.125, 9);
    cerca(
      calcularDieline({ ...atlantic, marquilla: { ...mq, x: 0.5, cantidad: 2 } }).geo!.marquillas.map((m) => m.x),
      [0.5, 9.0],
    );
  });

  test('marquilla fuera del rollo o encimada: aviso que bloquea', () => {
    const mq = atlantic.marquilla;
    for (const m of [
      { ...mq, x: 9.6 },
      { ...mq, x: 4.7, cantidad: 2 as const },
      { ...mq, x: -0.1 },
    ]) {
      const r = calcularDieline({ ...atlantic, marquilla: m });
      expect(r.geo).toBeNull();
      expect(r.avisos.map((a) => [a.codigo, a.bloquea, a.mensaje])).toEqual([
        ['marquilla-fuera', true, 'La marquilla queda fuera del rollo o de la repetición.'],
      ]);
    }
  });

  test('marquilla fuera de la repetición: aviso que bloquea', () => {
    const r = calcularDieline({ ...atlantic, marquilla: { ...atlantic.marquilla, altura: 22.5 } });
    expect(r.geo).toBeNull();
    expect(r.avisos.map((a) => [a.codigo, a.bloquea, a.mensaje])).toEqual([
      ['marquilla-fuera', true, 'La marquilla queda fuera del rollo o de la repetición.'],
    ]);
  });

  test('sin NaN: medidas en cero o vacías → dato-invalido', () => {
    for (const malo of [{ diametro: 0 }, { columnas: 0 }, { repeticion: NaN }, { alto: -1 }]) {
      const r = calcularDieline({ ...atlantic, ...malo });
      expect(r.geo).toBeNull();
      expect(r.avisos).toEqual([
        expect.objectContaining({
          codigo: 'dato-invalido',
          bloquea: true,
          mensaje: 'Faltan medidas o hay valores en cero.',
        }),
      ]);
    }
  });
});

describe('acomodo nested', () => {
  const n24: EntradaDieline = { ...atlantic, columnas: 6, filas: 4, lateral: 2, repeticion: 34.95, acomodo: 'nested' };
  test('24 Atlantic nested: paquete 13.3253", fondo 11.25", largo 31.7", ancho 17.3253"', () => {
    const { geo, avisos } = calcularDieline(n24);
    expect(avisos).toEqual([]);
    expect(geo!.acomodo).toBe('nested');
    expect(geo!.paqueteAncho).toBeCloseTo(2.5 + 5 * 2.5 * (Math.sqrt(3) / 2), 9);
    expect(geo!.paqueteAncho).toBeCloseTo(13.3253, 4);
    expect(geo!.ancho).toBeCloseTo(17.3253, 4);
    expect(geo!.paqueteLargo).toBeCloseTo(31.7, 9);
    const m = (34.95 - 9.2 - 11.25) / 2;
    cerca(
      geo!.caras.map((c) => c.alto),
      [m, 4.6, 11.25, 4.6, m],
    );
  });
  test('funciones de paquete', () => {
    expect(anchoPaquete(2.5, 6, 'normal')).toBeCloseTo(15, 9);
    expect(fondoPaquete(2.5, 4, 6, 'nested')).toBeCloseTo(11.25, 9);
    expect(fondoPaquete(2.5, 4, 6, 'normal')).toBeCloseTo(10, 9);
    expect(paqueteLargo(4.6, 2.5, 4, 6, 'nested')).toBeCloseTo(31.7, 9);
    expect(paqueteLargo(4.6, 2.5, 4)).toBeCloseTo(29.2, 9);
  });
  test('12 latas nested a mano (4 × 3): ancho 12.9952"', () => {
    const { geo } = calcularDieline({ ...n24, columnas: 4, filas: 3, repeticion: 30 });
    expect(geo!.ancho).toBeCloseTo(2.5 + 3 * 2.5 * (Math.sqrt(3) / 2) + 4, 9);
    expect(geo!.ancho).toBeCloseTo(12.9952, 4);
  });
  test('nested con 1 columna = normal', () => {
    const una = { ...atlantic, columnas: 1 };
    const a = calcularDieline({ ...una, acomodo: 'nested' }).geo!;
    const b = calcularDieline(una).geo!;
    expect({ ...a, acomodo: 'normal' }).toEqual(b);
  });
  test('nested con manga corta: media tapa chica sigue avisando', () => {
    const r = calcularDieline({ ...n24, repeticion: 24 });
    expect(r.geo).toBeNull();
    expect(r.avisos.map((x) => x.codigo)).toEqual(['media-tapa-chica']);
  });
});

describe('alineación de la marquilla', () => {
  const mq = atlantic.marquilla;
  const y = (m: Partial<typeof mq>) =>
    calcularDieline({ ...atlantic, marquilla: { ...mq, ...m } }).geo!.marquillas[0].y;
  test('superior: Y desde arriba; centro: centrada; inferior: Y desde abajo', () => {
    expect(y({ alineacion: 'superior' })).toBeCloseTo(0, 9);
    expect(y({ alineacion: 'superior', altura: 3 })).toBeCloseTo(3, 9);
    expect(y({ alineacion: 'centro' })).toBeCloseTo(11.1875, 9);
    expect(y({ alineacion: 'centro', altura: 5 })).toBeCloseTo(11.1875, 9); // en el centro la Y no cuenta
    expect(y({ alineacion: 'inferior' })).toBeCloseTo(22.375, 9);
    expect(y({ alineacion: 'inferior', altura: 1 })).toBeCloseTo(21.375, 9);
  });
  test('inferior fuera de la repetición: aviso que bloquea', () => {
    const r = calcularDieline({ ...atlantic, marquilla: { ...mq, alineacion: 'inferior', altura: 22.5 } });
    expect(r.geo).toBeNull();
    expect(r.avisos.map((a) => a.codigo)).toEqual(['marquilla-fuera']);
  });
  test('centrada: una Y vacía no invalida el dato', () => {
    const r = calcularDieline({ ...atlantic, marquilla: { ...mq, alineacion: 'centro', altura: NaN } });
    expect(r.avisos).toEqual([]);
  });
});

describe('ancho de rollo fijado por el cliente', () => {
  test('10.5" con el 6-pack: laterales de 1.5" cada lado', () => {
    const { geo, avisos } = calcularDieline({ ...atlantic, anchoFijo: 10.5 });
    expect(avisos).toEqual([]);
    expect(geo!.ancho).toBeCloseTo(10.5, 9);
    expect(geo!.lateral).toBeCloseTo(1.5, 9);
  });
  test('menor que el paquete: aviso que bloquea', () => {
    const r = calcularDieline({ ...atlantic, anchoFijo: 7 });
    expect(r.geo).toBeNull();
    expect(r.avisos.map((a) => [a.codigo, a.bloquea, a.mensaje])).toEqual([
      ['ancho-chico', true, 'El ancho de rollo del cliente es menor que el paquete.'],
    ]);
  });
  test('ignora el lateral escrito (puede venir vacío)', () => {
    expect(calcularDieline({ ...atlantic, lateral: NaN, anchoFijo: 10.5 }).geo!.lateral).toBeCloseTo(1.5, 9);
  });
  test('repetición del cliente 23.0": caras 4.4 · 4.6 · 5.0 · 4.6 · 4.4', () => {
    cerca(
      calcularDieline({ ...atlantic, repeticion: 23 }).geo!.caras.map((c) => c.alto),
      [4.4, 4.6, 5.0, 4.6, 4.4],
    );
  });
});

describe('marquilla y franja sin tinta lateral (0.25")', () => {
  const mq = atlantic.marquilla;
  const geo = (m: Partial<typeof mq>) => calcularDieline({ ...atlantic, marquilla: { ...mq, ...m } }).geo!;
  test('la franja mide 0.25"', () => expect(FRANJA_LATERAL).toBe(0.25));
  test('X menor que 0.25" cae en la franja (izquierda, derecha y con dos)', () => {
    expect(marquillaEnFranjaLateral(geo({ x: 0 }))).toBe(true);
    expect(marquillaEnFranjaLateral(geo({ x: 0.1, lado: 'der' }))).toBe(true);
    expect(marquillaEnFranjaLateral(geo({ x: 0.2, cantidad: 2 }))).toBe(true);
  });
  test('X de 0.25" o más queda fuera de la franja', () => {
    expect(marquillaEnFranjaLateral(geo({ x: 0.25 }))).toBe(false);
    expect(marquillaEnFranjaLateral(geo({ x: 0.5, lado: 'der' }))).toBe(false);
  });
  test('con otra medida en cada lado', () => {
    expect(marquillaEnFranjaLateral(geo({ x: 0.3 }), 0.5, 0.25)).toBe(true);
    expect(marquillaEnFranjaLateral(geo({ x: 0 }), 0, 0.25)).toBe(false);
    expect(marquillaEnFranjaLateral(geo({ x: 0.3, lado: 'der' }), 0.25, 0.375)).toBe(true);
  });
});

describe('sin marquillas', () => {
  const sin: EntradaDieline = { ...atlantic, marquilla: { ...atlantic.marquilla, cantidad: 0 } };
  test('el plano no lleva marquillas', () => {
    const { geo, avisos } = calcularDieline(sin);
    expect(avisos).toEqual([]);
    expect(geo!.marquillas).toEqual([]);
  });
  test('sus medidas no cuentan: no hay aviso de marquilla fuera ni en la franja', () => {
    const { geo, avisos } = calcularDieline({ ...sin, marquilla: { ...sin.marquilla, x: 50, altura: 99 } });
    expect(avisos).toEqual([]);
    expect(marquillaEnFranjaLateral(geo!)).toBe(false);
  });
});

describe('botellas: la cara de arriba termina donde termina la botella', () => {
  // radio del cuerpo 1.25, radio de la tapa 0.55 → la tapa entra 0.7 en cada lado
  const conTapa: EntradaDieline = { ...atlantic, radioTapa: 0.55 };
  test('la cara de arriba se achica 2 × (radio − radio de la tapa); las medias tapas crecen lo mismo', () => {
    const base = calcularDieline(atlantic).geo!;
    const geo = calcularDieline(conTapa).geo!;
    expect(geo.caras[2].alto).toBeCloseTo(base.caras[2].alto - 1.4, 9);
    expect(geo.caras[0].alto).toBeCloseTo(base.caras[0].alto + 0.7, 9);
    expect(geo.caras[1].alto).toBe(base.caras[1].alto); // el costado sigue siendo el alto de la botella
    expect(geo.entraTapa).toBeCloseTo(0.7, 9);
    expect(base.entraTapa).toBe(0);
  });
  test('el largo del paquete (para elegir la manga) se acorta igual', () => {
    expect(paqueteLargo(4.6, 2.5, 2, 3, 'normal', 0.7)).toBeCloseTo(paqueteLargo(4.6, 2.5, 2, 3, 'normal') - 1.4, 9);
    expect(calcularDieline(conTapa).geo!.paqueteLargo).toBeCloseTo(
      calcularDieline(atlantic).geo!.paqueteLargo - 1.4,
      9,
    );
  });
});
