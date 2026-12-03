/**
 * Dibujo del plano en SVG (texto), en pulgadas. Puro: sin DOM.
 * Cada capa es un <g id="…"> seguido de un comentario <!--/id--> que marca su fin.
 */
import { FRANJA_LATERAL, type Geometria } from './calculo';
import type { IdEnvase } from './envases';
import { claseDe, contornoEnvase, siluetaReal } from './siluetas';
import type { RectArea } from './areas';
import { cotaLarga, pulgCorta, TEXTOS, type Idioma } from './textos';

/** Origen del contorno dentro del fragmento: deja lugar a las cotas de arriba y de la izquierda. */
const OX = 2.5;
const OY = 1.5;
/** Espacio a la derecha para la etiqueta de la marquilla, y abajo. */
const MARGEN_DER = 3;
const MARGEN_ABA = 0.5;

export const NEGRO = '#231f20';
export const MAGENTA = '#ec008c';
export const VERDE = '#3d9a4b';
export const FONDO = '#dedede';
const FUENTE = 'Helvetica, Arial, sans-serif';

export const n = (v: number) => String(+v.toFixed(4));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function texto(x: number, y: number, t: string, tam: number, extra = ''): string {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${FUENTE}" font-size="${n(tam)}" ${extra}>${esc(t)}</text>`;
}

export function linea(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  grosor: number,
  extra = '',
): string {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="${n(grosor)}" ${extra}/>`;
}

/**
 * Envase de costado: el contorno real si lo tiene (siluetas.ts); si no, lata o botella dibujada a la medida
 * según su clase. `forma` = id del catálogo, o "lata"/"botella" para uno personalizado.
 */
function lata(x0: number, y0: number, d: number, h: number, cuelloArriba: boolean, forma?: string | null): string {
  const estilo = `fill="#ffffff" fill-opacity="0.35" stroke="${NEGRO}" stroke-width="0.01"`;
  const real = siluetaReal(forma as IdEnvase, x0, y0, d, h, cuelloArriba, n);
  if (real) return `<path data-pieza="lata" d="${real}" ${estilo}/>`;
  const { contorno, detalles } = contornoEnvase(claseDe(forma), x0, y0, d, h, cuelloArriba, n);
  return (
    `<path data-pieza="lata" d="${contorno}" ${estilo}/>` +
    detalles
      .map((l) => `<path data-pieza="detalle" d="${l}" fill="none" stroke="${NEGRO}" stroke-width="0.006"/>`)
      .join('')
  );
}

/** Huella del envase en tapas y fondo: cuadrado redondeado para galones cuadrados. */
function huellaCuadrada(cx: number, cy: number, r: number): string {
  return `<rect data-pieza="huella" x="${n(cx - r)}" y="${n(cy - r)}" width="${n(2 * r)}" height="${n(2 * r)}" rx="${n(0.12 * 2 * r)}" fill="#ffffff" fill-opacity="0.35" stroke="${NEGRO}" stroke-width="0.01"/>`;
}

function circulo(cx: number, cy: number, r: number): string {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#ffffff" fill-opacity="0.35" stroke="${NEGRO}" stroke-width="0.01"/>`;
}

/** Cota vertical con marcas en los extremos y texto rotado. */
export function cotaVertical(x: number, y0: number, y1: number, t: string, color: string, tam: number): string {
  const m = 0.08;
  return (
    linea(x, y0, x, y1, color, 0.01) +
    linea(x - m, y0, x + m, y0, color, 0.01) +
    linea(x - m, y1, x + m, y1, color, 0.01) +
    texto(
      x - 0.1,
      (y0 + y1) / 2,
      t,
      tam,
      `fill="${color}" text-anchor="middle" transform="rotate(-90 ${n(x - 0.1)} ${n((y0 + y1) / 2)})"`,
    )
  );
}

