/** Piezas compartidas por las pantallas de planos (dieline y plano de marquillas). */
import React from 'react';
import { AlertTriangle, FileText, Info } from 'lucide-react';
import { presionable } from '../BarraNavegacion';
import { Campo, Segmentado, useTextoEnUnidad } from '../Campos';
import type { Unidad } from '../../lib/unidades';
import type { AlineacionMarquilla } from '../../lib/dieline/calculo';
import type { CampoCajetin, DatosCajetin } from '../../lib/dieline/cajetin';
import type { Idioma } from '../../lib/dieline/textos';

export const CLAVE_REALIZADO = 'flexocalc.dieline.realizadoPor';

export function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}
export function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    /* sin almacenamiento: solo no se recuerda */
  }
}

export function hoy(): string {
  const d = new Date();
  const dos = (v: number) => String(v).padStart(2, '0');
  return `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export const num = (t: string) => parseFloat(t.replace(',', '.'));
export const MM = 25.4;

/** Campo de medida que se escribe en la unidad elegida y se guarda en pulgadas. */
export function Medida({
  id,
  etiqueta,
  ayuda,
  pulg,
  onPulg,
  unidad,
  disabled = false,
  pasos,
}: {
  id: string;
  etiqueta: string;
  ayuda: string;
  pulg: string;
  onPulg: (v: string) => void;
  unidad: Unidad;
  disabled?: boolean;
  pasos?: (dir: 1 | -1) => void;
}) {
  const [txt, cambiar] = useTextoEnUnidad(pulg, unidad, onPulg);
  return (
    <Campo
      id={id}
      etiqueta={etiqueta}
      ayuda={ayuda}
      unidad={unidad}
      value={txt}
      onChange={cambiar}
      min="0"
      step="any"
      disabled={disabled}
      pasos={pasos}
      compacto
    />
  );
}

export const NOMBRE_CAMPO: Partial<Record<CampoCajetin, string>> = {
  cliente: 'Cliente',
  empaque: 'Empaque',
  codigo: 'Código',
  material: 'Material',
  sustrato: 'Sustrato',
  calibre: 'Calibre',
  observaciones: 'Observaciones',
};

export function MarcaSolicitud() {
  return <span className="ml-1.5 text-[10px] font-bold text-brand-600">· de la solicitud</span>;
}

export function Texto({
  id,
  etiqueta,
  value,
  onChange,
  placeholder,
  ancho = '',
  marcado = false,
}: {
  id: string;
  etiqueta: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ancho?: string;
  /** Llenado desde la solicitud y todavía sin revisar. */
  marcado?: boolean;
}) {
  return (
    <div className={ancho}>
      <label htmlFor={id} className="block text-xs font-bold text-neutral-600 mb-1">
        {etiqueta}
        {marcado && <MarcaSolicitud />}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        data-solicitud={marcado || undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full h-10 px-3 text-sm rounded-xl border outline-none ${marcado ? 'border-brand-300 bg-brand-50' : 'border-neutral-200 bg-neutral-50'} transition-[border-color,box-shadow] duration-150 ease-out focus:ring-2 focus:ring-brand-500 focus:border-brand-500`}
      />
    </div>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-4">
      <h3 className="text-sm font-bold text-neutral-900">{titulo}</h3>
      {children}
    </section>
  );
}

export const CAMPOS_TEXTO: [CampoCajetin, string, string?][] = [
  ['cliente', 'Cliente'],
  ['empaque', 'Empaque (diseño)'],
  ['codigo', 'Código del producto'],
  ['material', 'Material a imprimir', 'p. ej. TERMO'],
  ['sustrato', 'Sustrato', 'p. ej. TRANSP'],
  ['calibre', 'Calibre'],
  ['lineatura', 'Lineatura'],
  ['fecha', 'Fecha'],
  ['revNo', 'Rev. No.', 'p. ej. 01'],
  ['revDesc', 'Descripción de la revisión'],
  ['realizadoPor', 'Realizado por'],
];

