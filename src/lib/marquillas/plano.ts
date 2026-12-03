/**
 * Plano de marquillas: el rollo (sin envases) repetido en el cilindro, con su marquilla en cada repetición.
 * Puro, en pulgadas. x = a lo ancho (todas las bandas), y = a lo largo del cilindro (desde arriba).
 */
import { MANGA_DATABASE } from '../costo';
import { desarrollosDisponibles } from '../dieline/manga';
import { FRANJA_LATERAL, type AlineacionMarquilla, type Marquilla } from '../dieline/calculo';
import {
  cotaHorizontal,
  cotaVertical,
  linea,
  MAGENTA,
  n,
  NEGRO,
  rayado,
  svgCuadricula,
  texto,
  type Cuadricula,
} from '../dieline/svg';
import { cotaLarga, pulgCorta, TEXTOS, type Idioma } from '../dieline/textos';
import { MM_POR_PULGADA } from '../unidades';

export interface OpcionMangaRep {
  manga: number;
  reps: number;
  /** Repetición de la tabla para esa manga y esas repeticiones. */
  desarrollo: number;
  /** |desarrollo − repetición pedida|. */
  diferencia: number;
}

/** Mangas de la tabla para una repetición: primero las exactas, luego por cercanía (menos repeticiones antes). */
export function opcionesMangaRepeticion(repeticion: number): OpcionMangaRep[] {
  if (!(Number.isFinite(repeticion) && repeticion > 0)) return [];
  const out: OpcionMangaRep[] = [];
  for (const item of MANGA_DATABASE) {
    item.rollos.forEach((desarrollo, i) => {
      const diferencia = Math.abs(desarrollo - repeticion);
      out.push({ manga: item.mm, reps: i + 1, desarrollo, diferencia: diferencia < 1e-6 ? 0 : diferencia });
    });
  }
  return out.sort((a, b) => a.diferencia - b.diferencia || a.reps - b.reps || a.manga - b.manga);
}

/** Las repeticiones de la tabla alrededor de una medida: hasta 2 por debajo, la exacta (si está) y hasta 2 por encima. */
export function repeticionesCercanas(repeticion: number): { abajo: number[]; exacta: number | null; arriba: number[] } {
  if (!(Number.isFinite(repeticion) && repeticion > 0)) return { abajo: [], exacta: null, arriba: [] };
  const lista = desarrollosDisponibles();
  const EPS = 1e-6;
  return {
    abajo: lista.filter((v) => v < repeticion - EPS).slice(-2),
    exacta: lista.find((v) => Math.abs(v - repeticion) < EPS) ?? null,
    arriba: lista.filter((v) => v > repeticion + EPS).slice(0, 2),
  };
}

export interface EntradaPlanoMarquillas {
  /** Ancho de un rollo (una banda). */
  ancho: number;
  /** Distancia entre marquillas (una repetición). */
  repeticion: number;
  bandas: number;
  /** Repeticiones a lo largo del cilindro. */
  reps: number;
  marquilla: Marquilla;
  /** Franja sin tinta de 0.25" en los bordes de cada rollo; solo si el usuario la pide. */
  franjaSinTinta?: boolean;
}

