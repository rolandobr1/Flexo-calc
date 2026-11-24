/**
 * Dibujo del plano en SVG (texto), en pulgadas. Puro: sin DOM.
 * Cada capa es un <g id="…"> seguido de un comentario <!--/id--> que marca su fin.
 */
import type { Geometria } from './calculo';
import { cotaLarga, pulgCorta, TEXTOS, type Idioma } from './textos';

/** Origen del contorno dentro del fragmento: deja lugar a las cotas de arriba y de la izquierda. */
const OX = 2.5;
const OY = 1.5;
/** Espacio a la derecha para la etiqueta de la marquilla, y abajo. */
const MARGEN_DER = 3;
const MARGEN_ABA = 0.5;

const NEGRO = '#231f20';
const MAGENTA = '#ec008c';
const VERDE = '#3d9a4b';
const FONDO = '#dedede';
const FUENTE = 'Helvetica, Arial, sans-serif';

const n = (v: number) => String(+v.toFixed(4));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function texto(x: number, y: number, t: string, tam: number, extra = ''): string {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${FUENTE}" font-size="${n(tam)}" ${extra}>${esc(t)}</text>`;
}

function linea(x1: number, y1: number, x2: number, y2: number, color: string, grosor: number, extra = ''): string {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="${n(grosor)}" ${extra}/>`;
}

/** Silueta de una lata de costado: cuerpo diámetro × alto y cuello hacia la tapa. */
function lata(x0: number, y0: number, d: number, h: number, cuelloArriba: boolean): string {
  const c = 0.06 * d;
  const hc = 0.1 * h;
  const pts = cuelloArriba
    ? [[x0 + c, y0], [x0 + d - c, y0], [x0 + d, y0 + hc], [x0 + d, y0 + h], [x0, y0 + h], [x0, y0 + hc]]
    : [[x0, y0], [x0 + d, y0], [x0 + d, y0 + h - hc], [x0 + d - c, y0 + h], [x0 + c, y0 + h], [x0, y0 + h - hc]];
  const dAttr = 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L') + ' Z';
  return `<path data-pieza="lata" d="${dAttr}" fill="#ffffff" fill-opacity="0.35" stroke="${NEGRO}" stroke-width="0.01"/>`;
}

function circulo(cx: number, cy: number, r: number): string {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="#ffffff" fill-opacity="0.35" stroke="${NEGRO}" stroke-width="0.01"/>`;
}

/** Cota vertical con marcas en los extremos y texto rotado. */
function cotaVertical(x: number, y0: number, y1: number, t: string, color: string, tam: number): string {
  const m = 0.08;
  return (
    linea(x, y0, x, y1, color, 0.01) +
    linea(x - m, y0, x + m, y0, color, 0.01) +
    linea(x - m, y1, x + m, y1, color, 0.01) +
    texto(x - 0.1, (y0 + y1) / 2, t, tam, `fill="${color}" text-anchor="middle" transform="rotate(-90 ${n(x - 0.1)} ${n((y0 + y1) / 2)})"`)
  );
}

function cotaHorizontal(y: number, x0: number, x1: number, t: string, tam: number): string {
  const m = 0.08;
  return (
    linea(x0, y, x1, y, NEGRO, 0.01) +
    linea(x0, y - m, x0, y + m, NEGRO, 0.01) +
    linea(x1, y - m, x1, y + m, NEGRO, 0.01) +
    texto((x0 + x1) / 2, y - 0.08, t, tam, `fill="${NEGRO}" text-anchor="middle"`)
  );
}

