import React, { useEffect, useState } from 'react';
import { mangaMasCercana } from '../lib/costo';
import { presionable } from './BarraNavegacion';
import { bandasSugeridas, largoEnPlancha, type LargoEs } from '../lib/funda';
import { mostrarMedida, type Unidad } from '../lib/unidades';
import { Campo, Segmentado, useTextoEnUnidad } from './Campos';
import { NombresColores } from './DatosPlano';
import type { CampoCajetin, DatosCajetin } from '../lib/dieline/cajetin';

export interface DatosFunda {
  tipo: 'funda' | 'rollo';
  /** Ancho de funda (fundas) o distancia entre marquillas (rollos): define la manga. */
  medidaManga: string;
  largo: string;
  bandas: string;
  colores: string;
  /** Fundas: el largo escrito es el de la bolsa (lámina = frente + dorso) o la lámina completa. */
  largoEs: LargoEs;
  /** Fundas: el dorso lleva impresión. */
  dorsoImpreso: boolean;
  /** Fundas (bolsa): fuelle de cada cara junto al doblez, incluido en el largo. Vacío = sin fuelle. */
  fuelle: string;
}

interface Props {
  datos: DatosFunda;
  onCambio: (c: Partial<DatosFunda>) => void;
  onLargo: (v: string) => void;
  error: string | null;
  /** Unidad en que se escriben las medidas (la app guarda siempre pulgadas). */
  unidad: Unidad;
  onUnidad: (u: Unidad) => void;
  /** Datos del cajetín: aquí se escriben los nombres (y muestras) de los colores. */
  cajetin: DatosCajetin;
  onCajetin: (c: keyof DatosCajetin, v: string) => void;
  deSolicitud: Set<CampoCajetin>;
}

