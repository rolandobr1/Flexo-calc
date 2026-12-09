/** Textos del plano por idioma y formato de medidas. */
import { MM_POR_PULGADA } from '../unidades';

export type Idioma = 'es' | 'en';

export const TEXTOS: Record<
  Idioma,
  {
    anchoRollo: string;
    distancia: string;
    sinTinta: string;
    marquilla: string;
    centrada: string;
    desdeAbajo: string;
    desarrollo: string;
    anchoTotal: string;
    ancho: string;
    alto: string;
    cuadricula: string;
  }
> = {
  es: {
    anchoRollo: 'ANCHO DE ROLLO',
    distancia: 'DISTANCIA ENTRE MARQUILLAS',
    sinTinta: 'Non-printable area',
    marquilla: 'MARQUILLA',
    centrada: 'centrada',
    desdeAbajo: 'desde abajo',
    desarrollo: 'DESARROLLO DEL CILINDRO',
    anchoTotal: 'ANCHO TOTAL',
    ancho: 'ANCHO',
    alto: 'ALTO',
    cuadricula: 'CUADRÍCULA',
  },
  en: {
    anchoRollo: 'ROLL WIDTH',
    distancia: 'DISTANCE BETWEEN REPETITION',
    sinTinta: 'Non-printable area',
    marquilla: 'EYE MARK',
    centrada: 'centered',
    desdeAbajo: 'from bottom',
    desarrollo: 'CYLINDER REPEAT',
    anchoTotal: 'TOTAL WIDTH',
    ancho: 'WIDTH',
    alto: 'HEIGHT',
    cuadricula: 'TEST GRID',
  },
};

/** Número con un mínimo de decimales y un máximo, sin ceros sobrantes. */
function decimales(v: number, min: number, max: number): string {
  const s = v.toFixed(max).replace(/0+$/, '');
  const [ent, dec = ''] = s.split('.');
  return `${ent}.${dec.padEnd(min, '0')}`;
}

/** 22.875” (±1/8) (581.0 MM) */
export function cotaLarga(pulg: number): string {
  return `${decimales(pulg, 2, 3)}” (±1/8) (${(Math.round(pulg * MM_POR_PULGADA * 10) / 10).toFixed(1)} MM)`;
}

/** 1.125” · 7.5” · 2.0” · 4.3375” */
export function pulgCorta(pulg: number): string {
  return `${decimales(pulg, 1, 4)}”`;
}
