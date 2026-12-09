/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Calculator, Crosshair, Ruler, Table as TableIcon } from 'lucide-react';
import logoMultiform from './assets/logo-multiform.svg';
import isotipo from './assets/isotipo-multiform.svg';
import { alternativas, calcularConfiguraciones, validarEntrada } from './lib/costo';
import { bandasSugeridas, largoDelMarco, largoEnPlancha } from './lib/funda';
import { conDorso } from './lib/medicion';
import type { ArteCargado } from './services/cargarArte';
import { aMedicion, estadoInicial, marcoDesdeFunda, medidorReducer } from './components/medidorEstado';
import BarraPasos, { type InfoPaso, type PasoId } from './components/BarraPasos';
import BarraNavegacion, { presionable, type AccionNav } from './components/BarraNavegacion';
import PasoFunda, { type DatosFunda } from './components/PasoFunda';
import PasoArte from './components/PasoArte';
import DatosPlano from './components/DatosPlano';
import type { CampoCajetin, DatosCajetin } from './lib/dieline/cajetin';
import { datosDeSolicitud, leerSolicitud } from './lib/dieline/solicitud';
import { textosDeSolicitud } from './services/leerSolicitudPdf';
import { svgPlanoMontaje } from './lib/planoFunda';
import { svgVistaColocacion, carasDe, colocacionAjustada, COLOCACION_VACIA, imagenesDeLamina, type EstadoColocacion } from './components/ColocarArte';
import { errorFuelle, extremosCara, zonaTinta } from './lib/arteSuelto';
import { componerLamina } from './services/componerArte';
import PasoMontaje from './components/PasoMontaje';
import PasoResultados from './components/PasoResultados';
import TablaMangas from './components/TablaMangas';
import MenuInicio, { type OpcionInicio } from './components/MenuInicio';
import type { Unidad } from './lib/unidades';

// El dieline lleva las plantillas del cajetín (~1.3 MB): se carga solo al abrirlo.
const PantallaDieline = lazy(() => import('./components/dieline/PantallaDieline'));
const PantallaMarquillas = lazy(() => import('./components/marquillas/PantallaMarquillas'));

const DATOS_VACIOS: DatosFunda = {
  tipo: 'funda',
  medidaManga: '',
  largo: '',
  bandas: '',
  colores: '',
  largoEs: 'bolsa',
  dorsoImpreso: true,
  fuelle: '',
};

