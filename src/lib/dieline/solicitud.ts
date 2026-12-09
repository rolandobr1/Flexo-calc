/**
 * Lectura de la "Solicitud de Producto" (PDF del sistema de ventas) para llenar el cajetín.
 * Trabaja sobre los textos de la página 1 con su posición (pdf.js); el PDF no sale de la máquina.
 * Sirve para las dos salidas conocidas del formulario: la del navegador y la de Access.
 * Cada dato se busca por su etiqueta: el valor está a su derecha en el mismo renglón o justo debajo.
 */
import type { DatosCajetin } from './cajetin';

/** Un texto de la página: x desde la izquierda, y desde arriba (pt), w = ancho. */
export interface TextoPdf {
  str: string;
  x: number;
  y: number;
  w: number;
}

export interface Solicitud {
  noSolicitud: string;
  razonSocial: string;
  noParte: string;
  sustrato: string;
  colorPigmento: string;
  calibre: string;
  diseno: string;
  observaciones: string;
  /** Impresión (Colores) 1–8. */
  colores: string[];
  /** Sección ROLLOS; null si viene vacía. */
  anchoRollo: number | null;
  distMarquillas: number | null;
  /** Sección FUNDAS; null si viene vacía. */
  anchoFunda: number | null;
  largoFunda: number | null;
  fuelle: number | null;
  lipFlap: string;
  /** Casillas de Impresión (null si el formulario no trae las casillas). */
  dosCaras: boolean | null;
  superficie: boolean | null;
  reverso: boolean | null;
  codigoBarras: string;
}

/** Etiquetas del formulario: nunca son el valor de otra etiqueta. */
const ETIQUETAS = [
  'Solicitud de Producto',
  'No. Cliente - Contacto',
  'L[ií]nea',
  'Raz[oó]n Social',
  'Contacto',
  'Tel[eé]fono',
  'E-mail',
  'Direcci[oó]n',
  'Uso',
  'Fecha Solicitud',
  'No. Solicitud',
  'Tipo',
  'Vendedor',
  'Piezas x Paleta:?',
  'No. Parte',
  'Descripci[oó]n de Parte',
  'Sustrato',
  'Densidad',
  'Pigmentado \\?',
  'Acuoso \\?',
  'Tratado \\?',
  'Color Pigmento',
  'Anexos',
  'Muestra',
  'Boceto',
  'O/C',
  'Estructura Laminaci[oó]n',
  'FUNDAS',
  'PH',
  'DieCut',
  'Adhesivo',
  'T_Shirt',
  'Otros',
  'Manteles',
  'Tipo Funda',
  'Ancho',
  'Largo',
  'Fuelle',
  'FF / FCL',
  'Lip/Flap',
  'Cant. Lip/Flap',
  'Sellados',
  'Lateral',
  'Fondo',
  'Vertical',
  'Calibre',
  'Dise[nñ]o',
  'Calibre Dise[nñ]o',
  'Perforadas',
  'Cant. Perforaciones',
  'Cant.',
  'Perforaciones',
  'Di[aá]metro',
  'Posici[oó]n con respecto a la boca',
  'Paq. Fardos',
  'Fundas Paq./Rollos',
  'Emp.',
  'Cajas',
  'Emp. Cajas',
  'Emp. Fardo',
  'Pre-sello',
  'Dist. Pre-sello',
  'ROLLOS',
  'Tipo Rollo',
  'L[aá]mina',
  'AB. 1 Lado',
  'L[aá]mina Doble',
  'Tubo',
  'FCL',
  'Perforados',
  'Micro-Perforado',
  'Dist. Marquillas',
  'Posici[oó]n Marquilla',
  'Funda en Rollos',
  'Imp. Contin[uú]a',
  'Embobinado',
  'Cant. Fds x',
  'Rollo',
  'Core',
  'Libras Rollo',
  'Di[aá]metro Rollo',
  'Rebobinado Final \\(Rebobinadora\\)',
  'No. Plano',
  'Req. Legal',
  'Impresi[oó]n \\(Colores\\)',
  'Impresi[oó]n',
  'Historial de Cambios',
  'Fecha',
  'Detalle',
  'Afecta placa',
  'Superficie',
  'Reverso',
  '1_Cara',
  '2_Caras',
  'C[oó]digo Barras',
  'Cod. Referencia',
  'Observaciones',
  'Ejecutivo Ventas',
  '[1-8]',
  '[☐☑✕]',
].map((e) => new RegExp(`^${e.replace(/\./g, '\\.')}$`, 'i'));

