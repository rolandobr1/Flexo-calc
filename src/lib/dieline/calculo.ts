/**
 * Cálculo del plano mecánico de un paquete de latas envuelto en película (una banda).
 * Puro, en pulgadas. x = a lo ancho del rollo, y = a lo largo de la repetición (desde arriba).
 */
export type AlineacionMarquilla = 'superior' | 'centro' | 'inferior';

export interface Marquilla {
  ancho: number;
  alto: number;
  cantidad: 1 | 2;
  lado: 'izq' | 'der';
  /** X: distancia desde su borde (izquierdo o derecho) hasta la marquilla. */
  x: number;
  /** Y: distancia desde el borde elegido en `alineacion` (no cuenta si está centrada). */
  altura: number;
  /** Superior: Y desde arriba · Centro: centrada en la repetición · Inferior: Y desde abajo. */
  alineacion: AlineacionMarquilla;
}

/** Normal: latas en filas y columnas rectas. Nested: columnas intercaladas (corridas medio diámetro). */
export type Acomodo = 'normal' | 'nested';

export interface EntradaDieline {
  diametro: number;
  alto: number;
  columnas: number;
  filas: number;
  lateral: number;
  solapado: number;
  repeticion: number;
  acomodo: Acomodo;
  marquilla: Marquilla;
  /** Ancho de rollo que ya trae definido el cliente: los laterales salen de él y `lateral` no cuenta. */
  anchoFijo?: number;
}

export type NombreCara = 'mediaTapa' | 'costado' | 'fondo';

export interface Cara {
  nombre: NombreCara;
  y0: number;
  alto: number;
}

