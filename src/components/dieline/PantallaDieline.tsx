/**
 * Generador del plano mecánico (dieline) de un paquete de latas: formulario a la izquierda,
 * vista previa de la hoja a la derecha y descarga en PDF o SVG.
 */
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import BarraNavegacion, { presionable } from '../BarraNavegacion';
import BarraPasos, { type InfoPaso } from '../BarraPasos';
import VisorPlano from './VisorPlano';
import { Campo, Segmentado, useTextoEnUnidad } from '../Campos';
import type { Unidad } from '../../lib/unidades';
import {
  ENVASES,
  PAQUETES,
  acomodoPorDefecto,
  acomodoPropuesto,
  envaseSegunMedidas,
  lateralPorDefecto,
  type IdEnvase,
} from '../../lib/dieline/envases';
import {
  calcularDieline,
  paqueteLargo,
  type Acomodo,
  type AlineacionMarquilla,
  type Aviso,
  type Marquilla,
} from '../../lib/dieline/calculo';
import { mangasPorCercania, opcionesManga, type OpcionManga } from '../../lib/dieline/manga';
import { svgPlano, svgHoja } from '../../lib/dieline/svg';
import { svgCajetin, type CampoCajetin, type DatosCajetin } from '../../lib/dieline/cajetin';
import { pulgCorta, type Idioma } from '../../lib/dieline/textos';
import { descargarPdf, descargarSvg, nombreArchivo } from '../../lib/dieline/exportar';

const CLAVE_IDIOMA = 'flexocalc.dieline.idioma';
const CLAVE_REALIZADO = 'flexocalc.dieline.realizadoPor';

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}
function guardar(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    /* sin almacenamiento: solo no se recuerda */
  }
}

function hoy(): string {
  const d = new Date();
  const dos = (v: number) => String(v).padStart(2, '0');
  return `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`;
}

const num = (t: string) => parseFloat(t.replace(',', '.'));
const claveManga = (o: OpcionManga) => `${o.manga}-${o.reps}`;
const LATAS = [6, 12, 24] as const;
const MM = 25.4;

/** Campo de medida que se escribe en la unidad elegida y se guarda en pulgadas. */
function Medida({
  id,
  etiqueta,
  ayuda,
  pulg,
  onPulg,
  unidad,
  disabled = false,
}: {
  id: string;
  etiqueta: string;
  ayuda: string;
  pulg: string;
  onPulg: (v: string) => void;
  unidad: Unidad;
  disabled?: boolean;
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
      compacto
    />
  );
}

function Texto({
  id,
  etiqueta,
  value,
  onChange,
  placeholder,
  ancho = '',
}: {
  id: string;
  etiqueta: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ancho?: string;
}) {
  return (
    <div className={ancho}>
      <label htmlFor={id} className="block text-xs font-bold text-neutral-600 mb-1">
        {etiqueta}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-10 px-3 text-sm rounded-xl border border-neutral-200 bg-neutral-50 outline-none transition-[border-color,box-shadow] duration-150 ease-out focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
      />
    </div>
  );
}

type IdPestana = 'envase' | 'manga' | 'marquillas' | 'cajetin' | 'revisar';
const PESTANAS: { id: IdPestana; titulo: string }[] = [
  { id: 'envase', titulo: 'Envase' },
  { id: 'manga', titulo: 'Manga' },
  { id: 'marquillas', titulo: 'Marquillas' },
  { id: 'cajetin', titulo: 'Cajetín' },
  { id: 'revisar', titulo: 'Revisar' },
];

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-4">
      <h3 className="text-sm font-bold text-neutral-900">{titulo}</h3>
      {children}
    </section>
  );
}

