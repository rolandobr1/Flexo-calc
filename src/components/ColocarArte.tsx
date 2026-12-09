/**
 * Arte suelto: colocar la imagen del frente (y la del dorso) dentro de la funda del paso ①,
 * con líneas punteadas en los bordes del arte y cotas de las distancias a los bordes de la funda.
 */
import React, { useEffect, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AlertCircle, Link2, Link2Off, Loader2, RotateCw, Upload, X } from 'lucide-react';
import {
  carasDeFunda,
  centrar,
  colocacionesEnLamina,
  colocacionInicial,
  conAlto,
  conAncho,
  conAnchoLibre,
  conAltoLibre,
  extremosCara,
  girarColocacion,
  tramosArriba,
  limitar,
  type Cara,
  type Colocacion,
  type OpcionDorso,
} from '../lib/arteSuelto';
import type { RectIn } from '../lib/medicion';
import { girarImagen } from '../services/componerArte';
import { archivoDelPortapapeles, cargarArte, TIPOS_ACEPTADOS, validarArchivo } from '../services/cargarArte';
import { presionable } from './BarraNavegacion';
import type { DatosFunda } from './PasoFunda';

export interface ImagenColocada {
  dataUrl: string;
  /** ancho ÷ alto de la imagen. */
  proporcion: number;
  col: Colocacion;
  /** Ancho y alto enlazados (mantienen la proporción). Por defecto, sí. */
  enlazada?: boolean;
}

export interface EstadoColocacion {
  frente: ImagenColocada | null;
  dorso: ImagenColocada | null;
  opcionDorso: OpcionDorso;
  /** Con "Igual al frente": true = el dorso copia al frente en todo; false = usa `dorsoPropio`. */
  dorsoSigueFrente: boolean;
  /** Dorso con la misma imagen del frente pero movido y girado por su cuenta. */
  dorsoPropio: ImagenColocada | null;
}

export const COLOCACION_VACIA: EstadoColocacion = {
  frente: null,
  dorso: null,
  opcionDorso: 'igual',
  dorsoSigueFrente: true,
  dorsoPropio: null,
};

type Lado = 'frente' | 'dorso';

/** Caras de la funda del paso ① (vacío si falta el tamaño). */
export function carasDe(datos: DatosFunda): Cara[] {
  const largo = parseFloat(datos.largo);
  const ancho = parseFloat(datos.medidaManga);
  if (!(largo > 0) || !(ancho > 0)) return [];
  return carasDeFunda({ tipo: datos.tipo, largo, ancho, largoEs: datos.largoEs, fuelle: parseFloat(datos.fuelle) || 0 });
}

/** El dorso se elige solo si hay dos caras y en ① el dorso va impreso. */
export function opcionEfectiva(datos: DatosFunda, caras: Cara[], v: EstadoColocacion): OpcionDorso {
  return caras.length === 2 && datos.dorsoImpreso ? v.opcionDorso : 'ninguno';
}

/** Colocaciones metidas en sus caras (si la funda cambió de tamaño). */
export function colocacionAjustada(v: EstadoColocacion, caras: Cara[]): EstadoColocacion {
  const aj = (im: ImagenColocada | null, cara: Cara | undefined) => (im && cara ? { ...im, col: limitar(im.col, cara) } : im);
  return {
    ...v,
    frente: aj(v.frente, caras[0]),
    dorso: aj(v.dorso, caras[1]),
    dorsoPropio: aj(v.dorsoPropio, caras[1]),
  };
}

/** Imagen del dorso que se ve y se mide: copia del frente, la del frente movida aparte, u otra imagen. */
export function imagenDelDorso(v: EstadoColocacion, op: OpcionDorso): ImagenColocada | null {
  if (op === 'igual') return v.dorsoSigueFrente || !v.dorsoPropio ? v.frente : v.dorsoPropio;
  if (op === 'otra') return v.dorso;
  return null;
}

