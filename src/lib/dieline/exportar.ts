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

export function nombreArchivo(
  codigo: string,
  empaque: string,
  idioma: Idioma,
  ext: 'pdf' | 'svg',
  tipo: 'dieline' | 'marquillas' | 'plano' = 'dieline',
): string {
  const partes = [parte(codigo), parte(empaque)].filter(Boolean);
  return [...partes, tipo, idioma.toUpperCase()].join('_') + '.' + ext;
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

async function crearPdf(svg: string, anchoIn: number, altoIn: number) {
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
    return doc;
  } finally {
    caja.remove();
  }
}

export async function descargarPdf(svg: string, anchoIn: number, altoIn: number, nombre: string): Promise<void> {
  (await crearPdf(svg, anchoIn, altoIn)).save(nombre);
}

/**
 * Imprime el mismo PDF que se descarga (tamaño real del plano): se carga en un marco oculto y se abre
 * el cuadro de impresión del navegador. Si el navegador no deja imprimir desde el marco, se abre en otra pestaña.
 */
export async function imprimirPdf(svg: string, anchoIn: number, altoIn: number): Promise<void> {
  const blob = (await crearPdf(svg, anchoIn, altoIn)).output('blob');
  const url = URL.createObjectURL(blob);
  document.querySelectorAll('iframe[data-imprimir]').forEach((f) => f.remove());
  const marco = document.createElement('iframe');
  marco.dataset.imprimir = '';
  marco.title = 'Plano para imprimir';
  marco.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  marco.src = url;
  marco.onload = () => {
    try {
      marco.contentWindow?.focus();
      marco.contentWindow?.print();
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  };
  document.body.appendChild(marco);
  // Se limpia más tarde: el cuadro de impresión necesita el PDF mientras está abierto.
  setTimeout(
    () => {
      marco.remove();
      URL.revokeObjectURL(url);
    },
    10 * 60 * 1000,
  );
}