const esEtiqueta = (t: TextoPdf) => ETIQUETAS.some((r) => r.test(t.str.trim()));
const limpio = (s: string) => s.replace(/\s+/g, ' ').trim();

interface Zona {
  desde?: number;
  hasta?: number;
}

function etiqueta(items: TextoPdf[], patron: RegExp, zona: Zona = {}): TextoPdf | undefined {
  return items.find(
    (i) =>
      patron.test(i.str.trim()) &&
      (zona.desde === undefined || i.y > zona.desde) &&
      (zona.hasta === undefined || i.y < zona.hasta),
  );
}

/** Valor a la derecha (mismo renglón, cerca) o, si no hay, justo debajo de la etiqueta. */
function valorDe(
  items: TextoPdf[],
  e: TextoPdf | undefined,
  opciones: { hastaX?: number; abajo?: boolean } = {},
): string {
  if (!e) return '';
  const fin = e.x + e.w;
  const derecha = items
    .filter((i) => i !== e && Math.abs(i.y - e.y) < 4 && i.x >= fin - 1 && i.x < (opciones.hastaX ?? fin + 60))
    .sort((a, b) => a.x - b.x);
  const primero = derecha[0];
  if (primero && !esEtiqueta(primero)) return limpio(primero.str);
  if (opciones.abajo === false) return '';
  const debajo = items
    .filter((i) => i.y > e.y + 3 && i.y <= e.y + 22 && i.x >= e.x - 25 && i.x <= fin + 25)
    .sort((a, b) => a.y - b.y || Math.abs(a.x - e.x) - Math.abs(b.x - e.x));
  const v = debajo[0];
  return v && !esEtiqueta(v) ? limpio(v.str) : '';
}