/** Imágenes de la lámina con su rectángulo en pulgadas, para armarla. */
export function imagenesDeLamina(datos: DatosFunda, v: EstadoColocacion): { dataUrl: string; rect: RectIn }[] {
  const caras = carasDe(datos);
  if (!caras.length || !v.frente) return [];
  const op = opcionEfectiva(datos, caras, v);
  const d = imagenDelDorso(v, op);
  const rects = colocacionesEnLamina(caras, v.frente.col, d?.col ?? null, op);
  const urls = [v.frente.dataUrl, d?.dataUrl];
  return rects.map((rect, i) => ({ dataUrl: urls[i]!, rect }));
}

const pulg = (v: number) => `${(Math.abs(v) < 5e-4 ? 0 : v).toFixed(3).replace(/\.?0+$/, '')}"`;
const r3 = (v: number) => String(+v.toFixed(3));
const inputCls = 'mt-1 w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-sm';

/** Campo numérico que deja escribir libre y aplica cada valor válido (> 0, o ≥ 0 si se permite). */
function CampoNum({
  id,
  etiqueta,
  valor,
  onValor,
  cero = false,
}: {
  id: string;
  etiqueta: string;
  valor: number;
  onValor: (v: number) => void;
  cero?: boolean;
}) {
  const [txt, setTxt] = useState(r3(valor));
  const [foco, setFoco] = useState(false);
  useEffect(() => {
    if (!foco) setTxt(r3(valor));
  }, [valor, foco]);
  return (
    <label className="block text-xs font-bold text-neutral-600">
      {etiqueta}
      <div className="relative">
        <input
          id={id}
          type="number"
          step="0.125"
          min="0"
          value={foco ? txt : r3(valor)}
          onFocus={() => {
            setTxt(r3(valor));
            setFoco(true);
          }}
          onBlur={() => setFoco(false)}
          onChange={(e) => {
            setTxt(e.target.value);
            const v = parseFloat(e.target.value);
            if (v > 0 || (cero && v === 0)) onValor(v);
          }}
          className={inputCls + ' pr-12'}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 text-xs text-neutral-400">pulg</span>
      </div>
    </label>
  );
}

