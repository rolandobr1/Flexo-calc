import { ENVASES, type IdEnvase } from './envases';

/**
 * Contornos reales de envases, de pie y con el cuello arriba, en una caja de 1 × 1
 * (x de 0 a 1 = diámetro, y de 0 a 1 = alto). Solo comandos absolutos M, L, C y Z.
 */
const SILUETAS: Partial<Record<IdEnvase, string>> = {
  // public/CAN 330 ML.svg (Illustrator): contorno de la lata 330 ml sleek.
  'lata330-sleek':
    'M 0.8508 0.9857 C 0.6916 1.0053 0.3167 1.0041 0.1536 0.9861 C 0.1220 0.9826 0.1120 0.9732 0.1006 0.9609 C 0.0867 0.9461 0.0168 0.9349 0.0003 0.9123 L 0.0000 0.1276 C 0.0000 0.1159 0.0084 0.1070 0.0212 0.0978 L 0.0851 0.0515 C 0.0918 0.0465 0.0992 0.0377 0.0930 0.0324 C 0.0861 0.0266 0.0792 0.0225 0.0838 0.0158 C 0.0880 0.0098 0.0992 0.0062 0.1159 0.0056 C 0.2578 0.0008 0.3968 -0.0004 0.5399 0.0001 C 0.6579 0.0006 0.7714 0.0018 0.8879 0.0060 C 0.9015 0.0064 0.9123 0.0102 0.9163 0.0145 C 0.9274 0.0263 0.8899 0.0328 0.9185 0.0537 L 0.9747 0.0950 C 0.9865 0.1036 0.9999 0.1124 0.9999 0.1239 L 1.0000 0.9133 C 0.9785 0.9353 0.9119 0.9468 0.8998 0.9611 C 0.8900 0.9727 0.8808 0.9820 0.8507 0.9857 Z',
};

export function tieneSilueta(id: IdEnvase | '' | null | undefined): boolean {
  return !!id && id in SILUETAS;
}

/**
 * Lleva el contorno a la caja x0, y0, d × h del plano. Con el cuello abajo se voltea en y.
 * Devuelve null si el envase no tiene contorno propio.
 */
export function siluetaReal(
  id: IdEnvase | '' | null | undefined,
  x0: number,
  y0: number,
  d: number,
  h: number,
  cuelloArriba: boolean,
  fmt: (v: number) => string,
): string | null {
  const forma = id ? SILUETAS[id] : undefined;
  if (!forma) return null;
  let k = 0;
  return forma.replace(/-?\d*\.?\d+/g, (t) => {
    const v = Number(t);
    return fmt(k++ % 2 === 0 ? x0 + v * d : y0 + (cuelloArriba ? v : 1 - v) * h);
  });
}

// ---------------------------------------------------------------------------------------------
// Dibujos generados a la medida (los envases sin contorno propio).

/** Cómo se dibuja un envase en los costados. */
export type ClaseSilueta = 'lata' | 'pet' | 'longneck' | 'stubby' | 'galon' | 'galon-redondo';

/** Punto del perfil derecho: r = distancia al eje (0 … d/2), y = desde la tapa (0 … h), en pulgadas. */
type P = [r: number, y: number];
/** Tramo del perfil: recta hasta un punto, o curva con dos puntos de control. */
type Tramo = { a: P } | { c1: P; c2: P; a: P };

interface Perfil {
  inicio: P;
  tramos: Tramo[];
  /** Líneas de detalle horizontales: [y, r] (costura de la tapa, anillo del cuello…). */
  detalles: [number, number][];
  /** Hueco del asa (galones): caja a la derecha del eje, [r0, y0, r1, y1]. */
  asa?: [number, number, number, number];
}

const lim = (v: number, max: number) => Math.min(v, max);

