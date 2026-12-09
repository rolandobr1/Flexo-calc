/**
 * Calculadora: datos del plano (cajetín), opcionales, en el paso Funda.
 * La solicitud de producto los llena; también se escriben a mano.
 */
import React from 'react';
import { ChevronDown } from 'lucide-react';
import { colorDeNombre, type CampoCajetin, type DatosCajetin } from '../lib/dieline/cajetin';
import { CargarSolicitud, FormCajetin } from './dieline/comunes';

export const CAMPOS_CALCULADORA: [CampoCajetin, string, string?][] = [
  ['cliente', 'Cliente'],
  ['empaque', 'Diseño'],
  ['codigo', 'Código del producto'],
  ['codigoBarras', 'Código de barras'],
  ['material', 'Material a imprimir', 'p. ej. PE-PE'],
  ['lipFlap', 'Lip/Flap', 'N/A'],
  ['sustrato', 'Sustrato', 'p. ej. BLANCO'],
  ['calibre', 'Calibre'],
  ['lineatura', 'Lineatura'],
  ['juegos', 'Juegos'],
  ['planoNo', 'Plano No.', 'p. ej. 243-2026'],
  ['fecha', 'Fecha'],
  ['revNo', 'Rev. No.', 'p. ej. 01'],
  ['revDesc', 'Descripción de la revisión'],
  ['realizadoPor', 'Realizado por'],
];

type Clave = keyof DatosCajetin;

/** Muestra de un color: la elegida a mano o la reconocida por su nombre. */
export function muestraDe(cajetin: DatosCajetin, k: number): string | null {
  const n = k as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  return cajetin[`muestra${n}`] || colorDeNombre(cajetin[`color${n}`] ?? '');
}

/** Nombres de los colores (y su muestra y anilox), junto al campo "Colores" del paso Funda. */
export function NombresColores({
  n,
  cajetin,
  cambiar,
  deSolicitud,
}: {
  n: number;
  cajetin: DatosCajetin;
  cambiar: (c: Clave, v: string) => void;
  deSolicitud: Set<CampoCajetin>;
}) {
  const filas = Array.from({ length: Math.min(8, Math.max(0, n)) }, (_, i) => (i + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8);
  if (!filas.length) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-neutral-600">Nombres de los colores (opcional)</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_2.5rem_5rem] gap-x-2 gap-y-1.5 items-center">
        {filas.map((k) => {
          const muestra = muestraDe(cajetin, k);
          const sol = deSolicitud.has(`color${k}`);
          return (
            <React.Fragment key={k}>
              <span className="text-xs font-bold text-neutral-400 tabular-nums w-4">{k}</span>
              <input
                id={`calc-color${k}`}
                aria-label={`Nombre del color ${k}`}
                placeholder={`Tinta ${k}`}
                value={cajetin[`color${k}`] ?? ''}
                onChange={(e) => cambiar(`color${k}`, e.target.value)}
                data-solicitud={sol || undefined}
                className={`h-9 px-3 text-sm rounded-lg border outline-none focus:ring-2 focus:ring-brand-500 ${sol ? 'border-brand-300 bg-brand-50' : 'border-neutral-200 bg-neutral-50'}`}
              />
              <input
                type="color"
                id={`calc-muestra${k}`}
                aria-label={`Muestra del color ${k}`}
                title="Muestra del color en el cajetín"
                value={muestra ?? '#ffffff'}
                onChange={(e) => cambiar(`muestra${k}`, e.target.value)}
                className="h-9 w-10 p-0.5 rounded-lg border border-neutral-200 bg-white cursor-pointer"
              />
              <input
                id={`calc-anilox${k}`}
                aria-label={`Anilox ${k}`}
                placeholder="Anilox"
                value={cajetin[`anilox${k}`] ?? ''}
                onChange={(e) => cambiar(`anilox${k}`, e.target.value)}
                className="h-9 px-3 text-sm tabular-nums rounded-lg border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500"
              />
            </React.Fragment>
          );
        })}
      </div>
      <p className="text-[11px] text-neutral-500">Vacío = “Tinta N”. Los de proceso (CYAN, MAGENTA, AMARILLO, NEGRO) toman su color solos.</p>
    </div>
  );
}

/** "Datos del plano (opcional)": el botón de la solicitud siempre a la vista y el cajetín plegado. */
export default function DatosPlano({
  cajetin,
  cambiar,
  deSolicitud,
  leyendo,
  cargada,
  error,
  onSolicitud,
}: {
  cajetin: DatosCajetin;
  cambiar: (c: Clave, v: string) => void;
  deSolicitud: Set<CampoCajetin>;
  leyendo: boolean;
  cargada: string | null;
  error: string | null;
  onSolicitud: (f: File) => void;
}) {
  return (
    <section className="bg-white rounded-3xl shadow-sm border border-neutral-200 p-5 space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="mr-auto">
          <p className="text-sm font-black text-neutral-800">Datos del plano (opcional)</p>
          <p className="text-xs text-neutral-500">Carga la solicitud de producto para llenar las medidas, los colores y el cajetín.</p>
        </div>
        <CargarSolicitud
          pre="calc"
          leyendo={leyendo}
          cargada={!!cargada}
          error={error}
          onArchivo={onSolicitud}
          etiqueta="Cargar solicitud de producto (PDF)"
          destacado={!cargada}
        />
      </div>
      {cargada && (
        <p data-testid="calc-solicitud-resumen" className="text-xs font-bold text-brand-700">
          Solicitud “{cargada}” cargada: los datos marcados vienen de ahí.
        </p>
      )}
      <details className="group border-t border-neutral-100 pt-3">
        <summary className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-neutral-600 hover:text-neutral-800">
          <ChevronDown className="w-4 h-4 text-neutral-400 transition-transform group-open:rotate-180" />
          Ver y editar los datos del cajetín
        </summary>
        <div className="pt-4 space-y-4">
          <FormCajetin
            pre="calc"
            cajetin={cajetin}
            cambiar={cambiar}
            deSolicitud={deSolicitud}
            idioma="es"
            campos={CAMPOS_CALCULADORA}
            colores={false}
            nota={
              <p className="text-[11px] text-neutral-500">
                Se calculan solos: dimensiones, fuelle, manga, caras, bandas, repeticiones, costo de placas y máquina (COMEXI F2). Los
                colores se escriben junto a “Colores”.
              </p>
            }
          />
          <div className="flex flex-wrap gap-5 text-sm font-bold text-neutral-700">
            {(['frente', 'reverso'] as const).map((m) => (
              <label key={m} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  id={`calc-${m}`}
                  type="checkbox"
                  checked={!!cajetin[m]}
                  onChange={(e) => cambiar(m, e.target.checked ? 'X' : '')}
                  className="w-4 h-4 accent-brand-600"
                />
                Impresión por {m === 'frente' ? 'frente (superficie)' : 'reverso'}
              </label>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}