const numero = (t: string): number | null => {
  const v = parseFloat(t.replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? v : null;
};

/** ¿La casilla (☑/☐) justo a la izquierda de la etiqueta está marcada? null si no hay casilla. */
function marcada(items: TextoPdf[], e: TextoPdf | undefined): boolean | null {
  if (!e) return null;
  const caja = items
    .filter((i) => /^[☑☐☒]$/.test(i.str.trim()) && Math.abs(i.y - e.y) < 3 && i.x < e.x && i.x >= e.x - 15)
    .sort((a, b) => b.x - a.x)[0];
  return caja ? caja.str.trim() !== '☐' : null;
}

export function leerSolicitud(items: TextoPdf[]): Solicitud {
  const v = (patron: RegExp, zona?: Zona) => valorDe(items, etiqueta(items, patron, zona));
  const yRollos = etiqueta(items, /^ROLLOS$/)?.y;
  const yFundas = etiqueta(items, /^FUNDAS$/)?.y;
  const rollos: Zona = { desde: yRollos };
  const fundas: Zona = { desde: yFundas, hasta: yRollos };
  // Calibre y diseño: los de ROLLOS si vienen; si no, los de FUNDAS.
  const deRolloOFunda = (patron: RegExp) => (yRollos !== undefined && v(patron, rollos)) || v(patron, fundas);

  const numeros = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
    items.find((i) => i.str.trim() === String(n) && (yRollos === undefined || i.y > yRollos)),
  );
  const colores = numeros.map((e, k) => {
    if (!e) return '';
    const otraColumna = k < 4 ? numeros[k + 4]?.x : undefined;
    return valorDe(items, e, { hastaX: otraColumna !== undefined ? otraColumna - 2 : e.x + 130, abajo: false });
  });

  return {
    noSolicitud: v(/^No\. Solicitud$/i),
    razonSocial: v(/^Raz[oó]n Social$/i),
    noParte: v(/^No\. Parte$/i),
    sustrato: v(/^Sustrato$/i),
    colorPigmento: v(/^Color Pigmento$/i),
    calibre: deRolloOFunda(/^Calibre$/i),
    diseno: deRolloOFunda(/^Dise[nñ]o$/i),
    observaciones: v(/^Observaciones$/i),
    colores,
    anchoRollo: yRollos === undefined ? null : numero(v(/^Ancho$/i, rollos)),
    distMarquillas: yRollos === undefined ? null : numero(v(/^Dist\. Marquillas$/i, rollos)),
    anchoFunda: yFundas === undefined ? null : numero(v(/^Ancho$/i, fundas)),
    largoFunda: yFundas === undefined ? null : numero(v(/^Largo$/i, fundas)),
    fuelle: yFundas === undefined ? null : numero(v(/^Fuelle$/i, fundas)),
    lipFlap: yFundas === undefined ? '' : v(/^Lip\/Flap$/i, fundas),
    dosCaras: marcada(items, etiqueta(items, /^2_Caras$/i)) ?? (marcada(items, etiqueta(items, /^1_Cara$/i)) ? false : null),
    superficie: marcada(items, etiqueta(items, /^Superficie$/i)),
    reverso: marcada(items, etiqueta(items, /^Reverso$/i)),
    codigoBarras: v(/^C[oó]digo Barras$/i),
  };
}

/** Abreviaturas que se usan en el cajetín; lo demás va en mayúsculas tal cual. */
function abreviar(t: string): string {
  if (/termo/i.test(t)) return 'TERMO';
  if (/^transparente$/i.test(t)) return 'TRANSP';
  return t.toUpperCase();
}

/** Campos del cajetín que salen de la solicitud (solo los que vienen con dato). */
export function datosDeSolicitud(s: Solicitud): DatosCajetin {
  const d: DatosCajetin = {
    cliente: s.razonSocial,
    empaque: s.diseno,
    codigo: s.noParte,
    material: s.sustrato && abreviar(s.sustrato),
    sustrato: s.colorPigmento && abreviar(s.colorPigmento),
    calibre: s.calibre,
    observaciones: s.observaciones,
    lipFlap: s.lipFlap,
    codigoBarras: s.codigoBarras,
    frente: s.superficie ? 'X' : '',
    reverso: s.reverso ? 'X' : '',
    caras: s.dosCaras === null ? '' : s.dosCaras ? '2' : '1',
  };
  s.colores.forEach((c, k) => {
    d[`color${(k + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`] = c;
  });
  return Object.fromEntries(Object.entries(d).filter(([, val]) => val)) as DatosCajetin;
}

export interface DiferenciaRollo {
  campo: 'ancho' | 'repeticion';
  solicitud: number;
  calculo: number;
}

/** Medidas del rollo de la solicitud que no coinciden con nuestro cálculo. */
export function compararRollo(s: Solicitud, calculo: { ancho: number; repeticion: number }): DiferenciaRollo[] {
  const out: DiferenciaRollo[] = [];
  if (s.anchoRollo !== null && Math.abs(s.anchoRollo - calculo.ancho) > 0.001)
    out.push({ campo: 'ancho', solicitud: s.anchoRollo, calculo: calculo.ancho });
  if (s.distMarquillas !== null && Math.abs(s.distMarquillas - calculo.repeticion) > 0.001)
    out.push({ campo: 'repeticion', solicitud: s.distMarquillas, calculo: calculo.repeticion });
  return out;
}
