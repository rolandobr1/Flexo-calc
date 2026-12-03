/**
 * Cajetín del plano: plantilla vectorial de Multiform (extraída de los planos de referencia con
 * scripts/extraer-cajetin.py) + los datos del trabajo escritos en sus casillas.
 * Los datos de la referencia se tapan con un rectángulo blanco por casilla.
 */
import plantillaEs from '../../assets/dieline/cajetin-es.svg?raw';
import plantillaEn from '../../assets/dieline/cajetin-en.svg?raw';
import type { Idioma } from './textos';

const COLORES_N = [1, 2, 3, 4, 5, 6, 7, 8] as const;
type N = (typeof COLORES_N)[number];

export type CampoCajetin =
  | 'cliente' | 'empaque' | 'codigo' | 'material' | 'sustrato' | 'calibre' | 'lineatura' | 'fecha'
  | 'revNo' | 'revDesc' | 'observaciones' | 'realizadoPor' | 'anchoMaterial' | 'distancia'
  | 'maquina' | 'manga' | 'reps' | 'bandas' | `color${N}` | `anilox${N}`;

export const CAMPOS: CampoCajetin[] = [
  'cliente', 'empaque', 'codigo', 'material', 'sustrato', 'calibre', 'lineatura', 'fecha', 'revNo', 'revDesc',
  'observaciones', 'realizadoPor', 'anchoMaterial', 'distancia', 'maquina', 'manga', 'reps', 'bandas',
  ...COLORES_N.map((n) => `color${n}` as const),
  ...COLORES_N.map((n) => `anilox${n}` as const),
];

export type DatosCajetin = Partial<Record<CampoCajetin, string>>;

/** En pulgadas, relativa a la esquina superior izquierda de la plantilla. */
export interface Casilla {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  tam: number;
  alinear: 'start' | 'middle';
  color?: string;
  /** Texto fijo antes del dato (p. ej. "ANCHO DE MATERIAL "). */
  prefijo?: string;
  /** El valor de la plantilla queda (no se tapa ni se escribe), p. ej. la máquina. */
  fija?: boolean;
}

/** Rectángulo blanco sobre una marca de la referencia; con `borde` (grosor en pulgadas) redibuja el cuadro que la contenía. */
export interface Tapa {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  borde?: number;
  /** Cuánto sobra la tapa alrededor del cuadro redibujado (pulgadas). */
  margen?: number;
}

interface Plantilla {
  svg: string;
  ancho: number;
  alto: number;
  casillas: Record<CampoCajetin, Casilla>;
  /** Marcas del trabajo de referencia que se tapan aunque no tengan dato (checks, "NO PRINT ZONE"). */
  tapas: Tapa[];
}

const AZUL = '#1a66b5';
const ROJO = '#ee253c';
const FUENTE = 'Helvetica, Arial, sans-serif';

type Pt = [x: number, y: number, w: number, h: number];
/** Con borde: [x, y, w, h] es el contorno exterior del cuadro, y la tapa sobra 1 pt alrededor. */
type TapaPt = [x: number, y: number, w: number, h: number, borde?: number];
const SOBRA_PT = 1;
type Def = { r: Pt; a?: 'start' | 'middle'; color?: string; prefijo?: string; fija?: boolean; tam?: number };

/** Convierte una casilla en puntos de la página original a pulgadas relativas al recorte. */
function construir(origen: [number, number], tamPt: [number, number], defs: Record<CampoCajetin, Def>, tapasPt: TapaPt[]) {
  const [ox, oy] = origen;
  const casillas = {} as Record<CampoCajetin, Casilla>;
  for (const campo of CAMPOS) {
    const d = defs[campo];
    const [x, y, w, h] = d.r;
    casillas[campo] = {
      x: (x - ox) / 72,
      y: (y - oy) / 72,
      ancho: w / 72,
      alto: h / 72,
      tam: (d.tam ?? h * 0.8) / 72,
      alinear: d.a ?? 'middle',
      color: d.color,
      prefijo: d.prefijo,
      fija: d.fija,
    };
  }
  const tapas: Tapa[] = tapasPt.map(([x, y, w, h, b]) => {
    const m = b ? SOBRA_PT : 0;
    return {
      x: (x - m - ox) / 72,
      y: (y - m - oy) / 72,
      ancho: (w + 2 * m) / 72,
      alto: (h + 2 * m) / 72,
      ...(b ? { borde: b / 72, margen: m / 72 } : {}),
    };
  });
  return { ancho: tamPt[0] / 72, alto: tamPt[1] / 72, casillas, tapas };
}

