/**
 * Generador del plano mecánico (dieline) de un paquete de latas: formulario a la izquierda,
 * vista previa de la hoja a la derecha y descarga en PDF o SVG.
 */
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, Printer } from 'lucide-react';
import BarraNavegacion, { presionable } from '../BarraNavegacion';
import BarraPasos, { type InfoPaso } from '../BarraPasos';
import VisorPlano from './VisorPlano';
import { Campo, Segmentado } from '../Campos';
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
  entraTapa,
  type Acomodo,
  type Aviso,
  type Marquilla,
  FRANJA_LATERAL,
  marquillaEnFranjaLateral,
} from '../../lib/dieline/calculo';
import {
  mangasConDesarrollo,
  mangasPorCercania,
  opcionesManga,
  siguienteDesarrollo,
  type OpcionManga,
} from '../../lib/dieline/manga';
import { claseDe, radioTapa } from '../../lib/dieline/siluetas';
import { cuadriculaPorDefecto, svgPlano, svgHoja, type Cuadricula } from '../../lib/dieline/svg';
import {
  areasPropuestas,
  rectsAreas,
  type MedidasAreas,
  type RectArea,
  type TipoEnvase,
} from '../../lib/dieline/areas';
import { svgCajetin, type CampoCajetin, type DatosCajetin } from '../../lib/dieline/cajetin';
import { pulgCorta, type Idioma } from '../../lib/dieline/textos';
import { descargarPdf, imprimirPdf, nombreArchivo } from '../../lib/dieline/exportar';
import { compararRollo, datosDeSolicitud, leerSolicitud, type Solicitud } from '../../lib/dieline/solicitud';
import { textosDeSolicitud } from '../../services/leerSolicitudPdf';
import {
  CLAVE_REALIZADO,
  CargarSolicitud,
  Dato,
  EditorCuadricula,
  EditorMarquilla,
  FormCajetin,
  MARQUILLA_INICIAL,
  MM,
  Medida,
  NOMBRE_CAMPO,
  Seccion,
  guardar,
  hoy,
  leer,
  num,
  type FormCuadricula,
  type FormMarquilla,
} from './comunes';

const CLAVE_IDIOMA = 'flexocalc.dieline.idioma';

const claveManga = (o: OpcionManga) => `${o.manga}-${o.reps}`;
const LATAS = [6, 12, 24] as const;
const NOMBRE_TIPO: Record<TipoEnvase, { el: string; del: string; plural: string }> = {
  lata: { el: 'la lata', del: 'De la lata', plural: 'latas' },
  botella: { el: 'la botella', del: 'De la botella', plural: 'botellas' },
  galon: { el: 'el galón', del: 'Del galón', plural: 'galones' },
};

