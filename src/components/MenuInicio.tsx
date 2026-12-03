/**
 * Menú de inicio: lo primero que se ve al abrir la app. Cuatro opciones grandes.
 */
import type { ComponentType } from 'react';
import { Calculator, Crosshair, Ruler, Table as TableIcon } from 'lucide-react';
import { presionable } from './BarraNavegacion';

export type OpcionInicio = 'calculadora' | 'dieline' | 'marquillas' | 'tabla';

interface Opcion {
  id: OpcionInicio;
  titulo: string;
  descripcion: string;
  Icono: ComponentType<{ className?: string }>;
  proximamente?: boolean;
}

const OPCIONES: Opcion[] = [
  {
    id: 'calculadora',
    titulo: 'Cálculo de costo de placas',
    descripcion: 'Manga, bandas y repeticiones, montaje del arte y costo de las planchas.',
    Icono: Calculator,
  },
  {
    id: 'dieline',
    titulo: 'Dieline',
    descripcion: 'Plano mecánico del paquete en termoencogible: latas, botellas y galones.',
    Icono: Ruler,
  },
  {
    id: 'marquillas',
    titulo: 'Plano de marquillas',
    descripcion: 'El rollo repetido en el cilindro con sus marquillas, desde la solicitud.',
    Icono: Crosshair,
  },
  {
    id: 'tabla',
    titulo: 'Tabla de mangas',
    descripcion: 'Desarrollos de las mangas Comexi F2 ML para fundas y rollos.',
    Icono: TableIcon,
  },
];

export default function MenuInicio({ onElegir }: { onElegir: (o: OpcionInicio) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-bold text-neutral-500">¿Qué vas a hacer hoy?</h2>
      <nav aria-label="Menú de inicio" className="grid sm:grid-cols-2 gap-4">
        {OPCIONES.map(({ id, titulo, descripcion, Icono, proximamente }) => (
          <button
            key={id}
            data-testid={`menu-${id}`}
            onClick={() => !proximamente && onElegir(id)}
            disabled={proximamente}
            aria-label={titulo}
            aria-describedby={`menu-${id}-desc`}
            className={`group text-left bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 sm:p-7 flex flex-col gap-4 min-h-[11rem] ${
              proximamente
                ? 'cursor-not-allowed'
                : `hover:border-brand-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-500 outline-none ${presionable}`
            }`}
          >
            <span
              className={`w-12 h-12 rounded-2xl grid place-items-center ${
                proximamente ? 'bg-neutral-100 text-neutral-400' : 'bg-brand-50 text-brand-600'
              }`}
            >
              <Icono className="w-6 h-6" />
            </span>
            <span className="space-y-1.5">
              <span className="flex items-center gap-2 flex-wrap">
                <span className={`text-lg font-bold ${proximamente ? 'text-neutral-400' : 'text-neutral-900'}`}>
                  {titulo}
                </span>
                {proximamente && (
                  <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500">
                    Próximamente
                  </span>
                )}
              </span>
              <span
                id={`menu-${id}-desc`}
                className={`block text-sm ${proximamente ? 'text-neutral-400' : 'text-neutral-500'}`}
              >
                {descripcion}
              </span>
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}