export interface RectMq {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export interface GeometriaMarquillas {
  ancho: number;
  repeticion: number;
  bandas: number;
  reps: number;
  anchoTotal: number;
  altoTotal: number;
  /** Por repetición (de arriba hacia abajo) y, dentro de ella, por banda y de izquierda a derecha. */
  marquillas: RectMq[];
  alineacion: AlineacionMarquilla;
  franjaSinTinta: boolean;
}

export type CodigoAvisoMq = 'dato-invalido' | 'marquilla-fuera' | 'marquilla-franja';

export interface AvisoMq {
  codigo: CodigoAvisoMq;
  bloquea: boolean;
  mensaje: string;
}

const positivo = (v: number) => Number.isFinite(v) && v > 0;
const noNegativo = (v: number) => Number.isFinite(v) && v >= 0;

export function calcularPlanoMarquillas(e: EntradaPlanoMarquillas): {
  geo: GeometriaMarquillas | null;
  avisos: AvisoMq[];
} {
  const m = e.marquilla;
  const conMq = m.cantidad > 0;
  const validos =
    positivo(e.ancho) &&
    positivo(e.repeticion) &&
    Number.isInteger(e.bandas) &&
    e.bandas >= 1 &&
    Number.isInteger(e.reps) &&
    e.reps >= 1 &&
    (!conMq ||
      (positivo(m.ancho) &&
        positivo(m.alto) &&
        Number.isFinite(m.x) &&
        (m.alineacion === 'centro' || noNegativo(m.altura))));
  if (!validos)
    return {
      geo: null,
      avisos: [{ codigo: 'dato-invalido', bloquea: true, mensaje: 'Faltan medidas o hay un valor inválido.' }],
    };

  const fuera =
    conMq &&
    (m.x < 0 ||
      m.x + m.ancho > e.ancho ||
      (m.alineacion === 'centro' ? m.alto > e.repeticion : m.altura + m.alto > e.repeticion) ||
      (m.cantidad === 2 && 2 * (m.x + m.ancho) > e.ancho));
  if (fuera)
    return {
      geo: null,
      avisos: [
        { codigo: 'marquilla-fuera', bloquea: true, mensaje: 'La marquilla se sale del rollo o de la repetición.' },
      ],
    };

  const avisos: AvisoMq[] = [];
  const franja = e.franjaSinTinta ?? false;
  if (franja && conMq && m.x < FRANJA_LATERAL - 1e-9)
    avisos.push({
      codigo: 'marquilla-franja',
      bloquea: false,
      mensaje: `La marquilla cae en la franja sin tinta del borde (${pulgCorta(FRANJA_LATERAL)}): ponla a X ${pulgCorta(FRANJA_LATERAL)} o más.`,
    });

  const izq = m.x;
  const der = e.ancho - m.ancho - m.x;
  const xs = !conMq ? [] : m.cantidad === 2 ? [izq, der] : [m.lado === 'izq' ? izq : der];
  const y0 =
    m.alineacion === 'centro'
      ? (e.repeticion - m.alto) / 2
      : m.alineacion === 'inferior'
        ? e.repeticion - m.alto - m.altura
        : m.altura;
  const marquillas: RectMq[] = [];
  for (let r = 0; r < e.reps; r++)
    for (let b = 0; b < e.bandas; b++)
      for (const x of xs)
        marquillas.push({ x: b * e.ancho + x, y: r * e.repeticion + y0, ancho: m.ancho, alto: m.alto });

  return {
    geo: {
      ancho: e.ancho,
      repeticion: e.repeticion,
      bandas: e.bandas,
      reps: e.reps,
      anchoTotal: e.bandas * e.ancho,
      altoTotal: e.reps * e.repeticion,
      marquillas,
      alineacion: m.alineacion,
      franjaSinTinta: franja,
    },
    avisos,
  };
}

/** Por defecto: cuadros de 0.25" dentro de las franjas sin tinta del borde. */
export function cuadriculaMarquillasPorDefecto(): Cuadricula {
  return { paso: 0.25, lados: FRANJA_LATERAL, arriba: 0.25, abajo: 0.25 };
}

/** Origen del plano dentro del fragmento (lugar para las cotas) y márgenes. */
const OX = 2.6;
const OY = 1.9;
const MARGEN_DER = 3;
const MARGEN_ABA = 0.5;

/** Plano de marquillas en SVG (fragmento en pulgadas, para svgHoja). */
export function svgPlanoMarquillas(
  geo: GeometriaMarquillas,
  idioma: Idioma,
  cuadricula: Cuadricula | null,
): { svg: string; ancho: number; alto: number } {
  const T = TEXTOS[idioma];
  const W = geo.anchoTotal;
  const H = geo.altoTotal;
  const A = geo.ancho;
  const R = geo.repeticion;
  const L = FRANJA_LATERAL;

  // ---- Dibujo: el rollo, las divisiones entre repeticiones y los bordes de banda ----
  const piezas: string[] = [];
  for (let r = 1; r < geo.reps; r++)
    piezas.push(linea(0, r * R, W, r * R, MAGENTA, 0.012, 'stroke-dasharray="0.15 0.08" data-pieza="division"'));
  for (let b = 1; b < geo.bandas; b++) piezas.push(linea(b * A, 0, b * A, H, NEGRO, 0.015, 'data-pieza="banda"'));
  const dibujo =
    `<g id="dibujo">` +
    `<rect x="0" y="0" width="${n(W)}" height="${n(H)}" fill="#ffffff" stroke="${NEGRO}" stroke-width="0.015"/>` +
    piezas.join('') +
    `</g><!--/dibujo-->`;

  const cuadriculaG = svgCuadricula(W, H, cuadricula);

  // ---- Sin tinta: franjas en los dos bordes de cada rollo ----
  const clips: string[] = [];
  const franjas: string[] = [];
  for (let b = 0; geo.franjaSinTinta && b < geo.bandas; b++) {
    for (const [lado, x] of [
      ['izq', b * A],
      ['der', (b + 1) * A - L],
    ] as const) {
      const id = `mq-franja-${b}-${lado}`;
      clips.push(`<clipPath id="${id}"><rect x="${n(x)}" y="0" width="${n(L)}" height="${n(H)}"/></clipPath>`);
      franjas.push(rayado(x, 0, L, H, id));
    }
  }
  const sinTinta = `<g id="sin-tinta">${franjas.join('')}</g><!--/sin-tinta-->`;

  // ---- Marquillas ----
  const mq = geo.marquillas;
  const primera = mq[0];
  const distanciaX = primera ? Math.min(primera.x, A - primera.x - primera.ancho) : 0;
  // Etiqueta en renglones: nombre y tamaño en pulgadas y en mm (sin la ubicación).
  const mm = (v: number) => String(+(v * MM_POR_PULGADA).toFixed(2));
  const TAM_MQ = 0.3;
  const etiqueta = primera
    ? [
        T.marquilla,
        `${pulgCorta(primera.ancho)} × ${pulgCorta(primera.alto)}`,
        `${mm(primera.ancho)} × ${mm(primera.alto)} MM`,
      ]
        .map((t, i) =>
          texto(
            W + 0.2,
            primera.y + TAM_MQ + i * TAM_MQ * 1.3,
            t,
            TAM_MQ,
            `fill="${NEGRO}"${i === 0 ? ' font-weight="bold"' : ''}`,
          ),
        )
        .join('')
    : '';
  const marquillas =
    `<g id="marquillas">` +
    mq
      .map((m) => `<rect x="${n(m.x)}" y="${n(m.y)}" width="${n(m.ancho)}" height="${n(m.alto)}" fill="#000000"/>`)
      .join('') +
    etiqueta +
    `</g><!--/marquillas-->`;

  // ---- Cotas ----
  const cotas: string[] = [];
  for (let b = 0; b < geo.bandas; b++)
    cotas.push(cotaHorizontal(-0.45, b * A, (b + 1) * A, `${T.anchoRollo} ${cotaLarga(A)}`, Math.min(0.24, A * 0.03)));
  if (geo.bandas > 1) cotas.push(cotaHorizontal(-1.2, 0, W, `${T.anchoTotal} ${cotaLarga(W)}`, 0.28));
  // Cada repetición: nombre y medida en dos renglones, para que se lea aunque la repetición sea corta.
  const tamRep = Math.min(0.22, R * 0.055);
  for (let r = 0; r < geo.reps; r++) {
    const cy = (r + 0.5) * R;
    cotas.push(cotaVertical(-0.45, r * R, (r + 1) * R, T.distancia, NEGRO, tamRep));
    cotas.push(
      texto(
        -0.45 + tamRep + 0.02,
        cy,
        cotaLarga(R),
        tamRep,
        `fill="${NEGRO}" text-anchor="middle" transform="rotate(-90 ${n(-0.45 + tamRep + 0.02)} ${n(cy)})"`,
      ),
    );
  }
  cotas.push(cotaVertical(-1.4, 0, H, `${T.desarrollo} ${cotaLarga(H)}`, NEGRO, 0.3));
  const cotasG = `<g id="cotas">${cotas.join('')}</g><!--/cotas-->`;

  const defs = `<defs>${clips.join('')}</defs>`;
  return {
    svg: `<g transform="translate(${n(OX)} ${n(OY)})">${defs}${dibujo}${cuadriculaG}${sinTinta}${marquillas}${cotasG}</g>`,
    ancho: OX + W + MARGEN_DER,
    alto: OY + H + MARGEN_ABA,
  };
}