export function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">{titulo}</p>
      <p className="font-bold tabular-nums text-neutral-900 break-words">{valor}</p>
    </div>
  );
}

/** Marquilla tal como se escribe en el formulario (texto, en pulgadas). */
export interface FormMarquilla {
  ancho: string;
  alto: string;
  x: string;
  alineacion: AlineacionMarquilla;
  altura: string;
  cantidad: 0 | 1 | 2;
  lado: 'izq' | 'der';
}

export const MARQUILLA_INICIAL: FormMarquilla = {
  ancho: '0.25',
  alto: '0.5',
  x: '0.25', // fuera de la franja sin tinta del borde
  alineacion: 'superior',
  altura: '0',
  cantidad: 1,
  lado: 'izq',
};

export function EditorMarquilla({
  pre,
  mq,
  setMq,
  unidad,
}: {
  pre: string;
  mq: FormMarquilla;
  setMq: React.Dispatch<React.SetStateAction<FormMarquilla>>;
  unidad: Unidad;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Segmentado<'0' | '1' | '2'>
          titulo="Cantidad"
          opciones={[
            ['0', 'Ninguna'],
            ['1', 'Una'],
            ['2', 'Dos'],
          ]}
          valor={String(mq.cantidad) as '0' | '1' | '2'}
          onCambio={(v) => setMq((m) => ({ ...m, cantidad: Number(v) as 0 | 1 | 2 }))}
        />
        {mq.cantidad === 0 ? (
          <p className="self-end text-[11px] text-neutral-500 pb-2">El plano va sin marquilla.</p>
        ) : mq.cantidad === 1 ? (
          <Segmentado<'izq' | 'der'>
            titulo="Lado"
            opciones={[
              ['izq', 'Izquierdo'],
              ['der', 'Derecho'],
            ]}
            valor={mq.lado}
            onCambio={(v) => setMq((m) => ({ ...m, lado: v }))}
          />
        ) : (
          <p className="self-end text-[11px] text-neutral-500 pb-2">Una en cada borde, en espejo.</p>
        )}
      </div>
      {mq.cantidad > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Medida
              id={`${pre}-mq-ancho`}
              etiqueta="Ancho"
              ayuda="Tamaño"
              pulg={mq.ancho}
              onPulg={(v) => setMq((m) => ({ ...m, ancho: v }))}
              unidad={unidad}
            />
            <Medida
              id={`${pre}-mq-alto`}
              etiqueta="Alto"
              ayuda="Tamaño"
              pulg={mq.alto}
              onPulg={(v) => setMq((m) => ({ ...m, alto: v }))}
              unidad={unidad}
            />
            <Medida
              id={`${pre}-mq-x`}
              etiqueta="X desde su borde"
              ayuda={
                mq.cantidad === 2
                  ? 'Igual en los dos bordes'
                  : mq.lado === 'izq'
                    ? 'Desde el borde izquierdo'
                    : 'Desde el borde derecho'
              }
              pulg={mq.x}
              onPulg={(v) => setMq((m) => ({ ...m, x: v }))}
              unidad={unidad}
            />
            {mq.alineacion !== 'centro' && (
              <Medida
                id={`${pre}-mq-altura`}
                etiqueta={mq.alineacion === 'inferior' ? 'Y desde abajo' : 'Y desde arriba'}
                ayuda={
                  mq.alineacion === 'inferior' ? 'Desde el final de la repetición' : 'Desde el inicio de la repetición'
                }
                pulg={mq.altura}
                onPulg={(v) => setMq((m) => ({ ...m, altura: v }))}
                unidad={unidad}
              />
            )}
          </div>
          <Segmentado<AlineacionMarquilla>
            titulo="Alineación a lo largo de la funda"
            opciones={[
              ['superior', 'Superior'],
              ['centro', 'Centro'],
              ['inferior', 'Inferior'],
            ]}
            valor={mq.alineacion}
            onCambio={(v) => setMq((m) => ({ ...m, alineacion: v }))}
            nota={mq.alineacion === 'centro' ? 'Queda centrada en la repetición.' : undefined}
          />
        </>
      )}
    </>
  );
}

