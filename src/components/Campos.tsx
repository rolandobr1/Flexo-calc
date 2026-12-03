/** Campos de formulario compartidos por el paso ① y el generador de dielines. */
import React, { useEffect, useState } from 'react';
import { presionable } from './BarraNavegacion';
import { aPulgadas, desdePulgadas, mismaMedida, type Unidad } from '../lib/unidades';

/** Texto del campo en la unidad elegida, sincronizado con el valor guardado en pulgadas. */
export function useTextoEnUnidad(pulg: string, unidad: Unidad, alCambiar: (pulg: string) => void) {
  const [txt, setTxt] = useState(() => desdePulgadas(pulg, unidad));
  // Si cambia la unidad o el valor desde fuera (p. ej. "Nuevo trabajo"), se reescribe;
  // si es el mismo valor que se está tecleando, se deja como está.
  useEffect(() => {
    setTxt((t) => (mismaMedida(t, pulg, unidad) ? t : desdePulgadas(pulg, unidad)));
  }, [pulg, unidad]);
  const cambiar = (v: string) => {
    setTxt(v);
    alCambiar(aPulgadas(v, unidad));
  };
  return [txt, cambiar] as const;
}

/** Campo numérico: etiqueta, una línea de ayuda y el input, siempre con la misma altura. */
export function Campo({
  id,
  etiqueta,
  ayuda,
  destacada = false,
  unidad,
  value,
  onChange,
  compacto = false,
  pasos,
  ...resto
}: {
  id: string;
  etiqueta: string;
  ayuda: string;
  destacada?: boolean;
  unidad?: string;
  value: string;
  onChange: (v: string) => void;
  /** Más bajo y sin la línea de ayuda (queda como texto al pasar el mouse). */
  compacto?: boolean;
  /** Flechas ▲▼ (y teclas ↑↓) que en vez de sumar 1 llaman a esta función con la dirección. */
  pasos?: (dir: 1 | -1) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'value' | 'onChange'>) {
  return (
    <div title={compacto ? ayuda : undefined}>
      {etiqueta && (
        <label htmlFor={id} className={`block text-sm font-bold text-neutral-800 ${compacto ? 'mb-1.5 truncate' : ''}`}>
          {etiqueta}
        </label>
      )}
      {!compacto && (
        <p
          className={`mt-0.5 mb-2 text-xs truncate ${destacada ? 'font-bold text-brand-600' : 'text-neutral-500'}`}
          title={ayuda}
        >
          {ayuda}
        </p>
      )}
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={etiqueta ? undefined : ayuda}
          onKeyDown={
            pasos
              ? (e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    pasos(e.key === 'ArrowUp' ? 1 : -1);
                  }
                }
              : undefined
          }
          className={`w-full ${compacto ? `h-11 px-3 ${unidad ? (pasos ? 'pr-16' : 'pr-11') : ''} text-base` : `h-14 px-4 ${unidad ? (pasos ? 'pr-20' : 'pr-14') : ''} text-lg`} ${
            pasos ? '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none' : ''
          } tabular-nums rounded-2xl border outline-none transition-[background-color,border-color,box-shadow] duration-150 ease-out focus:ring-2 focus:ring-brand-500 focus:border-brand-500 disabled:opacity-60 disabled:cursor-not-allowed ${
            destacada ? 'bg-brand-50/40 border-brand-200' : 'bg-neutral-50 border-neutral-200'
          }`}
          {...resto}
        />
        {pasos && (
          <div className={`absolute top-1/2 -translate-y-1/2 flex flex-col ${unidad ? (compacto ? 'right-9' : 'right-11') : 'right-2'}`}>
            {([1, -1] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                tabIndex={-1}
                aria-label={dir === 1 ? 'Subir a la siguiente de la tabla' : 'Bajar a la anterior de la tabla'}
                disabled={resto.disabled}
                onClick={() => pasos(dir)}
                className="w-6 h-4 grid place-items-center text-[9px] leading-none text-neutral-500 hover:text-brand-600 disabled:opacity-40 disabled:pointer-events-none"
              >
                {dir === 1 ? '▲' : '▼'}
              </button>
            ))}
          </div>
        )}
        {unidad && (
          <span
            className={`pointer-events-none absolute ${compacto ? 'right-3' : 'right-4'} top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400`}
          >
            {unidad}
          </span>
        )}
      </div>
    </div>
  );
}

/** Interruptor segmentado con título y una nota debajo. */
export function Segmentado<T extends string | boolean>({
  titulo,
  opciones,
  valor,
  onCambio,
  nota,
}: {
  titulo: string;
  opciones: [T, string][];
  valor: T;
  onCambio: (v: T) => void;
  nota?: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold text-neutral-600">{titulo}</p>
      <div
        className="grid bg-neutral-200/70 rounded-xl p-1 gap-1 text-xs"
        style={{
          gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))`,
        }}
      >
        {opciones.map(([v, t]) => (
          <button
            key={String(v)}
            onClick={() => onCambio(v)}
            aria-pressed={valor === v}
            className={`h-9 px-3 rounded-lg font-bold whitespace-nowrap ${presionable} ${
              valor === v ? 'bg-white text-brand-700 shadow' : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      {nota && <p className="text-[11px] text-neutral-500">{nota}</p>}
    </div>
  );
}
