/**
 * Plano de la calculadora: datos del cajetín calculados (dimensiones, especificaciones, costo) y el
 * plano cuando el arte es la imagen de la funda montada.
 */
import type { DatosFunda } from '../components/PasoFunda';
import type { ArteCargado } from '../services/cargarArte';
import type { DimIn, RectPx } from './medicion';
import { colorDeNombre, type DatosCajetin } from './dieline/cajetin';

/** Pulgadas para el cajetín: al menos un decimal ("18.0”"), sin ceros de más ("12.125”"). */
export function medidaCajetin(v: number): string {
  const t = String(+v.toFixed(3));
  return `${t.includes('.') ? t : `${t}.0`}”`;
}

const fechaHoy = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;

type N = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/**
 * Cajetín de la calculadora: lo escrito (o traído de la solicitud) más lo que se calcula:
 * dimensiones o ancho de material, fuelle, manga, caras, bandas, repeticiones, juegos y costo de placas.
 */
export function datosCajetinCalculadora(
  datos: DatosFunda,
  cajetin: DatosCajetin,
  opcion: { manga: number; bands: number; reps: number; costoTotal: number },
  hoy: Date = new Date(),
): DatosCajetin {
  const ancho = parseFloat(datos.medidaManga);
  const largo = parseFloat(datos.largo);
  const fuelle = parseFloat(datos.fuelle) || 0;
  const bolsa = datos.tipo === 'funda' && datos.largoEs === 'bolsa';
  const n = Math.min(8, parseInt(datos.colores) || 0);

  const d: DatosCajetin = {};
  // Lo escrito, sin los colores (van abajo, solo los que se usan).
  for (const [k, v] of Object.entries(cajetin)) if (v && !/^(color|muestra|anilox)\d$/.test(k)) d[k as keyof DatosCajetin] = v;
  for (let k = 1; k <= n; k++) {
    const i = k as N;
    const nombre = cajetin[`color${i}`]?.trim();
    if (nombre) d[`color${i}`] = nombre;
    const muestra = cajetin[`muestra${i}`] || (nombre ? colorDeNombre(nombre) : null);
    if (muestra) d[`muestra${i}`] = muestra;
    if (cajetin[`anilox${i}`]) d[`anilox${i}`] = cajetin[`anilox${i}`];
  }

  if (datos.tipo === 'funda') {
    d.dimensiones = `${medidaCajetin(ancho)} x ${medidaCajetin(largo)}`;
    d.fuelle = bolsa && fuelle > 0 ? `${String(+fuelle.toFixed(3))}”` : 'N/A';
  } else {
    d.anchoMaterial = `${String(+largo.toFixed(3))}”`;
    d.distancia = String(+ancho.toFixed(3));
  }
  d.lipFlap = cajetin.lipFlap || 'N/A';
  d.fecha = cajetin.fecha || fechaHoy(hoy);
  d.manga = String(opcion.manga);
  d.caras = bolsa && datos.dorsoImpreso ? '2' : '1';
  d.bandas = String(opcion.bands);
  d.reps = String(opcion.reps);
  d.juegos = cajetin.juegos || '1';
  d.costo = `US$ ${opcion.costoTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return d;
}

const num = (v: number) => String(+v.toFixed(4));

/**
 * Plano del montaje de la funda: la imagen recortada al marco, a escala real (pulgadas), con su contorno
 * y las cotas totales a lo largo (arriba) y alrededor (izquierda).
 */
export function svgPlanoMontaje(
  arte: ArteCargado,
  marcoPx: RectPx,
  marcoIn: DimIn,
  horizontalEsX: boolean,
): { svg: string; ancho: number; alto: number } {
  const wPx = Math.abs(marcoPx.der - marcoPx.izq);
  const hPx = Math.abs(marcoPx.aba - marcoPx.arr);
  // anchoIn es el eje X del producto: en la imagen es el horizontal solo si horizontalEsX.
  const W = horizontalEsX ? marcoIn.anchoIn : marcoIn.altoIn;
  const H = horizontalEsX ? marcoIn.altoIn : marcoIn.anchoIn;
  const sx = W / wPx;
  const sy = H / hPx;
  const izq = Math.min(marcoPx.izq, marcoPx.der);
  const arr = Math.min(marcoPx.arr, marcoPx.aba);
  const fs = Math.max(W, H) * 0.018;
  const padL = fs * 3.2;
  const padT = fs * 3.2;
  const pad = fs;
  const trazo = Math.max(W, H) / 900;
  const linea = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}" stroke="#404040" stroke-width="${num(trazo)}"/>`;
  const yC = -fs * 1.6;
  const xC = -fs * 1.6;
  const svg =
    `<g transform="translate(${num(padL)} ${num(padT)})">` +
    `<defs><clipPath id="marco-funda"><rect x="0" y="0" width="${num(W)}" height="${num(H)}"/></clipPath></defs>` +
    `<rect x="0" y="0" width="${num(W)}" height="${num(H)}" fill="#ffffff"/>` +
    `<g clip-path="url(#marco-funda)"><image xlink:href="${arte.dataUrl}" href="${arte.dataUrl}" x="${num(-izq * sx)}" y="${num(-arr * sy)}" ` +
    `width="${num(arte.anchoPx * sx)}" height="${num(arte.altoPx * sy)}" preserveAspectRatio="none"/></g>` +
    `<rect x="0" y="0" width="${num(W)}" height="${num(H)}" fill="none" stroke="#000000" stroke-width="${num(trazo * 1.5)}"/>` +
    linea(0, yC, W, yC) +
    linea(0, yC - fs * 0.35, 0, yC + fs * 0.35) +
    linea(W, yC - fs * 0.35, W, yC + fs * 0.35) +
    `<text data-cota="x" x="${num(W / 2)}" y="${num(yC - fs * 0.35)}" font-size="${num(fs * 1.05)}" font-family="Helvetica, Arial, sans-serif" font-weight="700" text-anchor="middle" fill="#262626">${medidaCajetin(W)}</text>` +
    linea(xC, 0, xC, H) +
    linea(xC - fs * 0.35, 0, xC + fs * 0.35, 0) +
    linea(xC - fs * 0.35, H, xC + fs * 0.35, H) +
    `<text data-cota="y" x="0" y="0" transform="translate(${num(xC - fs * 0.35)} ${num(H / 2)}) rotate(-90)" font-size="${num(fs * 1.05)}" font-family="Helvetica, Arial, sans-serif" font-weight="700" text-anchor="middle" fill="#262626">${medidaCajetin(H)}</text>` +
    `</g>`;
  return { svg, ancho: padL + W + pad, alto: padT + H + pad };
}