export default function App() {
  const [paso, setPaso] = useState<PasoId>('funda');
  const [datos, setDatos] = useState<DatosFunda>(DATOS_VACIOS);
  const [arte, setArte] = useState<ArteCargado | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [estado, dispatch] = useReducer(medidorReducer, estadoInicial);
  // Arte suelto (sin montaje): se coloca dentro de la funda y la app arma la lámina.
  const [modoArte, setModoArte] = useState<'montaje' | 'suelto'>('montaje');
  // Datos del plano (cajetín): opcionales, a mano o desde la solicitud de producto.
  const [cajetin, setCajetin] = useState<DatosCajetin>({ juegos: '1' });
  const [deSolicitud, setDeSolicitud] = useState<Set<CampoCajetin>>(new Set());
  const [solicitudCargada, setSolicitudCargada] = useState<string | null>(null);
  const [leyendoSolicitud, setLeyendoSolicitud] = useState(false);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);
  const cambiarCajetin = (c: keyof DatosCajetin, v: string) => {
    setCajetin((d) => ({ ...d, [c]: v }));
    setDeSolicitud((m) => {
      if (!m.has(c as CampoCajetin)) return m;
      const n = new Set(m);
      n.delete(c as CampoCajetin);
      return n;
    });
  };
  const cargarSolicitud = async (file: File) => {
    setErrorSolicitud(null);
    setLeyendoSolicitud(true);
    try {
      const s = leerSolicitud(await textosDeSolicitud(file));
      if (!s.razonSocial && !s.noParte && !s.noSolicitud) {
        throw new Error('No parece una Solicitud de Producto: no se encontraron sus datos.');
      }
      const nuevos = datosDeSolicitud(s);
      setCajetin((d) => ({ ...d, ...nuevos }));
      setDeSolicitud(new Set(Object.keys(nuevos) as CampoCajetin[]));
      // Medidas de la funda: solo lo que la solicitud trae.
      const cambios: Partial<DatosFunda> = {};
      if (s.anchoFunda !== null || s.largoFunda !== null) Object.assign(cambios, { tipo: 'funda', largoEs: 'bolsa' });
      if (s.anchoFunda !== null) cambios.medidaManga = String(s.anchoFunda);
      if (s.largoFunda !== null) cambios.largo = String(s.largoFunda);
      if (s.fuelle !== null) cambios.fuelle = String(s.fuelle);
      if (s.dosCaras !== null) cambios.dorsoImpreso = s.dosCaras;
      const nColores = s.colores.filter(Boolean).length;
      if (nColores) cambios.colores = String(nColores);
      setDatos((d) => {
        const nuevo = { ...d, ...cambios };
        // Como al escribir el largo: se sugieren las bandas que caben.
        if (cambios.largo !== undefined || cambios.largoEs !== undefined || cambios.tipo !== undefined) nuevo.bandas = sugerirBandas(nuevo);
        return nuevo;
      });
      setSolicitudCargada(file.name);
    } catch (e) {
      setErrorSolicitud(e instanceof Error ? e.message : 'No se pudo leer la solicitud.');
    } finally {
      setLeyendoSolicitud(false);
    }
  };
  const [colocacion, setColocacion] = useState<EstadoColocacion>(COLOCACION_VACIA);
  const [showTableModal, setShowTableModal] = useState(false);
  // Unidad en que se escriben las medidas en ①; se recuerda en este navegador.
  // Al abrir la app se ve el menú de inicio.
  const [pantalla, setPantalla] = useState<'inicio' | 'calculadora' | 'dieline' | 'marquillas'>('inicio');
  const [dielineMontado, setDielineMontado] = useState(false);
  const [marquillasMontado, setMarquillasMontado] = useState(false);
  const [unidad, setUnidadEstado] = useState<Unidad>(() => {
    try {
      return localStorage.getItem('flexocalc.unidad') === 'mm' ? 'mm' : 'pulg';
    } catch {
      return 'pulg';
    }
  });
  const setUnidad = (u: Unidad) => {
    setUnidadEstado(u);
    try {
      localStorage.setItem('flexocalc.unidad', u);
    } catch {
      /* sin almacenamiento: se usa solo en esta sesión */
    }
  };
  const cerrarTabla = useCallback(() => setShowTableModal(false), []);

  // Largo que ocupa una unidad en la plancha: en fundas abiertas, frente + dorso.
  const largoPlancha = largoEnPlancha(datos.tipo, parseFloat(datos.largo), datos.largoEs);
  const bolsaAbierta = datos.tipo === 'funda' && datos.largoEs === 'bolsa';
  const medicionBase = aMedicion(estado);
  // Arte de solo el frente con dorso impreso: la impresión se repite en el dorso.
  const medicion =
    medicionBase && bolsaAbierta && estado.soloFrente && estado.modo === 'unidad' && datos.dorsoImpreso
      ? conDorso(medicionBase, parseFloat(datos.largo))
      : medicionBase;
  const colores = parseInt(datos.colores) || 0;

  // Una pestaña de tinta por cada color.
  useEffect(() => {
    dispatch({ t: 'SINCRONIZAR_TINTAS', n: Math.min(colores, 8) });
  }, [colores]);

  // Sin marco confirmado no hay paso de impresión.
  useEffect(() => {
    if (paso === 'montaje' && (!estado.marcoConfirmado || !arte)) setPaso('arte');
  }, [paso, estado.marcoConfirmado, arte]);

  // El tamaño de la funda solo se define en ①: si cambia, el marco confirmado se ajusta solo.
  const dimsFunda = marcoDesdeFunda(
    estado.modo,
    estado.modo === 'unidad'
      ? largoDelMarco(datos.tipo, parseFloat(datos.largo), datos.largoEs, estado.soloFrente)
      : largoPlancha,
    parseFloat(datos.medidaManga),
    estado.bandasArte,
    estado.repsArte,
  );
  useEffect(() => {
    const m = estado.marcoIn;
    if (
      estado.marcoConfirmado &&
      dimsFunda &&
      m &&
      (dimsFunda.anchoIn !== m.anchoIn || dimsFunda.altoIn !== m.altoIn)
    ) {
      dispatch({ t: 'CONFIRMAR_MARCO', dim: dimsFunda });
    }
  }, [dimsFunda?.anchoIn, dimsFunda?.altoIn, estado.marcoConfirmado, estado.marcoIn]);

  // Los nombres de los colores (cajetín) son los de las tintas del visor y de los resultados.
  const nombresColores = ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((k) => cajetin[`color${k}`]?.trim() || `Tinta ${k}`);
  useEffect(() => {
    const iguales = nombresColores.every((nom, j) => estado.tintas[j]?.nombre === nom);
    if (!iguales) dispatch({ t: 'NOMBRES_TINTAS', nombres: nombresColores });
  }, [nombresColores.join('|'), estado.tintas]);

  /** Arma la lámina con el arte colocado y la deja medida en el visor (marco y zona ya puestos). */
  const armarLamina = async (d: DatosFunda, v: EstadoColocacion): Promise<boolean> => {
    const caras = carasDe(d);
    const ajustada = colocacionAjustada(v, caras);
    const imagenes = imagenesDeLamina(d, ajustada);
    if (!caras.length || !imagenes.length) return false;
    const lamina = await componerLamina({ caras, imagenes });
    const k = 1 / (lamina.pulgadasPorPx ?? 1);
    const z = zonaTinta(imagenes.map((i) => i.rect));
    setColocacion(ajustada);
    setArte(lamina);
    setArchivo(null);
    dispatch({
      t: 'ARTE_COLOCADO',
      marcoPx: { izq: 0, arr: 0, der: lamina.anchoPx, aba: lamina.altoPx },
      marcoIn: {
        anchoIn: Math.max(...caras.map((c) => extremosCara(c).x1)),
        altoIn: Math.max(...caras.map((c) => c.alto)),
      },
      generalPx: z ? { izq: z.x0 * k, arr: z.y0 * k, der: z.x1 * k, aba: z.y1 * k } : null,
    });
    return true;
  };

  // Lámina armada por la app: si cambia la funda en ①, se vuelve a armar con las mismas colocaciones.
  useEffect(() => {
    if (estado.origen !== 'colocado' || !arte) return;
    armarLamina(datos, colocacion);
  }, [datos.largo, datos.medidaManga, datos.largoEs, datos.tipo, datos.dorsoImpreso, datos.fuelle]);

  /** Bandas sugeridas según la lámina (frente + dorso en fundas abiertas). */
  const sugerirBandas = (d: DatosFunda): string => {
    const b = bandasSugeridas(largoEnPlancha(d.tipo, parseFloat(d.largo), d.largoEs));
    return b === null ? '' : String(b);
  };

  const cambiar = (c: Partial<DatosFunda>) =>
    setDatos((d) => {
      const nuevo = { ...d, ...c };
      // Si cambia el tipo o cómo se interpreta el largo, cambian las bandas que caben.
      if ((c.tipo !== undefined && c.tipo !== d.tipo) || (c.largoEs !== undefined && c.largoEs !== d.largoEs)) {
        nuevo.bandas = sugerirBandas(nuevo);
      }
      return nuevo;
    });

  /** Al cambiar el largo se sugieren las bandas que caben en 50". */
  const cambiarLargo = (v: string) => setDatos((d) => ({ ...d, largo: v, bandas: sugerirBandas({ ...d, largo: v }) }));

  const limpiar = () => {
    setDatos(DATOS_VACIOS);
    setArte(null);
    setArchivo(null);
    dispatch({ t: 'REINICIAR' });
    setModoArte('montaje');
    setColocacion(COLOCACION_VACIA);
    setCajetin({ juegos: '1' });
    setDeSolicitud(new Set());
    setSolicitudCargada(null);
    setErrorSolicitud(null);
    setPaso('funda');
  };

  const errorFunda =
    validarEntrada({
      ancho: parseFloat(datos.medidaManga),
      largo: largoPlancha,
      colores,
      bandas: parseInt(datos.bandas),
      tipo: datos.tipo,
      medicion: null,
    }) ??
    (datos.tipo === 'funda' && datos.largoEs === 'bolsa'
      ? errorFuelle(parseFloat(datos.fuelle) || 0, parseFloat(datos.largo))
      : null);

  // Mangas para el montaje: la recomendada y las 4 alternativas de la comparativa.
  const [mangaElegida, setMangaElegida] = useState<string | null>(null);
  // Si cambia el tamaño o el tipo, vuelve a simularse la manga recomendada.
  useEffect(() => {
    setMangaElegida(null);
  }, [datos.medidaManga, datos.largo, datos.largoEs, datos.bandas, datos.tipo]);
  const configuraciones = useMemo(() => {
    if (errorFunda) return [];
    return calcularConfiguraciones({
      ancho: parseFloat(datos.medidaManga),
      largo: largoPlancha,
      colores,
      bandas: parseInt(datos.bandas),
      tipo: datos.tipo,
      medicion,
    });
  }, [errorFunda, datos, largoPlancha, colores, medicion]);
  const opciones = configuraciones.length
    ? [configuraciones[0], ...alternativas(configuraciones, parseFloat(datos.medidaManga))]
    : [];
  const elegida = opciones.find((o) => o.id === mangaElegida) ?? opciones[0] ?? null;

  const pasos: InfoPaso[] = [
    { id: 'funda', titulo: 'Funda', completo: !errorFunda, disponible: true },
    { id: 'arte', titulo: 'Arte', completo: estado.marcoConfirmado && !!arte, disponible: !errorFunda },
    {
      id: 'montaje',
      titulo: 'Montaje',
      completo: !!medicion,
      disponible: !errorFunda && estado.marcoConfirmado && !!arte,
    },
    { id: 'resultados', titulo: 'Resultados', completo: false, disponible: !errorFunda },
  ];

  // Navegación: un solo botón principal por paso, siempre en el mismo lugar (barra inferior).
  const marcoDibujado = !!estado.marcoPx && !!dimsFunda && !!arte;
  const irResultados: AccionNav = {
    label: 'Omitir arte → Resultados',
    onClick: () => setPaso('resultados'),
    disabled: !!errorFunda,
  };
  const nav: { atras?: AccionNav; atajo?: AccionNav; principal?: AccionNav } =
    paso === 'funda'
      ? {
          atras: { label: 'Inicio', onClick: () => setPantalla('inicio') },
          principal: {
            label: 'Siguiente: Arte',
            onClick: () => setPaso('arte'),
            disabled: !!errorFunda,
            pista: errorFunda ?? undefined,
          },
          atajo: medicion
            ? { label: 'Ver resultados', onClick: () => setPaso('resultados'), disabled: !!errorFunda }
            : irResultados,
        }
      : paso === 'arte'
        ? {
            atras: { label: 'Funda', onClick: () => setPaso('funda') },
            atajo: estado.marcoConfirmado ? undefined : irResultados,
            principal: estado.marcoConfirmado
              ? { label: 'Siguiente: Montaje', onClick: () => setPaso('montaje') }
              : !arte && modoArte === 'suelto'
                ? {
                    label: 'Listo, medir',
                    disabled: !colocacion.frente || !carasDe(datos).length,
                    pista: 'Sube la imagen del arte',
                    onClick: async () => {
                      if (await armarLamina(datos, colocacion)) setPaso('montaje');
                    },
                  }
                : {
                  label: 'Confirmar marco y seguir',
                  disabled: !marcoDibujado,
                  pista: !arte ? 'Sube o pega el arte (o usa "Omitir arte")' : 'Dibuja el marco sobre el arte',
                  onClick: () => {
                    if (!dimsFunda) return;
                    dispatch({ t: 'CONFIRMAR_MARCO', dim: dimsFunda });
                    setPaso('montaje');
                  },
                },
          }
        : paso === 'montaje'
          ? {
              atras: { label: 'Arte', onClick: () => setPaso('arte') },
              principal: { label: 'Siguiente: Resultados', onClick: () => setPaso('resultados') },
            }
          : {
              atras:
                estado.marcoConfirmado && arte
                  ? { label: 'Montaje', onClick: () => setPaso('montaje') }
                  : { label: 'Funda', onClick: () => setPaso('funda') },
            };

  const enDieline = pantalla === 'dieline';
  const enInicio = pantalla === 'inicio';
  const elegirInicio = (o: OpcionInicio) => {
    if (o === 'tabla') return setShowTableModal(true);
    if (o === 'dieline') setDielineMontado(true);
    if (o === 'marquillas') setMarquillasMontado(true);
    setPantalla(o);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans p-4 md:p-8 pb-32 md:pb-32">
      {/* Todas las pantallas con el mismo ancho (7xl); la barra de arriba lo ocupa completo. */}
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="w-full flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[16rem] flex items-center gap-4">
            <button
              onClick={() => setPantalla('inicio')}
              aria-label="Inicio"
              title="Inicio"
              className={`shrink-0 rounded-xl ${presionable}`}
            >
              <img src={logoMultiform} alt="Plásticos Multiform" className="h-11 sm:h-12 w-auto" />
            </button>
            <div className="h-10 w-px bg-neutral-200" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl leading-tight">
                FlexoCalc Pro
              </h1>
              <p className="text-marca-gris text-xs sm:text-sm">Costos y selección de mangas Comexi F2 ML</p>
            </div>
          </div>
          {pantalla === 'calculadora' && (
            <button
              onClick={limpiar}
              className={`text-xs font-bold text-neutral-400 hover:text-red-600 px-3 py-2 rounded-full ${presionable}`}
              title="Borra el tamaño, el arte y las zonas"
            >
              Nuevo trabajo
            </button>
          )}
          {!enInicio && (
            // Siempre igual en todas las pantallas: 4 botones del mismo tamaño en una barra de ancho completo.
            <div
              aria-label="Navegación principal"
              className="basis-full grid grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-1 rounded-3xl lg:rounded-full border border-neutral-200 bg-white p-1"
            >
              <div role="group" aria-label="Pantallas" className="contents">
                {(
                  [
                    ['calculadora', 'Cálculo de costo de placas', Calculator],
                    ['dieline', 'Dieline', Ruler],
                    ['marquillas', 'Marquillas', Crosshair],
                  ] as const
                ).map(([id, texto, Icono]) => {
                  const activa = pantalla === id;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        if (id === 'dieline') setDielineMontado(true);
                        if (id === 'marquillas') setMarquillasMontado(true);
                        setPantalla(id);
                      }}
                      aria-pressed={activa}
                      aria-current={activa ? 'page' : undefined}
                      className={`flex items-center justify-center gap-2 min-h-10 px-3 py-1.5 text-xs sm:text-sm font-bold leading-tight text-center rounded-full lg:whitespace-nowrap ${presionable} ${
                        activa ? 'bg-brand-600 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      <Icono className="w-4 h-4 shrink-0" />
                      {texto}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setShowTableModal(true)}
                className={`flex items-center justify-center gap-2 min-h-10 px-3 py-1.5 text-xs sm:text-sm font-bold leading-tight text-center rounded-full lg:whitespace-nowrap text-neutral-700 hover:bg-neutral-100 ${presionable}`}
              >
                <TableIcon className="w-4 h-4 shrink-0" />
                Tabla de mangas
              </button>
            </div>
          )}
        </header>

        {enInicio && (
          <div className="max-w-5xl mx-auto">
            <MenuInicio onElegir={elegirInicio} />
          </div>
        )}

        {dielineMontado && (
          <div hidden={!enDieline}>
            <Suspense fallback={<p className="text-sm text-neutral-400">Cargando el generador de dielines…</p>}>
              <PantallaDieline onVolver={() => setPantalla('inicio')} unidad={unidad} onUnidad={setUnidad} />
            </Suspense>
          </div>
        )}

        {marquillasMontado && (
          <div hidden={pantalla !== 'marquillas'}>
            <Suspense fallback={<p className="text-sm text-neutral-400">Cargando el plano de marquillas…</p>}>
              <PantallaMarquillas onVolver={() => setPantalla('inicio')} unidad={unidad} onUnidad={setUnidad} />
            </Suspense>
          </div>
        )}

        {/* La calculadora queda montada (oculta) para conservar su estado mientras se usa el dieline. */}
        <div hidden={pantalla !== 'calculadora'} className="space-y-6">
          <BarraPasos pasos={pasos} activo={paso} onIr={setPaso} />

          {paso === 'funda' && (
            <DatosPlano
              cajetin={cajetin}
              cambiar={cambiarCajetin}
              deSolicitud={deSolicitud}
              leyendo={leyendoSolicitud}
              cargada={solicitudCargada}
              error={errorSolicitud}
              onSolicitud={(f) => void cargarSolicitud(f)}
            />
          )}
          {paso === 'funda' && (
            <PasoFunda
              datos={datos}
              onCambio={cambiar}
              onLargo={cambiarLargo}
              error={errorFunda}
              unidad={unidad}
              onUnidad={setUnidad}
              cajetin={cajetin}
              onCajetin={cambiarCajetin}
              deSolicitud={deSolicitud}
            />
          )}

          {paso === 'arte' && (
            <PasoArte
              arte={arte}
              archivo={archivo}
              estado={estado}
              dispatch={dispatch}
              datos={datos}
              onArte={(a, f) => {
                setArte(a);
                setArchivo(f);
              }}
              onIrFunda={() => setPaso('funda')}
              modoArte={modoArte}
              onModoArte={setModoArte}
              colocacion={colocacion}
              onColocacion={setColocacion}
            />
          )}

          {paso === 'montaje' && arte && (
            <PasoMontaje
              arte={arte}
              estado={estado}
              dispatch={dispatch}
              datos={datos}
              lamina={largoPlancha}
              medicion={medicion}
              opciones={opciones}
              elegida={elegida}
              onElegir={setMangaElegida}
            />
          )}

          {paso === 'resultados' && (
            <PasoResultados
              datos={datos}
              medicion={medicion}
              onIrFunda={() => setPaso('funda')}
              cajetin={cajetin}
              plano={() =>
                estado.origen === 'colocado'
                  ? svgVistaColocacion(datos, colocacion)
                  : arte && estado.marcoPx && estado.marcoIn
                    ? svgPlanoMontaje(arte, estado.marcoPx, estado.marcoIn, estado.horizontalEsX)
                    : null
              }
            />
          )}
        </div>
      </div>

      {pantalla === 'calculadora' && <BarraNavegacion {...nav} />}

      <footer className="mt-10 flex items-center justify-center gap-2 text-[11px] font-bold text-neutral-400">
        <img src={isotipo} alt="" className="w-4 h-4" />
        Plásticos Multiform · Departamento de Artes
      </footer>

      <TablaMangas
        abierta={showTableModal}
        onCerrar={cerrarTabla}
        tipoInicial="funda"
        medidaInicial={datos.tipo === 'funda' ? datos.medidaManga : ''}
      />
    </div>
  );
}