const CAMPOS_TEXTO: [CampoCajetin, string, string?][] = [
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

export default function PantallaDieline({
  onVolver,
  unidad,
  onUnidad,
}: {
  onVolver: () => void;
  unidad: Unidad;
  onUnidad: (u: Unidad) => void;
}) {
  const [idioma, setIdiomaEstado] = useState<Idioma>(() => (leer(CLAVE_IDIOMA) === 'en' ? 'en' : 'es'));
  const setIdioma = (i: Idioma) => {
    setIdiomaEstado(i);
    guardar(CLAVE_IDIOMA, i);
  };

  // Empieza vacío: no hay plano hasta elegir el envase y el paquete.
  const [pestana, setPestana] = useState<IdPestana>('envase');
  const [envase, setEnvase] = useState<IdEnvase | ''>('');
  const [diametro, setDiametroEstado] = useState('');
  const [alto, setAltoEstado] = useState('');
  const [columnas, setColumnas] = useState('');
  const [filas, setFilas] = useState('');
  const [lateral, setLateral] = useState('');
  // Paquete "Otro": cantidad personalizada (8, 10, 15…).
  const [otro, setOtro] = useState(false);
  const [cantidadOtra, setCantidadOtra] = useState('');
  // Medidas del rollo que ya trae definidas el cliente (opcional).
  const [anchoFijo, setAnchoFijo] = useState({ activo: false, valor: '' });
  const [repFija, setRepFija] = useState({ activo: false, valor: '' });
  const [solapado, setSolapado] = useState('2');
  const [acomodo, setAcomodo] = useState<Acomodo>('normal');
  const [mq, setMq] = useState({
    ancho: '0.25',
    alto: '0.5',
    x: '0',
    alineacion: 'superior' as AlineacionMarquilla,
    altura: '0',
    cantidad: 1 as 1 | 2,
    lado: 'izq' as 'izq' | 'der',
  });
  const [mangaElegida, setMangaElegida] = useState<string | null>(null);
  const [cajetin, setCajetin] = useState<DatosCajetin>(() => ({
    fecha: hoy(),
    realizadoPor: leer(CLAVE_REALIZADO) ?? '',
  }));
  const [generando, setGenerando] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);

  const envaseDe = (dTxt: string, aTxt: string): IdEnvase | '' =>
    dTxt.trim() === '' && aTxt.trim() === '' ? '' : envaseSegunMedidas(num(dTxt), num(aTxt));
  const setDiametro = (v: string) => {
    setDiametroEstado(v);
    setEnvase(envaseDe(v, alto));
  };
  const setAlto = (v: string) => {
    setAltoEstado(v);
    setEnvase(envaseDe(diametro, v));
  };
  const elegirEnvase = (id: IdEnvase | '') => {
    setEnvase(id);
    const e = ENVASES.find((x) => x.id === id);
    if (e) {
      setDiametroEstado(String(e.diametro));
      setAltoEstado(String(e.alto));
    }
  };
  /** Paquete de cualquier cantidad: columnas × filas propuestas, lateral y acomodo según la cantidad. */
  const aplicarCantidad = (n: number) => {
    const { columnas: c, filas: f } = acomodoPropuesto(n);
    setColumnas(String(c));
    setFilas(String(f));
    setLateral(String(lateralPorDefecto(n)));
    setAcomodo(acomodoPorDefecto(n));
    setMangaElegida(null);
  };
  const elegirLatas = (n: (typeof LATAS)[number]) => {
    setOtro(false);
    aplicarCantidad(n);
  };
  const cambiarCantidad = (v: string) => {
    setCantidadOtra(v);
    const n = Math.round(num(v));
    if (n > 0) aplicarCantidad(n);
  };
  const elegirAcomodo = (v: Acomodo) => {
    setAcomodo(v);
    setMangaElegida(null);
  };
  const cambiarCajetin = (c: CampoCajetin, v: string) => {
    setCajetin((d) => ({ ...d, [c]: v }));
    if (c === 'realizadoPor') guardar(CLAVE_REALIZADO, v);
  };

  const latasActuales = LATAS.find(
    (n) => String(PAQUETES[n].columnas) === columnas && String(PAQUETES[n].filas) === filas,
  );

  // ---- Cálculo ----
  const d = num(diametro);
  const a = num(alto);
  const cols = Math.round(num(columnas));
  const fil = Math.round(num(filas));
  const s = num(solapado);
  const largo = paqueteLargo(a, d, fil, cols, acomodo);
  const mangas = useMemo(
    () => (Number.isFinite(largo) && largo > 0 && Number.isFinite(s) ? opcionesManga(largo, s) : null),
    [largo, s],
  );
  const repCliente = repFija.activo ? num(repFija.valor) : NaN;
  const conRepCliente = repFija.activo && repCliente > 0;
  const cercanas = useMemo(
    () =>
      conRepCliente && Number.isFinite(largo) && largo > 0 && Number.isFinite(s)
        ? mangasPorCercania(repCliente, largo, s).slice(0, 6)
        : [],
    [conRepCliente, repCliente, largo, s],
  );
  const lista = conRepCliente
    ? cercanas
    : mangas
      ? mangas.enRango
        ? mangas.cumplen
        : mangas.sugerida
          ? [mangas.sugerida]
          : []
      : [];
  const sugeridaActual = conRepCliente ? (cercanas[0] ?? null) : (mangas?.sugerida ?? null);
  const manga = lista.find((o) => claveManga(o) === mangaElegida) ?? sugeridaActual;
  const anchoCliente = anchoFijo.activo ? num(anchoFijo.valor) : undefined;

  const marquilla: Marquilla = {
    ancho: num(mq.ancho),
    alto: num(mq.alto),
    x: num(mq.x),
    altura: num(mq.altura),
    alineacion: mq.alineacion,
    cantidad: mq.cantidad,
    lado: mq.lado,
  };
  const { geo, avisos: avisosCalculo } = calcularDieline({
    diametro: d,
    alto: a,
    columnas: cols,
    filas: fil,
    lateral: num(lateral),
    anchoFijo: anchoCliente,
    solapado: s,
    repeticion: conRepCliente ? repCliente : (manga?.desarrollo ?? NaN),
    acomodo,
    marquilla,
  });
  // Sin manga la repetición no existe: el "faltan medidas" del cálculo vendría de eso, no del usuario.
  // ① completo: medidas del envase y del paquete escritas y una manga posible.
  const lateralListo = anchoFijo.activo ? (anchoCliente ?? NaN) > 0 : num(lateral) >= 0;
  const repListo = !repFija.activo || conRepCliente;
  const camposLlenos = d > 0 && a > 0 && cols > 0 && fil > 0 && lateralListo && repListo && s >= 0;
  const envaseCompleto = camposLlenos && !!manga && !avisosCalculo.some((x) => x.codigo === 'ancho-chico');
  // Hasta tener las medidas no se muestran avisos: el formulario está a medio llenar, no mal.
  const avisos: Aviso[] = !camposLlenos || (mangas && !manga) ? [] : [...avisosCalculo];
  if (!camposLlenos) {
    /* sin avisos todavía */
  } else if (mangas && !manga) {
    avisos.push({
      codigo: 'sin-manga',
      bloquea: true,
      mensaje: 'Ninguna manga de la tabla alcanza para este paquete.',
    });
  } else if (conRepCliente && manga) {
    const diferencia = Math.abs(manga.desarrollo - repCliente);
    if (diferencia > 1e-6) {
      avisos.push({
        codigo: 'rep-cliente',
        bloquea: false,
        mensaje: `La distancia entre marquillas del cliente no coincide con ninguna manga: se anota la más cercana, ${manga.manga} · ${manga.reps} rep (${pulgCorta(manga.desarrollo)}), diferencia ${pulgCorta(diferencia)}.`,
      });
    }
    if (!manga.cumple) {
      avisos.push({
        codigo: 'solapado-cliente',
        bloquea: false,
        mensaje: `El solapado que deja la repetición del cliente (${pulgCorta(manga.solapadoTotal)}) está fuera de ${pulgCorta(2 * s - 1)}–${pulgCorta(2 * s)}.`,
      });
    }
  } else if (mangas && manga && !mangas.enRango) {
    avisos.push({
      codigo: 'sin-manga',
      bloquea: false,
      mensaje: `Ninguna manga deja un solapado de ${pulgCorta(2 * s - 1)}–${pulgCorta(2 * s)}: se usa la más cercana (${pulgCorta(manga.solapadoTotal)}).`,
    });
  }
  if (camposLlenos && fil === 1 && cols > 1) {
    avisos.push({
      codigo: 'una-fila',
      bloquea: false,
      mensaje: 'El paquete queda en una sola fila: revisa columnas y filas.',
    });
  }
  const bloqueo = geo ? avisos.find((x) => x.bloquea) : (avisos.find((x) => x.bloquea) ?? avisos[0]);

  const datosCajetin: DatosCajetin = {
    ...cajetin,
    anchoMaterial: geo ? pulgCorta(geo.ancho) : '',
    distancia: geo ? pulgCorta(geo.repeticion) : '',
    maquina: 'COMEXI F2',
    manga: manga ? String(manga.manga) : '',
    reps: manga ? String(manga.reps) : '',
    bandas: '1',
  };

  const entradaHoja = useDeferredValue({
    geo,
    d,
    a,
    cols,
    fil,
    idioma,
    datosCajetin: JSON.stringify(datosCajetin),
  });
  const hoja = useMemo(() => {
    const e = entradaHoja;
    if (!e.geo) return null;
    const plano = svgPlano(e.geo, e.d, e.a, e.cols, e.fil, e.idioma);
    return svgHoja(plano, svgCajetin(JSON.parse(e.datosCajetin) as DatosCajetin, e.idioma));
  }, [entradaHoja]);

  const puedeDescargar = envaseCompleto && !!geo && !bloqueo?.bloquea && !!hoja && !generando;

  // Si ① deja de estar completo (p. ej. se borra el diámetro), se vuelve a ①.
  useEffect(() => {
    if (!envaseCompleto && pestana !== 'envase') setPestana('envase');
  }, [envaseCompleto, pestana]);
  const nombre = (ext: 'pdf' | 'svg') => nombreArchivo(cajetin.codigo ?? '', cajetin.empaque ?? '', idioma, ext);
  const bajarPdf = async () => {
    if (!hoja) return;
    setGenerando(true);
    setErrorPdf(null);
    try {
      await descargarPdf(hoja.svg, hoja.ancho, hoja.alto, nombre('pdf'));
    } catch (e) {
      setErrorPdf(e instanceof Error ? e.message : 'No se pudo generar el PDF.');
    } finally {
      setGenerando(false);
    }
  };

  const enMm = (v: number) => (unidad === 'mm' ? ` (${+(v * MM).toFixed(2)} mm)` : '');

  const indice = PESTANAS.findIndex((x) => x.id === pestana);
  const pasos: InfoPaso<IdPestana>[] = PESTANAS.map((x) => ({
    id: x.id,
    titulo: x.titulo,
    completo: x.id === 'envase' ? envaseCompleto : false,
    disponible: x.id === 'envase' || envaseCompleto,
  }));
  const anterior = PESTANAS[indice - 1];
  const proxima = PESTANAS[indice + 1];
  const pistaEnvase = !envaseCompleto ? (camposLlenos ? bloqueo?.mensaje : 'Elige el envase y el paquete.') : undefined;

  const columnaVista = (
    <div className="space-y-4 min-w-0 lg:sticky lg:top-4">
      <div
        data-testid="dl-vista"
        className="bg-white rounded-3xl border border-neutral-200 p-3 overflow-hidden [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
        aria-label="Vista previa del plano"
        {...(hoja ? { dangerouslySetInnerHTML: { __html: hoja.svg } } : {})}
      >
        {hoja ? undefined : (
          <div className="aspect-[3/4] grid place-items-center text-sm text-neutral-400 text-center px-6">
            {camposLlenos
              ? (bloqueo?.mensaje ?? 'Completa las medidas para ver el plano.')
              : 'Elige el envase y el paquete para ver el plano'}
          </div>
        )}
      </div>
      <div
        data-testid="dl-resumen"
        className="bg-white rounded-3xl border border-neutral-200 p-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm"
      >
        {geo && manga ? (
          <>
            <Dato titulo="Ancho de rollo" valor={`${pulgCorta(geo.ancho)}${enMm(geo.ancho)}`} />
            <Dato titulo="Repetición" valor={`${pulgCorta(geo.repeticion)}${enMm(geo.repeticion)}`} />
            <Dato titulo="Manga" valor={`${manga.manga} · ${manga.reps} rep`} />
            <Dato titulo="Solapado real" valor={pulgCorta(manga.solapadoTotal)} />
            <Dato titulo="Acomodo" valor={geo.acomodo === 'nested' ? 'Nested' : 'Normal'} />
            <div className="col-span-2">
              <Dato
                titulo="Caras (de arriba hacia abajo)"
                valor={geo.caras.map((c) => pulgCorta(c.alto)).join(' · ')}
              />
            </div>
            <div className="col-span-2">
              <Dato
                titulo="A lo ancho"
                valor={`${pulgCorta(geo.lateral)} · ${pulgCorta(geo.paqueteAncho)} · ${pulgCorta(geo.lateral)}`}
              />
            </div>
          </>
        ) : (
          <p className="col-span-2 text-neutral-400 text-xs">Sin plano todavía.</p>
        )}
      </div>
      <div data-testid="dl-avisos" className="space-y-2" aria-live="polite">
        {errorPdf && (
          <p className="flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 bg-red-50 text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorPdf}
          </p>
        )}
        {avisos.map((x) => (
          <p
            key={x.codigo}
            className={`flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 ${
              x.bloquea ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {x.bloquea ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Info className="w-4 h-4 shrink-0" />}
            {x.mensaje}
          </p>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">Plano mecánico (dieline)</h2>
          <p className="text-xs text-neutral-500">Paquete de latas en película, una banda.</p>
        </div>
        <div
          className="grid grid-cols-2 gap-3 w-full sm:w-80"
          title="El formulario va siempre en español; el idioma cambia el plano y el cajetín."
        >
          <Segmentado<Idioma>
            titulo="Idioma del plano"
            opciones={[
              ['es', 'Español'],
              ['en', 'English'],
            ]}
            valor={idioma}
            onCambio={setIdioma}
          />
          <Segmentado<Unidad>
            titulo="Medidas en"
            opciones={[
              ['pulg', 'pulg'],
              ['mm', 'mm'],
            ]}
            valor={unidad}
            onCambio={onUnidad}
          />
        </div>
      </div>

      <BarraPasos<IdPestana> pasos={pasos} activo={pestana} onIr={setPestana} />

      {pestana === 'revisar' && hoja ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
          <VisorPlano svg={hoja.svg} ancho={hoja.ancho} alto={hoja.alto} />
          <div className="space-y-4 min-w-0">
            <div
              data-testid="dl-resumen"
              className="bg-white rounded-3xl border border-neutral-200 p-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm"
            >
              {geo && manga ? (
                <>
                  <Dato titulo="Ancho de rollo" valor={`${pulgCorta(geo.ancho)}${enMm(geo.ancho)}`} />
                  <Dato titulo="Repetición" valor={`${pulgCorta(geo.repeticion)}${enMm(geo.repeticion)}`} />
                  <Dato titulo="Manga" valor={`${manga.manga} · ${manga.reps} rep`} />
                  <Dato titulo="Solapado real" valor={pulgCorta(manga.solapadoTotal)} />
                  <Dato titulo="Acomodo" valor={geo.acomodo === 'nested' ? 'Nested' : 'Normal'} />
                  <div className="col-span-2">
                    <Dato
                      titulo="Caras (de arriba hacia abajo)"
                      valor={geo.caras.map((c) => pulgCorta(c.alto)).join(' · ')}
                    />
                  </div>
                  <div className="col-span-2">
                    <Dato
                      titulo="A lo ancho"
                      valor={`${pulgCorta(geo.lateral)} · ${pulgCorta(geo.paqueteAncho)} · ${pulgCorta(geo.lateral)}`}
                    />
                  </div>
                </>
              ) : (
                <p className="col-span-2 text-neutral-400 text-xs">Sin plano todavía.</p>
              )}
            </div>
            <div data-testid="dl-avisos" className="space-y-2" aria-live="polite">
              {errorPdf && (
                <p className="flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 bg-red-50 text-red-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {errorPdf}
                </p>
              )}
              {avisos.map((x) => (
                <p
                  key={x.codigo}
                  className={`flex items-start gap-2 text-xs font-bold rounded-2xl px-4 py-3 ${
                    x.bloquea ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {x.bloquea ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Info className="w-4 h-4 shrink-0" />}
                  {x.mensaje}
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] items-start">
          <div id="dl-form" className="space-y-4 min-w-0">
            {pestana === 'envase' && (
              <>
                <Seccion titulo="Medidas del rollo del cliente (opcional)">
                  <div className="grid grid-cols-2 gap-3 items-end">
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                        <input
                          id="dl-ancho-fijo-on"
                          type="checkbox"
                          checked={anchoFijo.activo}
                          onChange={(e) => setAnchoFijo((v) => ({ ...v, activo: e.target.checked }))}
                          className="w-4 h-4 accent-brand-600"
                        />
                        Ancho de rollo
                      </label>
                      <Medida
                        id="dl-ancho-fijo"
                        etiqueta=""
                        ayuda="Los laterales salen de este ancho"
                        pulg={anchoFijo.valor}
                        onPulg={(v) => setAnchoFijo((x) => ({ ...x, valor: v }))}
                        unidad={unidad}
                        disabled={!anchoFijo.activo}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                        <input
                          id="dl-rep-fija-on"
                          type="checkbox"
                          checked={repFija.activo}
                          onChange={(e) => {
                            setRepFija((v) => ({ ...v, activo: e.target.checked }));
                            setMangaElegida(null);
                          }}
                          className="w-4 h-4 accent-brand-600"
                        />
                        Distancia entre marquillas
                      </label>
                      <Medida
                        id="dl-rep-fija"
                        etiqueta=""
                        ayuda="El plano usa esta repetición; la manga se anota la más cercana"
                        pulg={repFija.valor}
                        onPulg={(v) => {
                          setRepFija((x) => ({ ...x, valor: v }));
                          setMangaElegida(null);
                        }}
                        unidad={unidad}
                        disabled={!repFija.activo}
                      />
                    </div>
                  </div>
                </Seccion>
                <Seccion titulo="Envase y paquete">
                  <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 items-end [&>div:first-child]:col-span-2 sm:[&>div:first-child]:col-span-1">
                    <div>
                      <label htmlFor="dl-envase" className="block text-sm font-bold text-neutral-800 mb-1.5">
                        Envase
                      </label>
                      <select
                        id="dl-envase"
                        value={envase}
                        onChange={(e) => elegirEnvase(e.target.value as IdEnvase | '')}
                        className="w-full h-11 px-3 text-sm rounded-2xl border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="" disabled>
                          Elige un envase…
                        </option>
                        {ENVASES.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.nombre}
                          </option>
                        ))}
                        <option value="personalizado">Personalizado</option>
                      </select>
                    </div>
                    <Medida
                      id="dl-diametro"
                      etiqueta="Diámetro"
                      ayuda="De la lata"
                      pulg={diametro}
                      onPulg={setDiametro}
                      unidad={unidad}
                    />
                    <Medida
                      id="dl-alto"
                      etiqueta="Alto"
                      ayuda="Alto de costado: la lata acostada"
                      pulg={alto}
                      onPulg={setAlto}
                      unidad={unidad}
                    />
                  </div>
                  <div className="grid sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
                    <Segmentado<string>
                      titulo="Paquete"
                      opciones={[...LATAS.map((n) => [String(n), `${n} latas`] as [string, string]), ['otro', 'Otro']]}
                      valor={otro ? 'otro' : latasActuales ? String(latasActuales) : ''}
                      onCambio={(v) =>
                        v === 'otro' ? setOtro(true) : elegirLatas(Number(v) as (typeof LATAS)[number])
                      }
                    />
                    <div title="Nested: columnas intercaladas, corridas medio diámetro. Se marca solo con 24 latas o más.">
                      <Segmentado<Acomodo>
                        titulo="Acomodo"
                        opciones={[
                          ['normal', 'Normal'],
                          ['nested', 'Nested'],
                        ]}
                        valor={acomodo}
                        onCambio={elegirAcomodo}
                      />
                    </div>
                  </div>
                  <div className={`grid gap-3 grid-cols-2 ${otro ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
                    {otro && (
                      <Campo
                        id="dl-cantidad"
                        etiqueta="Cantidad"
                        ayuda="Propone columnas × filas; puedes cambiarlas"
                        value={cantidadOtra}
                        onChange={cambiarCantidad}
                        min="1"
                        step="1"
                        compacto
                      />
                    )}
                    <Campo
                      id="dl-columnas"
                      etiqueta="Columnas"
                      ayuda="Latas a lo ancho"
                      value={columnas}
                      onChange={(v) => {
                        setColumnas(v);
                        setMangaElegida(null);
                      }}
                      min="1"
                      step="1"
                      compacto
                    />
                    <Campo
                      id="dl-filas"
                      etiqueta="Filas"
                      ayuda="Latas a lo largo"
                      value={filas}
                      onChange={(v) => {
                        setFilas(v);
                        setMangaElegida(null);
                      }}
                      min="1"
                      step="1"
                      compacto
                    />
                    <Medida
                      id="dl-lateral"
                      etiqueta="Lateral"
                      ayuda={anchoFijo.activo ? 'Sale del ancho del cliente' : 'A cada lado del paquete'}
                      pulg={anchoFijo.activo ? (geo ? String(+geo.lateral.toFixed(6)) : '') : lateral}
                      onPulg={setLateral}
                      unidad={unidad}
                      disabled={anchoFijo.activo}
                    />
                    <Medida
                      id="dl-solapado"
                      etiqueta="Solapado"
                      ayuda="Solapado sin tinta, en cada extremo"
                      pulg={solapado}
                      onPulg={(v) => {
                        setSolapado(v);
                        setMangaElegida(null);
                      }}
                      unidad={unidad}
                    />
                  </div>
                  {cols > 0 && fil > 0 && (
                    <p className="text-xs font-bold text-neutral-600 tabular-nums -mt-1">
                      {cols} columnas × {fil} filas = {cols * fil} latas
                    </p>
                  )}
                </Seccion>
              </>
            )}
            {pestana === 'manga' && (
              <Seccion titulo="Manga">
                {conRepCliente && (
                  <p className="text-xs font-bold text-brand-700 bg-brand-50 rounded-xl px-3 py-2">
                    Repetición fijada por el cliente: {pulgCorta(repCliente)}. Elige la manga que va en el cajetín (la
                    más cercana primero).
                  </p>
                )}
                {lista.length === 0 ? (
                  <p className="text-xs text-neutral-500">Completa las medidas para ver las mangas.</p>
                ) : (
                  <div className="space-y-2" role="radiogroup" aria-label="Manga">
                    {lista.map((o) => {
                      const activa = manga && claveManga(o) === claveManga(manga);
                      const sugerida = sugeridaActual && claveManga(o) === claveManga(sugeridaActual);
                      return (
                        <button
                          key={claveManga(o)}
                          role="radio"
                          aria-checked={!!activa}
                          onClick={() => setMangaElegida(claveManga(o))}
                          className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left ${presionable} ${
                            activa
                              ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <span className="font-bold text-sm tabular-nums">
                            {o.manga} · {o.reps} rep
                            {sugerida && (
                              <span className="ml-2 text-[10px] uppercase tracking-wide text-brand-700 bg-brand-100 px-1.5 py-0.5 rounded">
                                sugerida
                              </span>
                            )}
                          </span>
                          <span className="text-xs text-neutral-500 tabular-nums">
                            repetición {pulgCorta(o.desarrollo)} · solapado {pulgCorta(o.solapadoTotal)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Seccion>
            )}
            {pestana === 'marquillas' && (
              <Seccion titulo="Marquillas">
                <div className="grid grid-cols-2 gap-3">
                  <Medida
                    id="dl-mq-ancho"
                    etiqueta="Ancho"
                    ayuda="Tamaño"
                    pulg={mq.ancho}
                    onPulg={(v) => setMq((m) => ({ ...m, ancho: v }))}
                    unidad={unidad}
                  />
                  <Medida
                    id="dl-mq-alto"
                    etiqueta="Alto"
                    ayuda="Tamaño"
                    pulg={mq.alto}
                    onPulg={(v) => setMq((m) => ({ ...m, alto: v }))}
                    unidad={unidad}
                  />
                  <Medida
                    id="dl-mq-x"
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
                      id="dl-mq-altura"
                      etiqueta={mq.alineacion === 'inferior' ? 'Y desde abajo' : 'Y desde arriba'}
                      ayuda={
                        mq.alineacion === 'inferior'
                          ? 'Desde el final de la repetición'
                          : 'Desde el inicio de la repetición'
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
                <div className="grid grid-cols-2 gap-3">
                  <Segmentado<'1' | '2'>
                    titulo="Cantidad"
                    opciones={[
                      ['1', 'Una'],
                      ['2', 'Dos'],
                    ]}
                    valor={String(mq.cantidad) as '1' | '2'}
                    onCambio={(v) => setMq((m) => ({ ...m, cantidad: v === '2' ? 2 : 1 }))}
                  />
                  {mq.cantidad === 1 ? (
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
              </Seccion>
            )}
            {pestana === 'cajetin' && (
              <Seccion titulo="Datos del cajetín">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {CAMPOS_TEXTO.map(([c, etiqueta, ph]) => (
                      <React.Fragment key={c}>
                        <Texto
                          id={`dl-${c}`}
                          etiqueta={etiqueta}
                          value={cajetin[c] ?? ''}
                          onChange={(v) => cambiarCajetin(c, v)}
                          placeholder={c === 'revDesc' ? (idioma === 'es' ? 'NUEVO' : 'NEW') : ph}
                          ancho={
                            c === 'cliente' || c === 'empaque' || c === 'realizadoPor' || c === 'revDesc'
                              ? 'col-span-2'
                              : ''
                          }
                        />
                      </React.Fragment>
                    ))}
                    <div className="col-span-2">
                      <label htmlFor="dl-observaciones" className="block text-xs font-bold text-neutral-600 mb-1">
                        Observaciones
                      </label>
                      <textarea
                        id="dl-observaciones"
                        rows={2}
                        value={cajetin.observaciones ?? ''}
                        onChange={(e) => cambiarCajetin('observaciones', e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>
                  <p className="text-xs font-bold text-neutral-600 pt-1">Colores y anilox</p>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_5rem] gap-x-2 gap-y-1.5 items-center">
                    {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) => (
                      <React.Fragment key={n}>
                        <span className="text-xs font-bold text-neutral-400 tabular-nums w-4">{n}</span>
                        <input
                          id={`dl-color${n}`}
                          aria-label={`Color ${n}`}
                          placeholder="Color"
                          value={cajetin[`color${n}`] ?? ''}
                          onChange={(e) => cambiarCajetin(`color${n}`, e.target.value)}
                          className="h-9 px-3 text-sm rounded-lg border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500"
                        />
                        <input
                          id={`dl-anilox${n}`}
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
                    Se calculan solos: ancho de material, distancia entre marquillas, manga, repeticiones, bandas y
                    máquina (COMEXI F2).
                  </p>
                </div>
              </Seccion>
            )}
          </div>
          {columnaVista}
        </div>
      )}

      <BarraNavegacion
        atras={
          anterior
            ? { label: anterior.titulo, onClick: () => setPestana(anterior.id) }
            : { label: 'Calculadora', onClick: onVolver }
        }
        atajo={
          pestana === 'revisar'
            ? {
                label: 'Descargar SVG',
                onClick: () => hoja && descargarSvg(hoja.svg, nombre('svg')),
                disabled: !puedeDescargar,
              }
            : undefined
        }
        principal={
          proxima
            ? {
                label: 'Siguiente',
                onClick: () => setPestana(proxima.id),
                disabled: !envaseCompleto,
                pista: pistaEnvase,
              }
            : {
                label: generando ? 'Generando…' : 'Descargar PDF',
                onClick: bajarPdf,
                disabled: !puedeDescargar,
                pista: bloqueo?.bloquea ? bloqueo.mensaje : undefined,
              }
        }
      />
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">{titulo}</p>
      <p className="font-bold tabular-nums text-neutral-900 break-words">{valor}</p>
    </div>
  );
}
