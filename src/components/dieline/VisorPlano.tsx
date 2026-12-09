/**
 * Visor del plano con zoom: −, +, Ajustar; Ctrl + rueda y pellizco acercan en el punto señalado;
 * arrastrar mueve el plano. El SVG se redibuja al ancho del zoom (siempre nítido).
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { presionable } from '../BarraNavegacion';
import { ajusteVisor, limitarZoom, pasoZoom, scrollTrasZoom } from '../../lib/dieline/zoom';

const MARGEN = 12; // px alrededor de la hoja

export default function VisorPlano({
  svg,
  ancho,
  alto,
  compacto = false,
}: {
  svg: string;
  ancho: number;
  alto: number;
  /** Visor más bajo y sin la ayuda de teclas (vista previa al lado del formulario). */
  compacto?: boolean;
}) {
  const visor = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const pendiente = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = visor.current;
    if (!el) return;
    // Solo si cambia de verdad: evita volver a dibujar por el mismo tamaño.
    const medir = () =>
      setTam((t) =>
        t.w === el.clientWidth && t.h === el.clientHeight ? t : { w: el.clientWidth, h: el.clientHeight },
      );
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ajuste = ajusteVisor(tam.w, tam.h, ancho, alto, MARGEN);
  const anchoPx = (z: number) => ancho * ajuste * z;
  const desfase = (z: number) => Math.max(0, (tam.w - anchoPx(z) - 2 * MARGEN) / 2) + MARGEN;

  /** Cambia el zoom dejando quieto el punto (px, py) del visor. */
  const zoomEn = (z2: number, px: number, py: number) => {
    const el = visor.current;
    const z1 = zoomRef.current;
    const nuevo = limitarZoom(z2);
    if (!el || nuevo === z1) return;
    pendiente.current = {
      x: scrollTrasZoom(el.scrollLeft - desfase(z1), px, z1, nuevo) + desfase(nuevo),
      y: scrollTrasZoom(el.scrollTop - MARGEN, py, z1, nuevo) + MARGEN,
    };
    zoomRef.current = nuevo;
    setZoom(nuevo);
  };
  const enCentro = (z2: number) => zoomEn(z2, tam.w / 2, tam.h / 2);

  useLayoutEffect(() => {
    const el = visor.current;
    if (el && pendiente.current) {
      el.scrollLeft = pendiente.current.x;
      el.scrollTop = pendiente.current.y;
      pendiente.current = null;
    }
  }, [zoom]);

  // Ctrl + rueda: la escucha debe ser no pasiva para poder evitar el zoom de la página.
  useEffect(() => {
    const el = visor.current;
    if (!el) return;
    const rueda = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomEn(zoomRef.current * Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', rueda, { passive: false });
    return () => el.removeEventListener('wheel', rueda);
  });

  // Arrastrar para mover; dos dedos para pellizcar.
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const pellizco = useRef<{ d: number; z: number } | null>(null);
  const distancia = () => {
    const [a, b] = [...punteros.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.current.size === 2) pellizco.current = { d: distancia(), z: zoomRef.current };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = visor.current;
    const antes = punteros.current.get(e.pointerId);
    if (!el || !antes) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.current.size === 2 && pellizco.current) {
      const [a, b] = [...punteros.current.values()];
      const r = el.getBoundingClientRect();
      zoomEn(
        (pellizco.current.z * distancia()) / pellizco.current.d,
        (a.x + b.x) / 2 - r.left,
        (a.y + b.y) / 2 - r.top,
      );
    } else if (punteros.current.size === 1) {
      el.scrollLeft -= e.clientX - antes.x;
      el.scrollTop -= e.clientY - antes.y;
    }
  };
  const soltar = (e: React.PointerEvent<HTMLDivElement>) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) pellizco.current = null;
  };

  const boton = `w-9 h-9 grid place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 ${presionable}`;

  return (
    <div className="bg-white rounded-3xl border border-neutral-200 overflow-hidden">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-neutral-100">
        <button
          aria-label="Alejar"
          className={boton}
          disabled={zoom <= 1}
          onClick={() => enCentro(pasoZoom(zoomRef.current, -1))}
        >
          <Minus className="w-4 h-4" />
        </button>
        <span data-testid="dl-zoom" className="w-14 text-center text-xs font-bold tabular-nums text-neutral-700">
          {Math.round(zoom * 100)} %
        </span>
        <button
          aria-label="Acercar"
          className={boton}
          disabled={zoom >= 8}
          onClick={() => enCentro(pasoZoom(zoomRef.current, 1))}
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          aria-label="Ajustar"
          onClick={() => enCentro(1)}
          className={`ml-1 flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-bold text-neutral-600 hover:bg-neutral-100 ${presionable}`}
        >
          <Maximize className="w-3.5 h-3.5" /> Ajustar
        </button>
        <span className={`ml-auto hidden text-[11px] text-neutral-400 ${compacto ? 'xl:block' : 'sm:block'}`}>
          Ctrl + rueda para acercar · arrastra para mover
        </span>
      </div>
      <div
        ref={visor}
        data-testid="dl-visor"
        data-zoom={zoom}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onLostPointerCapture={soltar}
        className={`relative ${compacto ? 'h-[max(480px,calc(100vh-11rem))]' : 'h-[max(560px,calc(100vh-10rem))]'} overflow-auto [scrollbar-gutter:stable] bg-neutral-100 cursor-grab active:cursor-grabbing select-none touch-none`}
      >
        {ajuste > 0 && (
          <div
            className="[&>svg]:block [&>svg]:w-full [&>svg]:h-auto bg-white shadow-sm"
            style={{ width: anchoPx(zoom), margin: `${MARGEN}px ${desfase(zoom)}px` }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>
    </div>
  );
}