export function cotaHorizontal(y: number, x0: number, x1: number, t: string, tam: number): string {
  const m = 0.08;
  return (
    linea(x0, y, x1, y, NEGRO, 0.01) +
    linea(x0, y - m, x0, y + m, NEGRO, 0.01) +
    linea(x1, y - m, x1, y + m, NEGRO, 0.01) +
    texto((x0 + x1) / 2, y - 0.08, t, tam, `fill="${NEGRO}" text-anchor="middle"`)
  );
}

/** Rayado sin tinta: diagonales a 45° que cubren (x0, y0, ancho, alto), recortadas con su clipPath. */
export function rayado(x0: number, y0: number, an: number, al: number, id: string): string {
  // Líneas reales (no una trama): las tramas de cuadritos hacen lento el PDF en los visores.
  const SEP = 0.12 * Math.SQRT2; // 0.12" entre líneas, medido en perpendicular a las diagonales a 45°
  let d = '';
  for (let x = x0 - al; x < x0 + an; x += SEP) d += ` M${n(x)} ${n(y0)} L${n(x + al)} ${n(y0 + al)}`;
  return (
    `<path data-pieza="rayado" d="${d.trim()}" fill="none" stroke="${VERDE}" stroke-width="0.012" ` +
    `stroke-dasharray="0.04 0.02" clip-path="url(#${id})"/>`
  );
}

/** Capa de la cuadrícula de prueba (fondo blanco y cuadros negros) en un plano de W × H; '' si no cabe. */
export function svgCuadricula(W: number, H: number, c: Cuadricula | null): string {
  const zx0 = c ? c.lados : 0;
  const zy0 = c ? c.arriba : 0;
  const zx1 = c ? W - c.lados : 0;
  const zy1 = c ? H - c.abajo : 0;
  if (!c || !(c.paso > 0 && zx1 - zx0 > c.paso && zy1 - zy0 > c.paso)) return '';
  const lineas: string[] = [
    `<rect x="${n(zx0)}" y="${n(zy0)}" width="${n(zx1 - zx0)}" height="${n(zy1 - zy0)}" fill="#ffffff" stroke="#000000" stroke-width="0.008"/>`,
  ];
  for (let k = 1; zx0 + k * c.paso < zx1 - 1e-9; k++) {
    const x = zx0 + k * c.paso;
    lineas.push(linea(x, zy0, x, zy1, '#000000', 0.006));
  }
  for (let k = 1; zy0 + k * c.paso < zy1 - 1e-9; k++) {
    const y = zy0 + k * c.paso;
    lineas.push(linea(zx0, y, zx1, y, '#000000', 0.006));
  }
  return `<g id="cuadricula">${lineas.join('')}</g><!--/cuadricula-->`;
}

/** Cuadrícula de prueba: tamaño del cuadro y distancia de la zona a cada borde del plano (pulgadas). */
export interface Cuadricula {
  paso: number;
  lados: number;
  arriba: number;
  abajo: number;
}

/** Por defecto: cuadros de 0.25" dentro de las zonas sin tinta (franjas de los bordes y solapado arriba y abajo). */
export function cuadriculaPorDefecto(geo: Geometria): Cuadricula {
  return { paso: 0.25, lados: FRANJA_LATERAL, arriba: geo.solapado, abajo: geo.solapado };
}