/** Casillas de color (1–4 a la izquierda, 5–8 a la derecha) y su anilox, por filas; x es el borde derecho del cuadro de muestra. */
function colores(x14: number, x58: number, filas: number[]): Record<`color${N}` | `anilox${N}`, Def> {
  const out = {} as Record<`color${N}` | `anilox${N}`, Def>;
  COLORES_N.forEach((n) => {
    const x = n <= 4 ? x14 : x58;
    const yc = filas[(n - 1) % 4];
    out[`color${n}`] = { r: [x, yc - 7, 64, 14], a: 'start', tam: 9 };
    out[`anilox${n}`] = { r: [x + 68, yc - 7, 32, 14], a: 'middle', tam: 9 };
  });
  return out;
}

const ES = construir(
  [170, 1815],
  [1460, 285],
  {
    cliente: { r: [584, 1834, 138, 11.5] },
    empaque: { r: [584, 1849, 138, 15] },
    anchoMaterial: { r: [596, 1864.6, 104, 8.4], prefijo: 'ANCHO DE MATERIAL ' },
    distancia: { r: [588, 1872.6, 117, 9.2], prefijo: 'DISTANCIA ENTRE MARQUILLA ' },
    fecha: { r: [569, 1889, 42, 9.6], a: 'start' },
    material: { r: [616, 1890, 36, 9.4] },
    sustrato: { r: [590, 1903, 38, 10.8] },
    calibre: { r: [652, 1906, 34, 10] },
    lineatura: { r: [690, 1906, 32, 10] },
    codigo: { r: [488, 1907, 76, 26], a: 'start' },
    observaciones: { r: [433, 1950, 128, 22], a: 'start', tam: 8 },
    realizadoPor: { r: [772, 1958.2, 220, 12.2], a: 'start', color: AZUL },
    revDesc: { r: [300, 1878.4, 85, 16.6], color: AZUL },
    revNo: { r: [1196, 1849, 24, 15.8], a: 'start', color: ROJO },
    maquina: { r: [1215, 1905.4, 46, 15], fija: true },
    manga: { r: [1165, 1932, 26, 13.8] }, // celda CIL.: 1160.7–1191.4
    bandas: { r: [1206, 1932.8, 11, 10.7] },
    reps: { r: [1226, 1932.8, 11, 10.7] },
    ...colores(760, 902, [1858.5, 1886.2, 1914.4, 1940.5]),
  },
  [
    [758, 1847, 98, 23], // "NO PRINT ZONE" del color 1 de la referencia
    [735, 1846.7, 21.6, 23.5, 1.1], // su raya: se tapa el cuadro de muestra y se redibuja
  ],
);

const EN = construir(
  [180, 1730],
  [1435, 280],
  {
    cliente: { r: [584, 1751, 138, 13] },
    empaque: { r: [584, 1765, 138, 16] },
    anchoMaterial: { r: [600, 1781.4, 106, 10.4], prefijo: 'ROLL WIDTH ' },
    distancia: { r: [586, 1790.5, 126, 10.4], prefijo: 'DISTANCE BETWEEN REPETITION ' },
    fecha: { r: [571, 1805.5, 43, 9.8], a: 'start' },
    material: { r: [616, 1805.5, 37, 10.8] },
    sustrato: { r: [594, 1820, 34, 10.7] },
    calibre: { r: [652, 1823, 34, 10] },
    lineatura: { r: [690, 1823, 32, 10] },
    codigo: { r: [476, 1822, 89, 30.5], a: 'start' },
    observaciones: { r: [438, 1864, 124, 26], a: 'start', tam: 8 },
    realizadoPor: { r: [772, 1874.8, 220, 11.6], a: 'start', color: AZUL },
    revDesc: { r: [300, 1795.3, 85, 16.8], color: AZUL },
    revNo: { r: [1188, 1767, 26, 15.4], a: 'start', color: ROJO },
    maquina: { r: [1206, 1821.9, 46, 15], fija: true },
    manga: { r: [1157, 1850, 26, 10.6] }, // celda CIL.: 1152.5–1183.7
    bandas: { r: [1199, 1849.4, 9.5, 10.6] },
    reps: { r: [1218.5, 1849.4, 9.5, 10.6] },
    ...colores(760, 899, [1775.4, 1802.6, 1830.1, 1856.5]),
  },
  [
    [1016, 1914, 11, 13, 0.6], // X de "posición de marquilla" 5 de la referencia
    [750, 1932, 10.7, 12, 0.6], // X de "BACK"
  ],
);

