/**
 * Abre la Solicitud de Producto (PDF) en el navegador con pdf.js y devuelve los textos de la página 1
 * con su posición. El archivo no sale de la máquina.
 */
import type { TextoPdf } from '../lib/dieline/solicitud';

export const LIMITE_SOLICITUD_MB = 20;

export async function textosDeSolicitud(file: File): Promise<TextoPdf[]> {
  if (file.type && file.type !== 'application/pdf') throw new Error('La solicitud debe ser un PDF.');
  if (file.size > LIMITE_SOLICITUD_MB * 1024 * 1024)
    throw new Error(`El PDF supera el límite de ${LIMITE_SOLICITUD_MB}MB.`);
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (err) {
    if (err instanceof Error && err.name === 'PasswordException')
      throw new Error('El PDF está protegido con contraseña.');
    throw new Error('No se pudo abrir el PDF.');
  }
  try {
    const page = await doc.getPage(1);
    const alto = page.getViewport({ scale: 1 }).height;
    const { items } = await page.getTextContent();
    return items.flatMap((i) =>
      'str' in i && i.str.trim() ? [{ str: i.str, x: i.transform[4], y: alto - i.transform[5], w: i.width }] : [],
    );
  } finally {
    void doc.destroy();
  }
}