export function svgPlano(
  geo: Geometria,
  diametro: number,
  alto: number,
  columnas: number,
  filas: number,
  idioma: Idioma,
  areas: RectArea[] = [],
  /** Envase con contorno real (siluetas.ts); sin él se dibuja la silueta simple. */
  forma: string | null = null,
  /** Cuadrícula de prueba; null = sin cuadrícula. */
  cuadricula: Cuadricula | null = null,
): { svg: string; ancho: number; alto: number } {
  const huella = claseDe(forma) === 'galon' ? huellaCuadrada : circulo;
  const T = TEXTOS[idioma];
  const W = geo.ancho;
  const H = geo.repeticion;
  const r = diametro / 2;
  // Nested: columnas a d·√3⁄2 y las impares corridas medio diámetro a lo largo.
  const nested = geo.acomodo === 'nested' && columnas >= 2;
  const paso = nested ? (diametro * Math.sqrt(3)) / 2 : diametro;
  const xLata = (i: number) => geo.lateral + i * paso;
  const dy = (i: number) => (nested && i % 2 === 1 ? diametro / 2 : 0);

  // ---- Dibujo ----
  const piezas: string[] = [];
  const [tapaArriba, costado1, fondo, costado2, tapaAbajo] = geo.caras;
  // Medias tapas: la fila pegada al costado y las siguientes hasta el borde (se recortan).
  // Cada columna es una fila continua de latas: los círculos de las medias tapas tocan su silueta del
  // costado. Arriba las columnas impares bajan medio diámetro; abajo, las pares suben medio diámetro.
  const dyAbajo = (i: number) => (nested ? diametro / 2 - dy(i) : 0);
  // Botellas y galones: la cara de arriba termina donde termina la botella (geo.entraTapa). Allí cada envase
  // se ve desde arriba como el círculo del cuerpo, que pasa al costado, y el de su tapa, tangente al doblez.
  const entra = geo.entraTapa;
  const rTapa = entra > 0 ? r - entra : null;
  for (let i = 0; i < columnas; i++) {
    const cx = xLata(i) + r;
    for (let k = 0; ; k++) {
      const cy = tapaArriba.y0 + tapaArriba.alto - r + dy(i) - k * diametro;
      if (cy + r <= tapaArriba.y0) break;
      piezas.push(huella(cx, cy, r));
    }
    for (let k = 0; ; k++) {
      const cy = tapaAbajo.y0 + r - dyAbajo(i) + k * diametro;
      if (cy - r >= tapaAbajo.y0 + tapaAbajo.alto) break;
      piezas.push(huella(cx, cy, r));
    }
    for (let j = 0; j < filas; j++) piezas.push(huella(cx, fondo.y0 + r - entra + dy(i) + j * diametro, r));
  }
  const tapasArriba: string[] = [];
  if (rTapa !== null) {
    for (let i = 0; i < columnas; i++)
      for (let j = 0; j < filas; j++)
        tapasArriba.push(
          `<circle data-pieza="tapa" cx="${n(xLata(i) + r)}" cy="${n(fondo.y0 + r - entra + dy(i) + j * diametro)}" r="${n(rTapa)}" fill="none" stroke="${NEGRO}" stroke-width="0.008"/>`,
        );
  }
  // Costados: cada silueta se pega a su columna del fondo. Arriba se corren las columnas impares
  // (empiezan medio diámetro más abajo); abajo, las pares (terminan medio diámetro antes).
  for (let i = 0; i < columnas; i++) {
    // El fondo de cada lata apunta a su área no imprimible (arriba en el costado 1, abajo en el 2).
    piezas.push(lata(xLata(i), costado1.y0 + dy(i), diametro, alto, false, forma));
    piezas.push(lata(xLata(i), costado2.y0 - dyAbajo(i), diametro, alto, true, forma));
  }
  piezas.push(...tapasArriba);
  const divisiones = geo.caras.slice(1).map((c) => linea(0, c.y0, W, c.y0, NEGRO, 0.012));
  const bordes = [geo.lateral, geo.lateral + geo.paqueteAncho].map((x) =>
    linea(x, 0, x, H, MAGENTA, 0.012, 'stroke-dasharray="0.15 0.1"'),
  );
  const dibujo =
    `<g id="dibujo">` +
    `<rect x="0" y="0" width="${n(W)}" height="${n(H)}" fill="${FONDO}" stroke="${NEGRO}" stroke-width="0.015"/>` +
    `<g clip-path="url(#dl-clip)">${piezas.join('')}</g>` +
    divisiones.join('') +
    bordes.join('') +
    `</g><!--/dibujo-->`;

  // ---- Cuadrícula de prueba: fondo blanco y líneas negras dentro de las zonas sin tinta ----
  const cuadriculaG = svgCuadricula(W, H, cuadricula);

  // ---- Sin tinta (solapado de cada extremo) ----
  const s = geo.solapado;
  const diagonales = rayado;
  const franja = (y: number, id: string) =>
    diagonales(0, y, W, s, id) +
    texto(
      W / 2,
      y + s / 2 + 0.17,
      T.sinTinta,
      Math.min(0.5, s * 0.25, W * 0.06),
      `fill="${NEGRO}" text-anchor="middle"`,
    );
  // Franjas sin tinta en los bordes del rollo, de arriba abajo, dentro del lateral.
  const L = FRANJA_LATERAL;
  const laterales = diagonales(0, 0, L, H, 'dl-franja-izq') + diagonales(W - L, 0, L, H, 'dl-franja-der');
  const sinTinta = `<g id="sin-tinta">${s > 0 ? franja(0, 'dl-franja-arriba') + franja(H - s, 'dl-franja-abajo') : ''}${laterales}</g><!--/sin-tinta-->`;

  // ---- Marquillas ----
  const mq = geo.marquillas;
  // X se muestra desde el borde más cercano (izquierdo o derecho), igual que se escribe.
  const distanciaX = mq.length ? Math.min(mq[0].x, W - mq[0].x - mq[0].ancho) : 0;
  const textoY = !mq.length
    ? ''
    : geo.alineacionMarquilla === 'centro'
      ? T.centrada
      : geo.alineacionMarquilla === 'inferior'
        ? `Y ${pulgCorta(H - mq[0].y - mq[0].alto)} ${T.desdeAbajo}`
        : `Y ${pulgCorta(mq[0].y)}`;
  const etiquetaMq = mq.length
    ? texto(
        W + 0.15,
        mq[0].y + mq[0].alto,
        `${T.marquilla} ${pulgCorta(mq[0].ancho)} × ${pulgCorta(mq[0].alto)} · X ${pulgCorta(distanciaX)} · ${textoY}`,
        0.18,
        `fill="${NEGRO}"`,
      )
    : '';
  const marquillas =
    `<g id="marquillas">` +
    mq
      .map((m) => `<rect x="${n(m.x)}" y="${n(m.y)}" width="${n(m.ancho)}" height="${n(m.alto)}" fill="#000000"/>`)
      .join('') +
    etiquetaMq +
    `</g><!--/marquillas-->`;

  // ---- Cotas ----
  const cotas: string[] = [];
  cotas.push(cotaHorizontal(-1.0, 0, W, `${T.anchoRollo} ${cotaLarga(W)}`, 0.28));
  let x = 0;
  for (const tramo of [geo.lateral, geo.paqueteAncho, geo.lateral]) {
    if (tramo > 0) cotas.push(cotaHorizontal(-0.35, x, x + tramo, pulgCorta(tramo), 0.2));
    x += tramo;
  }
  cotas.push(cotaVertical(-2.0, 0, H, `${T.distancia} ${cotaLarga(H)}`, NEGRO, 0.32));
  for (const c of geo.caras) cotas.push(cotaVertical(-1.0, c.y0, c.y0 + c.alto, pulgCorta(c.alto), NEGRO, 0.2));
  if (s > 0) {
    cotas.push(cotaVertical(-0.35, 0, s, pulgCorta(s), MAGENTA, 0.18));
    cotas.push(cotaVertical(-0.35, H - s, H, pulgCorta(s), MAGENTA, 0.18));
  }
  const cotasG = `<g id="cotas">${cotas.join('')}</g><!--/cotas-->`;

  // ---- Áreas críticas de impresión (rectángulo blanco, contorno magenta, nombre y medida) ----
  const medida = (v: number) => (Number.isInteger(+v.toFixed(4)) ? `${+v.toFixed(4)}”` : pulgCorta(v));
  const areasG =
    `<g id="areas">` +
    areas
      .map((a) => {
        const cx = a.x + a.ancho / 2;
        const cy = a.y + a.alto / 2;
        const tam = Math.max(0.08, Math.min(0.32, a.alto * 0.18, a.ancho / (a.nombre.length * 0.62)));
        const textos =
          texto(cx, cy - tam * 0.25, a.nombre, tam, `fill="${MAGENTA}" text-anchor="middle"`) +
          texto(
            cx,
            cy + tam * 1.05,
            `${medida(a.ancho)} x ${medida(a.alto)}`,
            tam,
            `fill="${MAGENTA}" text-anchor="middle"`,
          );
        return (
          `<rect x="${n(a.x)}" y="${n(a.y)}" width="${n(a.ancho)}" height="${n(a.alto)}" fill="#ffffff" fill-opacity="0.85" stroke="${MAGENTA}" stroke-width="0.012"/>` +
          (a.girado ? `<g transform="rotate(180 ${n(cx)} ${n(cy)})">${textos}</g>` : textos)
        );
      })
      .join('') +
    `</g><!--/areas-->`;

  const defs =
    `<defs>` +
    `<clipPath id="dl-clip"><rect x="0" y="0" width="${n(W)}" height="${n(H)}"/></clipPath>` +
    `<clipPath id="dl-franja-arriba"><rect x="0" y="0" width="${n(W)}" height="${n(s)}"/></clipPath>` +
    `<clipPath id="dl-franja-abajo"><rect x="0" y="${n(H - s)}" width="${n(W)}" height="${n(s)}"/></clipPath>` +
    `<clipPath id="dl-franja-izq"><rect x="0" y="0" width="${n(FRANJA_LATERAL)}" height="${n(H)}"/></clipPath>` +
    `<clipPath id="dl-franja-der"><rect x="${n(W - FRANJA_LATERAL)}" y="0" width="${n(FRANJA_LATERAL)}" height="${n(H)}"/></clipPath>` +
    `</defs>`;

  return {
    svg: `<g transform="translate(${n(OX)} ${n(OY)})">${defs}${dibujo}${cuadriculaG}${areasG}${sinTinta}${marquillas}${cotasG}</g>`,
    ancho: OX + W + MARGEN_DER,
    alto: OY + H + MARGEN_ABA,
  };
}