function perfilLata(d: number, h: number): Perfil {
  const R = d / 2;
  const rt = 0.4 * d; // tapa 202 sobre cuerpo 211: ~80 % del diámetro
  const rc = 0.37 * d; // justo debajo de la costura, el cuello arranca un poco más angosto
  const hl = lim(0.08, 0.02 * h); // borde (costura) de la tapa
  const hn = lim(0.6, 0.12 * h); // cuello
  const hb = lim(0.42, 0.085 * h); // fondo con chaflán redondeado
  const rb = 0.33 * d;
  return {
    inicio: [rt, 0],
    tramos: [
      { a: [rt, hl] },
      { a: [rc, hl + 0.02] },
      { c1: [rc + 0.02 * d, hl + 0.55 * hn], c2: [R, hl + 0.45 * hn], a: [R, hl + hn] },
      { a: [R, h - hb] },
      { c1: [R, h - 0.45 * hb], c2: [rb + 0.35 * (R - rb), h - 0.05 * hb], a: [rb, h] },
    ],
    detalles: [
      [hl, rt],
      [hl + hn, R],
    ],
  };
}

function perfilPet(d: number, h: number): Perfil {
  const R = d / 2;
  const rTapa = 0.21 * d; // tapa 28 mm
  const rAnillo = 0.26 * d;
  const rCuello = 0.19 * d;
  const ch = lim(0.6, 0.075 * h); // tapa
  const ha = 0.07; // anillo
  const hc = lim(0.35, 0.045 * h); // cuello
  const ys0 = ch + ha + hc;
  const sh = 0.3 * h; // hombro en campana
  const hb = lim(0.6, 0.05 * h); // base petaloide
  return {
    inicio: [rTapa, 0],
    tramos: [
      { a: [rTapa, ch] },
      { a: [rAnillo, ch] },
      { a: [rAnillo, ch + ha] },
      { a: [rCuello, ch + ha] },
      { a: [rCuello, ys0] },
      { c1: [0.27 * d, ys0 + 0.3 * sh], c2: [R, ys0 + 0.45 * sh], a: [R, ys0 + sh] },
      { a: [R, h - hb] },
      { c1: [R, h - 0.3 * hb], c2: [0.44 * d, h], a: [0.36 * d, h] },
    ],
    detalles: [[0.35 * ch, rTapa]],
  };
}

function perfilVidrio(d: number, h: number, largo: boolean): Perfil {
  const R = d / 2;
  const rCorona = 0.22 * d;
  const rCuello = largo ? 0.2 * d : 0.23 * d;
  const ch = lim(0.3, 0.04 * h); // corona
  const yn = (largo ? 0.36 : 0.12) * h; // fin del cuello recto
  const sh = (largo ? 0.22 : 0.2) * h; // hombro
  const hb = lim(0.3, 0.04 * h);
  return {
    inicio: [rCorona, 0],
    tramos: [
      { a: [rCorona, ch] },
      { a: [rCuello, ch + 0.05] },
      { a: [rCuello * 1.1, yn] },
      { c1: [rCuello * 1.2, yn + 0.45 * sh], c2: [R, yn + 0.5 * sh], a: [R, yn + sh] },
      { a: [R, h - hb] },
      { c1: [R, h - 0.25 * hb], c2: [0.46 * d, h], a: [0.42 * d, h] },
    ],
    detalles: [[ch, rCorona]],
  };
}

/** Galón de HDPE con asa: tapa de 38 mm, cuello corto, hombro inclinado y asa en el hombro. */
function perfilGalon(d: number, h: number, cuadrado: boolean): Perfil {
  const R = d / 2;
  const rTapa = 0.75; // 38 mm
  const rCuello = 0.68;
  const ch = lim(0.7, 0.08 * h);
  const hc = lim(0.35, 0.04 * h);
  const ys0 = ch + hc;
  const sh = (cuadrado ? 0.3 : 0.26) * h; // hombro
  const hb = lim(0.5, 0.05 * h);
  return {
    inicio: [rTapa, 0],
    tramos: [
      { a: [rTapa, ch] },
      { a: [rCuello, ch] },
      { a: [rCuello, ys0] },
      cuadrado
        ? { c1: [rCuello + 0.15 * d, ys0 + 0.1 * sh], c2: [R, ys0 + 0.7 * sh], a: [R, ys0 + sh] }
        : { c1: [0.4 * d, ys0 + 0.05 * sh], c2: [R, ys0 + 0.45 * sh], a: [R, ys0 + sh] },
      { a: [R, h - hb] },
      { c1: [R, h - 0.3 * hb], c2: [0.47 * d, h], a: [0.42 * d, h] },
    ],
    detalles: [[0.3 * ch, rTapa]],
    // Asa: hueco a la derecha del cuello, a lo alto del hombro.
    asa: [rCuello + 0.12 * d, ys0 + 0.08 * sh, 0.43 * d, ys0 + 0.78 * sh],
  };
}

