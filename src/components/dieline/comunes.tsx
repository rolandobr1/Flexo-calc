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
  /** Márgenes iguales a las zonas sin tinta (y se mueven con ellas). */
  enlazada: boolean;
  paso: string;
  izq: string;
  der: string;
  arriba: string;
  abajo: string;
}

export const CUADRICULA_INICIAL: FormCuadricula = {
  activa: false,
  enlazada: true,
  paso: '',
  izq: '',
  der: '',
  arriba: '',
  abajo: '',
};

export type CampoCuadricula = 'paso' | 'izq' | 'der' | 'arriba' | 'abajo';

/** Valor que se muestra de un campo de la cuadrícula: lo escrito o el de por defecto; enlazada, los márgenes son los de las zonas sin tinta. */
export function valorDeCuadricula(
  c: FormCuadricula,
  k: CampoCuadricula,
  def: { paso: number; lados: number; der?: number; arriba: number; abajo: number } | null,
): string {
  const porDefecto = def
    ? { paso: def.paso, izq: def.lados, der: def.der ?? def.lados, arriba: def.arriba, abajo: def.abajo }[k]
    : null;
  const deDefecto = porDefecto === null ? '' : String(+porDefecto.toFixed(4));
  if (k !== 'paso' && c.enlazada) return deDefecto;
  return c[k] !== '' ? c[k] : deDefecto;
}

const MARGENES: [Exclude<CampoCuadricula, 'paso'>, string][] = [
  ['arriba', 'Arriba'],
  ['abajo', 'Abajo'],
  ['izq', 'Izquierda'],
  ['der', 'Derecha'],
];