/** La fecha de arriba (junto a "Rev. No.") repite la fecha del trabajo con otro formato. */
const FECHA_ARRIBA: Record<Idioma, Casilla> = {
  es: { x: (1192 - 170) / 72, y: (1864.6 - 1815) / 72, ancho: 72 / 72, alto: 15.4 / 72, tam: 12.3 / 72, alinear: 'start', color: ROJO },
  en: { x: (1178 - 180) / 72, y: (1782.4 - 1730) / 72, ancho: 75 / 72, alto: 15.2 / 72, tam: 12.2 / 72, alinear: 'start', color: ROJO },
};

export const PLANTILLAS: Record<Idioma, Plantilla> = {
  es: { svg: plantillaEs, ...ES },
  en: { svg: plantillaEn, ...EN },
};

const MINIMO = 0.6;

/** Ancho aproximado de un carácter de Helvetica, en ems (por clase de carácter, algo holgado). */
function anchoLetra(c: string): number {
  if (c === ' ') return 0.28;
  if (/[MW]/.test(c)) return 0.85;
  if (/[A-Z0-9ÁÉÍÓÚÑ]/.test(c)) return 0.7;
  if (/[ijlft.,:;'!|]/.test(c)) return 0.3;
  if (/[mw]/.test(c)) return 0.8;
  return 0.56;
}

/** Ancho estimado del texto en las unidades de `tam`. */
export function anchoTexto(texto: string, tam: number): number {
  let ems = 0;
  for (const c of texto) ems += anchoLetra(c);
  return ems * tam;
}

export function ajustarTexto(texto: string, casilla: Casilla): { texto: string; tam: number } {
  const limite = casilla.ancho + 1e-9;
  if (anchoTexto(texto, casilla.tam) <= limite) return { texto, tam: casilla.tam };
  const tamMin = casilla.tam * MINIMO;
  const tamNecesario = casilla.ancho / anchoTexto(texto, 1);
  if (tamNecesario >= tamMin) return { texto, tam: tamNecesario };
  let corto = texto;
  while (corto.length > 1 && anchoTexto(corto.trimEnd() + '…', tamMin) > limite) corto = corto.slice(0, -1);
  return { texto: corto.trimEnd() + '…', tam: tamMin };
}

const n = (v: number) => String(+v.toFixed(4));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function escribir(c: Casilla, valor: string): string {
  if (!valor) return '';
  const { texto, tam } = ajustarTexto((c.prefijo ?? '') + valor, c);
  const x = c.alinear === 'middle' ? c.x + c.ancho / 2 : c.x;
  const y = c.y + c.alto / 2 + tam * 0.36;
  return (
    `<text x="${n(x)}" y="${n(y)}" font-family="${FUENTE}" font-size="${n(tam)}" fill="${c.color ?? '#231f20'}"` +
    `${c.alinear === 'middle' ? ' text-anchor="middle"' : ''}>${esc(texto)}</text>`
  );
}

function tapa(t: Tapa): string {
  // Sin borde: sus letras ya se quitaron de la plantilla (quitarLetras).
  if (!t.borde) return '';
  const blanco = `<rect x="${n(t.x)}" y="${n(t.y)}" width="${n(t.ancho)}" height="${n(t.alto)}" data-tapa="fondo" fill="#ffffff"/>`;
  const m = (t.margen ?? 0) + t.borde / 2;
  return (
    blanco +
    `<rect x="${n(t.x + m)}" y="${n(t.y + m)}" width="${n(t.ancho - 2 * m)}" height="${n(t.alto - 2 * m)}" data-tapa="borde" fill="none" stroke="#231f20" stroke-width="${n(t.borde)}"/>`
  );
}

/**
 * Contenido de la plantilla listo para meter en la hoja: sin la etiqueta <svg> (sus prefijos de espacio de
 * nombres no existen en la hoja), sin <metadata> (p. ej. un manifiesto C2PA agregado al copiar el archivo) y
 * sin elementos ni atributos con prefijo distinto de xlink. Un prefijo sin declarar hace inválido el SVG y
 * el PDF sale en blanco.
 */
export function limpiarPlantilla(svg: string): string {
  return svg
    .replace(/^\uFEFF?\s*<\?xml[^>]*>\s*/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg\b[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<metadata\b[\s\S]*?<\/metadata>/g, '')
    .replace(/<metadata\b[^>]*\/>/g, '')
    .replace(/<((?!xlink:)[a-zA-Z][\w-]*):[\w.-]+\b[^>]*\/>/g, '')
    .replace(/<((?!xlink:)[a-zA-Z][\w-]*):([\w.-]+)\b[^>]*>[\s\S]*?<\/\1:\2>/g, '')
    .replace(/\s+(?!xlink:)[a-zA-Z][\w-]*:[\w.-]+="[^"]*"/g, '');
}

/**
 * Cada letra de la plantilla viene como <use> de un glifo en <defs>. svg2pdf lo convierte en una figura
 * reutilizable con relleno + un contorno invisible (opacidad 0), y algunos programas (p. ej. Illustrator)
 * aplican esa opacidad a toda la letra, que desaparece. Aquí cada letra pasa a ser un <path> con solo relleno.
 */
export function inlinarLetras(svg: string): string {
  const glifos = new Map<string, string>();
  const sinDefs = svg.replace(/<path id="(font_[\w]+)" d="([^"]*)"\s*\/>/g, (_, id: string, d: string) => {
    glifos.set(id, d);
    return '';
  });
  return sinDefs.replace(
    /<use data-text="([^"]*)" xlink:href="#(font_[\w]+)" transform="([^"]*)" fill="([^"]*)"\s*\/>/g,
    (todo, letra: string, id: string, transform: string, fill: string) => {
      const d = glifos.get(id);
      return d === undefined
        ? todo
        : `<path data-letra="${letra}" transform="${transform}" fill="${fill}" stroke="none" d="${d}"/>`;
    },
  );
}

