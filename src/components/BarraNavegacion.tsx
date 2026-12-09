/**
 * Barra de navegación fija abajo, igual en todos los pasos:
 * izquierda "Atrás", centro un atajo opcional (texto), derecha la única acción principal.
 */
import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export interface AccionNav {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Explica por qué el botón principal está deshabilitado. */
  pista?: string;
  /** Texto corto para pantallas angostas (p. ej. "SVG" en vez de "Descargar SVG"). */
  corto?: string;
}

interface Props {
  atras?: AccionNav;
  atajo?: AccionNav;
  /** Botón secundario junto a la acción principal (p. ej. "Imprimir"). */
  secundaria?: AccionNav & { icono?: React.ReactNode };
  principal?: AccionNav;
}

export const presionable =
  'transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out active:scale-[0.97]';

export default function BarraNavegacion({ atras, atajo, secundaria, principal }: Props) {
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-neutral-200 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-fit">
          {atras && (
            <button
              onClick={atras.onClick}
              aria-label={atras.label}
              className={`flex items-center gap-1 text-sm font-bold text-neutral-500 hover:text-neutral-900 px-2 py-2 rounded-lg ${presionable}`}
            >
              <ArrowLeft className="w-4 h-4" />
              {/* Con un botón secundario no hay lugar en pantallas angostas: queda solo la flecha. */}
              <span className={secundaria ? 'hidden sm:inline' : ''}>{atras.label}</span>
            </button>
          )}
        </div>

        {atajo && (
          <button
            onClick={atajo.onClick}
            disabled={atajo.disabled}
            aria-label={atajo.label}
            className={`text-xs font-bold text-neutral-500 hover:text-brand-700 underline-offset-4 hover:underline px-2 py-2 disabled:opacity-40 ${presionable}`}
          >
            {atajo.corto ? (
              <>
                <span className="sm:hidden">{atajo.corto}</span>
                <span className="hidden sm:inline">{atajo.label}</span>
              </>
            ) : (
              atajo.label
            )}
          </button>
        )}

        {secundaria && (
          <button
            onClick={secundaria.onClick}
            disabled={secundaria.disabled}
            title={secundaria.disabled ? secundaria.pista : undefined}
            data-nav="secundaria"
            className={`flex items-center gap-2 bg-white border border-neutral-200 hover:border-neutral-300 text-neutral-800 font-bold py-3 px-4 rounded-xl text-sm disabled:opacity-40 disabled:cursor-not-allowed ${presionable}`}
          >
            {secundaria.icono} {secundaria.label}
          </button>
        )}

        {principal && (
          <div className="flex items-center gap-3">
            {principal.disabled && principal.pista && (
              <span className="hidden sm:block text-[11px] font-bold text-amber-700 text-right max-w-[16rem]">
                {principal.pista}
              </span>
            )}
            <button
              onClick={principal.onClick}
              disabled={principal.disabled}
              title={principal.disabled ? principal.pista : undefined}
              data-nav="principal"
              className={`flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 px-5 rounded-xl text-sm shadow-lg shadow-brand-200 disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed ${presionable}`}
            >
              {principal.label} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
