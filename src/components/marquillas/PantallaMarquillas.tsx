/**
 * Plano de marquillas: el rollo sin envases, repetido en el cilindro tantas veces como diga la manga,
 * con la marquilla en cada repetición (y en cada banda). Se llena desde la solicitud o a mano.
 */
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import BarraNavegacion, { presionable } from '../BarraNavegacion';
import BarraPasos, { type InfoPaso } from '../BarraPasos';
import VisorPlano from '../dieline/VisorPlano';
import { Campo, Segmentado } from '../Campos';
import type { Unidad } from '../../lib/unidades';
import type { Marquilla } from '../../lib/dieline/calculo';
import { mangasConDesarrollo, siguienteDesarrollo } from '../../lib/dieline/manga';
import { svgHoja, type Cuadricula, type SinTinta } from '../../lib/dieline/svg';
import { svgCajetin, type CampoCajetin, type DatosCajetin } from '../../lib/dieline/cajetin';
import { pulgCorta, type Idioma } from '../../lib/dieline/textos';
import { descargarPdf, imprimirPdf, nombreArchivo } from '../../lib/dieline/exportar';
import { datosDeSolicitud, leerSolicitud, type Solicitud } from '../../lib/dieline/solicitud';
import { textosDeSolicitud } from '../../services/leerSolicitudPdf';
import {
  calcularPlanoMarquillas,
  cuadriculaMarquillasPorDefecto,
  SIN_TINTA_MARQUILLAS,
  opcionesMangaRepeticion,
  repeticionesCercanas,
  svgPlanoMarquillas,
  type AvisoMq,
  type OpcionMangaRep,
} from '../../lib/marquillas/plano';
import {
  CLAVE_REALIZADO,
  CargarSolicitud,
  CUADRICULA_INICIAL,
  Dato,
  EditorCuadricula,
  EditorMarquilla,
  EditorSinTinta,
  FormCajetin,
  ListaAvisos,
  MARQUILLA_INICIAL,
  MarcaSolicitud,
  MM,
  Medida,
  Seccion,
  guardar,
  hoy,
  leer,
  num,
  valorDeCuadricula,
  type CampoCuadricula,
  type FormCuadricula,
  type ExtremoSinTinta,
  type FormMarquilla,
} from '../dieline/comunes';

const CLAVE_IDIOMA = 'flexocalc.dieline.idioma';
const claveManga = (o: OpcionMangaRep) => `${o.manga}-${o.reps}`;

type IdPestana = 'rollo' | 'marquillas' | 'cajetin' | 'revisar';
const PESTANAS: { id: IdPestana; titulo: string }[] = [
  { id: 'rollo', titulo: 'Solicitud y rollo' },
  { id: 'marquillas', titulo: 'Marquillas' },
  { id: 'cajetin', titulo: 'Cajetín' },
  { id: 'revisar', titulo: 'Revisar' },
];