type IdPestana = 'envase' | 'manga' | 'cajetin' | 'revisar';
const PESTANAS: { id: IdPestana; titulo: string }[] = [
  { id: 'envase', titulo: 'Envase' },
  // Manga, marquillas y áreas críticas en una sola pestaña.
  { id: 'manga', titulo: 'Manga y marquillas' },
  { id: 'cajetin', titulo: 'Cajetín' },
  { id: 'revisar', titulo: 'Revisar' },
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
  const [tipoEnvase, setTipoEnvase] = useState<TipoEnvase | ''>('');
  /** Dibujo del envase: se fija al elegirlo del catálogo y se conserva al editar diámetro o alto. */
  const [forma, setForma] = useState<IdEnvase | null>(null);
  // Áreas críticas de impresión: se proponen solas; lo que se escriba a mano las reemplaza.
  const [areasVisibles, setAreasVisibles] = useState(true);
  const [areasMan, setAreasMan] = useState<Partial<Record<keyof MedidasAreas, string>>>({});
  const [mq, setMq] = useState<FormMarquilla>(MARQUILLA_INICIAL);
  const [mangaElegida, setMangaElegida] = useState<string | null>(null);
  /** Cuadrícula de prueba; los campos vacíos usan los valores por defecto (cuadriculaPorDefecto). */
  const [cuadricula, setCuadricula] = useState<FormCuadricula>({
    activa: false,
    paso: '',
    lados: '',
    arriba: '',
    abajo: '',
  });
  const [cajetin, setCajetin] = useState<DatosCajetin>(() => ({
    fecha: hoy(),
    realizadoPor: leer(CLAVE_REALIZADO) ?? '',
  }));
  const [solicitud, setSolicitud] = useState<{
    archivo: string;
    datos: Solicitud;
    llenados: CampoCajetin[];
    reemplazados: { campo: CampoCajetin; antes: string }[];
  } | null>(null);
  /** Campos llenados desde la solicitud que el usuario todavía no editó. */
  const [deSolicitud, setDeSolicitud] = useState<Set<CampoCajetin>>(new Set());
  const [leyendoSolicitud, setLeyendoSolicitud] = useState(false);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);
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
    setForma(id && id !== 'personalizado' ? id : null);
    const e = ENVASES.find((x) => x.id === id);
    if (e) {
      setDiametroEstado(String(e.diametro));
      setAltoEstado(String(e.alto));
      setTipoEnvase(e.tipo);
    }
  };
  /** El tipo va primero: habilita el selector y deja solo los envases de ese tipo. */
  const elegirTipo = (t: TipoEnvase) => {
    setTipoEnvase(t);
    const actual = ENVASES.find((x) => x.id === envase);
    if (actual && actual.tipo !== t) {
      setEnvase('');
      setForma(null);
      setDiametroEstado('');
      setAltoEstado('');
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
    setAreasMan({}); // con otro paquete se vuelven a proponer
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
    setDeSolicitud((m) => {
      if (!m.has(c)) return m;
      const n = new Set(m);
      n.delete(c);
      return n;
    });
    if (c === 'realizadoPor') guardar(CLAVE_REALIZADO, v);
  };

  const cargarSolicitud = async (file: File) => {
    setErrorSolicitud(null);
    setLeyendoSolicitud(true);
    try {
      const datos = leerSolicitud(await textosDeSolicitud(file));
      if (!datos.razonSocial && !datos.noParte && !datos.noSolicitud) {
        throw new Error('No parece una Solicitud de Producto: no se encontraron sus datos.');
      }
      const nuevos = datosDeSolicitud(datos);
      const llenados = Object.keys(nuevos) as CampoCajetin[];
      const reemplazados = llenados
        .filter((c) => (cajetin[c] ?? '').trim() && cajetin[c]!.trim() !== nuevos[c])
        .map((c) => ({ campo: c, antes: cajetin[c]! }));
      setCajetin((d) => ({ ...d, ...nuevos }));
      setDeSolicitud(new Set(llenados));
      setSolicitud({ archivo: file.name, datos, llenados, reemplazados });
    } catch (e) {
      setErrorSolicitud(e instanceof Error ? e.message : 'No se pudo leer la solicitud.');
    } finally {
      setLeyendoSolicitud(false);
    }
  };
  const usarMedidasDeSolicitud = () => {
    const s = solicitud?.datos;
    if (!s) return;
    if (s.anchoRollo !== null) setAnchoFijo({ activo: true, valor: String(s.anchoRollo) });
    if (s.distMarquillas !== null) {
      setRepFija({ activo: true, valor: String(s.distMarquillas) });
      setMangaElegida(null);
    }
  };

  /** Galón cuadrado: el "diámetro" es el lado de la base. */
  const cuadrado = claseDe(forma ?? (tipoEnvase || null)) === 'galon';
  const latasActuales = LATAS.find(
    (n) => String(PAQUETES[n].columnas) === columnas && String(PAQUETES[n].filas) === filas,
  );

  // ---- Cálculo ----
  const d = num(diametro);
  const a = num(alto);
  const cols = Math.round(num(columnas));
  const fil = Math.round(num(filas));
  const s = num(solapado);
  // Botellas y galones: la cara de arriba termina en la tapa (radio de la tapa del dibujo del envase).
  const rTapa = d > 0 && a > 0 ? radioTapa(claseDe(forma ?? (tipoEnvase || null)), d, a) : null;
  const largo = paqueteLargo(a, d, fil, cols, acomodo, entraTapa(d, rTapa ?? undefined));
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
    radioTapa: rTapa ?? undefined,
  });
  // Sin manga la repetición no existe: el "faltan medidas" del cálculo vendría de eso, no del usuario.
  // ① completo: medidas del envase y del paquete escritas y una manga posible.
  const lateralListo = anchoFijo.activo ? (anchoCliente ?? NaN) > 0 : num(lateral) >= 0;
  const repListo = !repFija.activo || conRepCliente;
  const camposLlenos = d > 0 && a > 0 && cols > 0 && fil > 0 && lateralListo && repListo && s >= 0;
  const envaseCompleto = camposLlenos && !!manga && !avisosCalculo.some((x) => x.codigo === 'ancho-chico');
  // Hasta tener las medidas no se muestran avisos: el formulario está a medio llenar, no mal.
  // Medidas del rollo que salen del cálculo: se muestran en los campos del cliente y son el punto de partida al marcarlos.
  const anchoCalculado = geo && !anchoFijo.activo ? String(+geo.ancho.toFixed(4)) : anchoFijo.valor;
  const repCalculada = !repFija.activo && manga ? String(manga.desarrollo) : repFija.valor;
  // A qué manga pertenece la distancia entre marquillas que se muestra en el campo.
  const repMostrada = repFija.activo ? repCliente : (manga?.desarrollo ?? NaN);
  const mangasDeRep = mangasConDesarrollo(repMostrada);
  const cercanaDeRep =
    Number.isFinite(repMostrada) && repMostrada > 0 && !mangasDeRep.length
      ? (mangasPorCercania(repMostrada, 0, 0)[0] ?? null)
      : null;
  const areasProp = geo ? areasPropuestas(geo, d, tipoEnvase || 'lata') : null;
  const medidasAreas: MedidasAreas | null = areasProp
    ? (Object.fromEntries(
        (Object.keys(areasProp) as (keyof MedidasAreas)[]).map((k) => {
          const v = areasMan[k] !== undefined ? num(areasMan[k]!) : areasProp[k];
          return [k, Number.isFinite(v) && v > 0 ? v : 0];
        }),
      ) as unknown as MedidasAreas)
    : null;
  const rectsDeAreas: RectArea[] =
    geo && medidasAreas && areasVisibles
      ? rectsAreas(geo, medidasAreas, d).filter((r) => r.ancho > 0 && r.alto > 0)
      : [];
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
  if (camposLlenos && geo && marquillaEnFranjaLateral(geo)) {
    avisos.push({
      codigo: 'marquilla-franja',
      bloquea: false,
      mensaje: `La marquilla cae en la franja sin tinta del borde (${pulgCorta(FRANJA_LATERAL)}): ponla a X ${pulgCorta(FRANJA_LATERAL)} o más.`,
    });
  }
  const areasQueNoCaben = [...new Set(rectsDeAreas.filter((r) => !r.cabe).map((r) => r.nombre))];
  if (camposLlenos && areasQueNoCaben.length) {
    avisos.push({
      codigo: 'area-no-cabe',
      bloquea: false,
      mensaje: `No cabe en su cara: ${areasQueNoCaben.join(', ')}.`,
    });
  }
  const cuadriculaDef = geo ? cuadriculaPorDefecto(geo) : null;
  const valorCuadricula = (k: 'paso' | 'lados' | 'arriba' | 'abajo') =>
    cuadricula[k] !== '' ? cuadricula[k] : cuadriculaDef ? String(+cuadriculaDef[k].toFixed(4)) : '';
  const cuadriculaFinal: Cuadricula | null =
    cuadricula.activa && cuadriculaDef
      ? {
          paso: num(valorCuadricula('paso')),
          lados: num(valorCuadricula('lados')),
          arriba: num(valorCuadricula('arriba')),
          abajo: num(valorCuadricula('abajo')),
        }
      : null;
  const difSolicitud = solicitud && geo ? compararRollo(solicitud.datos, geo) : [];
  if (camposLlenos) {
    for (const x of difSolicitud) {
      avisos.push({
        codigo: 'solicitud-rollo',
        bloquea: false,
        mensaje: `La solicitud pide ${x.campo === 'ancho' ? 'ancho de rollo' : 'distancia entre marquillas'} ${pulgCorta(x.solicitud)} y el cálculo da ${pulgCorta(x.calculo)}.`,
      });
    }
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
    areas: JSON.stringify(rectsDeAreas),
    // Sin envase de catálogo se dibuja una lata o una botella genérica según el tipo.
    forma: forma ?? (tipoEnvase || null),
    cuadricula: cuadriculaFinal ? JSON.stringify(cuadriculaFinal) : '',
    datosCajetin: JSON.stringify(datosCajetin),
  });
  const hoja = useMemo(() => {
    const e = entradaHoja;
    if (!e.geo) return null;
    const plano = svgPlano(
      e.geo,
      e.d,
      e.a,
      e.cols,
      e.fil,
      e.idioma,
      JSON.parse(e.areas) as RectArea[],
      e.forma,
      e.cuadricula ? (JSON.parse(e.cuadricula) as Cuadricula) : null,
    );
    return svgHoja(plano, svgCajetin(JSON.parse(e.datosCajetin) as DatosCajetin, e.idioma));
  }, [entradaHoja]);

  const puedeDescargar = envaseCompleto && !!geo && !bloqueo?.bloquea && !!hoja && !generando;

  // Si ① deja de estar completo (p. ej. se borra el diámetro), se vuelve a ①.
  useEffect(() => {
    if (!envaseCompleto && pestana !== 'envase') setPestana('envase');
  }, [envaseCompleto, pestana]);
  const nombre = (ext: 'pdf' | 'svg') => nombreArchivo(cajetin.codigo ?? '', cajetin.empaque ?? '', idioma, ext);
  const [imprimiendo, setImprimiendo] = useState(false);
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
    completo: x.id === 'envase' ? envaseCompleto : false,
    disponible: x.id === 'envase' || envaseCompleto,
  }));
  const anterior = PESTANAS[indice - 1];
  const proxima = PESTANAS[indice + 1];
  const pistaEnvase = !envaseCompleto ? (camposLlenos ? bloqueo?.mensaje : 'Elige el envase y el paquete.') : undefined;

  const columnaVista = (
    <div className="space-y-4 min-w-0 lg:sticky lg:top-4">
      <div data-testid="dl-vista" aria-label="Vista previa del plano">
        {hoja ? (
          <VisorPlano svg={hoja.svg} ancho={hoja.ancho} alto={hoja.alto} compacto />
        ) : (
          <div className="bg-white rounded-3xl border border-neutral-200 p-3 aspect-[3/4] grid place-items-center text-sm text-neutral-400 text-center px-6">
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
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] items-start">
          <div id="dl-form" className="space-y-4 min-w-0">
            {pestana === 'envase' && (
              <>
                <Seccion titulo="Envase y paquete">
                  <div title="Botella y galón: dejan más margen en los costados por el hombro y el cuello (áreas críticas).">
                    <Segmentado<TipoEnvase>
                      titulo="Tipo de envase"
                      opciones={[
                        ['lata', 'Lata'],
                        ['botella', 'Botella'],
                        ['galon', 'Galón'],
                      ]}
                      valor={tipoEnvase}
                      onCambio={elegirTipo}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 items-end [&>div:first-child]:col-span-2 sm:[&>div:first-child]:col-span-1">
                    <div>
                      <label htmlFor="dl-envase" className="block text-sm font-bold text-neutral-800 mb-1.5">
                        Envase
                      </label>
                      <select
                        id="dl-envase"
                        value={envase}
                        onChange={(e) => elegirEnvase(e.target.value as IdEnvase | '')}
                        disabled={!tipoEnvase}
                        className="w-full h-11 px-3 text-sm rounded-2xl border border-neutral-200 bg-neutral-50 outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <option value="" disabled>
                          {tipoEnvase ? 'Elige un envase…' : 'Elige primero el tipo…'}
                        </option>
                        {ENVASES.filter((e) => e.tipo === tipoEnvase).map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.nombre} · {+e.diametro.toFixed(3)}” × {+e.alto.toFixed(3)}”
                          </option>
                        ))}
                        <option value="personalizado">Personalizado</option>
                      </select>
                    </div>
                    <Medida
                      id="dl-diametro"
                      etiqueta={cuadrado ? 'Ancho de la base' : 'Diámetro'}
                      ayuda={cuadrado ? 'Lado de la base cuadrada' : `${NOMBRE_TIPO[tipoEnvase || 'lata'].del}`}
                      pulg={diametro}
                      onPulg={setDiametro}
                      unidad={unidad}
                      disabled={!tipoEnvase}
                    />
                    <Medida
                      id="dl-alto"
                      etiqueta="Alto"
                      ayuda={`Alto de costado: ${NOMBRE_TIPO[tipoEnvase || 'lata'].el} acostad${tipoEnvase === 'galon' ? 'o' : 'a'}`}
                      pulg={alto}
                      onPulg={setAlto}
                      unidad={unidad}
                      disabled={!tipoEnvase}
                    />
                  </div>
                  <div className="grid sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
                    <Segmentado<string>
                      titulo="Paquete"
                      opciones={[
                        ...LATAS.map(
                          (n) => [String(n), `${n} ${NOMBRE_TIPO[tipoEnvase || 'lata'].plural}`] as [string, string],
                        ),
                        ['otro', 'Otro'],
                      ]}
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
                <Seccion titulo="Medidas del rollo del cliente (opcional)">
                  <div className="grid grid-cols-2 gap-3 items-start">
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                        <input
                          id="dl-ancho-fijo-on"
                          type="checkbox"
                          checked={anchoFijo.activo}
                          onChange={(e) => {
                            const activo = e.target.checked;
                            // Al marcarla parte del ancho calculado, para modificarlo.
                            setAnchoFijo((v) => ({ activo, valor: activo ? anchoCalculado : v.valor }));
                          }}
                          className="w-4 h-4 accent-brand-600"
                        />
                        Ancho de rollo
                      </label>
                      <Medida
                        id="dl-ancho-fijo"
                        etiqueta=""
                        ayuda="Los laterales salen de este ancho"
                        pulg={anchoFijo.activo ? anchoFijo.valor : anchoCalculado}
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
                            const activo = e.target.checked;
                            setRepFija((v) => ({ activo, valor: activo ? repCalculada : v.valor }));
                            setMangaElegida(null);
                          }}
                          className="w-4 h-4 accent-brand-600"
                        />
                        Distancia entre marquillas
                      </label>
                      <Medida
                        id="dl-rep-fija"
                        etiqueta=""
                        ayuda="▲▼ o flechas del teclado: siguiente medida de la tabla de mangas. Escrita a mano: cualquier medida."
                        pulg={repFija.activo ? repFija.valor : repCalculada}
                        pasos={(dir) => {
                          // ▲▼: la siguiente repetición de la tabla de mangas; escribiendo se puede poner cualquiera.
                          setRepFija({ activo: true, valor: String(siguienteDesarrollo(num(repFija.valor), dir)) });
                          setMangaElegida(null);
                        }}
                        onPulg={(v) => {
                          setRepFija((x) => ({ ...x, valor: v }));
                          setMangaElegida(null);
                        }}
                        unidad={unidad}
                        disabled={!repFija.activo}
                      />
                      {Number.isFinite(repMostrada) && repMostrada > 0 && (
                        <p data-testid="dl-rep-manga" className="text-[11px] font-bold tabular-nums text-neutral-600">
                          {mangasDeRep.length
                            ? `Manga ${mangasDeRep.map((m) => `${m.manga} · ${m.reps} rep`).join(' o ')}`
                            : cercanaDeRep
                              ? `Ninguna manga exacta · la más cercana: ${cercanaDeRep.manga} · ${cercanaDeRep.reps} rep (${pulgCorta(cercanaDeRep.desarrollo)})`
                              : ''}
                        </p>
                      )}
                    </div>
                  </div>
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
            {pestana === 'manga' && (
              <>
                <Seccion titulo="Marquillas">
                  <EditorMarquilla pre="dl" mq={mq} setMq={setMq} unidad={unidad} />
                </Seccion>
                <Seccion titulo="Cuadrícula de prueba">
                  <EditorCuadricula
                    pre="dl"
                    cuadricula={cuadricula}
                    setCuadricula={setCuadricula}
                    valor={valorCuadricula}
                    unidad={unidad}
                  />
                </Seccion>
                <Seccion titulo="Áreas críticas de impresión">
                  <div className="flex items-center justify-between gap-3 -mt-2">
                    <label className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                      <input
                        id="dl-areas-on"
                        type="checkbox"
                        checked={areasVisibles}
                        onChange={(e) => setAreasVisibles(e.target.checked)}
                        className="w-4 h-4 accent-brand-600"
                      />
                      Mostrar en el plano
                    </label>
                    {Object.keys(areasMan).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAreasMan({})}
                        className={`text-xs font-bold text-brand-700 hover:underline ${presionable}`}
                      >
                        Volver a las propuestas
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Medida
                      id="dl-area-ancho"
                      etiqueta="Ancho (todas)"
                      ayuda="Ancho de todas las áreas, centradas en el paquete"
                      pulg={areasMan.ancho ?? (areasProp ? String(+areasProp.ancho.toFixed(4)) : '')}
                      onPulg={(v) => setAreasMan((m) => ({ ...m, ancho: v }))}
                      unidad={unidad}
                      disabled={!areasVisibles}
                    />
                    <Medida
                      id="dl-area-panel"
                      etiqueta="Alto back / front"
                      ayuda="Costados: BACK PANEL y FRONT PANEL"
                      pulg={areasMan.altoPanel ?? (areasProp ? String(+areasProp.altoPanel.toFixed(4)) : '')}
                      onPulg={(v) => setAreasMan((m) => ({ ...m, altoPanel: v }))}
                      unidad={unidad}
                      disabled={!areasVisibles}
                    />
                    <Medida
                      id="dl-area-top"
                      etiqueta="Alto top panel"
                      ayuda="Cara del centro: TOP PANEL"
                      pulg={areasMan.altoTop ?? (areasProp ? String(+areasProp.altoTop.toFixed(4)) : '')}
                      onPulg={(v) => setAreasMan((m) => ({ ...m, altoTop: v }))}
                      unidad={unidad}
                      disabled={!areasVisibles}
                    />
                    <Medida
                      id="dl-area-bottom"
                      etiqueta="Alto max. bottom"
                      ayuda="Medias tapas: MAX. BOTTOM PRINT AREA"
                      pulg={areasMan.altoBottom ?? (areasProp ? String(+areasProp.altoBottom.toFixed(4)) : '')}
                      onPulg={(v) => setAreasMan((m) => ({ ...m, altoBottom: v }))}
                      unidad={unidad}
                      disabled={!areasVisibles}
                    />
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Se proponen solas, en pulgadas enteras: ancho = paquete − 1 diámetro; back/front = costado − 24 %
                    (lata) o − 40 % (botella); top = centro − 0.7 diámetro; max. bottom = 2".
                  </p>
                </Seccion>
              </>
            )}
            {pestana === 'cajetin' && (
              <>
                <Seccion titulo="Solicitud de producto">
                  <CargarSolicitud
                    pre="dl"
                    leyendo={leyendoSolicitud}
                    cargada={!!solicitud}
                    error={errorSolicitud}
                    onArchivo={(f) => void cargarSolicitud(f)}
                  />
                  {solicitud && (
                    <div data-testid="dl-solicitud-resumen" className="space-y-2 text-xs text-neutral-700">
                      <p>
                        <b>Solicitud {solicitud.datos.noSolicitud || solicitud.archivo}</b>:{' '}
                        {solicitud.llenados.length
                          ? `se llenaron ${solicitud.llenados.length} campos (marcados abajo); revísalos.`
                          : 'no trae datos para el cajetín.'}
                      </p>
                      {solicitud.reemplazados.length > 0 && (
                        <p className="rounded-xl px-3 py-2 bg-amber-50 text-amber-800">
                          Se reemplazó lo que habías escrito en:{' '}
                          {solicitud.reemplazados
                            .map(
                              (r) =>
                                `${NOMBRE_CAMPO[r.campo] ?? r.campo.replace('color', 'Color ')} (antes: ${r.antes})`,
                            )
                            .join(' · ')}
                          .
                        </p>
                      )}
                      <div
                        data-testid="dl-solicitud-rollo"
                        className="rounded-xl border border-neutral-200 px-3 py-2 space-y-1"
                      >
                        {(
                          [
                            ['ancho', 'Ancho de rollo', solicitud.datos.anchoRollo],
                            ['repeticion', 'Distancia entre marquillas', solicitud.datos.distMarquillas],
                          ] as const
                        ).map(([campo, texto, valor]) => {
                          const dif = difSolicitud.find((x) => x.campo === campo);
                          return (
                            <p key={campo} className={dif ? 'text-amber-800 font-bold' : ''}>
                              {texto}:{' '}
                              {valor === null
                                ? 'no viene en la solicitud'
                                : dif
                                  ? `⚠ la solicitud pide ${pulgCorta(valor)}, el cálculo da ${pulgCorta(dif.calculo)}`
                                  : `✓ ${pulgCorta(valor)}, igual que el cálculo`}
                            </p>
                          );
                        })}
                        {difSolicitud.length > 0 && (
                          <button
                            onClick={usarMedidasDeSolicitud}
                            className={`mt-1 text-xs font-bold px-3 py-1.5 rounded-full bg-brand-600 text-white ${presionable}`}
                          >
                            Usar las medidas de la solicitud
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </Seccion>
                <Seccion titulo="Datos del cajetín">
                  <FormCajetin
                    pre="dl"
                    cajetin={cajetin}
                    cambiar={cambiarCajetin}
                    deSolicitud={deSolicitud}
                    idioma={idioma}
                  />
                </Seccion>
              </>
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