/** Separación entre el dibujo y el cajetín, en pulgadas. */
const SEPARACION = 0.5;

/**
 * Hoja completa: el plano arriba y el cajetín debajo, ambos centrados.
 * Devuelve el SVG con tamaño físico (pulgadas) y el tamaño de la hoja.
 */
export function svgHoja(
  plano: { svg: string; ancho: number; alto: number },
  cajetin: { svg: string; ancho: number; alto: number },
  /** ajustarCajetin: el cajetín se escala para ocupar todo el ancho de la página. */
  opciones: { ajustarCajetin?: boolean } = {},
): { svg: string; ancho: number; alto: number } {
  const escala = opciones.ajustarCajetin ? plano.ancho / cajetin.ancho : 1;
  const cajAncho = cajetin.ancho * escala;
  const cajAlto = cajetin.alto * escala;
  const ancho = Math.max(plano.ancho, cajAncho);
  const alto = plano.alto + SEPARACION + cajAlto;
  const escalaTxt = escala !== 1 ? ` scale(${n(escala)})` : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${n(ancho)}in" height="${n(alto)}in" viewBox="0 0 ${n(ancho)} ${n(alto)}">` +
    `<rect x="0" y="0" width="${n(ancho)}" height="${n(alto)}" fill="#ffffff"/>` +
    `<g transform="translate(${n((ancho - plano.ancho) / 2)} 0)">${plano.svg}</g>` +
    `<g id="cajetin" transform="translate(${n((ancho - cajAncho) / 2)} ${n(plano.alto + SEPARACION)})${escalaTxt}">${cajetin.svg}</g><!--/cajetin-->` +
    `</svg>`;
  return { svg, ancho, alto };
}