type Zona = { x: number; y: number; ancho: number; alto: number };
const HOLGURA = 1.5 / 72;

/**
 * Quita las letras de los datos de la referencia (las que empiezan dentro de una zona, en pulgadas)
 * en vez de taparlas con blanco: así no se tapan las líneas del cajetín.
 */
export function quitarLetras(svg: string, zonas: Zona[]): string {
  return svg.replace(/<path data-letra="[^"]*" transform="matrix\(([^)]*)\)"[^>]*\/>/g, (todo, m: string) => {
    const v = m.split(',').map(Number);
    const x = v[4] / 72;
    const y = v[5] / 72;
    // La línea base del dato va en la parte de abajo de su casilla; las etiquetas impresas ("Fecha:", "Calibre:")
    // quedan arriba, así que no se tocan.
    const dentro = zonas.some(
      (z) => x >= z.x - HOLGURA && x <= z.x + z.ancho + HOLGURA && y >= z.y + z.alto * 0.15 && y <= z.y + z.alto + HOLGURA,
    );
    return dentro ? '' : todo;
  });
}

/** Plantilla lista para la hoja (se prepara una sola vez por idioma): sin los datos de la referencia. */
const preparadas: Partial<Record<Idioma, string>> = {};
function plantillaLista(idioma: Idioma): string {
  const p = PLANTILLAS[idioma];
  const zonas: Zona[] = [
    ...Object.values(p.casillas).filter((c) => !c.fija),
    FECHA_ARRIBA[idioma],
    ...p.tapas.filter((t) => !t.borde),
  ];
  return (preparadas[idioma] ??= quitarLetras(inlinarLetras(limpiarPlantilla(p.svg)), zonas));
}

/** Convierte "21-10-2026" en "21/10/2026" para la fecha de arriba. */
const conBarras = (f: string) => f.replace(/-/g, '/');

export function svgCajetin(datos: DatosCajetin, idioma: Idioma): { svg: string; ancho: number; alto: number } {
  const p = PLANTILLAS[idioma];
  const valores: DatosCajetin = { ...datos, revDesc: datos.revDesc || (idioma === 'es' ? 'NUEVO' : 'NEW') };
  const base = plantillaLista(idioma);
  const capas = [
    `<g transform="scale(${n(1 / 72)})">${base}</g>`,
    ...p.tapas.map(tapa),
    ...CAMPOS.filter((c) => !p.casillas[c].fija).map((c) => escribir(p.casillas[c], valores[c] ?? '')),
    escribir(FECHA_ARRIBA[idioma], valores.fecha ? conBarras(valores.fecha) : ''),
  ];
  return { svg: capas.join(''), ancho: p.ancho, alto: p.alto };
}
