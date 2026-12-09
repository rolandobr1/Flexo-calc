/**
 * Resultados: descarga del plano de la funda (plano + cajetín lleno con el costo de placas), en PDF o SVG,
 * con el mismo sistema del Dieline.
 */
import React, { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { svgCajetin, type DatosCajetin } from '../lib/dieline/cajetin';
import { descargarPdf, descargarSvg, nombreArchivo } from '../lib/dieline/exportar';
import { svgHoja } from '../lib/dieline/svg';
import type { Idioma } from '../lib/dieline/textos';
import { presionable } from './BarraNavegacion';

export default function DescargarPlano({
  cajetin,
  plano,
  onEditarDatos,
}: {
  /** Cajetín ya completo (datos escritos + calculados). */
  cajetin: DatosCajetin;
  /** Plano de la funda en pulgadas; null si no hay arte (la hoja lleva solo el cajetín). */
  plano: () => { svg: string; ancho: number; alto: number } | null;
  onEditarDatos: () => void;
}) {
  const [idioma, setIdioma] = useState<Idioma>('es');
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hoja = () => {
    const p = plano() ?? { svg: '', ancho: 0, alto: 0 };
    const caj = svgCajetin(cajetin, idioma);
    return svgHoja(p, caj, { ajustarCajetin: p.ancho >= caj.ancho });
  };
  const nombre = (ext: 'pdf' | 'svg') => nombreArchivo(cajetin.codigo ?? '', cajetin.empaque ?? '', idioma, ext, 'plano');

  const descargar = async (ext: 'pdf' | 'svg') => {
    setError(null);
    setGenerando(true);
    try {
      const h = hoja();
      if (ext === 'svg') descargarSvg(h.svg, nombre('svg'));
      else await descargarPdf(h.svg, h.ancho, h.alto, nombre('pdf'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo generar el plano.');
    } finally {
      setGenerando(false);
    }
  };

  return (
    <section className="bg-white rounded-3xl shadow-sm border border-neutral-200 p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <FileText className="w-5 h-5 text-neutral-700" />
        <h2 className="text-xl font-bold tracking-tight text-neutral-800">Plano para descargar</h2>
        <div className="flex bg-neutral-100 rounded-xl p-1 text-xs ml-auto">
          {(
            [
              ['es', 'Español'],
              ['en', 'English'],
            ] as const
          ).map(([i, t]) => (
            <button
              key={i}
              onClick={() => setIdioma(i)}
              aria-pressed={idioma === i}
              className={`px-3 py-1.5 rounded-lg font-bold ${idioma === i ? 'bg-white shadow text-brand-700' : 'text-neutral-500'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-neutral-600">
        La funda con el arte y sus cotas, y el cajetín lleno con los datos del plano y el costo de placas ({cajetin.costo}) en
        ESPECIFICACIONES.{' '}
        <button onClick={onEditarDatos} className="font-bold text-brand-700 underline">
          Editar los datos del plano
        </button>
      </p>
      <div className="flex flex-wrap gap-3">
        {(['pdf', 'svg'] as const).map((ext) => (
          <button
            key={ext}
            disabled={generando}
            onClick={() => void descargar(ext)}
            className={`inline-flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-full ${presionable} ${
              ext === 'pdf' ? 'bg-brand-600 text-white hover:bg-brand-700' : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-300'
            } disabled:opacity-60`}
          >
            <Download className="w-4 h-4" />
            {generando && ext === 'pdf' ? 'Generando…' : `Descargar ${ext.toUpperCase()}`}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-xs rounded-xl px-3 py-2 bg-red-50 text-red-700">{error}</p>}
    </section>
  );
}
