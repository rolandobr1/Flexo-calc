import { ENVASES, type IdEnvase } from './envases';

/** Dibujo real de un envase: contorno en una caja de 1 × 1 y radio de su tapa en fracciones del diámetro. */
interface Dibujo {
  /** De pie y con el cuello arriba; x de 0 a 1 = diámetro, y de 0 a 1 = alto. Solo M, L, C y Z absolutos. */
  contorno: string;
  /** Radio de la tapa vista desde arriba ÷ diámetro (null en latas). */
  tapa: number | null;
  /** Base vista desde abajo (galones cuadrados), en una caja de 1 × 1. */
  base?: string;
}

const DIBUJOS = {
  // public/CAN 330 ML.svg (Illustrator): lata 330 ml sleek.
  lataSleek: {
    contorno:
      'M 0.8508 0.9857 C 0.6916 1.0053 0.3167 1.0041 0.1536 0.9861 C 0.1220 0.9826 0.1120 0.9732 0.1006 0.9609 C 0.0867 0.9461 0.0168 0.9349 0.0003 0.9123 L 0.0000 0.1276 C 0.0000 0.1159 0.0084 0.1070 0.0212 0.0978 L 0.0851 0.0515 C 0.0918 0.0465 0.0992 0.0377 0.0930 0.0324 C 0.0861 0.0266 0.0792 0.0225 0.0838 0.0158 C 0.0880 0.0098 0.0992 0.0062 0.1159 0.0056 C 0.2578 0.0008 0.3968 -0.0004 0.5399 0.0001 C 0.6579 0.0006 0.7714 0.0018 0.8879 0.0060 C 0.9015 0.0064 0.9123 0.0102 0.9163 0.0145 C 0.9274 0.0263 0.8899 0.0328 0.9185 0.0537 L 0.9747 0.0950 C 0.9865 0.1036 0.9999 0.1124 0.9999 0.1239 L 1.0000 0.9133 C 0.9785 0.9353 0.9119 0.9468 0.8998 0.9611 C 0.8900 0.9727 0.8808 0.9820 0.8507 0.9857 Z',
    tapa: null,
  },
  // botella_plastica.svg (Illustrator): botella PET de 20 oz con agarre.
  petPlastica: {
    contorno:
      'M 0.5046 0.0000 L 0.6699 0.0000 L 0.6699 0.0450 L 0.6929 0.0447 L 0.6929 0.0508 L 0.6845 0.0513 L 0.6845 0.0582 L 0.6783 0.0582 L 0.6783 0.0712 L 0.7243 0.0712 L 0.7243 0.0770 L 0.6791 0.0770 L 0.6776 0.1026 C 0.6796 0.1379 0.8200 0.1796 0.9485 0.2474 C 0.9842 0.2662 0.9944 0.2865 0.9944 0.2982 C 0.9944 0.3098 0.9791 0.3109 0.9791 0.3109 L 0.9791 0.3421 C 0.9684 0.3448 0.9654 0.3490 0.9654 0.3490 L 0.9807 0.3569 L 0.9807 0.4998 L 0.9654 0.5072 L 0.9838 0.5136 L 0.9838 0.5469 C 1.0006 0.5543 0.9975 0.5850 0.9746 0.6035 C 0.9516 0.6221 0.9302 0.6686 0.9409 0.6940 C 0.9517 0.7194 1.0129 0.8184 0.9976 0.8824 C 0.9823 0.9465 0.9272 0.9824 0.9027 0.9899 C 0.8782 0.9973 0.8200 0.9999 0.7679 0.9994 C 0.7159 0.9988 0.6546 0.9983 0.6424 0.9973 C 0.6301 0.9962 0.5934 0.9909 0.5934 0.9909 C 0.5490 0.9994 0.5221 1.0004 0.5000 0.9999 C 0.4790 1.0002 0.4510 0.9994 0.4066 0.9909 C 0.4066 0.9909 0.3699 0.9962 0.3576 0.9973 C 0.3454 0.9983 0.2841 0.9988 0.2321 0.9994 C 0.1800 0.9999 0.1218 0.9973 0.0973 0.9899 C 0.0728 0.9824 0.0177 0.9465 0.0024 0.8824 C -0.0129 0.8184 0.0483 0.7194 0.0591 0.6940 C 0.0698 0.6686 0.0483 0.6221 0.0254 0.6035 C 0.0024 0.5850 -0.0006 0.5543 0.0162 0.5469 L 0.0162 0.5136 L 0.0346 0.5072 L 0.0193 0.4998 L 0.0193 0.3569 C 0.0193 0.3569 0.0346 0.3490 0.0346 0.3490 C 0.0346 0.3490 0.0316 0.3448 0.0208 0.3421 L 0.0208 0.3109 C 0.0208 0.3109 0.0056 0.3098 0.0056 0.2982 C 0.0056 0.2865 0.0157 0.2662 0.0515 0.2474 C 0.1801 0.1796 0.3204 0.1379 0.3224 0.1026 L 0.3209 0.0770 L 0.2757 0.0770 L 0.2757 0.0712 L 0.3216 0.0712 L 0.3216 0.0582 L 0.3155 0.0582 L 0.3155 0.0513 L 0.3071 0.0508 L 0.3071 0.0447 L 0.3301 0.0450 L 0.3301 0.0000 L 0.5046 0.0000 Z',
    tapa: 0.1699,
  },
  // plastica_cuello_alargado.svg (Illustrator): botella PET de cuello alargado y base de pétalos.
  petCuelloAlargado: {
    contorno:
      'M 0.9888 0.6108 C 0.9888 0.6108 1.0110 0.5674 0.9928 0.5400 C 0.9766 0.5156 0.8839 0.3355 0.7518 0.2385 C 0.7518 0.2385 0.6945 0.0892 0.6967 0.0806 L 0.7055 0.0817 L 0.7562 0.0790 L 0.7554 0.0737 L 0.7422 0.0733 L 0.7341 0.0572 C 0.7341 0.0572 0.7407 0.0508 0.7304 0.0486 C 0.7304 0.0486 0.7238 0.0468 0.7253 0.0457 C 0.7267 0.0445 0.7319 0.0423 0.7311 0.0408 C 0.7304 0.0392 0.7274 0.0135 0.7274 0.0135 C 0.7274 0.0135 0.7385 -0.0021 0.4999 0.0002 C 0.2614 -0.0021 0.2724 0.0135 0.2724 0.0135 C 0.2724 0.0135 0.2695 0.0392 0.2687 0.0408 C 0.2679 0.0423 0.2731 0.0445 0.2746 0.0457 C 0.2760 0.0468 0.2694 0.0486 0.2694 0.0486 C 0.2592 0.0508 0.2657 0.0572 0.2657 0.0572 L 0.2576 0.0733 L 0.2444 0.0737 L 0.2437 0.0790 L 0.2943 0.0817 L 0.3031 0.0806 C 0.3053 0.0892 0.2481 0.2385 0.2481 0.2385 C 0.1161 0.3355 0.0234 0.5156 0.0072 0.5400 C -0.0110 0.5674 0.0112 0.6108 0.0112 0.6108 L 0.0104 0.6282 L 0.0012 0.8543 C 0.0178 0.9417 0.0667 0.9626 0.1130 0.9776 C 0.1337 0.9843 0.1666 0.9875 0.1986 0.9859 C 0.2830 0.9816 0.3472 0.9680 0.3472 0.9680 C 0.3553 0.9756 0.3898 0.9905 0.3898 0.9905 C 0.4159 1.0005 0.4822 1.0004 0.5109 0.9998 C 0.5327 1.0004 0.5838 1.0005 0.6100 0.9905 C 0.6100 0.9905 0.6445 0.9756 0.6525 0.9680 C 0.6525 0.9680 0.7167 0.9816 0.8012 0.9859 C 0.8332 0.9875 0.8661 0.9843 0.8868 0.9776 C 0.9330 0.9626 0.9820 0.9418 0.9986 0.8543 L 0.9894 0.6282 L 0.9886 0.6108 Z',
    tapa: 0.2309,
  },
  // galon.svg (Illustrator): galón con asa; de costado (cuerpo, tapa, anillo y asa) y su base cuadrada.
  galon: {
    contorno:
      'M 0.9199 1.0000 C 1.0077 0.9794 0.9978 0.9263 1.0000 0.9075 L 0.9978 0.3469 C 0.9956 0.2939 0.9737 0.2836 0.9429 0.2619 C 0.8606 0.2054 0.6270 0.1028 0.6270 0.1028 L 0.3730 0.1028 C 0.3730 0.1028 0.1394 0.2054 0.0571 0.2619 C 0.0322 0.2794 0.0131 0.2895 0.0055 0.3209 C 0.0038 0.3283 0.0026 0.3368 0.0022 0.3470 L 0.0000 0.9075 C 0.0022 0.9264 -0.0077 0.9795 0.0801 1.0000 L 0.9199 1.0000 Z M 0.3652 0.0000 L 0.6343 0.0000 L 0.6343 0.1034 L 0.3652 0.1034 Z M 0.3425 0.0569 L 0.6565 0.0569 L 0.6565 0.0642 L 0.3425 0.0642 Z M 0.3418 0.1169 C 0.3012 0.1072 0.2689 0.1503 0.2689 0.1503 L 0.2151 0.1757 C 0.2151 0.1757 0.2361 0.1426 0.2513 0.1255 C 0.2809 0.0921 0.3336 0.0943 0.3723 0.1034 L 0.3418 0.1169 Z',
    tapa: 0.157,
    base: 'M 1.0000 0.5000 C 1.0000 0.6739 0.9775 0.7664 0.9775 0.7664 C 0.9697 0.8104 0.9352 0.8415 0.8916 0.8852 C 0.8250 0.9518 0.7981 0.9618 0.7684 0.9718 C 0.7684 0.9718 0.6639 1.0000 0.5000 1.0000 C 0.3361 1.0000 0.2316 0.9718 0.2316 0.9718 C 0.2019 0.9618 0.1749 0.9518 0.1084 0.8852 C 0.0647 0.8415 0.0303 0.8104 0.0225 0.7664 C 0.0225 0.7664 0.0000 0.6739 0.0000 0.5000 C 0.0000 0.3261 0.0225 0.2337 0.0225 0.2337 C 0.0303 0.1896 0.0647 0.1585 0.1084 0.1148 C 0.1749 0.0482 0.2019 0.0382 0.2316 0.0282 C 0.2316 0.0282 0.3361 0.0000 0.5000 0.0000 C 0.6639 0.0000 0.7684 0.0282 0.7684 0.0282 C 0.7981 0.0382 0.8250 0.0482 0.8916 0.1148 C 0.9352 0.1585 0.9697 0.1896 0.9775 0.2337 C 0.9775 0.2337 1.0000 0.3261 1.0000 0.5000 Z',
  },
} satisfies Record<string, Dibujo>;

