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