export default function PantallaMarquillas({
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

  const [pestana, setPestana] = useState<IdPestana>('rollo');
  const [ancho, setAncho] = useState('');
  const [repeticion, setRepeticionEstado] = useState('');
  const [bandas, setBandas] = useState('1');
  /** Franja sin tinta en los bordes: solo si el usuario la pide. */
  const [franja, setFranja] = useState(false);
  /** Medida de cada zona sin tinta (texto en pulgadas). */
  const [sinTintaTxt, setSinTintaTxt] = useState<Record<ExtremoSinTinta, string>>({
    arriba: String(SIN_TINTA_MARQUILLAS.arriba),
    abajo: String(SIN_TINTA_MARQUILLAS.abajo),
    izq: String(SIN_TINTA_MARQUILLAS.izq),
    der: String(SIN_TINTA_MARQUILLAS.der),
  });
  const [mangaElegida, setMangaElegida] = useState<string | null>(null);
  /** Medidas del rollo que vinieron de la solicitud y todavía no se editaron. */
  const [rolloDeSolicitud, setRolloDeSolicitud] = useState<Set<'ancho' | 'repeticion'>>(new Set());
  const [mq, setMq] = useState<FormMarquilla>(MARQUILLA_INICIAL);
  const [cuadricula, setCuadricula] = useState<FormCuadricula>(CUADRICULA_INICIAL);
  const [cajetin, setCajetin] = useState<DatosCajetin>(() => ({
    fecha: hoy(),
    realizadoPor: leer(CLAVE_REALIZADO) ?? '',
  }));
  const [solicitud, setSolicitud] = useState<{ archivo: string; datos: Solicitud; llenados: number } | null>(null);
  const [deSolicitud, setDeSolicitud] = useState<Set<CampoCajetin>>(new Set());
  const [leyendoSolicitud, setLeyendoSolicitud] = useState(false);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);
  const [imprimiendo, setImprimiendo] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);

  const quitarMarca = (c: 'ancho' | 'repeticion') =>
    setRolloDeSolicitud((m) => {
      if (!m.has(c)) return m;
      const n = new Set(m);
      n.delete(c);
      return n;
    });
  const cambiarAncho = (v: string) => {
    setAncho(v);
    quitarMarca('ancho');
  };
  const setRepeticion = (v: string) => {
    setRepeticionEstado(v);
    setMangaElegida(null);
    quitarMarca('repeticion');
  };
  const cambiarCajetin = (c: CampoCajetin, v: string) => {
    setCajetin((d) => ({ ...d, [c]: v }));
    setDeSolicitud((m) => {
      if (!m.has(c)) return m;
      const n = new Set(m);
      n.delete(c);
      return n;
    });
    if (c === 'realizadoPor') guardar(CLAVE_REALIZADO, v);
  };

  /** La solicitud llena el cajetín y las medidas del rollo; tamaño y posición de la marquilla van a mano. */
  const cargarSolicitud = async (file: File) => {
    setErrorSolicitud(null);
    setLeyendoSolicitud(true);
    try {
      const datos = leerSolicitud(await textosDeSolicitud(file));
      if (!datos.razonSocial && !datos.noParte && !datos.noSolicitud) {
        throw new Error('No parece una Solicitud de Producto: no se encontraron sus datos.');
      }
      const nuevos = datosDeSolicitud(datos);
      setCajetin((d) => ({ ...d, ...nuevos }));
      setDeSolicitud(new Set(Object.keys(nuevos) as CampoCajetin[]));
      const marcas = new Set<'ancho' | 'repeticion'>();
      if (datos.anchoRollo !== null) {
        setAncho(String(datos.anchoRollo));
        marcas.add('ancho');
      }
      if (datos.distMarquillas !== null) {
        // Se escribe tal cual; si no está en la tabla de mangas, se elige una de las cercanas.
        setRepeticionEstado(String(datos.distMarquillas));
        setMangaElegida(null);
        marcas.add('repeticion');
      }
      setRolloDeSolicitud(marcas);
      setSolicitud({ archivo: file.name, datos, llenados: Object.keys(nuevos).length });
    } catch (e) {
      setErrorSolicitud(e instanceof Error ? e.message : 'No se pudo leer la solicitud.');
    } finally {
      setLeyendoSolicitud(false);
    }
  };

  // ---- Cálculo ----
  const an = num(ancho);
  const rep = num(repeticion);
  const nBandas = num(bandas);
  const opciones = useMemo(() => opcionesMangaRepeticion(rep), [rep]);
  const lista = opciones.filter((o) => o.diferencia === 0);
  const cercanas = repeticionesCercanas(rep);
  const fueraDeTabla = rep > 0 && cercanas.exacta === null;
  const manga = lista.find((o) => claveManga(o) === mangaElegida) ?? lista[0] ?? null;

  const marquilla: Marquilla = {
    ancho: num(mq.ancho),
    alto: num(mq.alto),
    x: num(mq.x),
    altura: num(mq.altura),
    alineacion: mq.alineacion,
    cantidad: mq.cantidad,
    lado: mq.lado,
  };
  const mNum = (v: string) => (v.trim() === '' ? 0 : num(v));
  const sinTinta: SinTinta | null = franja
    ? {
        arriba: mNum(sinTintaTxt.arriba),
        abajo: mNum(sinTintaTxt.abajo),
        izq: mNum(sinTintaTxt.izq),
        der: mNum(sinTintaTxt.der),
      }
    : null;
  const sinTintaValida = !sinTinta || Object.values(sinTinta).every((v) => Number.isFinite(v) && v >= 0);
  const { geo, avisos: avisosCalculo } = calcularPlanoMarquillas({
    ancho: an,
    repeticion: rep,
    bandas: nBandas,
    reps: manga?.reps ?? NaN,
    marquilla,
    sinTinta,
  });
  const bandasValidas = Number.isInteger(nBandas) && nBandas >= 1;
  const rolloCompleto = an > 0 && rep > 0 && bandasValidas && !!manga && sinTintaValida;
  const avisos: AvisoMq[] = [];
  const avisosExtra: { codigo: string; bloquea: boolean; mensaje: string }[] = [];
  if (rolloCompleto) {
    avisos.push(...avisosCalculo);
  }
  const todos = [...avisos, ...avisosExtra];
  const bloqueo = todos.find((x) => x.bloquea);

  // Enlazada a las medidas de las zonas sin tinta (aunque la casilla de las zonas esté apagada).
  const zonasEscritas: SinTinta = {
    arriba: mNum(sinTintaTxt.arriba),
    abajo: mNum(sinTintaTxt.abajo),
    izq: mNum(sinTintaTxt.izq),
    der: mNum(sinTintaTxt.der),
  };
  const cuadriculaDef = cuadriculaMarquillasPorDefecto(zonasEscritas);
  const valorCuadricula = (k: CampoCuadricula) => valorDeCuadricula(cuadricula, k, cuadriculaDef);
  const cuadriculaFinal: Cuadricula | null = cuadricula.activa
    ? {
        paso: num(valorCuadricula('paso')),
        lados: num(valorCuadricula('izq')),
        der: num(valorCuadricula('der')),
        arriba: num(valorCuadricula('arriba')),
        abajo: num(valorCuadricula('abajo')),
      }
    : null;

  const datosCajetin: DatosCajetin = {
    ...cajetin,
    anchoMaterial: geo ? pulgCorta(geo.ancho) : '',
    distancia: geo ? pulgCorta(geo.repeticion) : '',
    maquina: 'COMEXI F2',
    manga: manga ? String(manga.manga) : '',
    reps: manga ? String(manga.reps) : '',
    bandas: bandasValidas ? String(nBandas) : '',
  };

  const entradaHoja = useDeferredValue({
    geo: geo ? JSON.stringify(geo) : '',
    idioma,
    cuadricula: cuadriculaFinal ? JSON.stringify(cuadriculaFinal) : '',
    datosCajetin: JSON.stringify(datosCajetin),
  });
  const hoja = useMemo(() => {
    const e = entradaHoja;
    if (!e.geo) return null;
    const plano = svgPlanoMarquillas(
      JSON.parse(e.geo),
      e.idioma,
      e.cuadricula ? (JSON.parse(e.cuadricula) as Cuadricula) : null,
    );
    return svgHoja(plano, svgCajetin(JSON.parse(e.datosCajetin) as DatosCajetin, e.idioma), {
      ajustarCajetin: true,
    });
  }, [entradaHoja]);

  const planoListo = rolloCompleto && !!geo && !bloqueo;
  const puedeDescargar = planoListo && !!hoja && !generando;

  // Si el rollo deja de estar completo, se vuelve al primer paso.
  useEffect(() => {
    if (!rolloCompleto && pestana !== 'rollo') setPestana('rollo');
  }, [rolloCompleto, pestana]);
  useEffect(() => {
    if (!planoListo && pestana === 'revisar') setPestana('marquillas');
  }, [planoListo, pestana]);

  const nombre = (ext: 'pdf' | 'svg') =>
    nombreArchivo(cajetin.codigo ?? '', cajetin.empaque ?? '', idioma, ext, 'marquillas');
  const imprimir = async () => {
    if (!hoja) return;
    setImprimiendo(true);
    setErrorPdf(null);
    try {
      await imprimirPdf(hoja.svg, hoja.ancho, hoja.alto);
    } catch (e) {
      setErrorPdf(e instanceof Error ? e.message : 'No se pudo preparar la impresión.');
    } finally {
      setImprimiendo(false);
    }
  };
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
    completo: x.id === 'rollo' ? rolloCompleto : false,
    disponible: x.id === 'rollo' || (x.id === 'revisar' ? planoListo : rolloCompleto),
  }));
  const anterior = PESTANAS[indice - 1];
  const proxima = PESTANAS[indice + 1];
  const puedeSeguir = pestana === 'rollo' ? rolloCompleto : pestana === 'cajetin' ? planoListo : rolloCompleto;
  const pista = !rolloCompleto
    ? fueraDeTabla
      ? 'La distancia entre marquillas no está en la tabla de mangas: elige una de las cercanas.'
      : 'Carga la solicitud o escribe el ancho de rollo y la distancia entre marquillas.'
    : bloqueo?.mensaje;

  const resumen = (
    <div
      data-testid="pm-resumen"
      className="bg-white rounded-3xl border border-neutral-200 p-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm"
    >
      {geo && manga ? (
        <>
          <Dato titulo="Ancho de rollo" valor={`${pulgCorta(geo.ancho)}${enMm(geo.ancho)}`} />
          <Dato titulo="Repetición" valor={`${pulgCorta(geo.repeticion)}${enMm(geo.repeticion)}`} />
          <Dato titulo="Manga" valor={`${manga.manga} · ${manga.reps} rep`} />
          <Dato titulo="Bandas" valor={String(geo.bandas)} />
          <Dato titulo="Desarrollo del cilindro" valor={`${pulgCorta(geo.altoTotal)}${enMm(geo.altoTotal)}`} />
          <Dato titulo="Ancho total" valor={`${pulgCorta(geo.anchoTotal)}${enMm(geo.anchoTotal)}`} />
          <div className="col-span-2">
            <Dato titulo="Marquillas en el plano" valor={String(geo.marquillas.length)} />
          </div>
        </>
      ) : (
        <p className="col-span-2 text-neutral-400 text-xs">Sin plano todavía.</p>
      )}
    </div>
  );

  const columnaVista = (
    <div className="space-y-4 min-w-0 lg:sticky lg:top-4">
      <div data-testid="pm-vista" aria-label="Vista previa del plano">
        {hoja && geo ? (
          <VisorPlano svg={hoja.svg} ancho={hoja.ancho} alto={hoja.alto} compacto />
        ) : (
          <div className="bg-white rounded-3xl border border-neutral-200 p-3 aspect-[3/4] grid place-items-center text-sm text-neutral-400 text-center px-6">
            {rolloCompleto
              ? (bloqueo?.mensaje ?? 'Completa las medidas para ver el plano.')
              : fueraDeTabla
                ? 'Elige una distancia entre marquillas de la tabla de mangas para ver el plano'
                : 'Carga la solicitud o escribe las medidas del rollo para ver el plano'}
          </div>
        )}
      </div>
      {resumen}
      <ListaAvisos testid="pm-avisos" avisos={todos} error={errorPdf} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">Plano de marquillas</h2>
          <p className="text-xs text-neutral-500">
            El rollo repetido en el cilindro, con su marquilla en cada repetición.
          </p>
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
            {resumen}
            <ListaAvisos testid="pm-avisos" avisos={todos} error={errorPdf} />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] items-start">
          <div id="pm-form" className="space-y-4 min-w-0">
            {pestana === 'rollo' && (
              <>
                <Seccion titulo="Solicitud de producto">
                  <CargarSolicitud
                    pre="pm"
                    leyendo={leyendoSolicitud}
                    cargada={!!solicitud}
                    error={errorSolicitud}
                    onArchivo={(f) => void cargarSolicitud(f)}
                  />
                  {solicitud ? (
                    <div data-testid="pm-solicitud-resumen" className="space-y-1 text-xs text-neutral-700">
                      <p>
                        <b>Solicitud {solicitud.datos.noSolicitud || solicitud.archivo}</b>: se llenaron{' '}
                        {solicitud.llenados} campos del cajetín
                        {rolloDeSolicitud.size ? ' y las medidas del rollo' : ''}; revísalos.
                      </p>
                      {(solicitud.datos.anchoRollo === null || solicitud.datos.distMarquillas === null) && (
                        <p className="rounded-xl px-3 py-2 bg-amber-50 text-amber-800">
                          La solicitud no trae{' '}
                          {[
                            solicitud.datos.anchoRollo === null && 'el ancho de rollo',
                            solicitud.datos.distMarquillas === null && 'la distancia entre marquillas',
                          ]
                            .filter(Boolean)
                            .join(' ni ')}
                          : complétalo abajo.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-neutral-500">
                      O escribe las medidas del rollo a mano. El tamaño y la posición de la marquilla se escriben en el
                      paso siguiente.
                    </p>
                  )}
                </Seccion>
                <Seccion titulo="Rollo">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Medida
                        id="pm-ancho"
                        etiqueta="Ancho de rollo"
                        ayuda="Una banda"
                        pulg={ancho}
                        onPulg={cambiarAncho}
                        unidad={unidad}
                      />
                      {rolloDeSolicitud.has('ancho') && <MarcaSolicitud />}
                    </div>
                    <div>
                      <Medida
                        id="pm-repeticion"
                        etiqueta="Distancia entre marquillas"
                        ayuda="Una repetición; ▲▼ recorren la tabla de mangas"
                        pulg={repeticion}
                        onPulg={setRepeticion}
                        unidad={unidad}
                        pasos={(dir) => setRepeticion(String(siguienteDesarrollo(rep, dir)))}
                      />
                      {rolloDeSolicitud.has('repeticion') && <MarcaSolicitud />}
                    </div>
                    <Campo
                      id="pm-bandas"
                      etiqueta="Bandas"
                      ayuda="Rollos a lo ancho del cilindro (por lo general 1)"
                      value={bandas}
                      onChange={setBandas}
                      type="number"
                      min="1"
                      step="1"
                      compacto
                    />
                  </div>
                  {rep > 0 && (
                    <div data-testid="pm-cercanas" className="space-y-2">
                      <p className={`text-xs ${fueraDeTabla ? 'font-bold text-amber-800' : 'text-neutral-500'}`}>
                        {fueraDeTabla
                          ? `${pulgCorta(rep)} no está en la tabla de mangas: elige una de estas medidas.`
                          : 'Medidas de la tabla cercanas:'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          ...cercanas.abajo,
                          ...(cercanas.exacta !== null ? [cercanas.exacta] : []),
                          ...cercanas.arriba,
                        ].map((v) => {
                          const actual = cercanas.exacta === v;
                          return (
                            <button
                              key={v}
                              data-testid={`pm-rep-${v}`}
                              aria-pressed={actual}
                              onClick={() => setRepeticion(String(v))}
                              className={`text-left rounded-xl border px-3 py-1.5 ${presionable} ${
                                actual
                                  ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                                  : 'border-neutral-200 bg-white hover:border-neutral-300'
                              }`}
                            >
                              <span className="block text-sm font-bold tabular-nums text-neutral-900">
                                {pulgCorta(v)}
                                {unidad === 'mm' ? ` (${+(v * MM).toFixed(1)} mm)` : ''}
                              </span>
                              <span className="block text-[11px] tabular-nums text-neutral-500">
                                {mangasConDesarrollo(v)
                                  .map((m) => `${m.manga}×${m.reps}`)
                                  .join(', ')}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                    <input
                      id="pm-franja"
                      type="checkbox"
                      checked={franja}
                      onChange={(e) => setFranja(e.target.checked)}
                      className="w-4 h-4 accent-brand-600"
                    />
                    Zonas sin tinta (a los lados del rollo y arriba y abajo del cilindro)
                  </label>
                  {franja && (
                    <EditorSinTinta
                      pre="pm"
                      valor={(e) => sinTintaTxt[e]}
                      onCambio={(e, v) => setSinTintaTxt((t) => ({ ...t, [e]: v }))}
                      unidad={unidad}
                    />
                  )}
                  {!sinTintaValida && (
                    <p className="text-xs rounded-xl px-3 py-2 bg-red-50 text-red-700">
                      Las zonas sin tinta son medidas de 0 en adelante.
                    </p>
                  )}
                  {bandas.trim() !== '' && !bandasValidas && (
                    <p className="text-xs rounded-xl px-3 py-2 bg-red-50 text-red-700">
                      Las bandas son un número entero de 1 en adelante.
                    </p>
                  )}
                </Seccion>
                <Seccion titulo="Manga">
                  {!lista.length ? (
                    <p className="text-xs text-neutral-500">
                      Escribe una distancia entre marquillas de la tabla para ver las mangas.
                    </p>
                  ) : (
                    <>
                      <p className="text-[11px] text-neutral-500 -mt-2">
                        Mangas con esta distancia entre marquillas: el cilindro lleva tantas repeticiones como diga la
                        manga.
                      </p>
                      <div role="radiogroup" aria-label="Manga" className="grid sm:grid-cols-2 gap-2">
                        {lista.map((o) => {
                          const activa = manga && claveManga(o) === claveManga(manga);
                          return (
                            <button
                              key={claveManga(o)}
                              role="radio"
                              aria-checked={!!activa}
                              data-testid={`pm-manga-${claveManga(o)}`}
                              onClick={() => setMangaElegida(claveManga(o))}
                              className={`text-left rounded-2xl border px-4 py-3 ${presionable} ${
                                activa
                                  ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                                  : 'border-neutral-200 bg-white hover:border-neutral-300'
                              }`}
                            >
                              <span className="block text-sm font-bold text-neutral-900 tabular-nums">
                                Manga {o.manga} · {o.reps} {o.reps === 1 ? 'repetición' : 'repeticiones'}
                              </span>
                              <span className="block text-xs text-neutral-500 tabular-nums">
                                {pulgCorta(o.desarrollo)} por repetición · cilindro {pulgCorta(o.desarrollo * o.reps)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </Seccion>
              </>
            )}
            {pestana === 'marquillas' && (
              <>
                <Seccion titulo="Marquillas">
                  <EditorMarquilla pre="pm" mq={mq} setMq={setMq} unidad={unidad} />
                  <p className="text-[11px] text-neutral-500">
                    Se repite en cada una de las {manga?.reps ?? 0} repeticiones
                    {nBandas > 1 ? ` y en cada una de las ${nBandas} bandas` : ''}.
                  </p>
                </Seccion>
                <Seccion titulo="Cuadrícula de prueba">
                  <EditorCuadricula
                    pre="pm"
                    cuadricula={cuadricula}
                    setCuadricula={setCuadricula}
                    valor={valorCuadricula}
                    unidad={unidad}
                    plano={geo ? { ancho: geo.anchoTotal, alto: geo.altoTotal } : null}
                    cambiarZonas={(m) => setSinTintaTxt((t) => ({ ...t, ...m }))}
                  />
                </Seccion>
              </>
            )}
            {pestana === 'cajetin' && (
              <Seccion titulo="Datos del cajetín">
                <FormCajetin
                  pre="pm"
                  cajetin={cajetin}
                  cambiar={cambiarCajetin}
                  deSolicitud={deSolicitud}
                  idioma={idioma}
                />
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
            : { label: 'Inicio', onClick: onVolver }
        }
        secundaria={
          pestana === 'revisar'
            ? {
                label: imprimiendo ? 'Preparando…' : 'Imprimir',
                icono: <Printer className="w-4 h-4" />,
                onClick: imprimir,
                disabled: !puedeDescargar || imprimiendo,
              }
            : undefined
        }
        principal={
          proxima
            ? {
                label: 'Siguiente',
                onClick: () => setPestana(proxima.id),
                disabled: !puedeSeguir,
                pista: !puedeSeguir ? pista : undefined,
              }
            : {
                label: generando ? 'Generando…' : 'Descargar PDF',
                onClick: bajarPdf,
                disabled: !puedeDescargar,
                pista: bloqueo?.mensaje,
              }
        }
      />
    </div>
  );
}