export interface RectIn {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export interface Geometria {
  acomodo: Acomodo;
  ancho: number;
  paqueteAncho: number;
  lateral: number;
  paqueteLargo: number;
  repeticion: number;
  mediaTapa: number;
  /** 5 caras, de arriba hacia abajo. */
  caras: Cara[];
  solapado: number;
  marquillas: RectIn[];
  /** Cómo se ubicó la marquilla a lo largo, para la etiqueta del plano. */
  alineacionMarquilla: AlineacionMarquilla;
}

export type CodigoAviso =
  | 'dato-invalido'
  | 'media-tapa-chica'
  | 'marquilla-fuera'
  | 'ancho-chico'
  | 'sin-manga'
  | 'rep-cliente'
  | 'solapado-cliente'
  | 'una-fila';

export interface Aviso {
  codigo: CodigoAviso;
  bloquea: boolean;
  mensaje: string;
}

const AVISOS: Record<Exclude<CodigoAviso, 'sin-manga' | 'rep-cliente' | 'solapado-cliente' | 'una-fila'>, Aviso> = {
  'ancho-chico': { codigo: 'ancho-chico', bloquea: true, mensaje: 'El ancho de rollo del cliente es menor que el paquete.' },
  'dato-invalido': { codigo: 'dato-invalido', bloquea: true, mensaje: 'Faltan medidas o hay valores en cero.' },
  'media-tapa-chica': {
    codigo: 'media-tapa-chica',
    bloquea: true,
    mensaje: 'El solapado sin tinta ocupa toda la media tapa: elige una manga más grande.',
  },
  'marquilla-fuera': { codigo: 'marquilla-fuera', bloquea: true, mensaje: 'La marquilla queda fuera del rollo o de la repetición.' },
};

const PASO_NESTED = Math.sqrt(3) / 2;
/** Nested solo cambia algo con 2 columnas o más. */
const esNested = (columnas: number, acomodo: Acomodo) => acomodo === 'nested' && columnas >= 2;

/** Paquete a lo ancho: c·d, o d + (c − 1)·d·√3⁄2 con columnas intercaladas. */
export function anchoPaquete(diametro: number, columnas: number, acomodo: Acomodo): number {
  return esNested(columnas, acomodo) ? diametro + (columnas - 1) * diametro * PASO_NESTED : columnas * diametro;
}

/** Fondo = tapa (a lo largo): f·d, o f·d + d⁄2 con las columnas impares corridas medio diámetro. */
export function fondoPaquete(diametro: number, filas: number, columnas: number, acomodo: Acomodo): number {
  return filas * diametro + (esNested(columnas, acomodo) ? diametro / 2 : 0);
}

/** Largo que necesita el paquete: 2 costados + fondo + tapa. */
export function paqueteLargo(alto: number, diametro: number, filas: number, columnas = 1, acomodo: Acomodo = 'normal'): number {
  return 2 * alto + 2 * fondoPaquete(diametro, filas, columnas, acomodo);
}

const positivo = (v: number) => Number.isFinite(v) && v > 0;
const noNegativo = (v: number) => Number.isFinite(v) && v >= 0;

export function calcularDieline(e: EntradaDieline): { geo: Geometria | null; avisos: Aviso[] } {
  const m = e.marquilla;
  const validos =
    [e.diametro, e.alto, e.columnas, e.filas, e.repeticion, m.ancho, m.alto].every(positivo) &&
    (e.anchoFijo !== undefined ? positivo(e.anchoFijo) : noNegativo(e.lateral)) &&
    noNegativo(e.solapado) &&
    (m.alineacion === 'centro' || noNegativo(m.altura)) &&
    Number.isFinite(m.x);
  if (!validos) return { geo: null, avisos: [AVISOS['dato-invalido']] };

  const paqueteAncho = anchoPaquete(e.diametro, e.columnas, e.acomodo);
  if (e.anchoFijo !== undefined && e.anchoFijo < paqueteAncho) return { geo: null, avisos: [AVISOS['ancho-chico']] };
  const lateral = e.anchoFijo !== undefined ? (e.anchoFijo - paqueteAncho) / 2 : e.lateral;
  const ancho = paqueteAncho + 2 * lateral;
  const fondo = fondoPaquete(e.diametro, e.filas, e.columnas, e.acomodo);
  const mediaTapa = (e.repeticion - 2 * e.alto - fondo) / 2;

  const avisos: Aviso[] = [];
  if (mediaTapa <= e.solapado) avisos.push(AVISOS['media-tapa-chica']);
  const fuera =
    m.x < 0 ||
    m.x + m.ancho > ancho ||
    (m.alineacion === 'centro' ? m.alto > e.repeticion : m.altura + m.alto > e.repeticion) ||
    (m.cantidad === 2 && 2 * (m.x + m.ancho) > ancho);
  if (fuera) avisos.push(AVISOS['marquilla-fuera']);
  if (avisos.some((a) => a.bloquea)) return { geo: null, avisos };

  const altos: [NombreCara, number][] = [
    ['mediaTapa', mediaTapa],
    ['costado', e.alto],
    ['fondo', fondo],
    ['costado', e.alto],
    ['mediaTapa', mediaTapa],
  ];
  let y = 0;
  const caras = altos.map(([nombre, alto]) => {
    const c = { nombre, y0: y, alto };
    y += alto;
    return c;
  });

  const izq = m.x;
  const der = ancho - m.ancho - m.x;
  const xs = m.cantidad === 2 ? [izq, der] : [m.lado === 'izq' ? izq : der];
  const yMarquilla =
    m.alineacion === 'centro'
      ? (e.repeticion - m.alto) / 2
      : m.alineacion === 'inferior'
        ? e.repeticion - m.alto - m.altura
        : m.altura;
  const marquillas = xs.map((x) => ({ x, y: yMarquilla, ancho: m.ancho, alto: m.alto }));

  return {
    geo: {
      acomodo: e.acomodo,
      ancho,
      paqueteAncho,
      lateral,
      paqueteLargo: paqueteLargo(e.alto, e.diametro, e.filas, e.columnas, e.acomodo),
      repeticion: e.repeticion,
      mediaTapa,
      caras,
      solapado: e.solapado,
      marquillas,
      alineacionMarquilla: m.alineacion,
    },
    avisos,
  };
}
