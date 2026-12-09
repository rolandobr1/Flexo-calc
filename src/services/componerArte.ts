/**
 * Arma la lámina de la funda (blanco + contorno de cada cara + imágenes colocadas) en un canvas
 * y la devuelve como un arte cargado, para medirla en el visor de siempre.
 */
import { extremosCara, type Cara } from '../lib/arteSuelto';
import type { RectIn } from '../lib/medicion';
import type { ArteCargado } from './cargarArte';

/** Píxeles por pulgada: el lado mayor no pasa de `ladoMax`, y nunca más de 150 px/pulg. */
export function escalaComposicion(anchoIn: number, altoIn: number, ladoMax = 2400): number {
  return Math.min(150, ladoMax / Math.max(anchoIn, altoIn));
}

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo abrir la imagen.'));
    img.src = src;
  });
}

export async function componerLamina(e: {
  caras: Cara[];
  imagenes: { dataUrl: string; rect: RectIn }[];
}): Promise<ArteCargado> {
  const anchoIn = Math.max(...e.caras.map((c) => extremosCara(c).x1));
  const altoIn = Math.max(...e.caras.map((c) => c.alto));
  const k = escalaComposicion(anchoIn, altoIn);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(anchoIn * k);
  canvas.height = Math.round(altoIn * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo armar la lámina.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const imgs = await Promise.all(e.imagenes.map((i) => cargarImagen(i.dataUrl)));
  imgs.forEach((img, i) => {
    const r = e.imagenes[i].rect;
    ctx.drawImage(img, r.x0 * k, r.y0 * k, (r.x1 - r.x0) * k, (r.y1 - r.y0) * k);
  });
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(1, k / 50);
  for (const c of e.caras) {
    const x = extremosCara(c);
    ctx.strokeRect(x.x0 * k, 0, (x.x1 - x.x0) * k, c.alto * k);
    if (c.fuelle) {
      // Línea continua donde empieza el fuelle (el otro borde es el doblez del centro).
      const xf = c.fuelle.x0 < c.x0 ? c.fuelle.x1 : c.fuelle.x0;
      ctx.beginPath();
      ctx.moveTo(xf * k, 0);
      ctx.lineTo(xf * k, c.alto * k);
      ctx.stroke();
    }
  }
  return {
    dataUrl: canvas.toDataURL('image/png'),
    anchoPx: canvas.width,
    altoPx: canvas.height,
    paginas: 1,
    pagina: 1,
    pulgadasPorPx: 1 / k,
  };
}

/** Gira la imagen 90° en el sentido del reloj. */
export async function girarImagen(dataUrl: string): Promise<string> {
  const img = await cargarImagen(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo girar la imagen.');
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL('image/png');
}