export interface FormCuadricula {
  activa: boolean;
  paso: string;
  lados: string;
  arriba: string;
  abajo: string;
}

export function EditorCuadricula({
  pre,
  cuadricula,
  setCuadricula,
  valor: valorCuadricula,
  unidad,
}: {
  pre: string;
  cuadricula: FormCuadricula;
  setCuadricula: React.Dispatch<React.SetStateAction<FormCuadricula>>;
  valor: (k: 'paso' | 'lados' | 'arriba' | 'abajo') => string;
  unidad: Unidad;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 -mt-2">
        <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
          <input
            id={`${pre}-cuadricula-on`}
            type="checkbox"
            checked={cuadricula.activa}
            onChange={(e) => setCuadricula((c) => ({ ...c, activa: e.target.checked }))}
            className="w-4 h-4 accent-brand-600"
          />
          Agregar cuadrícula al plano
        </label>
        {cuadricula.activa && !!(cuadricula.paso || cuadricula.lados || cuadricula.arriba || cuadricula.abajo) && (
          <button
            onClick={() => setCuadricula((c) => ({ ...c, paso: '', lados: '', arriba: '', abajo: '' }))}
            className={`text-xs font-bold text-brand-700 hover:underline ${presionable}`}
          >
            Volver a los valores por defecto
          </button>
        )}
      </div>
      {cuadricula.activa && (
        <>
          <p className="text-[11px] text-neutral-500 -mt-1">
            Fondo blanco y cuadros negros dentro de las zonas sin tinta. Cambia las medidas si hace falta.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['paso', 'Tamaño del cuadro', 'Lado de cada cuadro'],
                ['lados', 'A los lados', 'Desde cada borde del rollo'],
                ['arriba', 'Desde arriba', 'Desde el inicio de la repetición'],
                ['abajo', 'Desde abajo', 'Desde el final de la repetición'],
              ] as const
            ).map(([k, etiqueta, ayuda]) => (
              <div key={k}>
                <Medida
                  id={`${pre}-cuadricula-${k}`}
                  etiqueta={etiqueta}
                  ayuda={ayuda}
                  pulg={valorCuadricula(k)}
                  onPulg={(v) => setCuadricula((c) => ({ ...c, [k]: v }))}
                  unidad={unidad}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function CargarSolicitud({
  pre,
  leyendo: leyendoSolicitud,
  cargada: solicitud,
  error: errorSolicitud,
  onArchivo,
}: {
  pre: string;
  leyendo: boolean;
  cargada: boolean;
  error: string | null;
  onArchivo: (f: File) => void;
}) {
  const cargarSolicitud = onArchivo;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-full border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 cursor-pointer ${presionable} ${leyendoSolicitud ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <FileText className="w-4 h-4" />
          {leyendoSolicitud ? 'Leyendo…' : solicitud ? 'Cargar otra solicitud' : 'Cargar solicitud (PDF)'}
          <input
            id={`${pre}-solicitud`}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void cargarSolicitud(f);
            }}
          />
        </label>
        <span className="text-[11px] text-neutral-500">
          Se lee en tu computadora; el PDF no se envía a ningún lado.
        </span>
      </div>
      {errorSolicitud && (
        <p role="alert" className="text-xs rounded-xl px-3 py-2 bg-red-50 text-red-700">
          {errorSolicitud}
        </p>
      )}
    </>
  );
}

export function FormCajetin({
  pre,
  cajetin,
  cambiar: cambiarCajetin,
  deSolicitud,
  idioma,
}: {
  pre: string;
  cajetin: DatosCajetin;
  cambiar: (c: CampoCajetin, v: string) => void;
  deSolicitud: Set<CampoCajetin>;
  idioma: Idioma;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {CAMPOS_TEXTO.map(([c, etiqueta, ph]) => (
          <React.Fragment key={c}>
            <Texto
              id={`${pre}-${c}`}
              etiqueta={etiqueta}
              value={cajetin[c] ?? ''}
              onChange={(v) => cambiarCajetin(c, v)}
              marcado={deSolicitud.has(c)}
              placeholder={c === 'revDesc' ? (idioma === 'es' ? 'NUEVO' : 'NEW') : ph}
              ancho={c === 'cliente' || c === 'empaque' || c === 'realizadoPor' || c === 'revDesc' ? 'col-span-2' : ''}
            />
          </React.Fragment>
        ))}
        <div className="col-span-2">
          <label htmlFor={`${pre}-observaciones`} className="block text-xs font-bold text-neutral-600 mb-1">
            Observaciones
            {deSolicitud.has('observaciones') && <MarcaSolicitud />}
          </label>
          <textarea
            id={`${pre}-observaciones`}
            rows={2}
            value={cajetin.observaciones ?? ''}
            onChange={(e) => cambiarCajetin('observaciones', e.target.value)}
            data-solicitud={deSolicitud.has('observaciones') || undefined}
            className={`w-full px-3 py-2 text-sm rounded-xl border outline-none focus:ring-2 focus:ring-brand-500 ${deSolicitud.has('observaciones') ? 'border-brand-300 bg-brand-50' : 'border-neutral-200 bg-neutral-50'}`}
          />
        </div>
      </div>
      <p className="text-xs font-bold text-neutral-600 pt-1">Colores y anilox</p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_5rem] gap-x-2 gap-y-1.5 items-center">
        {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) => (
          <React.Fragment key={n}>
            <span className="text-xs font-bold text-neutral-400 tabular-nums w-4">{n}</span>
            <input
              id={`${pre}-color${n}`}
              aria-label={`Color ${n}`}
              placeholder="Color"
              value={cajetin[`color${n}`] ?? ''}
              onChange={(e) => cambiarCajetin(`color${n}`, e.target.value)}
              data-solicitud={deSolicitud.has(`color${n}`) || undefined}
              className={`h-9 px-3 text-sm rounded-lg border outline-none focus:ring-2 focus:ring-brand-500 ${deSolicitud.has(`color${n}`) ? 'border-brand-300 bg-brand-50' : 'border-neutral-200 bg-neutral-50'}`}
            />
            <input
              id={`${pre}-anilox${n}`}
              aria-label={`Anilox ${n}`}
              placeholder="Anilox"
              value={cajetin[`anilox${n}`] ?? ''}
              onChange={(e) => cambiarCajetin(`anilox${n}`, e.target.value)}
              className="h-9 px-3 text-sm tabular-nums rounded-lg border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500"
            />
          </React.Fragment>
        ))}
      </div>
      <p className="text-[11px] text-neutral-500">
        Se calculan solos: ancho de material, distancia entre marquillas, manga, repeticiones, bandas y máquina (COMEXI
        F2).
      </p>
    </div>
  );
}

export function ListaAvisos({
  avisos,
  error,
  testid,
}: {
  avisos: { codigo: string; bloquea: boolean; mensaje: string }[];
  error?: string | null;
  testid: string;
}) {
  return (
    <div data-testid={testid} className="space-y-2" aria-live="polite">
      {error && (
        <p className="flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 bg-red-50 text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </p>
      )}
      {avisos.map((x) => (
        <p
          key={`${x.codigo}:${x.mensaje}`}
          className={`flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 ${
            x.bloquea ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
          }`}
        >
          {x.bloquea ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Info className="w-4 h-4 shrink-0" />}
          {x.mensaje}
        </p>
      ))}
    </div>
  );
}