export default function PasoFunda({ datos, onCambio, onLargo, error, unidad, onUnidad, cajetin, onCajetin, deSolicitud }: Props) {
  const [txtManga, setTxtManga] = useTextoEnUnidad(datos.medidaManga, unidad, (v) => onCambio({ medidaManga: v }));
  const [txtLargo, setTxtLargo] = useTextoEnUnidad(datos.largo, unidad, onLargo);
  const [txtFuelle, setTxtFuelle] = useTextoEnUnidad(datos.fuelle, unidad, (v) => onCambio({ fuelle: v }));
  const med = (pulg: number, dec = 3) => mostrarMedida(pulg, unidad, dec);
  const enMm = unidad === 'mm';
  const manga = mangaMasCercana(parseFloat(datos.medidaManga), datos.tipo);
  const lamina = largoEnPlancha(datos.tipo, parseFloat(datos.largo), datos.largoEs);
  const bandasMax = bandasSugeridas(lamina);
  const etiquetaManga = datos.tipo === 'funda' ? 'Ancho de funda' : 'Distancia entre marquillas';
  const etiquetaLargo = datos.tipo === 'funda' ? 'Largo de funda' : 'Ancho del rollo';

  return (
    <section className="bg-white rounded-3xl shadow-sm border border-neutral-200 overflow-hidden">
      <div className="p-4 bg-neutral-50 border-b border-neutral-200">
        <div className="flex flex-wrap gap-3">
        <div className="flex flex-1 min-w-[16rem] bg-neutral-200/70 rounded-xl p-1 gap-1">
        {(['funda', 'rollo'] as const).map((t) => (
          <button
            key={t}
            onClick={() => onCambio({ tipo: t })}
            aria-pressed={datos.tipo === t}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold ${presionable} ${
              datos.tipo === t ? 'bg-white text-brand-700 shadow' : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {t === 'rollo' ? 'Rollos / Láminas' : 'Fundas'}
          </button>
        ))}
        </div>
        <div className="flex bg-neutral-200/70 rounded-xl p-1 gap-1" role="group" aria-label="Unidad de medida">
          {(['pulg', 'mm'] as const).map((u) => (
            <button
              key={u}
              onClick={() => onUnidad(u)}
              aria-pressed={unidad === u}
              title={u === 'pulg' ? 'Escribir las medidas en pulgadas' : 'Escribir las medidas en milímetros'}
              className={`w-16 py-2 rounded-lg text-sm font-bold ${presionable} ${
                unidad === u ? 'bg-white text-brand-700 shadow' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <Campo
            id="medida-manga"
            etiqueta={etiquetaManga}
            ayuda="Define la manga · alrededor del cilindro"
            destacada
            unidad={unidad}
            step={enMm ? '0.01' : '0.001'}
            placeholder={enMm ? 'Ej. 247.65' : 'Ej. 9.75'}
            value={txtManga}
            onChange={setTxtManga}
          />
          <Campo
            id="largo"
            etiqueta={etiquetaLargo}
            ayuda={
              datos.tipo === 'funda' && datos.largoEs === 'bolsa'
                ? 'Tamaño de la bolsa (una cara)'
                : `A lo largo de la plancha · máx. ${med(50, 0)}`
            }
            unidad={unidad}
            step={enMm ? '0.01' : '0.001'}
            placeholder={enMm ? 'Ej. 736.6' : 'Ej. 29'}
            value={txtLargo}
            onChange={setTxtLargo}
          />

          {/* Manga más cercana: misma altura que la fila de Bandas / Colores */}
          <div
            aria-live="polite"
            className={`rounded-2xl px-5 py-4 border flex flex-col justify-center ${
              manga ? 'bg-brand-50 border-brand-100' : 'bg-neutral-50 border-dashed border-neutral-200'
            }`}
          >
            {manga ? (
              <>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Manga más cercana</span>
                <span className="mt-1 text-brand-950">
                  <span className="font-black text-2xl tabular-nums">{manga.manga} mm</span>
                  <span className="font-bold tabular-nums"> · {manga.reps} rep · {med(manga.dev)}</span>
                </span>
              </>
            ) : (
              <span className="text-sm text-neutral-400">
                Escribe {datos.tipo === 'funda' ? 'el' : 'la'} {etiquetaManga.toLowerCase()} para ver la manga más cercana.
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Campo
              id="bandas"
              etiqueta="Bandas"
              ayuda={bandasMax ? `Caben hasta ${bandasMax}` : 'A lo largo de la plancha'}
              placeholder="Cant."
              min="1"
              value={datos.bandas}
              onChange={(v) => onCambio({ bandas: v })}
            />
            <Campo
              id="colores"
              etiqueta="Colores"
              ayuda="De 1 a 8"
              placeholder="1 – 8"
              min="1"
              max="8"
              value={datos.colores}
              onChange={(v) => onCambio({ colores: v })}
            />
          </div>
          <NombresColores n={parseInt(datos.colores) || 0} cajetin={cajetin} cambiar={onCajetin} deSolicitud={deSolicitud} />
        </div>

        {datos.tipo === 'funda' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
            <Segmentado
              titulo="El largo escrito es:"
              opciones={[
                ['bolsa', 'Bolsa (frente + dorso)'],
                ['lamina', 'Lámina completa'],
              ]}
              valor={datos.largoEs}
              onCambio={(v) => onCambio({ largoEs: v })}
              nota={
                lamina > 0 ? (
                  <span className="font-bold text-brand-700">
                    Lámina en plancha: {med(lamina)}
                    {datos.largoEs === 'bolsa' &&
                      ` (${med(parseFloat(datos.largo))} frente + ${med(parseFloat(datos.largo))} dorso)`} →{' '}
                    {bandasMax === null ? `no cabe en ${med(50, 0)}` : `máx. ${bandasMax} banda(s)`}
                  </span>
                ) : (
                  'Con bolsa, la lámina en plancha es el doble del largo.'
                )
              }
            />
            {datos.largoEs === 'bolsa' && (
              <Segmentado
                titulo="¿El dorso lleva impresión?"
                opciones={[
                  [true, 'Sí, dorso impreso'],
                  [false, 'No, solo el frente'],
                ]}
                valor={datos.dorsoImpreso}
                onCambio={(v) => onCambio({ dorsoImpreso: v })}
                nota="Se usa cuando el arte muestra solo el frente: la impresión se repite en el dorso."
              />
            )}
            {datos.largoEs === 'bolsa' && (
              <Campo
                id="fuelle"
                etiqueta="Fuelle (opcional)"
                ayuda="Parte del largo de cada cara, junto al doblez del centro. No cambia el largo."
                unidad={unidad}
                step={enMm ? '0.01' : '0.001'}
                min="0"
                placeholder={enMm ? 'Ej. 63.5' : 'Ej. 2.5'}
                value={txtFuelle}
                onChange={setTxtFuelle}
              />
            )}
          </div>
        )}

        {error && (datos.medidaManga || datos.largo || datos.colores) && (
          <p className="text-xs font-bold text-amber-700">Para seguir: {error}</p>
        )}

      </div>
    </section>
  );
}