function perfil(clase: ClaseSilueta, d: number, h: number): Perfil {
  if (clase === 'galon') return perfilGalon(d, h, true);
  if (clase === 'galon-redondo') return perfilGalon(d, h, false);
  if (clase === 'pet') return perfilPet(d, h);
  if (clase === 'longneck') return perfilVidrio(d, h, true);
  if (clase === 'stubby') return perfilVidrio(d, h, false);
  return perfilLata(d, h);
}

/**
 * Contorno de un envase de pie con el cuello arriba, llevado a la caja x0, y0, d × h del plano.
 * Con el cuello abajo se voltea en y. Devuelve el contorno cerrado y líneas de detalle.
 */
export function contornoEnvase(
  clase: ClaseSilueta,
  x0: number,
  y0: number,
  d: number,
  h: number,
  cuelloArriba: boolean,
  fmt: (v: number) => string,
): { contorno: string; detalles: string[] } {
  const p = perfil(clase, d, h);
  const cx = x0 + d / 2;
  const Y = (y: number) => fmt(cuelloArriba ? y0 + y : y0 + h - y);
  const der = ([r, y]: P) => `${fmt(cx + r)} ${Y(y)}`;
  const izq = ([r, y]: P) => `${fmt(cx - r)} ${Y(y)}`;
  const partes = [`M ${der(p.inicio)}`];
  for (const t of p.tramos) partes.push('c1' in t ? `C ${der(t.c1)} ${der(t.c2)} ${der(t.a)}` : `L ${der(t.a)}`);
  // Vuelta por el lado izquierdo: los mismos tramos al revés y en espejo.
  const puntos = [p.inicio, ...p.tramos.map((t) => t.a)];
  partes.push(`L ${izq(puntos[puntos.length - 1])}`);
  for (let i = p.tramos.length - 1; i >= 0; i--) {
    const t = p.tramos[i];
    partes.push('c1' in t ? `C ${izq(t.c2)} ${izq(t.c1)} ${izq(puntos[i])}` : `L ${izq(puntos[i])}`);
  }
  partes.push('Z');
  const detalles = p.detalles.map(([y, r]) => `M ${izq([r, y])} L ${der([r, y])}`);
  if (p.asa) {
    // Hueco del asa: rectángulo de puntas redondeadas (dos rectas y dos medias curvas).
    const [r0, a0, r1, a1] = p.asa;
    const m = (r0 + r1) / 2;
    detalles.push(
      `M ${der([m, a0])} C ${der([r1, a0])} ${der([r1, a0])} ${der([r1, a0 + 0.25 * (a1 - a0)])} ` +
        `L ${der([r1, a1 - 0.25 * (a1 - a0)])} C ${der([r1, a1])} ${der([r1, a1])} ${der([m, a1])} ` +
        `C ${der([r0, a1])} ${der([r0, a1])} ${der([r0, a1 - 0.25 * (a1 - a0)])} ` +
        `L ${der([r0, a0 + 0.25 * (a1 - a0)])} C ${der([r0, a0])} ${der([r0, a0])} ${der([m, a0])} Z`,
    );
  }
  return { contorno: partes.join(' '), detalles };
}

/** Clase de dibujo para un envase del catálogo, o para "lata"/"botella" sin catálogo. */
export function claseDe(forma: string | null | undefined): ClaseSilueta {
  if (forma === 'botella') return 'pet';
  if (forma === 'galon') return 'galon';
  return ENVASES.find((e) => e.id === forma)?.clase ?? 'lata';
}

/** Radio de la tapa de una botella o galón (para la vista desde arriba); null en latas. */
export function radioTapa(clase: ClaseSilueta, d: number, h: number): number | null {
  return clase === 'lata' ? null : perfil(clase, d, h).inicio[0];
}
