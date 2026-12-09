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
  | 'cliente'
  | 'empaque'
  | 'codigo'
  | 'material'
  | 'sustrato'
  | 'calibre'
  | 'lineatura'
  | 'fecha'
  | 'revNo'
  | 'revDesc'
  | 'observaciones'
  | 'realizadoPor'
  | 'anchoMaterial'
  | 'distancia'
  | 'maquina'
  | 'manga'
  | 'reps'
  | 'bandas'
  | 'dimensiones'
  | 'lipFlap'
  | 'fuelle'
  | 'planoNo'
  | 'caras'
  | 'juegos'
  | 'costo'
  | 'codigoBarras'
  | `color${N}`
  | `anilox${N}`;

export const CAMPOS: CampoCajetin[] = [
  'cliente',
  'empaque',
  'codigo',
  'material',
  'sustrato',
  'calibre',
  'lineatura',
  'fecha',
  'revNo',
  'revDesc',
  'observaciones',
  'realizadoPor',
  'anchoMaterial',
  'distancia',
  'maquina',
  'manga',
  'reps',
  'bandas',
  'dimensiones',
  'lipFlap',
  'fuelle',
  'planoNo',
  'caras',
  'juegos',
  'costo',
  'codigoBarras',
  ...COLORES_N.map((n) => `color${n}` as const),
  ...COLORES_N.map((n) => `anilox${n}` as const),
];

/**
 * Datos del cajetín: textos por casilla, más las marcas del check list (FRENTE/REVERSO: 'X' = marcada)
 * y la muestra de cada color (hex).
 */
export type DatosCajetin = Partial<Record<CampoCajetin | 'frente' | 'reverso' | `muestra${N}`, string>>;

/** Muestra de color reconocida por el nombre (colores de proceso); null si no se reconoce. */
export function colorDeNombre(nombre: string): string | null {
  const t = nombre.trim().toUpperCase();
  if (/^CYAN\b|^CIAN\b/.test(t)) return '#00aeef';
  if (/^MAGENTA\b/.test(t)) return '#ec008c';
  if (/^(AMARILLO|YELLOW)\b/.test(t)) return '#fff200';
  if (/^(NEGRO|BLACK)\b/.test(t)) return '#000000';
  if (/^(BLANCO|WHITE)\b/.test(t)) return '#ffffff';
  return null;
}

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
function construir(
  origen: [number, number],
  tamPt: [number, number],
  defs: Record<CampoCajetin, Def>,
  tapasPt: TapaPt[],
) {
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
    manga: { r: [1167.5, 1932, 14, 13.8], tam: 8 }, // celda CIL.: 1167–1182 (CARAS empieza en 1182)
    bandas: { r: [1206, 1932.8, 11, 10.7] },
    reps: { r: [1226, 1932.8, 11, 10.7] },
    caras: { r: [1186, 1932.8, 11, 10.7] },
    juegos: { r: [1249, 1932.8, 11, 10.7] },
    costo: { r: [1170, 1968, 92, 16], a: 'start' },
    lipFlap: { r: [655, 1890, 29, 9.4] },
    fuelle: { r: [692, 1890, 24, 9.4] },
    dimensiones: { r: [584, 1864.6, 138, 17.2] },
    planoNo: { r: [1199, 1832.5, 50, 13], a: 'start', color: ROJO, tam: 12.3 },
    codigoBarras: { r: [1433, 1999, 165, 24], a: 'start' },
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
    manga: { r: [1160.5, 1850, 13, 10.6], tam: 7 }, // celda CIL.: 1160–1174 (SIDE empieza en 1174)
    bandas: { r: [1199, 1849.4, 9.5, 10.6] },
    reps: { r: [1218.5, 1849.4, 9.5, 10.6] },
    caras: { r: [1178.3, 1849.4, 9.5, 10.6] },
    juegos: { r: [1239.8, 1849.4, 9.5, 10.6] },
    costo: { r: [1163, 1883, 90, 16], a: 'start' },
    lipFlap: { r: [656, 1805.5, 30, 10.8] },
    fuelle: { r: [691, 1805.5, 25, 10.8] },
    dimensiones: { r: [584, 1781.4, 138, 19.5] },
    planoNo: { r: [1195, 1751.5, 55, 13], a: 'start', color: ROJO, tam: 12.2 },
    codigoBarras: { r: [1430, 1914, 150, 24], a: 'start' },
    ...colores(760, 899, [1775.4, 1802.6, 1830.1, 1856.5]),
  },
  [
    [1016, 1914, 11, 13, 0.6], // X de "posición de marquilla" 5 de la referencia
    [750, 1932, 10.7, 12, 0.6], // X de "BACK"
  ],
);