export function svgPlano(
  geo: Geometria,
  diametro: number,
  alto: number,
  columnas: number,
  filas: number,
  idioma: Idioma,
): { svg: string; ancho: number; alto: number } {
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
  // Corrimiento en cada media tapa: la de arriba sigue el patrón del fondo junto al costado 1;
  // la de abajo, junto al costado 2, donde las columnas pares quedan medio diámetro más lejos.
  const dyAbajo = (i: number) => (nested ? diametro / 2 - dy(i) : 0);
  for (let i = 0; i < columnas; i++) {
    const cx = xLata(i) + r;
    for (let k = 0; ; k++) {
      const cy = tapaArriba.y0 + tapaArriba.alto - r - dy(i) - k * diametro;
      if (cy + r <= tapaArriba.y0) break;
      piezas.push(circulo(cx, cy, r));
    }
    for (let k = 0; ; k++) {
      const cy = tapaAbajo.y0 + r + dyAbajo(i) + k * diametro;
      if (cy - r >= tapaAbajo.y0 + tapaAbajo.alto) break;
      piezas.push(circulo(cx, cy, r));
    }
    for (let j = 0; j < filas; j++) piezas.push(circulo(cx, fondo.y0 + r + dy(i) + j * diametro, r));
  }
  // Costados: cada silueta se pega a su columna del fondo. Arriba se corren las columnas impares
  // (empiezan medio diámetro más abajo); abajo, las pares (terminan medio diámetro antes).
  for (let i = 0; i < columnas; i++) {
    piezas.push(lata(xLata(i), costado1.y0 + dy(i), diametro, alto, true));
    piezas.push(lata(xLata(i), costado2.y0 - dyAbajo(i), diametro, alto, false));
  }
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

  // ---- Sin tinta (solapado de cada extremo) ----
  const s = geo.solapado;
  // Rayado con líneas reales (no una trama): las tramas de cuadritos hacen lento el PDF en los visores.
  const SEP = 0.12 * Math.SQRT2; // 0.12" entre líneas, medido en perpendicular a las diagonales a 45°
  const rayado = (y: number, id: string) => {
    let d = '';
    for (let x = -s; x < W; x += SEP) d += ` M${n(x)} ${n(y)} L${n(x + s)} ${n(y + s)}`;
    return (
      `<path data-pieza="rayado" d="${d.trim()}" fill="none" stroke="${VERDE}" stroke-width="0.012" ` +
      `stroke-dasharray="0.04 0.02" clip-path="url(#${id})"/>`
    );
  };
  const franja = (y: number, id: string) =>
    rayado(y, id) +
    texto(W / 2, y + s / 2 + 0.17, T.sinTinta, Math.min(0.5, s * 0.25, W * 0.06), `fill="${NEGRO}" text-anchor="middle"`);
  const sinTinta = `<g id="sin-tinta">${s > 0 ? franja(0, 'dl-franja-arriba') + franja(H - s, 'dl-franja-abajo') : ''}</g><!--/sin-tinta-->`;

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
    ? texto(W + 0.15, mq[0].y + mq[0].alto, `${T.marquilla} ${pulgCorta(mq[0].ancho)} × ${pulgCorta(mq[0].alto)} · X ${pulgCorta(distanciaX)} · ${textoY}`, 0.18, `fill="${NEGRO}"`)
    : '';
  const marquillas =
    `<g id="marquillas">` +
    mq.map((m) => `<rect x="${n(m.x)}" y="${n(m.y)}" width="${n(m.ancho)}" height="${n(m.alto)}" fill="#000000"/>`).join('') +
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

  const defs =
    `<defs>` +
    `<clipPath id="dl-clip"><rect x="0" y="0" width="${n(W)}" height="${n(H)}"/></clipPath>` +
    `<clipPath id="dl-franja-arriba"><rect x="0" y="0" width="${n(W)}" height="${n(s)}"/></clipPath>` +
    `<clipPath id="dl-franja-abajo"><rect x="0" y="${n(H - s)}" width="${n(W)}" height="${n(s)}"/></clipPath>` +
    `</defs>`;

  return {
    svg: `<g transform="translate(${n(OX)} ${n(OY)})">${defs}${dibujo}${sinTinta}${marquillas}${cotasG}</g>`,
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
): { svg: string; ancho: number; alto: number } {
  const ancho = Math.max(plano.ancho, cajetin.ancho);
  const alto = plano.alto + SEPARACION + cajetin.alto;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${n(ancho)}in" height="${n(alto)}in" viewBox="0 0 ${n(ancho)} ${n(alto)}">` +
    `<rect x="0" y="0" width="${n(ancho)}" height="${n(alto)}" fill="#ffffff"/>` +
    `<g transform="translate(${n((ancho - plano.ancho) / 2)} 0)">${plano.svg}</g>` +
    `<g id="cajetin" transform="translate(${n((ancho - cajetin.ancho) / 2)} ${n(plano.alto + SEPARACION)})">${cajetin.svg}</g><!--/cajetin-->` +
    `</svg>`;
  return { svg, ancho, alto };
}
