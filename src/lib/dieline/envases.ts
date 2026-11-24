/**
 * Envases (latas cilíndricas) y paquetes predeterminados del generador de dielines.
 * Medidas en pulgadas.
 */
import type { Acomodo } from './calculo';

export type IdEnvase = 'lata330-atlantic' | 'lata330' | 'lata330-sleek' | 'lata355' | 'personalizado';

export interface Envase {
  id: IdEnvase;
  nombre: string;
  diametro: number;
  /** Alto de costado (la lata acostada, a lo largo de la repetición). */
  alto: number;
}

export const ENVASES: Envase[] = [
  { id: 'lata330-atlantic', nombre: 'Lata 330 ml · como el plano de Atlantic', diametro: 2.5, alto: 4.6 },
  { id: 'lata330', nombre: 'Lata 330 ml estándar (medida real)', diametro: 2.62, alto: 4.54 },
  { id: 'lata330-sleek', nombre: 'Lata 330 ml sleek', diametro: 2.29, alto: 5.72 },
  { id: 'lata355', nombre: 'Lata 355 ml (12 oz)', diametro: 2.62, alto: 4.82 },
];

export const PAQUETES: Record<6 | 12 | 24, { columnas: number; filas: number }> = {
  6: { columnas: 3, filas: 2 },
  12: { columnas: 4, filas: 3 },
  24: { columnas: 6, filas: 4 },
};

/** Lateral a cada lado del paquete: 1.125" hasta 6 latas, 2" con más. */
export function lateralPorDefecto(latas: number): number {
  return latas <= 6 ? 1.125 : 2;
}

/** Id del envase predeterminado con esas medidas, o 'personalizado'. */
export function envaseSegunMedidas(diametro: number, alto: number): IdEnvase {
  const e = ENVASES.find((x) => Math.abs(x.diametro - diametro) < 0.001 && Math.abs(x.alto - alto) < 0.001);
  return e ? e.id : 'personalizado';
}

/** Acomodo al elegir un paquete: nested con 24 latas o más. */
export function acomodoPorDefecto(latas: number): Acomodo {
  return latas >= 24 ? 'nested' : 'normal';
}

/** Columnas × filas para una cantidad cualquiera: el acomodo más cuadrado, con más columnas que filas. */
export function acomodoPropuesto(latas: number): { columnas: number; filas: number } {
  const n = Math.max(1, Math.round(latas));
  for (let f = Math.floor(Math.sqrt(n)); f >= 1; f--) {
    if (n % f === 0) return { columnas: n / f, filas: f };
  }
  return { columnas: n, filas: 1 };
}