/** Qué dibujo usa cada envase; "botella" y "galon" = personalizados de ese tipo. Los de vidrio van a la medida. */
const DIBUJO_DE: Partial<Record<IdEnvase | 'botella' | 'galon', Dibujo>> = {
  'lata330-sleek': DIBUJOS.lataSleek,
  pet500: DIBUJOS.petPlastica,
  pet600: DIBUJOS.petPlastica,
  botella: DIBUJOS.petPlastica,
  pet1000: DIBUJOS.petCuelloAlargado,
  pet2000: DIBUJOS.petCuelloAlargado,
  'galon-cuadrado': DIBUJOS.galon,
  'medio-galon-cuadrado': DIBUJOS.galon,
  'galon-redondo': DIBUJOS.galon,
  galon: DIBUJOS.galon,
};

const dibujoDe = (id: string | null | undefined): Dibujo | undefined =>
  id ? DIBUJO_DE[id as keyof typeof DIBUJO_DE] : undefined;

export function tieneSilueta(id: IdEnvase | '' | null | undefined): boolean {
  return !!dibujoDe(id);
}

/** Lleva un contorno de la caja 1 × 1 a la caja x0, y0, ancho × alto (volteado en y si se pide). */
function aCaja(
  forma: string,
  x0: number,
  y0: number,
  w: number,
  h: number,
  voltear: boolean,
  fmt: (v: number) => string,
) {
  let k = 0;
  return forma.replace(/-?\d*\.?\d+/g, (t) => {
    const v = Number(t);
    return fmt(k++ % 2 === 0 ? x0 + v * w : y0 + (voltear ? 1 - v : v) * h);
  });
}