export function EditorCuadricula({
  pre,
  cuadricula,
  setCuadricula,
  valor: valorCuadricula,
  unidad,
  plano,
  cambiarZonas,
}: {
  pre: string;
  cuadricula: FormCuadricula;
  setCuadricula: React.Dispatch<React.SetStateAction<FormCuadricula>>;
  valor: (k: CampoCuadricula) => string;
  unidad: Unidad;
  /** Ancho y alto del plano (para el tamaño total de la cuadrícula); null sin plano. */
  plano: { ancho: number; alto: number } | null;
  /** Enlazada: cambiar el tamaño de la cuadrícula cambia las zonas sin tinta (repartido igual a cada lado). */
  cambiarZonas: (m: Partial<Record<Exclude<CampoCuadricula, 'paso'>, string>>) => void;
}) {
  const f = (v: number) => String(+v.toFixed(4));
  const nv = (k: CampoCuadricula) => Number(valorCuadricula(k)) || 0;
  const tamano = (eje: 'ancho' | 'alto') =>
    !plano ? '' : eje === 'ancho' ? f(plano.ancho - nv('izq') - nv('der')) : f(plano.alto - nv('arriba') - nv('abajo'));
  // El rectángulo queda centrado: lo que sobra se reparte igual a cada lado.
  const cambiarTamano = (eje: 'ancho' | 'alto', v: string) => {
    const t = Number(v);
    const total = plano ? plano[eje] : 0;
    if (!plano || !(t > 0) || t > total) return;
    const m = f((total - t) / 2);
    const margenes = eje === 'ancho' ? { izq: m, der: m } : { arriba: m, abajo: m };
    if (cuadricula.enlazada) cambiarZonas(margenes);
    else setCuadricula((c) => ({ ...c, ...margenes }));
  };
  const editada =
    !cuadricula.enlazada ||
    !!(cuadricula.paso || cuadricula.izq || cuadricula.der || cuadricula.arriba || cuadricula.abajo);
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
        {cuadricula.activa && editada && (
          <button
            onClick={() => setCuadricula((c) => ({ ...CUADRICULA_INICIAL, activa: c.activa }))}
            className={`text-xs font-bold text-brand-700 hover:underline ${presionable}`}
          >
            Volver a los valores por defecto
          </button>
        )}
      </div>
      {cuadricula.activa && (
        <>
          <p className="text-[11px] text-neutral-500 -mt-1">
            Fondo blanco y cuadros negros de 0.25". El tamaño total de la cuadrícula sale escrito en el plano.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Medida
              id={`${pre}-cuadricula-ancho`}
              etiqueta="Ancho de la cuadrícula"
              ayuda="Rectángulo total, centrado"
              pulg={tamano('ancho')}
              onPulg={(v) => cambiarTamano('ancho', v)}
              unidad={unidad}
            />
            <Medida
              id={`${pre}-cuadricula-alto`}
              etiqueta="Alto de la cuadrícula"
              ayuda="Rectángulo total, centrado"
              pulg={tamano('alto')}
              onPulg={(v) => cambiarTamano('alto', v)}
              unidad={unidad}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
            <input
              id={`${pre}-cuadricula-enlazada`}
              type="checkbox"
              checked={cuadricula.enlazada}
              onChange={(e) => {
                const enlazada = e.target.checked;
                // Al desenlazar, los márgenes arrancan en los de las zonas sin tinta.
                setCuadricula((c) =>
                  enlazada
                    ? { ...c, enlazada, izq: '', der: '', arriba: '', abajo: '' }
                    : {
                        ...c,
                        enlazada,
                        izq: valorCuadricula('izq'),
                        der: valorCuadricula('der'),
                        arriba: valorCuadricula('arriba'),
                        abajo: valorCuadricula('abajo'),
                      },
                );
              }}
              className="w-4 h-4 accent-brand-600"
            />
            Márgenes enlazados a las zonas sin tinta
          </label>
          {cuadricula.enlazada ? (
            <p data-testid={`${pre}-cuadricula-margenes`} className="text-[11px] text-neutral-500 -mt-1">
              Llena el espacio entre las zonas sin tinta (arriba {valorCuadricula('arriba')}", abajo{' '}
              {valorCuadricula('abajo')}", izquierda {valorCuadricula('izq')}", derecha {valorCuadricula('der')}"). Si
              cambias el tamaño de la cuadrícula, cambian las zonas; si cambias las zonas, cambia la cuadrícula.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {MARGENES.map(([k, etiqueta]) => (
                <div key={k}>
                  <Medida
                    id={`${pre}-cuadricula-${k}`}
                    etiqueta={etiqueta}
                    ayuda="Desde ese borde del plano"
                    pulg={valorCuadricula(k)}
                    onPulg={(v) => setCuadricula((c) => ({ ...c, [k]: v }))}
                    unidad={unidad}
                  />
                </div>
              ))}
            </div>
          )}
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
  etiqueta = 'Cargar solicitud (PDF)',
  destacado = false,
}: {
  pre: string;
  leyendo: boolean;
  cargada: boolean;
  error: string | null;
  onArchivo: (f: File) => void;
  etiqueta?: string;
  /** Botón principal (relleno) en lugar de borde. */
  destacado?: boolean;
}) {
  const cargarSolicitud = onArchivo;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-full cursor-pointer ${presionable} ${
            destacado
              ? 'bg-brand-600 text-white hover:bg-brand-700'
              : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
          } ${leyendoSolicitud ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <FileText className="w-4 h-4" />
          {leyendoSolicitud ? 'Leyendo…' : solicitud ? 'Cargar otra solicitud' : etiqueta}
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
  campos = CAMPOS_TEXTO,
  colores = true,
  nota,
}: {
  pre: string;
  cajetin: DatosCajetin;
  cambiar: (c: CampoCajetin, v: string) => void;
  deSolicitud: Set<CampoCajetin>;
  idioma: Idioma;
  /** Casillas de texto que se muestran (por defecto, las del Dieline). */
  campos?: [CampoCajetin, string, string?][];
  /** Mostrar la lista de colores y anilox (la calculadora la tiene junto a "Colores"). */
  colores?: boolean;
  nota?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {campos.map(([c, etiqueta, ph]) => (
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
      {colores && (
        <>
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
        </>
      )}
      {nota ?? (
      <p className="text-[11px] text-neutral-500">
        Se calculan solos: ancho de material, distancia entre marquillas, manga, repeticiones, bandas y máquina (COMEXI
        F2).
      </p>
      )}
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

export type ExtremoSinTinta = 'arriba' | 'abajo' | 'izq' | 'der';
export const EXTREMOS_SIN_TINTA: [ExtremoSinTinta, string][] = [
  ['arriba', 'Arriba'],
  ['abajo', 'Abajo'],
  ['izq', 'Izquierda'],
  ['der', 'Derecha'],
];

/** Medida de la zona sin tinta en cada uno de los 4 extremos del plano (0 = sin franja en ese extremo). */
export function EditorSinTinta({
  pre,
  valor,
  onCambio,
  unidad,
}: {
  pre: string;
  /** Texto en pulgadas de cada extremo, tal como se muestra. */
  valor: (e: ExtremoSinTinta) => string;
  onCambio: (e: ExtremoSinTinta, v: string) => void;
  unidad: Unidad;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" data-testid={`${pre}-sin-tinta`}>
      {EXTREMOS_SIN_TINTA.map(([e, nombre]) => (
        <div key={e}>
          <Medida
            id={`${pre}-st-${e}`}
            etiqueta={nombre}
            ayuda="0 = sin franja"
            pulg={valor(e)}
            onPulg={(v) => onCambio(e, v)}
            unidad={unidad}
          />
        </div>
      ))}
    </div>
  );
}
