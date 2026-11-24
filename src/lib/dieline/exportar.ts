/** Descarga de la hoja del plano como SVG o PDF (jsPDF + svg2pdf, cargados solo al exportar). */
import type { Idioma } from './textos';

/** Parte de un nombre de archivo: sin caracteres que Windows rechaza y con guiones en lugar de espacios. */
function parte(t: string): string {
  return t
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function nombreArchivo(codigo: string, empaque: string, idioma: Idioma, ext: 'pdf' | 'svg'): string {
  const partes = [parte(codigo), parte(empaque)].filter(Boolean);
  return [...partes, 'dieline', idioma.toUpperCase()].join('_') + '.' + ext;
}

function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function descargarSvg(svg: string, nombre: string): void {
  descargar(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n', svg], { type: 'image/svg+xml' }), nombre);
}

export async function descargarPdf(svg: string, anchoIn: number, altoIn: number, nombre: string): Promise<void> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  const doc = new jsPDF({
    unit: 'in',
    format: [anchoIn, altoIn],
    orientation: anchoIn > altoIn ? 'landscape' : 'portrait',
    compress: true, // ~3× más liviano; sigue vectorial y con textos editables
  });
  const elemento = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  // Un SVG inválido no da error en svg2pdf: saldría una página en blanco.
  if (elemento.nodeName !== 'svg' || elemento.querySelector('parsererror')) {
    throw new Error('El plano tiene un error de formato y no se pudo convertir a PDF.');
  }
  // svg2pdf necesita el elemento en el documento para resolver estilos.
  const caja = document.createElement('div');
  caja.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden';
  caja.appendChild(document.importNode(elemento, true));
  document.body.appendChild(caja);
  try {
    await svg2pdf(caja.firstElementChild as Element, doc, { x: 0, y: 0, width: anchoIn, height: altoIn });
    doc.save(nombre);
  } finally {
    caja.remove();
  }
}
