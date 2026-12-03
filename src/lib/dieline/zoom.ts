/** Zoom del visor del plano: 1 = la hoja completa cabe en el visor ("Ajustar"). */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 8;
export const PASO_ZOOM = 1.25;

export function limitarZoom(z: number): number {
  if (!Number.isFinite(z)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
}

export function pasoZoom(z: number, dir: 1 | -1): number {
  return limitarZoom(z * PASO_ZOOM ** dir);
}

/** Nuevo scroll para que el punto `punto` (px dentro del visor) muestre lo mismo al pasar de z1 a z2. */
export function scrollTrasZoom(scroll: number, punto: number, z1: number, z2: number): number {
  return Math.max(0, ((scroll + punto) * z2) / z1 - punto);
}

/** Holgura (px) para que el redondeo del navegador no haga aparecer barras al 100 %. */
const HOLGURA = 2;

/**
 * Píxeles por pulgada para que la hoja quepa entera en el visor (w × h px) al 100 %, con `margen` alrededor.
 * Deja HOLGURA px de más: si la hoja cupiera "justo", una fracción de píxel hacía aparecer la barra de
 * desplazamiento, el visor se angostaba, el plano se reajustaba, la barra se iba… y el visor parpadeaba.
 */
export function ajusteVisor(w: number, h: number, ancho: number, alto: number, margen: number): number {
  if (!(w > 0 && h > 0 && ancho > 0 && alto > 0)) return 0;
  return Math.max(0, Math.min((w - 2 * margen - HOLGURA) / ancho, (h - 2 * margen - HOLGURA) / alto));
}