/**
 * Lleva el contorno a la caja x0, y0, d × h del plano. Con el cuello abajo se voltea en y.
 * Devuelve null si el envase no tiene dibujo propio.
 */
export function siluetaReal(
  id: IdEnvase | 'botella' | 'galon' | '' | null | undefined,
  x0: number,
  y0: number,
  d: number,
  h: number,
  cuelloArriba: boolean,
  fmt: (v: number) => string,
): string | null {
  const dib = dibujoDe(id);
  return dib ? aCaja(dib.contorno, x0, y0, d, h, !cuelloArriba, fmt) : null;
}

/** Base del envase vista desde abajo, en el cuadro de lado 2r centrado en (cx, cy); null si no tiene dibujo de base. */
export function huellaReal(
  id: string | null | undefined,
  cx: number,
  cy: number,
  r: number,
  fmt: (v: number) => string,
): string | null {
  if (id && ENVASES.find((e) => e.id === id)?.clase === 'galon-redondo') return null;
  const base = dibujoDe(id)?.base;
  return base ? aCaja(base, cx - r, cy - r, 2 * r, 2 * r, false, fmt) : null;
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

/** Radio de la tapa de un envase: el de su dibujo si lo tiene; si no, el del dibujo a la medida. null en latas. */
export function radioTapaDe(forma: string | null | undefined, d: number, h: number): number | null {
  const dib = dibujoDe(forma);
  if (dib) return dib.tapa === null ? null : dib.tapa * d;
  return radioTapa(claseDe(forma), d, h);
}

/** Radio de la tapa de una botella o galón (para la vista desde arriba); null en latas. */
export function radioTapa(clase: ClaseSilueta, d: number, h: number): number | null {
  return clase === 'lata' ? null : perfil(clase, d, h).inicio[0];
}