function Panel({
  lado,
  titulo,
  im,
  cara,
  onCambio,
  onSubir,
  cargando,
  onGirar,
  soloPosicion = false,
}: {
  lado: Lado;
  titulo: string;
  im: ImagenColocada | null;
  cara: Cara;
  onCambio: (im: ImagenColocada | null) => void;
  onSubir: (f: File) => void;
  cargando: boolean;
  onGirar?: () => void;
  /** Dorso con la imagen del frente: solo se mueve y cambia de tamaño (sin subir ni quitar). */
  soloPosicion?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const set = (col: Colocacion) => im && onCambio({ ...im, col: limitar(col, cara) });
  const pre = `colocar-${lado}`;
  const enlazada = im?.enlazada !== false;
  return (
    <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-black text-neutral-800">{titulo}</p>
        {im && !soloPosicion && (
          <button
            onClick={() => onCambio(null)}
            aria-label="Quitar imagen"
            title="Quitar imagen"
            className="p-1.5 border border-neutral-200 rounded-lg text-neutral-500 hover:text-red-500 hover:bg-red-50 bg-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <input
        ref={ref}
        data-testid={`subir-${lado}`}
        type="file"
        accept={TIPOS_ACEPTADOS.join(',')}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSubir(f);
          e.target.value = '';
        }}
      />
      {!im ? (
        <button
          onClick={() => ref.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) onSubir(f);
          }}
          className="w-full border-2 border-dashed border-neutral-200 hover:border-brand-300 hover:bg-brand-50/50 rounded-xl p-5 flex flex-col items-center gap-2 text-xs font-bold text-neutral-600"
        >
          {cargando ? <Loader2 className="w-6 h-6 text-brand-500 animate-spin" /> : <Upload className="w-6 h-6 text-neutral-400" />}
          {cargando ? 'Abriendo imagen...' : 'Subir imagen (PDF, JPG, PNG, WEBP)'}
          {lado === 'frente' && !cargando && <span className="font-normal text-neutral-400">o pégala con Ctrl+V</span>}
        </button>
      ) : (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
            <CampoNum
              id={`${pre}-ancho`}
              etiqueta="Ancho del arte"
              valor={im.col.ancho}
              onValor={(v) => onCambio({ ...im, col: enlazada ? conAncho(im.col, v, cara) : conAnchoLibre(im.col, v, cara) })}
            />
            <button
              data-testid={`proporcion-${lado}`}
              aria-pressed={enlazada}
              aria-label={enlazada ? 'Proporción enlazada' : 'Proporción libre'}
              title={enlazada ? 'Proporción enlazada: clic para cambiar ancho y alto por separado' : 'Proporción libre: clic para enlazar'}
              onClick={() => onCambio({ ...im, enlazada: !enlazada })}
              className={`mb-0.5 p-2 rounded-lg border ${presionable} ${
                enlazada ? 'bg-brand-50 border-brand-200 text-brand-700' : 'bg-white border-neutral-200 text-neutral-400'
              }`}
            >
              {enlazada ? <Link2 className="w-4 h-4" /> : <Link2Off className="w-4 h-4" />}
            </button>
            <CampoNum
              id={`${pre}-alto`}
              etiqueta="Alto del arte"
              valor={im.col.alto}
              onValor={(v) => onCambio({ ...im, col: enlazada ? conAlto(im.col, v, cara) : conAltoLibre(im.col, v, cara) })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <CampoNum id={`${pre}-x`} etiqueta="Desde la izquierda" cero valor={im.col.x} onValor={(v) => set({ ...im.col, x: v })} />
            <CampoNum id={`${pre}-y`} etiqueta="Desde arriba" cero valor={im.col.y} onValor={(v) => set({ ...im.col, y: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            {([
              ['x', 'Centrar horizontal', '↔ Centrar'],
              ['y', 'Centrar vertical', '↕ Centrar'],
            ] as const).map(([eje, nombre, txt]) => (
              <button
                key={eje}
                aria-label={nombre}
                onClick={() => set(centrar(im.col, cara, eje))}
                className={`text-xs font-bold text-neutral-700 bg-white border border-neutral-200 hover:border-neutral-300 px-3 py-1.5 rounded-lg ${presionable}`}
              >
                {txt}
              </button>
            ))}
            {onGirar && (
              <button
                aria-label="Girar 90°"
                title="Girar 90°"
                onClick={onGirar}
                className={`text-xs font-bold text-neutral-700 bg-white border border-neutral-200 hover:border-neutral-300 px-3 py-1.5 rounded-lg inline-flex items-center gap-1 ${presionable}`}
              >
                <RotateCw className="w-3.5 h-3.5" /> Girar
              </button>
            )}
            <button
              onClick={() => onCambio({ ...im, col: colocacionInicial(im.proporcion, cara) })}
              className={`text-xs font-bold text-neutral-700 bg-white border border-neutral-200 hover:border-neutral-300 px-3 py-1.5 rounded-lg ${presionable}`}
            >
              Lo más grande posible
            </button>
          </div>
          <p className="text-[11px] text-neutral-500">También puedes arrastrar la imagen en la vista.</p>
        </>
      )}
    </div>
  );
}

/** Vista: funda abierta con las imágenes, líneas punteadas en los bordes del arte y cotas. */
function Vista({
  caras,
  colocadas,
  onMover,
}: {
  caras: Cara[];
  colocadas: { lado: Lado; dataUrl: string; col: Colocacion; cara: Cara; arrastrable: boolean }[];
  onMover: (lado: Lado, col: Colocacion) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const arrastre = useRef<{ lado: Lado; x: number; y: number; col: Colocacion; cara: Cara } | null>(null);
  const W = Math.max(...caras.map((c) => extremosCara(c).x1));
  const H = Math.max(...caras.map((c) => c.alto));
  const fs = Math.max(W, H) * 0.018;
  const dosCaras = caras.length === 2;
  const g1 = fs * 1.6; // fila de cotas parciales
  const gCara = fs * 4.4; // fila del total de cada cara (frente y dorso)
  const g2 = dosCaras ? fs * 6.2 : fs * 4.4; // fila del total de la lámina
  const frente = colocadas.find((c) => c.lado === 'frente');
  const dorso = colocadas.find((c) => c.lado === 'dorso');
  const yDistinta = !!(frente && dorso && (Math.abs(frente.col.y - dorso.col.y) > 1e-6 || Math.abs(frente.col.alto - dorso.col.alto) > 1e-6));
  const padL = g2 + fs * 1.2;
  const padR = yDistinta ? g1 + fs * 1.5 : fs;
  const padT = g2 + fs * 1.2;
  const padB = fs;
  const ext = fs * 0.6;
  const trazo = Math.max(W, H) / 900;

  const cotaH = (x0: number, x1: number, y: number, key: string, total = false, tipo = 'x', subir = 0, escala = 1, prefijo = '') => (
    <g key={key}>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke="#404040" strokeWidth={trazo} />
      <line x1={x0} y1={y - fs * 0.35} x2={x0} y2={y + fs * 0.35} stroke="#404040" strokeWidth={trazo} />
      <line x1={x1} y1={y - fs * 0.35} x2={x1} y2={y + fs * 0.35} stroke="#404040" strokeWidth={trazo} />
      {x1 - x0 > 1e-6 && (
        <text data-cota={tipo} x={(x0 + x1) / 2} y={y - fs * 0.35 - subir} fontSize={total ? fs * 1.05 : fs * escala} textAnchor="middle" fill="#262626" fontWeight={total ? 700 : 400}>
          {prefijo}
          {pulg(x1 - x0)}
        </text>
      )}
    </g>
  );
  const cotaV = (y0: number, y1: number, x: number, key: string, total = false, derecha = false) => (
    <g key={key}>
      <line x1={x} y1={y0} x2={x} y2={y1} stroke="#404040" strokeWidth={trazo} />
      <line x1={x - fs * 0.35} y1={y0} x2={x + fs * 0.35} y2={y0} stroke="#404040" strokeWidth={trazo} />
      <line x1={x - fs * 0.35} y1={y1} x2={x + fs * 0.35} y2={y1} stroke="#404040" strokeWidth={trazo} />
      {y1 - y0 > 1e-6 && (
        <text
          data-cota="y"
          x={0}
          y={0}
          transform={`translate(${derecha ? x + fs * 1.05 : x - fs * 0.35} ${(y0 + y1) / 2}) rotate(-90)`}
          fontSize={total ? fs * 1.05 : fs}
          textAnchor="middle"
          fill="#262626"
          fontWeight={total ? 700 : 400}
        >
          {pulg(y1 - y0)}
        </text>
      )}
    </g>
  );

  const escalaPantalla = () => {
    const m = svgRef.current?.getScreenCTM();
    return m ? m.a : 1;
  };

  return (
    <svg
      ref={svgRef}
      data-testid="colocar-vista"
      viewBox={`${-padL} ${-padT} ${W + padL + padR} ${H + padT + padB}`}
      className="w-full h-auto bg-white rounded-2xl border border-neutral-200 select-none touch-none"
      onPointerMove={(e) => {
        const a = arrastre.current;
        if (!a) return;
        const k = escalaPantalla();
        onMover(a.lado, limitar({ ...a.col, x: a.col.x + (e.clientX - a.x) / k, y: a.col.y + (e.clientY - a.y) / k }, a.cara));
      }}
      onPointerUp={() => (arrastre.current = null)}
      onPointerLeave={() => (arrastre.current = null)}
    >
      {caras.map((c, i) => {
        const x = extremosCara(c);
        return (
          <rect key={i} data-cara={i === 0 ? 'frente' : 'dorso'} x={x.x0} y={0} width={x.x1 - x.x0} height={c.alto} fill="#ffffff" stroke="#000000" strokeWidth={trazo * 1.5} />
        );
      })}
      {/* Fuelle: línea continua donde empieza (el otro borde es el doblez del centro). */}
      {caras.map((c, i) => {
        if (!c.fuelle) return null;
        const xf = c.fuelle.x0 < c.x0 ? c.fuelle.x1 : c.fuelle.x0;
        return (
          <g key={`f${i}`} pointerEvents="none">
            <line data-fuelle={i === 0 ? 'frente' : 'dorso'} x1={xf} y1={0} x2={xf} y2={c.alto} stroke="#000000" strokeWidth={trazo * 1.5} />
            <text
              data-fuelle-texto
              x={0}
              y={0}
              transform={`translate(${(c.fuelle.x0 + c.fuelle.x1) / 2 + fs * 0.3} ${c.alto / 2}) rotate(-90)`}
              fontSize={fs * 0.8}
              textAnchor="middle"
              fill="#737373"
              fontWeight={700}
            >
              FUELLE {pulg(c.fuelle.x1 - c.fuelle.x0)}
            </text>
          </g>
        );
      })}
      {caras.length === 2 &&
        caras.map((c, i) => (
          <text key={i} x={c.x0 + c.ancho / 2} y={H - fs * 0.5} fontSize={fs * 0.85} textAnchor="middle" fill="#a3a3a3" fontWeight={700}>
            {i === 0 ? 'FRENTE' : 'DORSO'}
          </text>
        ))}
      {colocadas.map((c) => (
        <image
          key={c.lado}
          data-imagen={c.lado}
          href={c.dataUrl}
          xlinkHref={c.dataUrl}
          x={c.cara.x0 + c.col.x}
          y={c.col.y}
          width={c.col.ancho}
          height={c.col.alto}
          preserveAspectRatio="none"
          style={{ cursor: c.arrastrable ? 'move' : 'default' }}
          onPointerDown={(e) => {
            if (!c.arrastrable) return;
            e.preventDefault();
            (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture?.(e.pointerId);
            arrastre.current = { lado: c.lado, x: e.clientX, y: e.clientY, col: c.col, cara: c.cara };
          }}
        />
      ))}
      {/* Líneas punteadas en los cuatro bordes de cada arte, de borde a borde de la funda. */}
      {colocadas.map((c) => {
        const x0 = c.cara.x0 + c.col.x;
        const x1 = x0 + c.col.ancho;
        const y0 = c.col.y;
        const y1 = y0 + c.col.alto;
        const p = { stroke: '#404040', strokeWidth: trazo, strokeDasharray: `${fs * 0.5} ${fs * 0.35}`, 'data-linea': 'guia' };
        return (
          <g key={`g-${c.lado}`} pointerEvents="none">
            <line {...p} x1={x0} y1={-g1 - ext} x2={x0} y2={H} />
            <line {...p} x1={x1} y1={-g1 - ext} x2={x1} y2={H} />
            <line {...p} x1={-g1 - ext} y1={y0} x2={W} y2={y0} />
            <line {...p} x1={-g1 - ext} y1={y1} x2={W} y2={y1} />
          </g>
        );
      })}
      {/* Cotas arriba: por cara, margen | arte | margen y el fuelle; el total de cada cara; el total de la lámina. */}
      {(() => {
        // Todas en una línea. El fuelle dice "Fuelle 2"" (con letra un poco más chica si hace falta,
        // o "FF 2"" si aun así no cabe). Lo que cabe en su tramo se queda en la línea; una medida que
        // no cabe se achica y, solo si pisa a otra, sube un nivel.
        const anchoTexto = (t: string, e: number) => t.length * fs * 0.55 * e;
        const etiquetas = caras.flatMap((cara, i) => {
          const im = colocadas.find((c) => c.cara === cara);
          return tramosArriba(cara, im?.col ?? null).map((t, k) => {
            const largo = t.x1 - t.x0;
            const cabe = (txt: string, e: number) => anchoTexto(txt, e) <= largo * 0.95;
            const opciones = (t.fuelle ? ['Fuelle ', 'FF '] : ['']).flatMap((p) => [1, 0.9, 0.8].map((e) => ({ p, e })));
            const elegida = opciones.find((o) => cabe(o.p + pulg(largo), o.e));
            const prefijo = elegida?.p ?? (t.fuelle ? 'FF ' : '');
            const escala = elegida?.e ?? 0.75;
            const medio = anchoTexto(prefijo + pulg(largo), escala) / 2;
            const c = (t.x0 + t.x1) / 2;
            return { t, key: `${i}-${k}`, prefijo, escala, ini: c - medio, fin: c + medio, cabe: !!elegida, nivel: 0 };
          });
        });
        const niveles: { ini: number; fin: number }[][] = [[], [], []];
        const choca = (n: number, e: { ini: number; fin: number }) =>
          niveles[n].some((o) => e.ini < o.fin + fs * 0.15 && o.ini < e.fin + fs * 0.15);
        for (const e of etiquetas.filter((e) => e.cabe)) niveles[0].push(e);
        for (const e of etiquetas.filter((e) => !e.cabe)) {
          e.nivel = [0, 1, 2].find((n) => !choca(n, e)) ?? 2;
          niveles[e.nivel].push(e);
        }
        return (
          <g>
            {etiquetas.map((e) =>
              cotaH(e.t.x0, e.t.x1, -g1, e.key, false, e.t.fuelle ? 'fuelle' : 'x', e.nivel * fs * 1.15, e.escala, e.prefijo),
            )}
            {dosCaras && caras.map((cara, i) => cotaH(extremosCara(cara).x0, extremosCara(cara).x1, -gCara, `cara${i}`, false, 'cara'))}
          </g>
        );
      })()}
      {cotaH(0, W, -g2, 'total-x', true)}
      {/* Cotas a la izquierda: las del frente; a la derecha las del dorso si su alto o posición difieren. */}
      {frente && (
        <g>
          {cotaV(0, frente.col.y, -g1, 'a')}
          {cotaV(frente.col.y, frente.col.y + frente.col.alto, -g1, 'b')}
          {cotaV(frente.col.y + frente.col.alto, H, -g1, 'c')}
        </g>
      )}
      {cotaV(0, H, -g2, 'total-y', true)}
      {dorso && yDistinta && (
        <g>
          {cotaV(0, dorso.col.y, W + g1 * 0.6, 'a', false, true)}
          {cotaV(dorso.col.y, dorso.col.y + dorso.col.alto, W + g1 * 0.6, 'b', false, true)}
          {cotaV(dorso.col.y + dorso.col.alto, H, W + g1 * 0.6, 'c', false, true)}
        </g>
      )}
    </svg>
  );
}

export default function ColocarArte({
  datos,
  valor,
  onCambio,
  onIrFunda,
}: {
  datos: DatosFunda;
  valor: EstadoColocacion;
  onCambio: (v: EstadoColocacion) => void;
  onIrFunda: () => void;
}) {
  const [cargando, setCargando] = useState<Lado | null>(null);
  const [error, setError] = useState('');
  const [girando, setGirando] = useState(false);
  const caras = carasDe(datos);
  const v = colocacionAjustada(valor, caras);
  const op = opcionEfectiva(datos, caras, v);
  const hayDorso = caras.length === 2 && datos.dorsoImpreso;

  const subir = async (lado: Lado, f: File) => {
    setError('');
    const err = validarArchivo(f);
    if (err) return setError(err);
    const cara = caras[lado === 'frente' ? 0 : 1];
    if (!cara) return;
    setCargando(lado);
    try {
      const a = await cargarArte(f, 1);
      const proporcion = a.anchoPx / a.altoPx;
      const nueva = { dataUrl: a.dataUrl, proporcion, col: colocacionInicial(proporcion, cara) };
      // Imagen nueva en el frente: el dorso independiente con la misma imagen arranca otra vez desde ella.
      const propio = lado === 'frente' && caras[1] ? { ...nueva, col: colocacionInicial(proporcion, caras[1]) } : v.dorsoPropio;
      onCambio({ ...v, [lado]: nueva, dorsoPropio: propio });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo abrir el archivo.');
    } finally {
      setCargando(null);
    }
  };

  // Ctrl+V: pegar la imagen del frente mientras no haya una.
  const subirRef = useRef(subir);
  subirRef.current = subir;
  useEffect(() => {
    if (v.frente) return;
    const onPaste = (e: ClipboardEvent) => {
      const f = archivoDelPortapapeles(e.clipboardData);
      if (f) {
        e.preventDefault();
        subirRef.current('frente', f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [!!v.frente]);

  if (!caras.length) {
    return (
      <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-xs font-bold text-red-700 flex items-center gap-2">
        <AlertCircle className="w-4 h-4" /> Completa el tamaño en el paso Funda.
        <button onClick={onIrFunda} className="underline">
          Ir a Funda
        </button>
      </div>
    );
  }

  const colocadas: { lado: Lado; dataUrl: string; col: Colocacion; cara: Cara; arrastrable: boolean }[] = [];
  if (v.frente) colocadas.push({ lado: 'frente', dataUrl: v.frente.dataUrl, col: v.frente.col, cara: caras[0], arrastrable: true });
  const dorsoIm = imagenDelDorso(v, op);
  const dorsoLibre = op === 'otra' || (op === 'igual' && !v.dorsoSigueFrente && !!v.dorsoPropio);
  if (caras[1] && dorsoIm)
    colocadas.push({ lado: 'dorso', dataUrl: dorsoIm.dataUrl, col: dorsoIm.col, cara: caras[1], arrastrable: dorsoLibre });
  /** Dónde se guarda el dorso que se mueve: la imagen "otra" o la copia propia. */
  const claveDorso = op === 'igual' ? 'dorsoPropio' : 'dorso';

  const mover = (lado: Lado, col: Colocacion) => {
    const clave = lado === 'frente' ? 'frente' : claveDorso;
    const im = v[clave];
    if (im) onCambio({ ...v, [clave]: { ...im, col } });
  };

  const girar = async (lado: Lado) => {
    const clave = lado === 'frente' ? 'frente' : claveDorso;
    const im = v[clave];
    const cara = caras[lado === 'frente' ? 0 : 1];
    if (!im || !cara || girando) return;
    setGirando(true);
    try {
      const dataUrl = await girarImagen(im.dataUrl);
      const girada = { dataUrl, proporcion: 1 / im.proporcion, col: girarColocacion(im.col, cara) };
      onCambio({ ...v, [clave]: girada });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo girar la imagen.');
    } finally {
      setGirando(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 rounded-xl border border-red-100 text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="text-xs font-bold">{error}</p>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-2">
          <p className="text-xs font-bold text-neutral-600">
            Funda abierta del paso Funda{caras.length === 2 ? ' (frente y dorso)' : ''}. Las líneas punteadas marcan los bordes del arte; las cotas, sus distancias a los bordes de la funda.
          </p>
          <Vista caras={caras} colocadas={colocadas} onMover={mover} />
        </div>
        <div className="space-y-3">
          <Panel
            lado="frente"
            titulo={caras.length === 2 ? 'Frente' : 'Arte'}
            im={v.frente}
            cara={caras[0]}
            cargando={cargando === 'frente'}
            onSubir={(f) => subir('frente', f)}
            onCambio={(im) => onCambio({ ...v, frente: im })}
            onGirar={() => girar('frente')}
          />
          {hayDorso && (
            <div className="space-y-2">
              <p className="text-sm font-black text-neutral-800">Dorso</p>
              <div className="flex bg-neutral-100 rounded-xl p-1 text-xs">
                {([
                  ['igual', 'Igual al frente'],
                  ['otra', 'Otra imagen'],
                  ['ninguno', 'Sin arte'],
                ] as const).map(([o, t]) => (
                  <button
                    key={o}
                    onClick={() => onCambio({ ...v, opcionDorso: o })}
                    aria-pressed={v.opcionDorso === o}
                    className={`flex-1 px-3 py-1.5 rounded-lg font-bold transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-150 ease-out ${
                      v.opcionDorso === o ? 'bg-white shadow text-brand-700' : 'text-neutral-500'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {v.opcionDorso === 'igual' && v.frente && (
                <label className="flex items-center gap-2 text-xs font-bold text-neutral-700 cursor-pointer">
                  <input
                    id="colocar-dorso-sigue"
                    type="checkbox"
                    checked={v.dorsoSigueFrente}
                    onChange={(e) =>
                      onCambio(
                        e.target.checked
                          ? { ...v, dorsoSigueFrente: true }
                          : { ...v, dorsoSigueFrente: false, dorsoPropio: v.frente ? { ...v.frente } : null },
                      )
                    }
                    className="w-4 h-4 accent-brand-600"
                  />
                  Misma posición que el frente
                </label>
              )}
              {v.opcionDorso === 'igual' && !v.dorsoSigueFrente && v.dorsoPropio && (
                <Panel
                  lado="dorso"
                  titulo="Posición del dorso"
                  im={v.dorsoPropio}
                  cara={caras[1]}
                  cargando={false}
                  soloPosicion
                  onSubir={() => undefined}
                  onCambio={(im) => im && onCambio({ ...v, dorsoPropio: im })}
                  onGirar={() => girar('dorso')}
                />
              )}
              {v.opcionDorso === 'otra' && (
                <Panel
                  lado="dorso"
                  titulo="Imagen del dorso"
                  im={v.dorso}
                  cara={caras[1]}
                  cargando={cargando === 'dorso'}
                  onSubir={(f) => subir('dorso', f)}
                  onCambio={(im) => onCambio({ ...v, dorso: im })}
                  onGirar={() => girar('dorso')}
                />
              )}
            </div>
          )}
          <p className="text-[11px] text-neutral-500">Cuando esté como quieres, usa “Listo, medir” abajo.</p>
        </div>
      </div>
    </div>
  );
}

/**
 * La vista de colocar como plano (SVG en pulgadas, sin la etiqueta <svg>) para la hoja que se descarga:
 * lámina, arte, fuelle, líneas punteadas y cotas.
 */
export function svgVistaColocacion(datos: DatosFunda, valor: EstadoColocacion): { svg: string; ancho: number; alto: number } | null {
  const caras = carasDe(datos);
  if (!caras.length) return null;
  const v = colocacionAjustada(valor, caras);
  const op = opcionEfectiva(datos, caras, v);
  const colocadas: { lado: Lado; dataUrl: string; col: Colocacion; cara: Cara; arrastrable: boolean }[] = [];
  if (v.frente) colocadas.push({ lado: 'frente', dataUrl: v.frente.dataUrl, col: v.frente.col, cara: caras[0], arrastrable: false });
  const d = imagenDelDorso(v, op);
  if (caras[1] && d) colocadas.push({ lado: 'dorso', dataUrl: d.dataUrl, col: d.col, cara: caras[1], arrastrable: false });
  const html = renderToStaticMarkup(<Vista caras={caras} colocadas={colocadas} onMover={() => undefined} />);
  const vb = /viewBox="([^"]+)"/.exec(html)?.[1].split(/\s+/).map(Number);
  if (!vb) return null;
  const [x, y, w, h] = vb;
  const interior = html.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return {
    svg: `<g transform="translate(${-x} ${-y})" font-family="Helvetica, Arial, sans-serif">${interior}</g>`,
    ancho: w,
    alto: h,
  };
}