/** Centro de las casillas FRENTE / REVERSO del check list, y cuadros de muestra de los colores (pulgadas). */
type Punto = { x: number; y: number };
type Cuadro = { x: number; y: number; ancho: number; alto: number };
function extras(
  origen: [number, number],
  marcas: { frente: [number, number]; reverso: [number, number] },
  x14: number,
  x58: number,
  filas: number[],
): { marcas: Record<'frente' | 'reverso', Punto>; muestras: Record<N, Cuadro> } {
  const [ox, oy] = origen;
  const p = ([x, y]: [number, number]): Punto => ({ x: (x - ox) / 72, y: (y - oy) / 72 });
  const muestras = {} as Record<N, Cuadro>;
  COLORES_N.forEach((k) => {
    const x = (k <= 4 ? x14 : x58) - 25 + 1.6;
    const yc = filas[(k - 1) % 4];
    muestras[k] = { x: (x - ox) / 72, y: (yc - 11.8 + 1.6 - oy) / 72, ancho: (21.6 - 3.2) / 72, alto: (23.5 - 3.2) / 72 };
  });
  return { marcas: { frente: p(marcas.frente), reverso: p(marcas.reverso) }, muestras };
}
const EXTRAS: Record<Idioma, ReturnType<typeof extras>> = {
  es: extras([170, 1815], { frente: [715.3, 2024.3], reverso: [756, 2024.3] }, 760, 902, [1858.5, 1886.2, 1914.4, 1940.5]),
  en: extras([180, 1730], { frente: [715.2, 1938.3], reverso: [755.3, 1938.3] }, 760, 899, [1775.4, 1802.6, 1830.1, 1856.5]),
};

/** X roja de una casilla marcada del check list. */
function marca(nombre: 'frente' | 'reverso', c: Punto): string {
  const r = 5 / 72;
  const a = `stroke="${ROJO}" stroke-width="${n(1.6 / 72)}" stroke-linecap="round"`;
  return (
    `<g data-marca="${nombre}"><line x1="${n(c.x - r)}" y1="${n(c.y - r)}" x2="${n(c.x + r)}" y2="${n(c.y + r)}" ${a}/>` +
    `<line x1="${n(c.x - r)}" y1="${n(c.y + r)}" x2="${n(c.x + r)}" y2="${n(c.y - r)}" ${a}/></g>`
  );
}

/** La fecha de arriba (junto a "Rev. No.") repite la fecha del trabajo con otro formato. */
const FECHA_ARRIBA: Record<Idioma, Casilla> = {
  es: {
    x: (1192 - 170) / 72,
    y: (1864.6 - 1815) / 72,
    ancho: 72 / 72,
    alto: 15.4 / 72,
    tam: 12.3 / 72,
    alinear: 'start',
    color: ROJO,
  },
  en: {
    x: (1178 - 180) / 72,
    y: (1782.4 - 1730) / 72,
    ancho: 75 / 72,
    alto: 15.2 / 72,
    tam: 12.2 / 72,
    alinear: 'start',
    color: ROJO,
  },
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
      (z) =>
        x >= z.x - HOLGURA && x <= z.x + z.ancho + HOLGURA && y >= z.y + z.alto * 0.15 && y <= z.y + z.alto + HOLGURA,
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
    ...COLORES_N.filter((k) => valores[`muestra${k}`]).map((k) => {
      const q = EXTRAS[idioma].muestras[k];
      return `<rect data-muestra="${k}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.ancho)}" height="${n(q.alto)}" fill="${esc(valores[`muestra${k}`]!)}"/>`;
    }),
    ...(['frente', 'reverso'] as const).filter((m) => valores[m]).map((m) => marca(m, EXTRAS[idioma].marcas[m])),
  ];
  return { svg: capas.join(''), ancho: p.ancho, alto: p.alto };
}
